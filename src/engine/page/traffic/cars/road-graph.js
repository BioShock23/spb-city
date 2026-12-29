import { vectorLength } from '../../../shared/math/vector-length.js';
import { lanesPerDirection } from '../lanes.js';

const { min, max, abs } = Math;

export const nodeKey = (x, y) => Math.round(x * 4) * 200003 + Math.round(y * 4);

/** направление участка у его конца: в сторону конца при direction 1, начала при -1 */
export const headingAtEnd = (edge, direction) => {
  const pts = edge.r.p;
  const endIndex = direction > 0 ? edge.b : edge.a;
  const prevIndex = direction > 0 ? edge.b - 1 : edge.a + 1;
  const dx = (pts[endIndex * 2] - pts[prevIndex * 2]) * direction;
  const dy = (pts[endIndex * 2 + 1] - pts[prevIndex * 2 + 1]) * direction;
  const span = vectorLength(dx, dy) || 1;
  return [dx / span, dy / span];
};

/** дорожный граф: участки между узлами (edge), их направления (arc), узлы и перекрёстки из близких узлов (cluster) */
export function createRoadGraph({ traffic, nodeIndex }) {
  const nodes = new Map();
  const roadEdges = (road) => {
    if (road.ed) {
      return road.ed;
    }
    const pts = road.p;
    const pointCount = pts.length / 2;
    const edges = (road.ed = []);
    let startIndex = 0;
    let edgeLength = 0;
    for (let i = 1; i < pointCount; i++) {
      edgeLength += vectorLength(pts[i * 2] - pts[i * 2 - 2], pts[i * 2 + 1] - pts[i * 2 - 1]);
      if (!(i < pointCount - 1 && (nodeIndex.get(nodeKey(pts[i * 2], pts[i * 2 + 1])) || []).length < 2)) {
        if (edgeLength > 0.02) {
          edges.push({
            r: road,
            a: startIndex,
            b: i,
            len: edgeLength,
            arc: {},
          });
        }
        startIndex = i;
        edgeLength = 0;
      }
    }
    return edges;
  };

  /** направление участка заводится при первом обращении */
  const arcOf = (edge, direction) =>
    (edge.arc[direction] ??= (() => {
      const road = edge.r;
      const pts = road.p;
      const fromIndex = direction > 0 ? edge.a : edge.b;
      const toIndex = direction > 0 ? edge.b : edge.a;
      return {
        e: edge,
        r: road,
        d: direction,
        len: edge.len,
        n: lanesPerDirection(road),
        from: nodeAt(pts[fromIndex * 2], pts[fromIndex * 2 + 1]),
        to: nodeAt(pts[toIndex * 2], pts[toIndex * 2 + 1]),
        L: [],
        id: traffic.nextId++,
      };
    })());

  const nodeAt = (x, y) => {
    const key = nodeKey(x, y);
    let node = nodes.get(key);
    if (!node) {
      node = {
        k: key,
        x,
        y,
        out: null,
      };
      nodes.set(key, node);
    }
    return node;
  };
  const nodeStubs = (node) => {
    if (node.st) {
      return node.st;
    }
    const stubs = (node.st = []);
    const seen = new Set();
    for (const [road, pointIndex] of nodeIndex.get(node.k) || []) {
      if (!(road.c > 4 || road.p.length < 4)) {
        for (const edge of roadEdges(road)) {
          if (edge.a == pointIndex && !seen.has(edge.a + edge.r.i * 10000 + 0.1)) {
            seen.add(edge.a + edge.r.i * 10000 + 0.1);
            stubs.push([edge, 1]);
          }
          if (edge.b == pointIndex && !seen.has(edge.a + edge.r.i * 10000 + 0.2)) {
            seen.add(edge.a + edge.r.i * 10000 + 0.2);
            stubs.push([edge, -1]);
          }
        }
      }
    }
    node.deg = stubs.length;
    return stubs;
  };
  const outArcs = (node) =>
    node.out ||
    (node.out = nodeStubs(node)
      .filter(([edge, direction]) => direction > 0 || !edge.r.ow)
      .map(([edge, direction]) => arcOf(edge, direction)));
  const inArcs = (node) =>
    node.ins ||
    (node.ins = nodeStubs(node)
      .filter(([edge, direction]) => direction < 0 || !edge.r.ow)
      .map(([edge, direction]) => arcOf(edge, -direction)));

  /** отступ полосы от узла, чтобы поворот поместился на перекрёстке */
  const junctionSetback = (edge, direction) => {
    const cacheKey = direction > 0 ? 't1' : 't0';
    if (edge[cacheKey] !== undefined) {
      return edge[cacheKey];
    }
    const pts = edge.r.p;
    const endIndex = direction > 0 ? edge.b : edge.a;
    const node = nodeAt(pts[endIndex * 2], pts[endIndex * 2 + 1]);
    const stubs = nodeStubs(node);
    const heading = headingAtEnd(edge, direction);
    let setback = stubs.length < 2 ? 1 : 4;
    if (stubs.length > 2) {
      setback = 5;
    }
    for (const [otherEdge, otherDirection] of stubs) {
      if (otherEdge === edge) {
        continue;
      }
      if (stubs.length == 2 && abs(otherEdge.r.w - edge.r.w) > 2) {
        setback = max(setback, 11);
      }
      const otherHeading = headingAtEnd(otherEdge, otherDirection > 0 ? -1 : 1);
      const crossSine = abs(heading[0] * otherHeading[1] - heading[1] * otherHeading[0]);
      if (crossSine > 0.35) {
        setback = max(setback, min(17, otherEdge.r.w / 2 / max(0.6, crossSine) + (stubs.length > 2 ? 4.2 : 2.5)));
      }
    }
    return (edge[cacheKey] = min(setback, edge.len * 0.42));
  };

  /** перекрёсток: узлы с развилкой ближе 26 м друг к другу считаются одним */
  const junctionCluster = (node) => {
    if (node.cl !== undefined) {
      return node.cl;
    }
    nodeStubs(node);
    if (node.deg < 3) {
      return (node.cl = null);
    }
    const cluster = (node.cl = {
      id: traffic.nextId++,
      x: node.x,
      y: node.y,
      in: new Set(),
      n: 1,
    });
    const stack = [[node, 0]];
    const visited = new Set([node]);
    for (; stack.length;) {
      const [current, travelled] = stack.pop();
      for (const [edge] of nodeStubs(current)) {
        if (travelled + edge.len > 26) {
          continue;
        }
        const pts = edge.r.p;
        for (const endIndex of [edge.a, edge.b]) {
          const neighbor = nodeAt(pts[endIndex * 2], pts[endIndex * 2 + 1]);
          if (!(visited.has(neighbor) || neighbor.cl !== undefined || vectorLength(neighbor.x - node.x, neighbor.y - node.y) > 46)) {
            visited.add(neighbor);
            nodeStubs(neighbor);
            if (neighbor.deg < 3) {
              if (neighbor.deg < 2) {
                continue;
              }
              stack.push([neighbor, travelled + edge.len]);
              continue;
            }
            neighbor.cl = cluster;
            cluster.n++;
            stack.push([neighbor, 0]);
          }
        }
      }
    }
    return cluster;
  };

  /** перекрёсток, внутри которого целиком лежит короткий участок, иначе 0 */
  const innerCluster = (arc) =>
    (arc.inn ??=
      (arc.len < 27 && junctionCluster(arc.from) && junctionCluster(arc.from) === junctionCluster(arc.to)
        ? junctionCluster(arc.from)
        : null) || 0);

  /** ведёт ли направление в тупик, где придётся разворачиваться */
  const isDeadEndArc = (arc, depth = 7) => {
    if (arc.dd !== undefined) {
      return arc.dd;
    }
    if (depth < 1) {
      return false;
    }
    const heading = headingAtEnd(arc.e, arc.d);
    const isDeadEnd = outArcs(arc.to).every((following) => {
      if (following.e === arc.e) {
        return 1;
      }
      const followingHeading = headingAtEnd(following.e, following.d > 0 ? -1 : 1);
      return (
        (heading[0] * followingHeading[0] + heading[1] * followingHeading[1]) * arc.d * following.d < -0.86 ||
        isDeadEndArc(following, depth - 1)
      );
    });
    if (isDeadEnd || depth > 6) {
      arc.dd = isDeadEnd;
    }
    return isDeadEnd;
  };

  const clearJunctions = () => {
    for (const node of nodes.values()) {
      if (node.cl) {
        node.cl.in.clear();
      }
    }
  };

  return { roadEdges, arcOf, outArcs, inArcs, junctionSetback, junctionCluster, innerCluster, isDeadEndArc, clearJunctions };
}

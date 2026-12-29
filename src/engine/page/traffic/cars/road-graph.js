import { cityEnabled } from '../../../shared/driving/enabled.js';
import { roadNet } from '../../../shared/driving/roads.js';
import { vectorLength } from '../../../shared/math/vector-length.js';
import { lanesPerDirection } from '../lanes.js';
import { createRoadNodes } from './road-nodes.js';

const { min, max, abs } = Math;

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
  const { roadEdges, nodeAt, nodeStubs, clearJunctions } = createRoadNodes(nodeIndex);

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
        n: (direction > 0 ? road.rules?.forward : road.rules?.backward) ?? lanesPerDirection(road),
        from: nodeAt(pts[fromIndex * 2], pts[fromIndex * 2 + 1]),
        to: nodeAt(pts[toIndex * 2], pts[toIndex * 2 + 1]),
        L: [],
        id: traffic.nextId++,
      };
    })());

  const outArcs = (node) =>
    node.out ||
    (node.out = nodeStubs(node)
      .filter(([edge, direction]) => roadNet.permits(edge.r, direction))
      .map(([edge, direction]) => arcOf(edge, direction)));
  const inArcs = (node) =>
    node.ins ||
    (node.ins = nodeStubs(node)
      .filter(([edge, direction]) => roadNet.permits(edge.r, -direction))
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
      if (following.e === arc.e || (cityEnabled && !roadNet.turn(arc, following))) {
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

  return { roadEdges, arcOf, outArcs, inArcs, junctionSetback, junctionCluster, innerCluster, isDeadEndArc, clearJunctions };
}

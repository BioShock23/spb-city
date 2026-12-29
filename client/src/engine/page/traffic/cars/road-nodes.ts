// @ts-nocheck
import { vectorLength } from '../../../shared/math/vector-length.ts';

export const nodeKey = (x: number, y: number) => Math.round(x * 4) * 200003 + Math.round(y * 4);

/** узлы, где сходятся дороги, и участки дорог между ними */
export function createRoadNodes(nodeIndex) {
  const nodes = new Map();
  const roadEdges = (road) => {
    if (road.edges) {
      return road.edges;
    }
    const pts = road.points;
    const pointCount = pts.length / 2;
    const edges = (road.edges = []);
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

  const nodeAt = (x: number, y: number) => {
    const key = nodeKey(x, y);
    let node = nodes.get(key);
    if (!node) {
      node = {
        key,
        x,
        y,
        out: null,
      };
      nodes.set(key, node);
    }
    return node;
  };
  const nodeStubs = (node) => {
    if (node.stubs) {
      return node.stubs;
    }
    const stubs = (node.stubs = []);
    const seen = new Set();
    for (const [road, pointIndex] of nodeIndex.get(node.key) || []) {
      if (!(road.roadClass > 4 || road.points.length < 4)) {
        for (const edge of roadEdges(road)) {
          if (edge.a == pointIndex && !seen.has(edge.a + edge.r.index * 10000 + 0.1)) {
            seen.add(edge.a + edge.r.index * 10000 + 0.1);
            stubs.push([edge, 1]);
          }
          if (edge.b == pointIndex && !seen.has(edge.a + edge.r.index * 10000 + 0.2)) {
            seen.add(edge.a + edge.r.index * 10000 + 0.2);
            stubs.push([edge, -1]);
          }
        }
      }
    }
    node.degree = stubs.length;
    return stubs;
  };

  const clearJunctions = () => {
    for (const node of nodes.values()) {
      if (node.cluster) {
        node.cluster.in.clear();
      }
    }
  };

  return { roadEdges, nodeAt, nodeStubs, clearJunctions };
}

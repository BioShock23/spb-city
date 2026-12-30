import { vectorLength } from '../../../shared/math/vector-length.ts';
import type { TrafficCar } from './car-record.ts';
import type { RoadArc, RoadEdge } from '../../../shared/driving/road-traffic.ts';
import type { CarPath } from './path-geometry.ts';
import type { Flag } from '../../../shared/math/scalar.ts';
import type { Road } from '../../../shared/city/decode/roads-and-water.ts';

/** перекрёсток: близкие узлы вместе и машины, которым разрешён проезд */
export interface Cluster {
  id: number;
  x: number;
  y: number;
  in: Set<TrafficCar>;
  nodeCount: number;
}

/** узел, где сходятся участки дорог */
export interface GraphNode {
  key: number;
  x: number;
  y: number;
  out: GraphArc[] | null;
  inArcs?: GraphArc[];
  stubs?: EdgeStub[];
  degree?: number;
  cluster?: Cluster | null;
}

/** участок, выходящий из узла, и направление от узла */
export type EdgeStub = [edge: GraphEdge, direction: number];

export interface GraphEdge extends RoadEdge {
  arc: Record<number, GraphArc>;
  /** отступы полос от начала и от конца */
  t0?: number;
  t1?: number;
}

/** участок в одном направлении вместе с полосами */
export interface GraphArc extends RoadArc {
  edge: GraphEdge;
  from: GraphNode;
  to: GraphNode;
  len: number;
  id: number;
  /** по номеру от края, -1: середина проезжей части */
  lanes: Record<number, CarPath>;
  /** перекрёсток, внутри которого лежит участок */
  innerCluster?: Cluster | 0;
  isDeadEnd?: boolean;
  isOnTramTrack?: Flag;
}

/** дороги, которые сходятся в узле, и номера их точек */
export type NodeIndex = Map<number, [road: Road, pointIndex: number][]>;

export const nodeKey = (x: number, y: number) => Math.round(x * 4) * 200003 + Math.round(y * 4);

/** узлы, где сходятся дороги, и участки дорог между ними */
export function createRoadNodes(nodeIndex: NodeIndex) {
  const nodes = new Map<number, GraphNode>();
  const roadEdges = (road: Road): GraphEdge[] => {
    if (road.edges) {
      return road.edges as GraphEdge[];
    }
    const pts = road.points;
    const pointCount = pts.length / 2;
    const edges: GraphEdge[] = (road.edges = []);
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
  const nodeStubs = (node: GraphNode) => {
    if (node.stubs) {
      return node.stubs;
    }
    const stubs: EdgeStub[] = (node.stubs = []);
    const seen = new Set<number>();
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

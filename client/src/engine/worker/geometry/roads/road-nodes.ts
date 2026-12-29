import { vectorLength } from '../../../shared/math/vector-length.ts';
import { isTroitskyBridge } from '../../../shared/city/bridge-piers.ts';
import { workerCityState } from '../../tiles/worker-city.ts';
import type { Road } from '../../../shared/city/decode/roads-and-water.ts';

/** точка оси дороги */
export interface RoadNode {
  x: number;
  y: number;
  z: number;
  distanceAlong: number;
  normalX: number;
  normalY: number;
}

/** узлы дороги с расстоянием от начала и нормалями, короткие мосты через воду разбиты мельче */
export function createRoadNodes(road: Road) {
  let nodeCount = road.points.length / 2;
  const nodes: RoadNode[] = [];
  let roadLength = 0;
  for (let i = 0; i < nodeCount; i++) {
    const x = road.points[i * 2];
    const y = road.points[i * 2 + 1];
    if (i) {
      roadLength += vectorLength(x - nodes[i - 1].x, y - nodes[i - 1].y);
    }
    nodes.push({
      x,
      y,
      distanceAlong: roadLength,
      z: road.z ? road.z[i] : 0,
    } as RoadNode);
  }
  if (
    road.isBridge &&
    road.isOverWater &&
    road.roadClass &&
    roadLength > 5 &&
    roadLength <= 90 &&
    !isTroitskyBridge(workerCityState.workerCity, road)
  ) {
    const dense = [nodes[0]];
    for (let i = 1; i < nodeCount; i++) {
      const prev = nodes[i - 1];
      const cur = nodes[i];
      const pieces = Math.min(12, Math.ceil((cur.distanceAlong - prev.distanceAlong) / 2.2));
      for (let k = 1; k <= pieces; k++) {
        const t = k / pieces;
        dense.push(
          k == pieces
            ? cur
            : {
                x: prev.x + (cur.x - prev.x) * t,
                y: prev.y + (cur.y - prev.y) * t,
                distanceAlong: prev.distanceAlong + (cur.distanceAlong - prev.distanceAlong) * t,
                z: prev.z + (cur.z - prev.z) * t,
              } as RoadNode,
        );
      }
    }
    nodes.length = 0;
    nodes.push(...dense);
    nodeCount = nodes.length;
  }
  for (let i = 0; i < nodeCount; i++) {
    const prev = nodes[Math.max(0, i - 1)];
    const next = nodes[Math.min(nodeCount - 1, i + 1)];
    const span = vectorLength(next.x - prev.x, next.y - prev.y) || 1;
    [nodes[i].normalX, nodes[i].normalY] = road.joins?.[i] ?? [-(next.y - prev.y) / span, (next.x - prev.x) / span];
  }
  return { nodeCount, nodes, roadLength };
}

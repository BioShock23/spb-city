import { vectorLength } from '../../../shared/math/vector-length.ts';
import { collectNearbySegments } from './crossing-roads.ts';
import type { Road } from '../../../shared/city/decode/roads-and-water.ts';
import type { BridgeCeiling } from '../../../shared/city/road-fixes.ts';
import type { Vec3 } from '../../../shared/math/vec3.ts';
import type { TileMeshBuilder } from '../../tiles/tile-geometry.ts';
import type { RoadNode } from './road-nodes.ts';

export type RoadSegment = ReturnType<typeof createRoadSegment>;

/** идёт по отрезку и отдаёт в out куски с одним и тем же ответом classify */
interface RunWalker {
  (classify: (t: number) => number): void;
  /** ставит тот, кто обходит отрезок, до вызова */
  out?: (start: RoadNode, end: RoadNode, cover: number) => void;
}

interface RoadSegmentParts {
  startNode: RoadNode;
  endNode: RoadNode;
  mesh: TileMeshBuilder;
  originX: number;
  bridgeCeiling: BridgeCeiling | null | undefined;
  originY: number;
  outerHalf: number;
  road: Road;
  tile: number;
}

/** отрезок дороги между двумя узлами: направление, соседние дороги и запись полос в меш */
export function createRoadSegment({ startNode, endNode, mesh, originX, bridgeCeiling, originY, outerHalf, road, tile }: RoadSegmentParts) {
  const segmentStart = startNode;
  const segmentEnd = endNode;
  const segmentLength = endNode.distanceAlong - startNode.distanceAlong || 1;
  const dirX = (endNode.x - startNode.x) / segmentLength;
  const dirY = (endNode.y - startNode.y) / segmentLength;
  const slope = (endNode.z - startNode.z) / segmentLength;
  const slopeLength = vectorLength(1, slope);
  const upNormal = [(-dirX * slope) / slopeLength, 1 / slopeLength, (dirY * slope) / slopeLength];
  const vertexAt = (node: RoadNode, offset: number, y: number, material: number, normal: number[], color: number[], u: number, v: number) => {
    const x = node.x + node.normalX * offset;
    const worldY = node.y + node.normalY * offset;
    return mesh.addVertex(
      x - originX,
      bridgeCeiling ? y + bridgeCeiling(x, worldY, node.z) - node.z : y,
      -(worldY - originY),
      material,
      ...(normal as Vec3),
      ...(color as Vec3),
      u,
      v,
    );
  };
  const nodeAt = (t: number): RoadNode => ({
    x: startNode.x + (endNode.x - startNode.x) * t,
    y: startNode.y + (endNode.y - startNode.y) * t,
    z: startNode.z + (endNode.z - startNode.z) * t,
    distanceAlong: startNode.distanceAlong + (endNode.distanceAlong - startNode.distanceAlong) * t,
    normalX: startNode.normalX + (endNode.normalX - startNode.normalX) * t,
    normalY: startNode.normalY + (endNode.normalY - startNode.normalY) * t,
  });
  const addStrip = (start: RoadNode, end: RoadNode, fromOffset: number, toOffset: number, lift: number, material: number, color: number[]) => {
    if (
      bridgeCeiling &&
      toOffset - fromOffset > 4 &&
      [0, 0.25, 0.5, 0.75, 1].some((f) =>
        [start, end].some((node) => {
          const offset = fromOffset + (toOffset - fromOffset) * f;
          return node.z - bridgeCeiling(node.x + node.normalX * offset, node.y + node.normalY * offset, node.z) > 0.01;
        }),
      )
    ) {
      const pieces = Math.ceil((toOffset - fromOffset) / 1.8);
      for (let k = 0; k < pieces; k++) {
        addStripQuad(
          start,
          end,
          fromOffset + ((toOffset - fromOffset) * k) / pieces,
          fromOffset + ((toOffset - fromOffset) * (k + 1)) / pieces,
          lift,
          material,
          color,
        );
      }
    } else {
      addStripQuad(start, end, fromOffset, toOffset, lift, material, color);
    }
  };
  const addStripQuad = (start: RoadNode, end: RoadNode, fromOffset: number, toOffset: number, lift: number, material: number, color: number[]) =>
    mesh.quad(
      vertexAt(start, fromOffset, start.z + lift, material, upNormal, color, start.distanceAlong, fromOffset),
      vertexAt(end, fromOffset, end.z + lift, material, upNormal, color, end.distanceAlong, fromOffset),
      vertexAt(end, toOffset, end.z + lift, material, upNormal, color, end.distanceAlong, toOffset),
      vertexAt(start, toOffset, start.z + lift, material, upNormal, color, start.distanceAlong, toOffset),
    );
  const reach = outerHalf + 24;
  const nearby =
    road.isBridge || !road.in
      ? collectNearbySegments(
          tile,
          road,
          Math.min(startNode.x, endNode.x) - reach,
          Math.min(startNode.y, endNode.y) - reach,
          Math.max(startNode.x, endNode.x) + reach,
          Math.max(startNode.y, endNode.y) + reach,
        )
      : [];
  const steps = nearby.length ? Math.max(1, Math.min(60, Math.ceil(segmentLength / 1.5))) : 1;
  const forEachRun: RunWalker = (classify) => {
    let runStart = 0;
    let current = classify(0.5 / steps);
    for (let k = 1; k <= steps; k++) {
      const next = k < steps ? classify((k + 0.5) / steps) : -1;
      if (next !== current) {
        forEachRun.out!(nodeAt(runStart / steps), nodeAt(k / steps), current);
        runStart = k;
        current = next;
      }
    }
  };
  return {
    startNode,
    endNode,
    segmentStart,
    segmentEnd,
    segmentLength,
    dirX,
    dirY,
    upNormal,
    vertexAt,
    nodeAt,
    addStrip,
    nearby,
    forEachRun,
  };
}

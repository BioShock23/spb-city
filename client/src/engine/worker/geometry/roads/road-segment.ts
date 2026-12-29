// @ts-nocheck
import { vectorLength } from '../../../shared/math/vector-length.ts';
import { collectNearbySegments } from './crossing-roads.ts';

/** отрезок дороги между двумя узлами: направление, соседние дороги и запись полос в меш */
export function createRoadSegment({ startNode, endNode, mesh, originX, bridgeCeiling, originY, outerHalf, road, tile }) {
  const segmentStart = startNode;
  const segmentEnd = endNode;
  const segmentLength = endNode.distanceAlong - startNode.distanceAlong || 1;
  const dirX = (endNode.x - startNode.x) / segmentLength;
  const dirY = (endNode.y - startNode.y) / segmentLength;
  const slope = (endNode.z - startNode.z) / segmentLength;
  const slopeLength = vectorLength(1, slope);
  const upNormal = [(-dirX * slope) / slopeLength, 1 / slopeLength, (dirY * slope) / slopeLength];
  const vertexAt = (node, offset: number, y, material, normal: number[], color, u, v: number) => {
    const x = node.x + node.normalX * offset;
    const worldY = node.y + node.normalY * offset;
    return mesh.addVertex(
      x - originX,
      bridgeCeiling ? y + bridgeCeiling(x, worldY, node.z) - node.z : y,
      -(worldY - originY),
      material,
      ...normal,
      ...color,
      u,
      v,
    );
  };
  const nodeAt = (t: number) => ({
    x: startNode.x + (endNode.x - startNode.x) * t,
    y: startNode.y + (endNode.y - startNode.y) * t,
    z: startNode.z + (endNode.z - startNode.z) * t,
    distanceAlong: startNode.distanceAlong + (endNode.distanceAlong - startNode.distanceAlong) * t,
    normalX: startNode.normalX + (endNode.normalX - startNode.normalX) * t,
    normalY: startNode.normalY + (endNode.normalY - startNode.normalY) * t,
  });
  const addStrip = (start, end, fromOffset: number, toOffset: number, lift, material, color) => {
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
  const addStripQuad = (start, end, fromOffset: number, toOffset: number, lift, material, color) =>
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
  const forEachRun = (classify) => {
    let runStart = 0;
    let current = classify(0.5 / steps);
    for (let k = 1; k <= steps; k++) {
      const next = k < steps ? classify((k + 0.5) / steps) : -1;
      if (next !== current) {
        forEachRun.out(nodeAt(runStart / steps), nodeAt(k / steps), current);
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

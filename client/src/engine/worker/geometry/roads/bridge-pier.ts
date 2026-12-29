import { vectorLength } from '../../../shared/math/vector-length.ts';
import type { Road } from '../../../shared/city/decode/roads-and-water.ts';
import type { Vec3 } from '../../../shared/math/vec3.ts';
import type { TileMeshBuilder } from '../../tiles/tile-geometry.ts';
import type { RoadDeck } from './road-deck.ts';
import type { RoadSegment } from './road-segment.ts';

interface BridgePierParts {
  segment: RoadSegment;
  deck: RoadDeck;
  road: Road;
  x: number;
  y: number;
  pierTop: number;
  originX: number;
  originY: number;
  mesh: TileMeshBuilder;
  underColor: number[];
}

/** опора моста, прямая или раздвоенная кверху */
export function addBridgePier({ segment, deck, road, x, y, pierTop, originX, originY, mesh, underColor }: BridgePierParts) {
  const { isStoneBridge, isWaterBridge, outerHalf, undersideMaterial } = deck;
  const { dirX, dirY } = segment;
  const pierHalfLength = isStoneBridge ? 1.1 : road.isOverWater ? 1.7 : 0.7;
  const pierHalfWidth = isWaterBridge ? outerHalf + 0.8 : Math.min(outerHalf * 0.6, isStoneBridge ? 4.6 : 4);
  const pierBase = road.isOverWater ? -4 : 0;
  const isForkedPier = road.roadClass && x > -5800 && x < -5535 && y > 4090 && y < 4606;
  for (const [bottom, topY, bottomShift, topShift, halfSize] of isForkedPier
    ? [
        [pierBase, 1.6, 0, 0, 2.4],
        [1.5, pierTop, -1.2, -4.6, 0.75],
        [1.5, pierTop, 1.2, 4.6, 0.75],
      ]
    : [[pierBase, pierTop, 0, 0, pierHalfLength]]) {
    if (topY <= bottom) {
      continue;
    }
    const corners = [
      [-halfSize, -pierHalfWidth],
      [halfSize, -pierHalfWidth],
      [halfSize, pierHalfWidth],
      [-halfSize, pierHalfWidth],
    ].map(([along, across]) =>
      [bottomShift, topShift].map((shift) => [
        x + dirX * (along + shift) - dirY * across - originX,
        y + dirY * (along + shift) + dirX * across - originY,
      ]),
    );
    for (let i = 0; i < 4; i++) {
      const [lowPoint, highPoint] = corners[i];
      const [nextLow, nextHigh] = corners[(i + 1) % 4];
      const dx = nextLow[0] - lowPoint[0];
      const dy = nextLow[1] - lowPoint[1];
      const faceWidth = vectorLength(dx, dy);
      const faceNormal = [dy / faceWidth, 0, dx / faceWidth];
      mesh.quad(
        mesh.addVertex(lowPoint[0], bottom, -lowPoint[1], undersideMaterial, ...(faceNormal as Vec3), ...(underColor as Vec3), 0, bottom),
        mesh.addVertex(nextLow[0], bottom, -nextLow[1], undersideMaterial, ...(faceNormal as Vec3), ...(underColor as Vec3), faceWidth, bottom),
        mesh.addVertex(nextHigh[0], topY, -nextHigh[1], undersideMaterial, ...(faceNormal as Vec3), ...(underColor as Vec3), faceWidth, topY),
        mesh.addVertex(highPoint[0], topY, -highPoint[1], undersideMaterial, ...(faceNormal as Vec3), ...(underColor as Vec3), 0, topY),
      );
    }
    if (isForkedPier && bottom == pierBase) {
      const capVertices = corners.map(([, topPoint]) =>
        mesh.addVertex(topPoint[0], topY, -topPoint[1], undersideMaterial, 0, 1, 0, ...(underColor as Vec3), topPoint[0], topPoint[1]),
      );
      mesh.quad(...(capVertices as [number, number, number, number]));
    }
  }
}

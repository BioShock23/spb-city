// @ts-nocheck
import { vectorLength } from '../../../shared/math/vector-length.ts';

/** опора моста, прямая или раздвоенная кверху */
export function addBridgePier({ segment, deck, road, x, y, pierTop, originX, originY, mesh, underColor }) {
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
        mesh.addVertex(lowPoint[0], bottom, -lowPoint[1], undersideMaterial, ...faceNormal, ...underColor, 0, bottom),
        mesh.addVertex(nextLow[0], bottom, -nextLow[1], undersideMaterial, ...faceNormal, ...underColor, faceWidth, bottom),
        mesh.addVertex(nextHigh[0], topY, -nextHigh[1], undersideMaterial, ...faceNormal, ...underColor, faceWidth, topY),
        mesh.addVertex(highPoint[0], topY, -highPoint[1], undersideMaterial, ...faceNormal, ...underColor, 0, topY),
      );
    }
    if (isForkedPier && bottom == pierBase) {
      const capVertices = corners.map(([, topPoint]) =>
        mesh.addVertex(topPoint[0], topY, -topPoint[1], undersideMaterial, 0, 1, 0, ...underColor, topPoint[0], topPoint[1]),
      );
      mesh.quad(...capVertices);
    }
  }
}

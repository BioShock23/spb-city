import { bridgeDeckWidth, fromBridgeLocal } from '../../shared/landmarks/nevsky-bridge.ts';

/** отрезки перил и преград моста для столкновений */
export const bridgeWallSegments = () => {
  const walls: number[][] = [];
  const addWall = (startU: number, startV: number, endU: number, endV: number, wallTop?: number, wallLevel?: number) =>
    walls.push([...fromBridgeLocal(startU, startV), ...fromBridgeLocal(endU, endV), wallTop!, wallLevel!]);
  for (let u = 0; u < 156; u += 6) {
    for (const side of [-8.8, bridgeDeckWidth(u) + 8.8]) {
      if (u < 30) {
        addWall(u, side, u + 6, side);
      } else if (u < 36) {
        addWall(30, side, 30.8, side);
        addWall(33.6, side, 36, side);
      } else {
        addWall(u, side, u + 6, side);
      }
    }
  }
  for (let v = -8.8; v < 26; v += 5.85) {
    addWall(0.2, v, 0.2, v + 5.85, 3);
  }
  for (const [outerSide, innerSide] of [
    [-9, -12],
    [26.5, 29.4],
  ]) {
    for (let u = 14; u < 33; u += 5) {
      addWall(u, innerSide, Math.min(34, u + 5), innerSide);
    }
    addWall(34, outerSide, 34, innerSide);
  }
  for (let u = -600; u < 0; u += 6) {
    for (const side of [-8.5, bridgeDeckWidth(u) + 8.5]) {
      addWall(u, side, Math.min(0.2, u + 6), side, 1 / 0, 3);
    }
  }
  return walls;
};

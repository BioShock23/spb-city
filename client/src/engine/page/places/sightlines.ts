import { vectorLength } from '../../shared/math/vector-length.ts';
import { DEG_TO_RAD } from '../../shared/people/pose.ts';
import type { Scene } from './scene-engine.ts';

/** место, на которое смотрят: сценка или что-то на неё похожее */
export type Spot = Pick<Scene, 'x' | 'y' | 'z' | 'yaw' | 'from' | 'dist' | 'pitch' | 'roof'>;

/** x, y, курс и наклон в градусах */
export const getSpotViewpoint = (spot: Spot): number[] => {
  if (spot.from) {
    return spot.from;
  }
  const yawRadians = (spot.yaw || 0) * DEG_TO_RAD;
  const distance = spot.dist || 9;
  return [spot.x + Math.sin(yawRadians) * distance, spot.y + Math.cos(yawRadians) * distance, (spot.yaw || 0) + 180, spot.pitch || 0];
};

/** проверка, загораживает ли место вид на точки */
export function makeSightlineBlocker(spots: Spot[]) {
  const grid = new Map<number, number[][]>();
  const cellSize = 40;
  for (const spot of spots) {
    if (spot.roof || spot.z || spot.x === undefined) {
      continue;
    }
    const viewpoint = getSpotViewpoint(spot);
    const distance = vectorLength(viewpoint[0] - spot.x, viewpoint[1] - spot.y);
    if (distance < 1 || distance > 45) {
      continue;
    }
    const extendRatio = 3 / distance;
    const sightline = [
      viewpoint[0] + (viewpoint[0] - spot.x) * extendRatio,
      viewpoint[1] + (viewpoint[1] - spot.y) * extendRatio,
      spot.x,
      spot.y,
      viewpoint[0],
      viewpoint[1],
    ];
    for (
      let i = Math.floor((Math.min(sightline[0], sightline[2]) - 9) / cellSize);
      i <= Math.floor((Math.max(sightline[0], sightline[2]) + 9) / cellSize);
      i++
    ) {
      for (
        let j = Math.floor((Math.min(sightline[1], sightline[3]) - 9) / cellSize);
        j <= Math.floor((Math.max(sightline[1], sightline[3]) + 9) / cellSize);
        j++
      ) {
        const cellKey = i * 65536 + j;
        const cellLines = grid.get(cellKey);
        if (cellLines) {
          cellLines.push(sightline);
        } else {
          grid.set(cellKey, [sightline]);
        }
      }
    }
  }
  return (x: number, y: number, clearance: number, viewerRadius = 0) => {
    const nearLines = grid.get(Math.floor(x / cellSize) * 65536 + Math.floor(y / cellSize));
    if (nearLines) {
      for (const sightline of nearLines) {
        if (
          distanceToSightline(x, y, sightline) < clearance ||
          (viewerRadius && vectorLength(x - sightline[4], y - sightline[5]) < viewerRadius)
        ) {
          return true;
        }
      }
    }
    return false;
  };
}

export const distanceToSightline = (x: number, y: number, segment: number[]) => {
  const dx = segment[2] - segment[0];
  const dy = segment[3] - segment[1];
  let t = ((x - segment[0]) * dx + (y - segment[1]) * dy) / (dx * dx + dy * dy || 1);
  t = t < 0 ? 0 : t > 1 ? 1 : t;
  return vectorLength(x - segment[0] - dx * t, y - segment[1] - dy * t);
};

export const zeroQuad = [0, 0, 0, 0];

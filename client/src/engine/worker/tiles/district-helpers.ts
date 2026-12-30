import { vectorLength } from '../../shared/math/vector-length.ts';
import { decodeDistrictData } from '../../shared/city/district-data.ts';
import type { Lot, PathStrip, PowerWire } from './worker-city.ts';
import type { Vec2 } from '../../shared/math/vec3.ts';

export const decodeDistrictSync = (packed: string) => {
  const decoder = decodeDistrictData(packed);
  let step;
  do {
    step = decoder.next();
  } while (!step.done);
  return step.value;
};

const sleepingDistrictZones = [
  [-3500, 12000, 10500, 16500],
  [5300, 10700, 10500, 16500],
  [9900, -5800, 13300, -1400],
  [13300, -3000, 17400, 2500],
  [2800, -16200, 7200, -12200],
  [-8500, 7500, -4000, 11500],
];

export const isSleepingDistrict = (x: number, y: number) => sleepingDistrictZones.some((zone) => x > zone[0] && x < zone[2] && y > zone[1] && y < zone[3]);

/** место машины: точка, направление машины, 1 если стоит поперёк площадки */
export type ParkingSpot = [x: number, y: number, dirX: number, dirY: number, isAcross: number];

/** места машин внутри площадки: вдоль или поперёк */
export function listParkingSpots(lot: Lot) {
  const spots: ParkingSpot[] = [];
  const cosA = Math.cos(lot.a);
  const sinA = Math.sin(lot.a);
  const halfLength = lot.lotLength / 2;
  const halfWidth = lot.w / 2;
  const isInsideLot = (x: number, y: number) => {
    const outline = lot.outline;
    let inside = false;
    for (let i = 0, j = outline.length - 2; i < outline.length; j = i, i += 2) {
      if (
        outline[i + 1] > y != outline[j + 1] > y &&
        x < ((outline[j] - outline[i]) * (y - outline[i + 1])) / (outline[j + 1] - outline[i + 1]) + outline[i]
      ) {
        inside = !inside;
      }
    }
    return inside;
  };
  const toWorld = (along: number, across: number): Vec2 => [lot.x + along * cosA - across * sinA, lot.y + along * sinA + across * cosA];
  if (lot.w < 4.2) {
    for (let along = -halfLength + 3.1; along < halfLength - 2.9; along += 5.9) {
      const [x, y] = toWorld(along, 0);
      if (isInsideLot(x, y)) {
        spots.push([x, y, cosA, sinA, 0]);
      }
    }
    return spots;
  }
  const rowOffsets: number[] = [];
  if (lot.w < 7) {
    rowOffsets.push(0);
  } else {
    for (let across = -halfWidth + 2.6, rowIndex = 0; across < halfWidth - 2.2; across += rowIndex++ % 2 ? 5.2 : 11.3) {
      rowOffsets.push(across);
    }
  }
  for (const across of rowOffsets) {
    for (let along = -halfLength + 1.4; along < halfLength - 1.2; along += 2.6) {
      if (
        [
          [-1.1, -2],
          [1.1, -2],
          [1.1, 2],
          [-1.1, 2],
        ].every(([cornerX, cornerY]) => isInsideLot(...toWorld(along + cornerX, across + cornerY * (lot.w < 5.2 ? 0.8 : 1))))
      ) {
        spots.push([...toWorld(along, across), -sinA, cosA, 1]);
      }
    }
  }
  return spots;
}

/** провисающие провода линий электропередачи отрезками */
export function buildPowerWires(powerLines: ReturnType<typeof decodeDistrictSync>['powerLines']) {
  const segments: PowerWire[] = [];
  for (const { isHighVoltage, path } of powerLines) {
    const scale = isHighVoltage ? 1.2 : 1;
    const normals = path.map((spot, i) => {
      const previous = path[Math.max(0, i - 1)];
      const following = path[Math.min(path.length - 1, i + 1)];
      const tangentLength = vectorLength(following[0] - previous[0], following[1] - previous[1]) || 1;
      return [(following[1] - previous[1]) / tangentLength, -(following[0] - previous[0]) / tangentLength];
    });
    for (let i = 0; i < path.length - 1; i++) {
      const from = path[i];
      const to = path[i + 1];
      const spanLength = vectorLength(to[0] - from[0], to[1] - from[1]);
      if (!(spanLength > 700)) {
        for (const [sideOffset, height] of [
          [-4.4, 18.3],
          [4.4, 18.3],
          [-6.4, 23.8],
          [6.4, 23.8],
          [-4, 29.3],
          [4, 29.3],
          [0, 37],
        ]) {
          const sag = Math.min(7, spanLength * spanLength * 0.00011);
          const wirePoint = (t: number) => [
            from[0] + (to[0] - from[0]) * t + (normals[i][0] * (1 - t) + normals[i + 1][0] * t) * sideOffset * scale,
            from[1] + (to[1] - from[1]) * t + (normals[i][1] * (1 - t) + normals[i + 1][1] * t) * sideOffset * scale,
            height * scale - sag * 4 * t * (1 - t),
          ];
          for (let i = 0; i < 6; i++) {
            segments.push([...wirePoint(i / 6), ...wirePoint((i + 1) / 6)]);
          }
        }
      }
    }
  }
  return segments;
}

/** распаковывает дополнительные площадки и изогнутые дорожки из base64 */
export function decodeExtraAreas(packed: string) {
  const bytes = Uint8Array.from(atob(packed), (char) => char.charCodeAt(0));
  const areas: Lot[] = [];
  const paths: PathStrip[] = [];
  let cursor = 0;
  let x = 0;
  let y = 0;
  const readVarint = () => {
    let result = 0;
    let scale = 1;
    let byte: number;
    do {
      byte = bytes[cursor++];
      result += (byte & 127) * scale;
      scale *= 128;
    } while (byte > 127);
    return result;
  };
  const readDelta = () => {
    const encoded = readVarint();
    return (encoded & 1 ? -(encoded + 1) / 2 : encoded / 2) / 2;
  };
  for (let remaining = readVarint(); remaining--;) {
    const header = readVarint();
    const kind = header & 1;
    const areaLength = header >> 1;
    const areaWidth = kind ? Math.min(12, areaLength * 0.7) : 5.3;
    x += readDelta();
    y += readDelta();
    const angle = (readVarint() / 128) * Math.PI;
    const cosA = Math.cos(angle);
    const sinA = Math.sin(angle);
    const outline: number[] = [];
    for (const [sideX, sideY] of [
      [-1, -1],
      [1, -1],
      [1, 1],
      [-1, 1],
    ]) {
      outline.push(
        x + (cosA * sideX * areaLength) / 2 - (sinA * sideY * areaWidth) / 2,
        y + (sinA * sideX * areaLength) / 2 + (cosA * sideY * areaWidth) / 2,
      );
    }
    areas.push({
      kind,
      x,
      y,
      a: angle,
      lotLength: areaLength,
      w: areaWidth,
      outline,
      isExtra: 1,
    });
  }
  x = y = 0;
  for (let remaining = readVarint(); remaining--;) {
    x += readDelta();
    y += readDelta();
    const endX = x + readDelta();
    const endY = y + readDelta();
    const distance = vectorLength(endX - x, endY - y) || 1;
    const bend = ((Math.abs(Math.round(x) * 7 + Math.round(endY) * 13) % 100) / 100 - 0.5) * Math.min(3, distance * 0.12);
    const bendX = (-(endY - y) / distance) * bend;
    const bendY = ((endX - x) / distance) * bend;
    paths.push({
      kind: 0,
      isExtra: 1,
      path: [
        x,
        y,
        x + (endX - x) * 0.35 + bendX,
        y + (endY - y) * 0.35 + bendY,
        x + (endX - x) * 0.7 + bendX * 0.8,
        y + (endY - y) * 0.7 + bendY * 0.8,
        endX,
        endY,
      ],
    });
  }
  return {
    areas,
    paths,
  };
}

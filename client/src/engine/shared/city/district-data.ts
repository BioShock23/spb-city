import { vectorLength } from '../math/vector-length.ts';
import type { City } from './decode.ts';

export const OCTAGON_LATHE = {
  segments: 8,
  flat: 1,
  startAngle: Math.PI / 8,
};

export const DEG_BUILDER = Math.PI / 180;

/** распаковывает здания, линии и точки из base64 */
export function* decodeDistrictData(encoded: string) {
  const binary = atob(encoded);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < bytes.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  yield;
  let cursor = 0;
  let x = 0;
  let y = 0;
  const readVarint = () => {
    let result = 0;
    let factor = 1;
    let byte;
    do {
      byte = bytes[cursor++];
      result += (byte & 127) * factor;
      factor *= 128;
    } while (byte > 127);
    return result;
  };
  const readSigned = () => {
    const raw = readVarint();
    return raw & 1 ? -(raw + 1) / 2 : raw / 2;
  };
  const footprints = [];
  const hvLines = [];
  for (let remaining = readVarint(); remaining--;) {
    if (!(remaining & 63)) {
      yield;
    }
    const header = readVarint();
    const kind = header & 3;
    const pointCount = header >> 2;
    x += readSigned();
    y += readSigned();
    if (pointCount) {
      const ring = [x, y];
      let px = x;
      let py = y;
      for (let i = 1; i < pointCount; i++) {
        px += readSigned();
        py += readSigned();
        ring.push(px, py);
      }
      let signedArea = 0;
      let longest = 0;
      let angle = 0;
      for (let i = 0; i < ring.length; i += 2) {
        const next = (i + 2) % ring.length;
        const dx = ring[next] - ring[i];
        const dy = ring[next + 1] - ring[i + 1];
        const edgeLength = vectorLength(dx, dy);
        signedArea += ring[i] * ring[next + 1] - ring[next] * ring[i + 1];
        if (edgeLength > longest) {
          longest = edgeLength;
          angle = Math.atan2(dy, dx);
        }
      }
      const cosAngle = Math.cos(angle);
      const sinAngle = Math.sin(angle);
      let minU = 1000000000;
      let maxU = -1000000000;
      let minV = 1000000000;
      let maxV = -1000000000;
      for (let i = 0; i < ring.length; i += 2) {
        const u = ring[i] * cosAngle + ring[i + 1] * sinAngle;
        const v = ring[i + 1] * cosAngle - ring[i] * sinAngle;
        minU = Math.min(minU, u);
        maxU = Math.max(maxU, u);
        minV = Math.min(minV, v);
        maxV = Math.max(maxV, v);
      }
      const midU = (minU + maxU) / 2;
      const midV = (minV + maxV) / 2;
      footprints.push({
        kind,
        x: midU * cosAngle - midV * sinAngle,
        y: midU * sinAngle + midV * cosAngle,
        lotLength: maxU - minU,
        w: maxV - minV,
        a: angle,
        outline: ring,
      });
    } else {
      const boxLength = readVarint() / 2;
      const boxWidth = readVarint() / 2;
      const angle = (readVarint() / 256) * Math.PI;
      const cosAngle = Math.cos(angle);
      const sinAngle = Math.sin(angle);
      const corners = [];
      for (const [signX, signY] of [
        [-1, -1],
        [1, -1],
        [1, 1],
        [-1, 1],
      ]) {
        corners.push(
          x + (cosAngle * signX * boxLength) / 2 - (sinAngle * signY * boxWidth) / 2,
          y + (sinAngle * signX * boxLength) / 2 + (cosAngle * signY * boxWidth) / 2,
        );
      }
      footprints.push({
        kind,
        x,
        y,
        lotLength: boxLength,
        w: boxWidth,
        a: angle,
        outline: corners,
      });
    }
  }
  x = y = 0;
  for (let remaining = readVarint(); remaining--;) {
    const header = readVarint();
    const points = [];
    for (let i = header >> 1; i--;) {
      x += readSigned();
      y += readSigned();
      points.push([x, y]);
    }
    hvLines.push({
      isHighVoltage: header & 1,
      path: points,
    });
  }
  const orientedSites = [];
  const anglePoints = [];
  x = y = 0;
  for (let i = readVarint(); i--;) {
    x += readSigned();
    y += readSigned();
    orientedSites.push([x, y, (readVarint() / 256) * Math.PI, readVarint(), readVarint()]);
  }
  x = y = 0;
  for (let i = readVarint(); i--;) {
    x += readSigned();
    y += readSigned();
    anglePoints.push([x / 4, y / 4, (readVarint() / 4096) * Math.PI]);
  }
  const polylines = [];
  x = y = 0;
  for (let i = readVarint(); i--;) {
    const path = [];
    for (let i = readVarint(); i--;) {
      x += readSigned();
      y += readSigned();
      path.push(x / 2, y / 2);
    }
    polylines.push(path);
  }
  return {
    footprints,
    powerLines: hvLines,
    constructionSites: orientedSites,
    metroCars: anglePoints,
    railLines: polylines,
  };
}

export const ROW_SECTION_PLACEMENTS: number[][] = [];

for (const [sideOffset, alongStart, count] of [
  [-11.8, 8, 8],
  [42.3, -14, 6],
]) {
  for (let i = 0; i < count; i++) {
    const along = alongStart + i * 20.6;
    const angle = (71.34 * Math.PI) / 180;
    ROW_SECTION_PLACEMENTS.push([
      7034 + along * Math.cos(angle) + sideOffset * Math.sin(angle),
      12317 + along * Math.sin(angle) - sideOffset * Math.cos(angle),
      i ? 71.34 : -108.66,
      i && i < count - 1 ? 1 : 3,
    ]);
  }
}

/** задаёт высоту и стиль одному зданию по двум углам */
export function patchDistrictBuilding(city: City, cellIndexAt: (x: number, y: number) => number) {
  const buildings = city.buildings;
  const _centerCell = cellIndexAt(7073, 12392);
  for (let i = -1; i < 2; i++) {
    for (let j = -1; j < 2; j++) {
      const cell = cellIndexAt(7073 + j * 400, 12392 + i * 400);
      const first = buildings.firstInTile[cell];
      if (!(first < 0)) {
        for (let building = first; building < first + buildings.countInTile[cell]; building++) {
          const start = buildings.ring[buildings.firstRing[building]];
          const end = buildings.ring[buildings.firstRing[building] + 1];
          let matches = 0;
          for (let k = start; k < end; k++) {
            if (
              vectorLength(buildings.pointX[k] - 7020, buildings.pointY[k] - 12274) < 3 ||
              vectorLength(buildings.pointX[k] - 7116, buildings.pointY[k] - 12464) < 3
            ) {
              matches |= vectorLength(buildings.pointX[k] - 7020, buildings.pointY[k] - 12274) < 3 ? 1 : 2;
            }
          }
          if (matches == 3) {
            buildings.heightQuarters[building] = 4;
            buildings.style[building] = 8;
          }
        }
      }
    }
  }
}

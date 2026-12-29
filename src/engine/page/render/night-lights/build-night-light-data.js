import { hash01 } from '../../../shared/city/grid.js';
import { vectorLength } from '../../../shared/math/vector-length.js';

/** расставляет фонари, огни машин и свет у домов */
export function* buildNightLightData(city, isNearWater) {
  const positions = [];
  const attributes = [];
  const waterLamps = [];
  const carPaths = [];
  const carParams = [];
  let processed = 0;
  const addLamp = (x, y, height, kind, phase) => {
    positions.push(x, -y);
    attributes.push(Math.min(255, height * 4), kind, phase * 255, 0);
    if (kind < 4 && isNearWater(x, y)) {
      waterLamps.push(positions.length / 2 - 1);
    }
  };
  for (const road of city.R) {
    if (!(++processed & 1023)) {
      yield;
    }
    const points = road.p;
    const pointCount = points.length / 2;
    if (!(road.c > 4)) {
      if (!(road.c == 0 && !road.z)) {
        let nextLamp = hash01(road.i, 3) * 20;
        let walked = 0;
        let side = 1;
        const isBothSides = road.w > 13 && !road.ow;
        for (let i = 0; i < pointCount - 1; i++) {
          const dx = points[i * 2 + 2] - points[i * 2];
          const dy = points[i * 2 + 3] - points[i * 2 + 1];
          const segmentLength = vectorLength(dx, dy);
          for (; nextLamp < walked + segmentLength;) {
            const t = (nextLamp - walked) / segmentLength;
            const deckHeight = road.z ? road.z[i] + (road.z[i + 1] - road.z[i]) * t : 0;
            const sideOffset = road.w / 2 + (road.br ? 1.7 : 0.9) - 1.2;
            for (const lampSide of isBothSides ? [1, -1] : [side]) {
              const x = points[i * 2] + dx * t - (dy / segmentLength) * sideOffset * lampSide;
              const y = points[i * 2 + 1] + dy * t + (dx / segmentLength) * sideOffset * lampSide;
              const isCentral = vectorLength(x, y) < 5200;
              addLamp(
                x,
                y,
                deckHeight + (isCentral ? 5.2 : 8.2),
                isCentral ? 0 : road.c < 3 ? 1 : hash01(road.nm, 5) < 0.45 ? 2 : 1,
                hash01(road.i, i + 7),
              );
            }
            side = -side;
            nextLamp += isBothSides ? 34 : 27;
          }
          walked += segmentLength;
        }
      }
      if (road.z && road.w >= 7 && /мост|Мост/.test(city.names[road.nm - 1] || '') && vectorLength(points[0], points[1]) < 9000) {
        const isPalaceBridge = /Дворцовый/.test(city.names[road.nm - 1]);
        for (let i = 0; i < pointCount - 1; i++) {
          const startX = points[i * 2];
          const startY = points[i * 2 + 1];
          const dx = points[i * 2 + 2] - startX;
          const dy = points[i * 2 + 3] - startY;
          const segmentLength = vectorLength(dx, dy);
          if (segmentLength < 3) {
            continue;
          }
          const count = Math.max(1, Math.round(segmentLength / 5.5));
          for (let k = 0; k < count; k++) {
            const t = (k + 0.5) / count;
            const x = startX + dx * t;
            const y = startY + dy * t;
            if (!(!isNearWater(x, y) || (isPalaceBridge && vectorLength(x + 430, y - 238.5) < 33))) {
              for (const side of road.ow ? [1] : [1, -1]) {
                const offset = (road.w / 2 + 3.7) * side;
                addLamp(
                  x + (dy / segmentLength) * offset,
                  y - (dx / segmentLength) * offset,
                  Math.max(1, road.z[i] + (road.z[i + 1] - road.z[i]) * t - 0.5),
                  4,
                  0.5,
                );
              }
            }
          }
        }
      }
      if (road.c < 4) {
        const carSpeed = [24, 17, 14, 10][road.c];
        const carSpacing = (road.ow ? [46, 58, 80, 150] : [46, 46, 60, 120])[road.c];
        for (let i = 0; i < pointCount - 1; i++) {
          const startX = points[i * 2];
          const startY = points[i * 2 + 1];
          const dx = points[i * 2 + 2] - startX;
          const dy = points[i * 2 + 3] - startY;
          const segmentLength = vectorLength(dx, dy);
          if (segmentLength < 6) {
            continue;
          }
          const startZ = road.z ? road.z[i] : 0;
          const endZ = road.z ? road.z[i + 1] : 0;
          const expectedCars = segmentLength / carSpacing;
          for (const direction of road.ow ? [1] : [1, -1]) {
            const carCount = Math.floor(expectedCars + hash01(road.i * 7 + i, direction + 3));
            const lane = road.ow ? 0 : -road.w * 0.22 * direction;
            const offsetX = (-dy / segmentLength) * lane;
            const offsetY = (dx / segmentLength) * lane;
            for (let k = 0; k < carCount; k++) {
              const t = (k + hash01(road.i + i * 13, k + direction * 5) * 0.8) / carCount;
              if (direction > 0) {
                carPaths.push(startX + offsetX, -(startY + offsetY), dx, -dy);
              } else {
                carPaths.push(startX + dx + offsetX, -(startY + dy + offsetY), -dx, dy);
              }
              carParams.push(
                direction > 0 ? startZ : endZ,
                direction > 0 ? endZ : startZ,
                t,
                (carSpeed * (0.85 + 0.3 * hash01(road.i, k))) / segmentLength,
              );
            }
          }
        }
      }
    }
  }
  {
    const buildings = city.B;
    for (let buildingIndex = 0; buildingIndex < buildings.t0.length; buildingIndex++) {
      const firstPart = buildings.t0[buildingIndex];
      if (!(firstPart < 0)) {
        if (!(buildingIndex & 15)) {
          yield;
        }
        for (let part = firstPart; part < firstPart + buildings.tn[buildingIndex]; part++) {
          const style = buildings.st[part];
          if ((style != 2 && style != 3 && style != 8 && style != 4 && style != 5) || buildings.h[part] < 60) {
            continue;
          }
          const ringStart = buildings.ring[buildings.r0[part]];
          const ringEnd = buildings.ring[buildings.r0[part] + 1];
          if (ringEnd - ringStart < 4 || vectorLength(buildings.px[ringStart], buildings.py[ringStart]) < 2600) {
            continue;
          }
          let centerX = 0;
          let centerY = 0;
          for (let k = ringStart; k < ringEnd; k++) {
            centerX += buildings.px[k] / (ringEnd - ringStart);
            centerY += buildings.py[k] / (ringEnd - ringStart);
          }
          for (let vertex = ringStart; vertex < ringEnd; vertex++) {
            const nextVertex = vertex + 1 < ringEnd ? vertex + 1 : ringStart;
            const dx = buildings.px[nextVertex] - buildings.px[vertex];
            const dy = buildings.py[nextVertex] - buildings.py[vertex];
            const wallLength = vectorLength(dx, dy);
            if (wallLength < 16) {
              continue;
            }
            const count = Math.max(1, (wallLength / 45) | 0);
            let normalX = dy / wallLength;
            let normalY = -dx / wallLength;
            if ((buildings.px[vertex] + dx / 2 - centerX) * normalX + (buildings.py[vertex] + dy / 2 - centerY) * normalY < 0) {
              normalX = -normalX;
              normalY = -normalY;
            }
            for (let k = 0; k < count; k++) {
              if (hash01(part, vertex * 5 + k) < 0.45) {
                continue;
              }
              const t = (k + 0.5) / count;
              const x = buildings.px[vertex] + dx * t + normalX * 7;
              const y = buildings.py[vertex] + dy * t + normalY * 7;
              positions.push(x, -y);
              attributes.push(20, hash01(part, 3) < 0.55 ? 2 : 1, hash01(part, k) * 160, 0);
            }
          }
        }
      }
    }
  }
  return {
    P: new Float32Array(positions),
    A: new Uint8Array(attributes),
    W: waterLamps,
    K: new Float32Array(carPaths),
    B: new Float32Array(carParams),
  };
}

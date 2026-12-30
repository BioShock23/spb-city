import { clamp } from '../../../shared/math/scalar.ts';
import type { ClothContext } from '../cloth.ts';
import type { ClothInstallation, ClothSheet } from './parts.ts';

const STEP = 1 / 60;

const MAX_COLLIDERS = 10;

/** сводит две точки полотна к длине нити; закреплённая точка не двигается */
const satisfyLink = (points: Float32Array, pins: Uint8Array, a: number, b: number, restLength: number) => {
  const ia = a * 3;
  const ib = b * 3;
  const dx = points[ib] - points[ia];
  const dy = points[ib + 1] - points[ia + 1];
  const dz = points[ib + 2] - points[ia + 2];
  const distance = Math.sqrt(dx * dx + dy * dy + dz * dz) + 0.000001;
  const isPinnedA = pins[a] == 1;
  const isPinnedB = pins[b] == 1;
  if (isPinnedA && isPinnedB) {
    return;
  }
  const correction = ((distance - restLength) / distance) * (isPinnedA || isPinnedB ? 1 : 0.5);
  if (!isPinnedA) {
    points[ia] += dx * correction;
    points[ia + 1] += dy * correction;
    points[ia + 2] += dz * correction;
  }
  if (!isPinnedB) {
    points[ib] -= dx * correction;
    points[ib + 1] -= dy * correction;
    points[ib + 2] -= dz * correction;
  }
};

const satisfyLinks = (sheet: ClothSheet, iteration: number) => {
  const { positions, pin: pins, columns, rows } = sheet;
  const diagonal = Math.sqrt(sheet.columnSpacing * sheet.columnSpacing + sheet.rowSpacing * sheet.rowSpacing);
  for (let j = 0; j < rows; j++) {
    for (let i = 0; i < columns; i++) {
      const index = j * columns + i;
      if (i < columns - 1) {
        satisfyLink(positions, pins, index, index + 1, sheet.columnSpacing);
      }
      if (j < rows - 1) {
        satisfyLink(positions, pins, index, index + columns, sheet.rowSpacing);
      }
      if (iteration & 1 && i < columns - 1 && j < rows - 1) {
        satisfyLink(positions, pins, index, index + columns + 1, diagonal);
        satisfyLink(positions, pins, index + 1, index + columns, diagonal);
      }
    }
  }
};

/** физика полотна: ветер, натяжение нитей, игрок и летящие предметы */
export function createSheetSimulation(context: ClothContext) {
  const { getConditions, windSample: wind, player, mode: getMode } = context;
  const sampleWind = context.wind;
  const colliders: number[][] = [];
  for (let i = 0; i < MAX_COLLIDERS; i++) {
    colliders.push([0, 0, 0, 0]);
  }
  let colliderCount = 0;
  const collectColliders = () => {
    colliderCount = 0;
    if (getMode() == 'walk') {
      for (const bodyHeight of [0.35, 0.95, 1.5]) {
        const sphere = colliders[colliderCount++];
        sphere[0] = player.x;
        sphere[1] = player.eyeHeight - 1.72 + bodyHeight;
        sphere[2] = -player.y;
        sphere[3] = 0.36;
      }
    }
    for (const body of context.bods) {
      if (colliderCount < MAX_COLLIDERS && body.on && body.up && body.vx * body.vx + body.vz * body.vz > 1 && body.bodyType.mass < 30) {
        const sphere = colliders[colliderCount++];
        sphere[0] = body.x;
        sphere[1] = body.y;
        sphere[2] = body.z;
        sphere[3] = body.bodyType.boundingRadius * 0.8 + 0.04;
      }
    }
  };
  const pushOutOfColliders = (sheet: ClothSheet, originX: number, originZ: number) => {
    const { positions, pin: pins } = sheet;
    for (let k = 0; k < colliderCount; k++) {
      const collider = colliders[k];
      if (Math.abs(collider[0] - originX) > 4 || Math.abs(collider[2] - originZ) > 4) {
        continue;
      }
      const radius = collider[3];
      for (let p = 0; p < sheet.pointCount; p++) {
        if (pins[p] == 1) {
          continue;
        }
        const i3 = p * 3;
        const dx = positions[i3] - collider[0];
        const dy = positions[i3 + 1] - collider[1];
        const dz = positions[i3 + 2] - collider[2];
        const distanceSq = dx * dx + dy * dy + dz * dz;
        if (distanceSq < radius * radius && distanceSq > 0.000001) {
          const pushOut = radius / Math.sqrt(distanceSq) - 1;
          positions[i3] += dx * pushOut;
          positions[i3 + 1] += dy * pushOut;
          positions[i3 + 2] += dz * pushOut;
        }
      }
    }
  };
  const movePoints = (sheet: ClothSheet, installation: ClothInstallation, time: number) => {
    const { positions, previousPositions: previous, restPositions: rest, pin: pins, columns, rows } = sheet;
    const wetness = getConditions().wet;
    const windX = wind.x;
    const windZ = -wind.y;
    const gust = wind.gust;
    const dragCoefficient = installation.kind == 12 ? 0.1 : 0.17;
    const response = dragCoefficient / (1 + wetness * 0.5);
    for (let j = 0; j < rows; j++) {
      for (let i = 0; i < columns; i++) {
        const index = j * columns + i;
        const i3 = index * 3;
        if (pins[index] == 1) {
          let offsetX = 0;
          let offsetY = 0;
          let offsetZ = 0;
          if (installation.kind == 11) {
            const alongRope =
              ((positions[i3] - installation.mount![0]) * Math.sin(installation.mount![2]) -
                (positions[i3 + 2] + installation.mount![1]) * Math.cos(installation.mount![2])) /
              2.5;
            const sag = Math.max(0, 1 - alongRope * alongRope);
            offsetY = -0.16 * sag;
            const sway = Math.sin(time * 2.3 + alongRope) * 0.03 * (1 + gust * 3) + wind.speed * 0.006;
            offsetX = Math.cos(installation.mount![2]) * sway * sag * 0.6 + windX * 0.008 * sag;
            offsetZ = Math.sin(installation.mount![2]) * sway * sag * 0.6 + windZ * 0.008 * sag;
          } else if (installation.kind == 12) {
            const s = (i / (columns - 1)) * 2 - 1;
            offsetY = -0.12 * (1 - s * s);
          }
          positions[i3] = rest[i3] + offsetX;
          positions[i3 + 1] = rest[i3 + 1] + offsetY;
          positions[i3 + 2] = rest[i3 + 2] + offsetZ;
          previous[i3] = positions[i3];
          previous[i3 + 1] = positions[i3 + 1];
          previous[i3 + 2] = positions[i3 + 2];
          continue;
        }
        const left = i ? i3 - 3 : i3;
        const right = i < columns - 1 ? i3 + 3 : i3;
        const up = j ? i3 - columns * 3 : i3;
        const down = j < rows - 1 ? i3 + columns * 3 : i3;
        const tx = positions[right] - positions[left];
        const ty = positions[right + 1] - positions[left + 1];
        const tz = positions[right + 2] - positions[left + 2];
        const sx = positions[down] - positions[up];
        const sy = positions[down + 1] - positions[up + 1];
        const sz = positions[down + 2] - positions[up + 2];
        let nx = ty * sz - tz * sy;
        let ny = tz * sx - tx * sz;
        let nz = tx * sy - ty * sx;
        const normalLength = Math.sqrt(nx * nx + ny * ny + nz * nz) + 1e-9;
        nx /= normalLength;
        ny /= normalLength;
        nz /= normalLength;
        const velX = (positions[i3] - previous[i3]) / STEP;
        const velY = (positions[i3 + 1] - previous[i3 + 1]) / STEP;
        const velZ = (positions[i3 + 2] - previous[i3 + 2]) / STEP;
        const flutter =
          Math.sin(time * 7.3 + positions[i3] * 2.1 + positions[i3 + 2] * 1.7 + j * 0.5) * 0.33 +
          Math.sin(time * 12.1 - i * 1.1 + positions[i3 + 1] * 3) * 0.2 +
          Math.sin(time * 5.7 - j * 1.5 + i * 1.9) * 0.55;
        const relX = windX * (1 + flutter * 0.5) + windZ * flutter * 0.55 - velX;
        const relY = wind.speed * flutter * 0.35 - velY;
        const relZ = windZ * (1 + flutter * 0.5) - windX * flutter * 0.55 - velZ;
        const normalFlow = relX * nx + relY * ny + relZ * nz;
        const pressure = ((clamp(normalFlow * Math.abs(normalFlow) * 0.62, -260, 260) * response) / 0.1) * 1.15;
        const x = positions[i3];
        const y = positions[i3 + 1];
        const z = positions[i3 + 2];
        const damping = 0.988;
        positions[i3] += (x - previous[i3]) * damping + (pressure * nx + relX * 0.55) * STEP * STEP;
        positions[i3 + 1] += (y - previous[i3 + 1]) * damping + (pressure * ny - 9.8) * STEP * STEP;
        positions[i3 + 2] += (z - previous[i3 + 2]) * damping + (pressure * nz + relZ * 0.55) * STEP * STEP;
        previous[i3] = x;
        previous[i3 + 1] = y;
        previous[i3 + 2] = z;
        if (pins[index] == 2) {
          positions[i3] += (rest[i3] - positions[i3]) * 0.5;
          positions[i3 + 1] += (rest[i3 + 1] - positions[i3 + 1]) * 0.5;
          positions[i3 + 2] += (rest[i3 + 2] - positions[i3 + 2]) * 0.5;
        }
      }
    }
  };
  const simulateSheet = (sheet: ClothSheet, installation: ClothInstallation, time: number) => {
    const originX = sheet.positions[0];
    const originZ = sheet.positions[2];
    sampleWind(originX, -originZ, time);
    movePoints(sheet, installation, time);
    for (let iteration = 0; iteration < 5; iteration++) {
      satisfyLinks(sheet, iteration);
      pushOutOfColliders(sheet, originX, originZ);
    }
  };
  return { collectColliders, simulateSheet };
}

import { tileGeometryState } from './tile-geometry.ts';
import type { PackedTileMesh } from './tile-geometry.ts';

/** растр клеток, занятых препятствиями на уровне пешехода */
export const collectObstacleCells = (mesh: PackedTileMesh, transfers: ArrayBuffer[]) => {
  const positions = mesh.positions;
  const indices = mesh.indices;
  const found: number[] = [];
  tileGeometryState.obstacleCells ||= new Uint8Array(1690000);
  for (let i = 0; i < indices.length; i += 3) {
    const a = indices[i] * 4;
    const b = indices[i + 1] * 4;
    const c = indices[i + 2] * 4;
    const ay = positions[a + 1];
    const by = positions[b + 1];
    const cy = positions[c + 1];
    if ((ay > 165 && by > 165 && cy > 165) || (ay < 50 && by < 50 && cy < 50) || positions[a + 3] == 30) {
      continue;
    }
    const ax = positions[a];
    const az = positions[a + 2];
    const abx = positions[b] - ax;
    const aby = by - ay;
    const abz = positions[b + 2] - az;
    const acx = positions[c] - ax;
    const acy = cy - ay;
    const acz = positions[c + 2] - az;
    const steps = Math.min(
      40,
      Math.ceil(
        Math.max(
          Math.abs(abx),
          Math.abs(aby),
          Math.abs(abz),
          Math.abs(acx),
          Math.abs(acy),
          Math.abs(acz),
          Math.abs(abx - acx),
          Math.abs(aby - acy),
          Math.abs(abz - acz),
        ) / 18,
      ) || 1,
    );
    const layer = positions[a + 3] == 29 ? 1 : 0;
    for (let i = 0; i <= steps; i++) {
      for (let j = 0; j <= steps - i; j++) {
        const y = ay + (aby * i + acy * j) / steps;
        if (y < 50 || y > 165) {
          continue;
        }
        const column = ((ax + (abx * i + acx * j) / steps + 26000) / 20) | 0;
        const row = ((az + (abz * i + acz * j) / steps + 26000) / 20) | 0;
        if (column < 0 || row < 0 || column > 2599 || row > 2599) {
          continue;
        }
        const cell = (row * 2600 + column) * 2 + layer;
        const bit = 1 << (cell & 7);
        if (!(tileGeometryState.obstacleCells[cell >> 3] & bit)) {
          tileGeometryState.obstacleCells[cell >> 3] |= bit;
          found.push(cell);
        }
      }
    }
  }
  for (const cell of found) {
    tileGeometryState.obstacleCells[cell >> 3] = 0;
  }
  const sorted = Uint32Array.from(found).sort();
  transfers.push(sorted.buffer);
  return sorted;
};

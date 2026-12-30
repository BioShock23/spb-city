import { vectorLength } from '../../../../shared/math/vector-length.ts';
import type { RigidBody } from '../../../math/rigid-body/rigid-body.ts';
import type { WallSegment } from '../../../player/collision.ts';
import type { WorldContext } from '../../../player/on-foot.ts';

const WALL_CELL = 8;

const MAX_BODY_WALLS = 14;

/** Клетка 8 на 8 метров: отрезки стен в ней. */
type WallGrid = Map<number, WallSegment[]>;

/** стены плиток, разложенные по клеткам: сетка строится понемногу, не дольше 1,5 мс за кадр */
export function createWallGrids({ segs: getWallSegments, segsUp: requestSegments, tileOf, player }: WorldContext) {
  const wallGrids = new Map<number, WallGrid>();
  const buildWallGrid = function* (tileKey: number): Generator<void, void> {
    const segments = getWallSegments(tileKey);
    const grid: WallGrid = new Map();
    for (let i = 0; i < segments.length; i++) {
      if (!(i & 63)) {
        yield;
      }
      const segment = segments[i];
      const steps = Math.ceil(vectorLength(segment[2] - segment[0], segment[3] - segment[1]) / 6) || 1;
      let lastCell: number | undefined;
      for (let k = 0; k <= steps; k++) {
        const cellKey =
          Math.floor((segment[0] + ((segment[2] - segment[0]) * k) / steps) / WALL_CELL) * 8191 +
          Math.floor((segment[1] + ((segment[3] - segment[1]) * k) / steps) / WALL_CELL);
        if (cellKey === lastCell) {
          continue;
        }
        lastCell = cellKey;
        const bucket = grid.get(cellKey);
        if (bucket) {
          bucket.push(segment);
        } else {
          grid.set(cellKey, [segment]);
        }
      }
    }
    if (wallGrids.size > 14) {
      wallGrids.delete(wallGrids.keys().next().value!);
    }
    wallGrids.set(tileKey, grid);
  };
  let gridJob: Generator<void, void> | null = null;
  let wantedTile = -1;
  const requestWallGrid = (tileKey: number) => {
    if (requestSegments(tileKey, 1)) {
      if (gridJob) {
        wantedTile = tileKey;
      } else {
        gridJob = buildWallGrid(tileKey);
      }
    }
  };
  const pumpWallGrids = () => {
    const startTime = performance.now();
    if (!gridJob && wantedTile >= 0) {
      if (!wallGrids.has(wantedTile)) {
        gridJob = buildWallGrid(wantedTile);
      }
      wantedTile = -1;
    }
    if (gridJob) {
      for (; performance.now() - startTime < 1.5;) {
        if (gridJob.next().done) {
          gridJob = null;
          break;
        }
      }
      return;
    }
    for (let i = 0; i < 9; i++) {
      const radius = i ? 85 : 0;
      const angle = (i * Math.PI) / 4;
      const tileKey = tileOf(player.x + Math.sin(angle) * radius, player.y + Math.cos(angle) * radius);
      if (!wallGrids.has(tileKey)) {
        if (requestSegments(tileKey, 1)) {
          gridJob = buildWallGrid(tileKey);
        }
        return;
      }
    }
  };
  const addWall = (body: RigidBody, count: number, segment: WallSegment) => {
    const walls = body.w;
    for (let i = 0; i < count; i++) {
      if (walls[i * 4] == segment[0] && walls[i * 4 + 1] == -segment[1] && walls[i * 4 + 2] == segment[2]) {
        return count;
      }
    }
    walls[count * 4] = segment[0];
    walls[count * 4 + 1] = -segment[1];
    walls[count * 4 + 2] = segment[2];
    walls[count * 4 + 3] = -segment[3];
    return count + 1;
  };
  const addGridWalls = (body: RigidBody, grid: WallGrid, count: number) => {
    const x = body.x;
    const y = -body.z;
    const reach = body.bodyType.boundingRadius + 0.7;
    const cellX = Math.floor(x / WALL_CELL);
    const cellY = Math.floor(y / WALL_CELL);
    for (let j = -1; j < 2; j++) {
      for (let i = -1; i < 2; i++) {
        const bucket = grid.get((cellX + i) * 8191 + cellY + j);
        if (bucket) {
          for (const segment of bucket) {
            if (count >= MAX_BODY_WALLS) {
              break;
            }
            if (
              Math.min(segment[0], segment[2]) > x + reach ||
              Math.max(segment[0], segment[2]) < x - reach ||
              Math.min(segment[1], segment[3]) > y + reach ||
              Math.max(segment[1], segment[3]) < y - reach
            ) {
              continue;
            }
            count = addWall(body, count, segment);
          }
        }
      }
    }
    return count;
  };
  /** false, если стены своей плитки ещё не готовы: тело останется без стен и спросит снова на следующем шаге */
  const collectWalls = (body: RigidBody) => {
    const x = body.x;
    const y = -body.z;
    const ownTile = tileOf(x, y);
    const ownGrid = wallGrids.get(ownTile);
    if (!ownGrid) {
      requestWallGrid(ownTile);
      body.wallCount = 0;
      body.surveyedX = 1000000000;
      return false;
    }
    let count = addGridWalls(body, ownGrid, 0);
    for (let k = 1; k < 5; k++) {
      const tileKey = tileOf(x + (k == 1 ? 60 : k == 2 ? -60 : 0), y + (k == 3 ? 60 : k == 4 ? -60 : 0));
      const grid = tileKey == ownTile ? null : wallGrids.get(tileKey);
      if (grid) {
        count = addGridWalls(body, grid, count);
      }
    }
    body.wallCount = count;
    return true;
  };
  return { collectWalls, pumpWallGrids };
}

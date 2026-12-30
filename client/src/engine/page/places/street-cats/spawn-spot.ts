import { vectorLength } from '../../../shared/math/vector-length.ts';
import { hash01, tileIndexAt } from '../../../shared/city/grid.ts';
import { clamp } from '../../../shared/math/scalar.ts';
import { CAT_CELL_SIZE } from './constants.ts';
import { rayDistance } from './surroundings.ts';
import type { WorldContext } from '../../player/on-foot.ts';
import type { DetailTile } from '../../tiles/tile-assembly/kit.ts';
import type { Surroundings } from './surroundings.ts';
import type { WallSegment } from '../../player/collision.ts';
import type { Vec2 } from '../../../shared/math/vec3.ts';

/** чем занят кот на своём месте */
export type CatKind = 'sit' | 'loaf' | 'curl' | 'wash' | 'walk' | 'hunt';

/** место кота в клетке города */
export interface CatSpot {
  x: number;
  y: number;
  z: number;
  yaw: number;
  kind: CatKind;
  /** номер окраса */
  coat: number;
  /** случайное число от 0 до 1, свой характер */
  seed: number;
  scale: number;
  /** куда гуляет или где сидят воробьи */
  to?: number[];
  playerDistance?: number;
}

type Cell = ReturnType<typeof createCell>;

/** строит место кота, когда выбор пал на него */
type Perch = () => CatSpot;

type VisitInstance = (x: number, y: number, height: number, angle: number, index: number) => void;

interface SpotFinderOptions {
  details: WorldContext['detailTiles'];
  isInBuilding: WorldContext['isInsideBuilding'];
  surroundings: Surroundings;
}

const offsetPoint = (x: number, y: number, angle: number, sideways: number, forward: number) => [
  x + sideways * Math.cos(angle) + forward * Math.sin(angle),
  y - (-sideways * Math.sin(angle) + forward * Math.cos(angle)),
];

/** клетка города: её границы, случайные числа и вещи на ней */
const createCell = (cellX: number, cellY: number, detail: DetailTile) => {
  const random = (salt: number) => hash01(cellX * 73 + salt * 19, cellY * 131 - salt * 7);
  const minX = cellX * CAT_CELL_SIZE;
  const minY = cellY * CAT_CELL_SIZE;
  const isInCell = (x: number, y: number) => x >= minX && x < minX + CAT_CELL_SIZE && y >= minY && y < minY + CAT_CELL_SIZE;
  const makeSpot = (x: number, y: number, z: number, yaw: number, kind: CatKind): CatSpot => ({
    x,
    y,
    z,
    yaw,
    kind,
    coat: [0, 0, 1, 1, 2, 2, 2, 3, 4, 5, 5][(random(9) * 11) | 0],
    seed: random(8),
    scale: 1.05 + 0.25 * random(7),
  });
  const instances = detail.inst || {};
  const forEachInstance = (type: string, visit: VisitInstance) => {
    const list = instances[type];
    if (list) {
      for (let i = 0; i < list.length; i += 8) {
        const x = detail.originX + list[i];
        const y = detail.originY - list[i + 2];
        if (isInCell(x, y)) {
          visit(x, y, list[i + 1], list[i + 3], i);
        }
      }
    }
  };
  return { cellX, cellY, minX, minY, detail, random, isInCell, makeSpot, forEachInstance };
};

const addBenches = (perches: Perch[], { cellX, cellY, random, makeSpot, forEachInstance }: Cell) => {
  forEachInstance('bench', (x: number, y: number, height: number, angle: number, i: number) => {
    if (hash01(i, cellX + cellY) < 0.3) {
      perches.push(() => {
        const point = offsetPoint(x, y, angle, (random(5) - 0.5) * 1.1, -0.02);
        return makeSpot(
          point[0],
          point[1],
          height + 0.455,
          angle + (random(6) - 0.5) * 1.2,
          random(4) < 0.5 ? 'loaf' : random(4) < 0.8 ? 'curl' : 'sit',
        );
      });
    }
  });
};

/** козырёк подъезда, лавка рядом или крыльцо */
const addPorches = (perches: Perch[], { cellX, cellY, random, makeSpot, forEachInstance }: Cell) => {
  forEachInstance('porch', (x: number, y: number, height: number, angle: number, i: number) => {
    const choice = hash01(i * 3, cellX - cellY);
    if (choice < 0.34) {
      perches.push(() => {
        const point =
          choice < 0.12
            ? offsetPoint(x, y, angle, (random(5) - 0.5) * 1.6, 1.1)
            : choice < 0.24
              ? offsetPoint(x, y, angle, -2.3 + (random(5) - 0.5), 1.6)
              : offsetPoint(x, y, angle, 0.55 + random(5) * 0.4, 1.45);
        return makeSpot(
          point[0],
          point[1],
          height + (choice < 0.12 ? 2.78 : choice < 0.24 ? 0.42 : 0.18),
          angle + (random(6) - 0.5) * 0.9,
          choice < 0.12 ? (random(4) < 0.5 ? 'loaf' : 'sit') : random(4) < 0.4 ? 'curl' : random(4) < 0.7 ? 'wash' : 'sit',
        );
      });
    }
  });
};

/** крыша первой подходящей припаркованной машины */
const addParkedCar = (perches: Perch[], { detail, random, isInCell, makeSpot }: Cell) => {
  if (detail.park && random(3) < 0.5) {
    for (let i = 0; i < detail.park.length; i += 4) {
      const x = detail.originX + detail.park[i];
      const y = detail.originY - detail.park[i + 1];
      if (!isInCell(x, y) || hash01(i, 7) > 0.18) {
        continue;
      }
      const carCode = detail.park[i + 3];
      const carAngle = detail.park[i + 2];
      const carVariant = ((carCode % 1) * 37.3) % 1;
      if (carVariant > 0.93) {
        continue;
      }
      const carTop = carVariant < 0.4 ? [0.86, 1.2] : carVariant < 0.72 ? [1.045, 1.25] : [0.86, 1.05];
      perches.push(() => {
        const point = offsetPoint(x, y, carAngle, (random(5) - 0.5) * 0.6, carTop[1]);
        return makeSpot(
          point[0],
          point[1],
          (carCode >= 1 ? 0.17 : 0.03) + carTop[0],
          carAngle + (random(6) - 0.5) * 2.4,
          random(4) < 0.6 ? 'loaf' : 'curl',
        );
      });
      break;
    }
  }
};

const findNearestWall = (walls: WallSegment[], x: number, y: number) => {
  let bestDistance = 16;
  let bestWall: number[] | null = null;
  for (const wall of walls) {
    const wallX = wall[2] - wall[0];
    const wallY = wall[3] - wall[1];
    const lengthSq = wallX * wallX + wallY * wallY;
    const t = clamp(((x - wall[0]) * wallX + (y - wall[1]) * wallY) / (lengthSq + 1e-9), 0, 1);
    const nearX = wall[0] + wallX * t;
    const nearY = wall[1] + wallY * t;
    const distance = vectorLength(x - nearX, y - nearY);
    if (distance < bestDistance && lengthSq > 9) {
      bestDistance = distance;
      bestWall = [nearX, nearY, wallX / Math.sqrt(lengthSq), wallY / Math.sqrt(lengthSq)];
    }
  }
  return { bestWall, bestDistance };
};

/** сколько из двенадцати направлений упирается в стену: много значит двор */
const countWallsAround = (walls: WallSegment[], x: number, y: number) => {
  let hits = 0;
  for (let i = 0; i < 12; i++) {
    if (rayDistance(walls, x, y, i * 0.5236, 56) < 55) {
      hits++;
    }
  }
  return hits;
};

/** решает, где в клетке живёт кот и чем занят, 0: кота здесь нет */
export function createSpotFinder({ details, isInBuilding, surroundings }: SpotFinderOptions) {
  const { wallsAround, roadClearance, isFreeSpot, isPathClear } = surroundings;
  const sendWalking = (spot: CatSpot, bestWall: number[], random: Cell['random']) => {
    const walkHalf = 4 + random(60) * 6;
    const ahead = [spot.x + bestWall[2] * walkHalf, spot.y + bestWall[3] * walkHalf];
    const behind = [spot.x - bestWall[2] * walkHalf, spot.y - bestWall[3] * walkHalf];
    const destination = isPathClear(spot.x, spot.y, ...(ahead as Vec2)) ? ahead : isPathClear(spot.x, spot.y, ...(behind as Vec2)) ? behind : 0;
    if (destination) {
      spot.to = destination;
    } else {
      spot.kind = 'sit';
    }
  };
  const sendHunting = (spot: CatSpot, normalX: number, normalY: number, outward: number) => {
    const preyX = spot.x + normalX * 4.6;
    const preyY = spot.y + normalY * 4.6;
    if (isPathClear(spot.x, spot.y, preyX, preyY) && roadClearance(preyX, preyY) > 1.5) {
      spot.to = [preyX, preyY];
      spot.yaw = outward;
    } else {
      spot.kind = 'sit';
    }
  };
  const findPerch = (cell: Cell) => {
    const { random } = cell;
    const perches: Perch[] = [];
    addBenches(perches, cell);
    addPorches(perches, cell);
    addParkedCar(perches, cell);
    if (perches.length && random(2) < 0.75) {
      return perches[(random(1) * perches.length) | 0]();
    }
    return null;
  };
  const findByWall = ({ minX, minY, random, makeSpot }: Cell, walls: WallSegment[]) => {
    for (let attempt = 0; attempt < 4; attempt++) {
      const x = minX + random(20 + attempt) * CAT_CELL_SIZE;
      const y = minY + random(30 + attempt) * CAT_CELL_SIZE;
      if (isInBuilding(x, y)) {
        continue;
      }
      const { bestWall, bestDistance } = findNearestWall(walls, x, y);
      if (!bestWall) {
        continue;
      }
      const normalX = (x - bestWall[0]) / bestDistance;
      const normalY = (y - bestWall[1]) / bestDistance;
      const catX = bestWall[0] + normalX * 0.55;
      const catY = bestWall[1] + normalY * 0.55;
      if (bestDistance < 0.8 || !isFreeSpot(catX, catY)) {
        continue;
      }
      const roadGap = roadClearance(catX, catY);
      const wallHits = countWallsAround(walls, bestWall[0] + normalX * 3, bestWall[1] + normalY * 3);
      const isCourtyard = wallHits >= (roadGap < 30 ? 7 : 5) && roadGap > 5;
      if (random(40 + attempt) > (isCourtyard ? 0.85 : roadGap > 4 ? 0.2 : 0.06)) {
        continue;
      }
      const outward = Math.atan2(normalX, -normalY);
      const moodRoll = random(50 + attempt);
      const spot = makeSpot(
        catX,
        catY,
        0.15,
        outward + (random(6) - 0.5) * 1.3,
        moodRoll < 0.27 ? 'sit' : moodRoll < 0.42 ? 'curl' : moodRoll < 0.55 ? 'wash' : moodRoll < 0.8 ? 'walk' : 'hunt',
      );
      if (spot.kind == 'walk') {
        sendWalking(spot, bestWall, random);
      }
      if (spot.kind == 'hunt') {
        sendHunting(spot, normalX, normalY, outward);
      }
      return spot;
    }
    return 0;
  };
  return function spawnSpot(cellX: number, cellY: number) {
    const centerX = cellX * CAT_CELL_SIZE + CAT_CELL_SIZE / 2;
    const centerY = cellY * CAT_CELL_SIZE + CAT_CELL_SIZE / 2;
    const walls = wallsAround(centerX, centerY, 58);
    const cell = createCell(cellX, cellY, details.get(tileIndexAt(centerX, centerY))!);
    return findPerch(cell) || findByWall(cell, walls);
  };
}

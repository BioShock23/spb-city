import { vectorLength } from '../../../shared/math/vector-length.ts';
import { hash01 } from '../../../shared/city/grid.ts';
import { workerCityState } from '../../tiles/worker-city.ts';
import { buildingSeed } from '../../geometry/buildings/kit.ts';
import { facadeKindOf } from '../../geometry/buildings/add-building-roof.ts';
import { facadeGrid } from '../../geometry/facades.ts';
import { STREET_ABBREVIATIONS } from '../street-signs.ts';
import { ROW_HEIGHT, addWallBoard, claimAtlasSlot } from './sign-atlas.ts';
import type { AtlasSlot } from './sign-atlas.ts';
import type { FacadeGrid } from '../../geometry/facades.ts';
import type { SignWall, WallBlockTest } from './walls.ts';
import type { TileSigns } from '../shop-signs.ts';

const PLATE_HEIGHT = 0.27;

/** стены домов с адресом, по домам */
const groupAddressWalls = (walls: SignWall[]) => {
  const { buildings } = workerCityState.workerCity;
  const addressWalls = new Map<number, SignWall[]>();
  for (const wall of walls) {
    if (buildings.houseNumberIndex[wall.b] < 0 || !buildings.street[wall.b] || wall.wallLength < 4) {
      continue;
    }
    const list = addressWalls.get(wall.b);
    if (list) {
      list.push(wall);
    } else {
      addressWalls.set(wall.b, [wall]);
    }
  }
  return addressWalls;
};

/** стена дома, которая смотрит на улицу из его адреса */
const findAddressWall = (tile: number, streetIndex: number, candidates: SignWall[]) => {
  let bestDistance = 34;
  let bestWall = null;
  for (const road of workerCityState.roadsByTileWorkerCity.get(tile) || []) {
    if (road.nameIndex !== streetIndex) {
      continue;
    }
    const path = road.points;
    for (let i = 0; i < path.length - 2; i += 2) {
      const dx = path[i + 2] - path[i];
      const dy = path[i + 3] - path[i + 1];
      const lengthSq = dx * dx + dy * dy || 1;
      for (const wall of candidates) {
        const midX = wall.startX + (wall.dx * wall.wallLength) / 2;
        const midY = wall.startY + (wall.dy * wall.wallLength) / 2;
        let t = ((midX - path[i]) * dx + (midY - path[i + 1]) * dy) / lengthSq;
        t = t < 0 ? 0 : t > 1 ? 1 : t;
        const ex = path[i] + dx * t - midX;
        const ey = path[i + 1] + dy * t - midY;
        const distance = vectorLength(ex, ey);
        if (distance < bestDistance && (ex * wall.dy - ey * wall.dx) / (distance || 1) > 0.6) {
          bestDistance = distance;
          bestWall = wall;
        }
      }
    }
  }
  return bestWall;
};

/** сокращённая улица и номер дома без литеры */
const addressText = (buildingIndex: number, streetIndex: number) => {
  const { buildings } = workerCityState.workerCity;
  let streetText = workerCityState.workerCity.names[streetIndex - 1] || '';
  for (const [fullWord, shortWord] of STREET_ABBREVIATIONS) {
    streetText = streetText.replace(fullWord, shortWord);
  }
  const houseNumber = workerCityState.workerCity.nums[buildings.houseNumberIndex[buildingIndex]].replace(/\s*лит.*$/i, '');
  return { streetText, houseNumber };
};

interface PlateText {
  streetText: string;
  houseNumber: string;
  streetWidth: number;
  platePixels: number;
}

/** рисует табличку в атласе */
const drawPlate = (context: OffscreenCanvasRenderingContext2D, { streetText, houseNumber, streetWidth, platePixels }: PlateText, { left, top }: AtlasSlot) => {
  context.fillStyle = '#f4f5f3';
  context.fillRect(left, top + 1, platePixels, ROW_HEIGHT - 2);
  context.fillStyle = '#1d3f7a';
  context.fillRect(left + 2, top + 3, platePixels - 4, ROW_HEIGHT - 6);
  context.fillStyle = '#f4f5f3';
  context.font = '600 19px Arial';
  context.fillText(streetText, left + 10, top + ROW_HEIGHT / 2 + 1, streetWidth);
  context.font = '700 32px Arial';
  context.fillText(houseNumber, left + streetWidth + 22, top + ROW_HEIGHT / 2 + 2);
};

/** место для таблички между окнами, -1 если занято */
const findPlateCenter = (wall: SignWall, grid: FacadeGrid, plateWidth: number, isBlocked: WallBlockTest) => {
  const bayWidth = grid.bayWidth || 3;
  for (const candidate of [bayWidth, wall.wallLength - bayWidth, 2 * bayWidth, wall.wallLength - 2 * bayWidth, plateWidth / 2 + 0.2]) {
    if (
      candidate - plateWidth / 2 > 0.1 &&
      candidate + plateWidth / 2 < wall.wallLength - 0.1 &&
      !wall.occupiedSpans.some(([from, to]) => candidate - plateWidth / 2 < to && candidate + plateWidth / 2 > from) &&
      !isBlocked(wall, candidate, plateWidth)
    ) {
      return candidate;
    }
  }
  return -1;
};

/** таблички с улицей и номером дома */
export const placeAddressPlates = (signs: TileSigns) => {
  const { tile, walls, isBlocked, context, atlas } = signs;
  const { buildings } = workerCityState.workerCity;
  for (const [buildingIndex, candidates] of groupAddressWalls(walls)) {
    const streetIndex = buildings.street[buildingIndex];
    const bestWall = findAddressWall(tile, streetIndex, candidates);
    if (!bestWall) {
      continue;
    }
    const { streetText, houseNumber } = addressText(buildingIndex, streetIndex);
    if (!houseNumber || houseNumber.length > 9) {
      continue;
    }
    context.font = '700 32px Arial';
    const numberWidth = context.measureText(houseNumber).width;
    context.font = '600 19px Arial';
    const streetWidth = Math.min(210, context.measureText(streetText).width);
    const platePixels = Math.ceil(streetWidth + numberWidth + 36);
    const plateWidth = (platePixels / ROW_HEIGHT) * PLATE_HEIGHT;
    if (plateWidth > bestWall.wallLength - 0.6) {
      continue;
    }
    const grid = facadeGrid(
      bestWall.wallLength,
      bestWall.height,
      bestWall.style,
      hash01(buildingSeed(buildingIndex), 1),
      facadeKindOf(buildingIndex),
    );
    const plateCenter = findPlateCenter(bestWall, grid, plateWidth, isBlocked);
    if (plateCenter < 0) {
      continue;
    }
    bestWall.occupiedSpans.push([plateCenter - plateWidth / 2, plateCenter + plateWidth / 2]);
    const slot = claimAtlasSlot(atlas, platePixels, platePixels + 2);
    if (!slot) {
      break;
    }
    drawPlate(context, { streetText, houseNumber, streetWidth, platePixels }, slot);
    const baseY =
      bestWall.style < 2 || bestWall.style == 6 ? grid.firstFloorY + grid.floorHeight - 0.41 : Math.min(bestWall.height - 0.7, 3.12);
    addWallBoard(signs, bestWall, plateCenter, plateWidth, baseY, PLATE_HEIGHT, 0.17, slot);
  }
};

import { hash01 } from '../../../shared/city/grid.ts';
import { workerCityState } from '../../tiles/worker-city.ts';
import { facadeKindOf } from '../../geometry/buildings/add-building-roof.ts';
import { addShopLight } from '../shop-lights.ts';
import { ROW_HEIGHT, addWallBoard, claimAtlasSlot } from './sign-atlas.ts';
import type { AtlasSlot } from './sign-atlas.ts';
import type { TileSigns } from '../shop-signs.ts';

const SHOP_KINDS = [
  ['ПРОДУКТЫ', '#1f7a35'],
  ['Вино и пиво', '#b3141f'],
  ['АПТЕКА', '#0f7a4a'],
  ['Пункт выдачи', '#7a1f8c'],
  ['ЦВЕТЫ', '#a3275e'],
  ['ШАВЕРМА', '#c25a10'],
  ['Разливное', '#6b3d14'],
  ['Салон красоты', '#2a2530'],
  ['ПЕКАРНЯ', '#8a5a22'],
  ['Суши и роллы', '#17191d'],
  ['Кофе с собой', '#23392f'],
  ['ПРОДУКТЫ 24 ЧАСА', '#b3141f'],
  ['Стоматология', '#1c5fa8'],
  ['Детский клуб', '#c98a12'],
  ['Зоотовары', '#2c6fa3'],
  ['Барбершоп', '#17191d'],
  ['Хозтовары', '#c25a10'],
  ['Оптика', '#1c2f55'],
  ['Ремонт телефонов', '#2b2b2f'],
  ['Пункт выдачи', '#1d4fb0'],
  ['Агентство недвижимости', '#5a1a24'],
];

/** место доски в атласе: одинаковые надписи рисуются один раз */
const shopBoardSlot = ({ context, atlas }: TileSigns, boardCache: Map<string, AtlasSlot>, label: string, color: string, roll: number) => {
  const cached = boardCache.get(label + color);
  if (cached) {
    return cached;
  }
  context.font = (roll * 77) % 1 < 0.5 ? '800 25px Verdana' : '700 28px Arial';
  const slotWidth = Math.ceil(context.measureText(label).width) + 44;
  const slot = claimAtlasSlot(atlas, slotWidth, slotWidth + 2);
  if (!slot) {
    return null;
  }
  boardCache.set(label + color, slot);
  context.fillStyle = color;
  context.fillRect(slot.left, slot.top + 1, slotWidth, ROW_HEIGHT - 2);
  context.fillStyle = '#fbf8f0';
  context.fillText(label, slot.left + 22, slot.top + ROW_HEIGHT / 2 + 1);
  return slot;
};

/** придуманные магазины на первых этажах панельных домов */
export const placePanelHouseShops = (signs: TileSigns) => {
  const { walls, isBlocked, lights } = signs;
  const { buildings } = workerCityState.workerCity;
  const boardCache = new Map<string, AtlasSlot>();
  let placed = 0;
  for (const wall of walls) {
    if (placed > 110) {
      break;
    }
    if (!(wall.style != 3 || wall.wallLength < 8 || facadeKindOf(wall.b) != 7 || buildings.baseHeightQuarters[wall.b] > 8)) {
      for (let along = 5; along < wall.wallLength - 3.5 && placed < 111; along += 8.1) {
        const roll = hash01(Math.round(wall.startX + wall.dx * along), Math.round(wall.startY + wall.dy * along));
        if (roll > 0.62) {
          continue;
        }
        const [label, color] = SHOP_KINDS[((roll / 0.62) * SHOP_KINDS.length) | 0];
        const slot = shopBoardSlot(signs, boardCache, label, color, roll);
        if (!slot) {
          break;
        }
        const boardHeight = 0.66;
        const boardWidth = (slot.width / ROW_HEIGHT) * boardHeight;
        if (
          along - boardWidth / 2 < 0.3 ||
          along + boardWidth / 2 > wall.wallLength - 0.3 ||
          wall.occupiedSpans.some(([from, to]) => along - boardWidth / 2 < to && along + boardWidth / 2 > from) ||
          isBlocked(wall, along, boardWidth)
        ) {
          continue;
        }
        wall.occupiedSpans.push([along - boardWidth / 2 - 0.2, along + boardWidth / 2 + 0.2]);
        placed++;
        {
          const doorAlong = along + boardWidth / 2 + 0.55;
          addShopLight(
            lights,
            wall,
            along,
            boardWidth,
            2.66,
            label,
            roll,
            doorAlong < wall.wallLength - 0.4 && !isBlocked(wall, doorAlong, 0.3) ? doorAlong : 0,
          );
        }
        addWallBoard(signs, wall, along, boardWidth, 2.66, boardHeight, 0.16, slot);
      }
    }
  }
};

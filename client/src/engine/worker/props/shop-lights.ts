import { vectorLength } from '../../shared/math/vector-length.ts';
import { TILE_SIZE, hash01 } from '../../shared/city/grid.ts';
import { workerCityState } from '../tiles/worker-city.ts';
import { buildingRings } from '../tiles/tile-geometry.ts';
import { facadeKindOf } from '../geometry/buildings/add-building-roof.ts';
import { isInsideNeighbour } from '../geometry/facades.ts';
import { placeStreetLamps } from './street-lamps.ts';

const BAR_STREETS = [
  [1691, -691, 1481, -1418],
  [804, -471, 630, -747],
  [1309, -583, 1240, -860],
];

/** стена: начало и единичное направление */
export interface LitWall {
  startX: number;
  startY: number;
  dx: number;
  dy: number;
}

/** свет витрины с цветом вывески бара или аптеки */
export const addShopLight = (lights: number[], wall: LitWall, along: number, depth: number, height: number, signText: string, roll: number, width: number) => {
  const x = wall.startX + wall.dx * along;
  const y = wall.startY + wall.dy * along;
  const isBarStreet = BAR_STREETS.some(([ax, ay, bx, by]) => {
    const dx = bx - ax;
    const dy = by - ay;
    const t = Math.max(0, Math.min(1, ((x - ax) * dx + (y - ay) * dy) / (dx * dx + dy * dy)));
    return vectorLength(ax + dx * t - x, ay + dy * t - y) < 26;
  });
  let signKind = /аптек|apteka|ригла|живика|озерки/i.test(signText)
    ? 1
    : /(^|[^а-яa-z])(бар|паб|bar|pub|пиво|beer|рюмоч|клуб|club|вино|wine|кальян)/i.test(signText) ||
        (isBarStreet && roll < 0.62 && !/опти|optic|салон|банк|школ|студи|клиник|магаз|цвет|стомат|отел|hotel|хостел|нотар/i.test(signText))
      ? 2 + (((roll * 997) | 0) % 5) + ((((roll * 371) % 1) * 5) | 0) * 5
      : 0;
  if (signKind && !width) {
    signKind = 0;
  }
  lights.push(x, y, wall.dy, -wall.dx, height, signKind ? width - along : depth, signKind);
};

/** редкие световые пятна на стенах домов плитки */
export function addWindowLights(tile: number, lights: number[], originX: number, originY: number) {
  const buildings = workerCityState.workerCity.buildings;
  const first = buildings.firstInTile[tile];
  if (!(first >= 0)) {
    return;
  }
  const taken: number[] = [];
  const lamps = placeStreetLamps(tile);
  for (let i = 0; i < lamps.length; i += 5) {
    taken.push(originX + lamps[i], originY - lamps[i + 2], 24);
  }
  for (let i = 0; i < lights.length; i += 7) {
    taken.push(lights[i], lights[i + 1], 11);
  }
  let added = 0;
  for (let buildingIndex = first; buildingIndex < first + buildings.countInTile[tile] && added < 70; buildingIndex++) {
    const style = buildings.style[buildingIndex];
    const height = (buildings.heightQuarters[buildingIndex] - buildings.baseHeightQuarters[buildingIndex]) / 4;
    if (
      !(style < 2 || style == 3 || style == 4 || style == 5 || style == 6 || style == 7) ||
      buildings.baseHeightQuarters[buildingIndex] > 4 ||
      height < 5
    ) {
      continue;
    }
    const kind = facadeKindOf(buildingIndex) == 7 ? -3 : -2;
    const outline = buildingRings(buildingIndex)[0];
    const pointCount = outline.length;
    for (let i = 0; i < pointCount && added < 70; i += 2) {
      const next = (i + 2) % pointCount;
      const dx = outline[next] - outline[i];
      const dy = outline[next + 1] - outline[i + 1];
      const edgeLength = vectorLength(dx, dy);
      if (edgeLength < 9) {
        continue;
      }
      const count = Math.max(1, (edgeLength / 30) | 0);
      for (let k = 0; k < count; k++) {
        const t = (k + 0.3 + 0.4 * hash01(buildingIndex, i * 3 + k)) / count;
        const nx = dy / edgeLength;
        const ny = -dx / edgeLength;
        const x = outline[i] + dx * t;
        const y = outline[i + 1] + dy * t;
        if (x < originX || x >= originX + TILE_SIZE || y < originY || y >= originY + TILE_SIZE) {
          continue;
        }
        let isFree = true;
        for (let j = 0; j < taken.length && isFree; j += 3) {
          isFree =
            Math.abs(taken[j] - x) > taken[j + 2] ||
            Math.abs(taken[j + 1] - y) > taken[j + 2] ||
            vectorLength(taken[j] - x, taken[j + 1] - y) > taken[j + 2];
        }
        if (!(!isFree || isInsideNeighbour(tile, buildingIndex, x + nx * 1.5, y + ny * 1.5, 0, 5))) {
          taken.push(x, y, 19);
          lights.push(x, y, nx, ny, height > 9 ? 3.7 : 3.1, 0, kind);
          added++;
        }
      }
    }
  }
}

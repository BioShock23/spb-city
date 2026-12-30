import { elevatedRoadsByTile } from '../../src/engine/page/city/ground-height.ts';
import { BATTLE } from '../../src/weapon/crates/grid.ts';
import { CELL, CLOSED, createGround, SPARE, TALL, WET } from './ground.ts';
import type { Game } from '../../src/engine/page/boot/startup/game-object.ts';
import type { Circle } from '../../src/net/protocol.ts';
import type { ObstacleTile } from './obstacles.ts';

/** Камень для пуль и машин хранится мельче, чем клетки: столько точек на сторону клетки. */
const FINE = 3;
const CRATE_CELL = 50;
const CRATE_SPARE = 30;
/** Улицы, по которым можно ехать на машине. */
const STREETS = { widest: 3, narrowest: 4, around: 90 };
/** Насколько полотно моста шире самой дороги. */
const EDGES = { own: 0.5, overWater: 2.1, usual: 0.9 };

const createWriter = () => {
  const bytes: number[] = [];
  const view = new DataView(new ArrayBuffer(4));
  const put = (size: number) => { for (let i = 0; i < size; i++) bytes.push(view.getUint8(i)); };
  const writer = {
    bytes,
    count(value: number) { view.setUint32(0, value, true); put(4); },
    float(value: number) { view.setFloat32(0, value, true); put(4); },
    floats: (values: number[]) => values.forEach((value) => writer.float(value)),
    /**
     * Чёрно-белая картинка: длины отрезков, где точка не отличается от точки над ней, и где отличается, по очереди.
     * Длина пишется по семь бит, старший бит значит, что число продолжается.
     */
    picture(width: number, isBlack: (index: number) => boolean) {
      const size = width * width;
      const start = bytes.length;
      writer.count(0);
      let [run, differs] = [0, false];
      const end = () => {
        for (; run > 127; run >>>= 7) bytes.push((run & 127) | 128);
        bytes.push(run);
        run = 0;
      };
      let above = new Uint8Array(width);
      let line = new Uint8Array(width);
      for (let index = 0; index < size; index++) {
        const column = index % width;
        line[column] = Number(isBlack(index));
        if ((line[column] !== above[column]) !== differs) {
          end();
          differs = !differs;
        }
        run++;
        if (column === width - 1) [above, line] = [line, above];
      }
      end();
      view.setUint32(0, bytes.length - start - 4, true);
      for (let i = 0; i < 4; i++) bytes[start + i] = view.getUint8(i);
    },
  };
  return writer;
};

/** Мосты и эстакады: два конца, высота на каждом и половина ширины. */
const decksNear = ({ x, y, radius }: Circle) =>
  [...new Set([...elevatedRoadsByTile.values()].flat())].flatMap((road) => {
    const { points, z } = road;
    const half = road.w / 2 + (road.own ? EDGES.own : road.isOverWater ? EDGES.overWater : EDGES.usual);
    return Array.from({ length: points.length / 2 - 1 }, (_, i) => [...points.slice(i * 2, i * 2 + 4), z?.[i] ?? 0, z?.[i + 1] ?? 0, half]).filter(([ax, ay, bx, by, from, to]) => {
      const reach = radius + SPARE + half;
      const isNear = Math.max(ax, bx) > x - reach && Math.min(ax, bx) < x + reach && Math.max(ay, by) > y - reach && Math.min(ay, by) < y + reach;
      return isNear && (road.isBridge || from >= 0.3 || to >= 0.3);
    });
  });

/** Машины у тротуаров: место и курс. Их видно и в браузере, но сесть в них нельзя. */
const parkedNear = (tiles: ObstacleTile[], isInside: (x: number, y: number) => boolean) =>
  tiles.flatMap(({ origin, cars }) =>
    Array.from({ length: cars.length / 4 }, (_, i) => [origin[0] + cars[i * 4], origin[1] - cars[i * 4 + 1], Math.PI - cars[i * 4 + 2]])).filter(([x, y]) => isInside(x, y));

/** Всё, что ботам надо знать о месте боя. Читает server/src/battle/bots/field.rs. */
export const bakeField = (game: Game, tiles: ObstacleTile[], place: Circle) => {
  const ground = createGround(game, place);
  const { width, left, low, cells, isInside, isReachable } = ground;
  const writer = createWriter();
  writer.count(width);
  writer.floats([left * CELL, low * CELL]);
  for (const flag of [CLOSED, TALL, WET]) writer.picture(width, (cell) => Boolean(cells[cell] & flag));
  const step = CELL / FINE;
  writer.picture(width * FINE, (index) => {
    const [px, py] = [left * CELL + ((index % (width * FINE)) + 0.5) * step, low * CELL + (Math.floor(index / (width * FINE)) + 0.5) * step];
    return isInside(px, py) && (game.isInsideBuilding(px, py) || game.inSol(px, py));
  });

  for (const list of [decksNear(place), parkedNear(tiles, isInside)]) {
    writer.count(list.length);
    for (const one of list) writer.floats(one);
  }

  const around = place.radius + STREETS.around;
  const isNear = (points: ArrayLike<number>) => Array.from({ length: points.length / 2 }, (_, i) => i * 2).some((i) => Math.hypot(points[i] - place.x, points[i + 1] - place.y) < around);
  const streets = game.city!.roads.filter(({ roadClass, w, points }) => roadClass <= STREETS.widest && w >= STREETS.narrowest && isNear(points));
  writer.count(streets.length);
  for (const { roadClass, w, points } of streets) {
    writer.count(points.length / 2);
    writer.floats([roadClass, w, ...points]);
  }

  const crates = BATTLE.cellsAround(place.x, place.y, Math.ceil((place.radius + CRATE_SPARE) / CRATE_CELL) + 1)
    .map((cell) => BATTLE.placeCrate(game, cell))
    .filter((crate) => crate !== null)
    .filter(({ x, y }) => Math.hypot(x - place.x, y - place.y) < place.radius + CRATE_SPARE && isReachable(x, y));
  writer.count(crates.length);
  for (const { column, row, x, y } of crates) {
    writer.count(column);
    writer.count(row);
    writer.floats([x, y]);
  }
  return Uint8Array.from(writer.bytes);
};

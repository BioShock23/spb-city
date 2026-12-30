import type { Crash } from '../../src/car/crash.ts';
import type { DetailTile } from '../../src/engine/page/tiles/tile-assembly/kit.ts';
import type { StandingCar } from '../../src/engine/page/traffic/cars/car-record.ts';
import type { GameDouble } from './game.ts';
import type { ObstacleOwner } from '../../src/engine/page/player/car-drive/contacts.ts';
import type { CrashLinks } from '../../src/car/crash.ts';

/** коробка препятствия: kind как у движка, ref: чья она */
interface Box {
  x: number;
  y: number;
  yaw: number;
  length: number;
  width: number;
  kind: number;
  ref?: ObstacleOwner;
}

export interface StreetOptions {
  crash: Crash;
  /** коробки: середина и половины сторон */
  walls?: { x: number; y: number; length: number; width: number; yaw?: number }[];
  ground?: (x: number, y: number) => number | null;
  /** машина игрока, когда он из неё вышел */
  own?: StandingCar | null;
  audio?: object | null;
}

const { abs, cos, hypot, sin } = Math;
const clamp = (value: number, low: number, high: number) => Math.min(high, Math.max(low, value));
const TILE = 500;

/** Улица для столкновений: стены, едущие, стоящие и припаркованные машины. Выталкивание круга из коробки повторяет движок. */
export const createStreet = (game: GameDouble, { crash, walls = [], ground = () => 0, own = null, audio = null }: StreetOptions = {} as StreetOptions) => {
  Object.assign(game, { detailTiles: new Map(), ground });
  game.carTraffic.kill = (index: number) => {
    game.log.push(['TF.kill', index]);
    game.cars.splice(index, 1);
  };
  let boxes: Box[] = [];
  let touched: ObstacleOwner | null = null;

  const parkedBoxes = () => [...game.detailTiles.values()].filter((cell) => cell.park).flatMap((cell) => Array.from({ length: cell.park.length / 4 }, (_, i) => {
    const [x, y, turn] = cell.park.slice(i * 4);
    return { x: cell.origin[0] + x, y: cell.origin[1] - y, yaw: Math.PI - turn, length: 2.15, width: 0.9, kind: 2, ref: crash.parked(cell, i * 4) };
  }));

  const gather = () => {
    const still = game.still.filter((car) => car.on !== 0 && (car !== own || crash.self) && car !== crash.self);
    boxes = [
      ...walls.map((wall) => ({ yaw: 0, kind: 1, ...wall })),
      ...parkedBoxes(),
      ...game.cars.map((car) => ({ x: car.x, y: car.y, yaw: car.yaw, length: 2.15, width: 0.9, kind: 2, ref: car })),
      ...still.map((car) => ({ x: car.x, y: car.y, yaw: car.yaw, length: 2.2, width: 0.95, kind: 2, ref: car })),
    ];
  };

  /** Как и движок, при ударе о стену отдаёт последнюю задетую раньше машину: различать их надо по kind. */
  const press: CrashLinks['press'] = (x, y, radius) => {
    let [px, py, kind] = [x, y, 0];
    for (const box of boxes) {
      const [s, c] = [sin(box.yaw), cos(box.yaw)];
      const [dx, dy] = [px - box.x, py - box.y];
      const [along, across] = [dx * s + dy * c, dx * c - dy * s];
      let [outAlong, outAcross] = [along - clamp(along, -box.length, box.length), across - clamp(across, -box.width, box.width)];
      const distance = hypot(outAlong, outAcross);
      if (distance >= radius) continue;
      if (distance > 1e-6) [outAlong, outAcross] = [outAlong * (radius / distance - 1), outAcross * (radius / distance - 1)];
      else if (box.width - abs(across) < box.length - abs(along)) [outAlong, outAcross] = [0, (across < 0 ? -1 : 1) * (box.width - abs(across) + radius)];
      else [outAlong, outAcross] = [(along < 0 ? -1 : 1) * (box.length - abs(along) + radius), 0];
      px += outAlong * s + outAcross * c;
      py += outAlong * c - outAcross * s;
      [kind, touched] = [box.kind, box.ref ?? touched];
    }
    return [kind, px - x, py - y, touched];
  };

  crash.connect({
    gather,
    press,
    parked: () => own,
    game: Object.assign(game, {
      tileOf: (x: number, y: number) => `${Math.floor(x / TILE)}:${Math.floor(y / TILE)}`,
      isSoundOn: () => Boolean(audio),
      getAudioContext: () => audio,
      out: () => null,
    }) as unknown as CrashLinks['game'],
  });

  return {
    park(...spots: number[][]): DetailTile {
      const cell = { origin: [0, 0], park: spots.flat(), drawnParkedCars: spots.flat() } as unknown as DetailTile;
      (game.detailTiles as unknown as Map<string, DetailTile>).set('0:0', cell);
      return cell;
    },
  };
};

import { CIRCLES } from './collision.ts';
import type { Game } from '../engine/page/boot/startup/game-object.ts';
import type { DetailTile } from '../engine/page/tiles/tile-assembly/kit.ts';
import type { StandingCar, StreetCar } from '../engine/page/traffic/cars/car-record.ts';
import type { Solid } from './collision.ts';
import type { CarOwner, CrashLinks } from './crash.ts';

interface Standing {
  x: number;
  y: number;
  yaw: number;
}

/** место машины на стоянке в плитке города */
interface Home {
  tile: number;
  index: number;
}

export interface ParkedPlace {
  cell: DetailTile;
  index: number;
}

/** сдвинутая машина, которую двигают удары */
export interface Wreck extends Omit<StandingCar, 'body'>, Solid {
  /** качание кузова: клевок, крен, прыжок, у каждого рядом скорость */
  bodySway: number[];
  /** самый сильный удар */
  damage: number;
  /** сколько дыма накопилось */
  smoke: number;
  awake: boolean;
  body: boolean;
  grip: number;
  driver?: boolean;
  home?: Home;
  remote?: undefined;
}

/** то, что задели: место на стоянке, машина из потока, стоящая или уже сдвинутая; loose: чем она стала */
export interface StruckCar extends Partial<ParkedPlace>, Partial<Omit<StandingCar, 'on'>> {
  bus?: number;
  convoyPlace?: number;
  loose?: Wreck;
  remote?: CarOwner;
}

const DRIVER_NOTICES = 1.2;
const LIMIT = 40;
const FORGET_DISTANCE = 220;
const HIDDEN = 1e9;

const { abs, cos, hypot, max, min, sin } = Math;

const ROOM = CIRCLES.radius * 2;
const TILE_MARGIN = 5;

const circlesOf = ({ x, y, yaw }: Standing) => CIRCLES.offsets.map((offset) => [x + sin(yaw) * offset, y + cos(yaw) * offset]);
const overlaps = (first: Standing, second: Standing) =>
  hypot(first.x - second.x, first.y - second.y) < TILE_MARGIN &&
  circlesOf(first).some(([x, y]) => circlesOf(second).some(([u, v]) => hypot(x - u, y - v) < ROOM));

/** Учёт сдвинутых машин: забирает их с парковки и из потока, забывает далёкие. */
export const createWrecks = (game: Pick<Game, 'carTraffic' | 'player'>, getWorld: () => CrashLinks | null) => {
  const bodies: Wreck[] = [];
  let version = 0;

  const loosen = (source: Omit<StandingCar, 'on' | 'kind'> & { kind?: number }, extra: { grip: number } & Partial<Wreck>) => {
    const { still } = getWorld()!.game;
    const body = Object.assign(source, { on: 1, vx: 0, vy: 0, w: 0, mass: 0.8, bodySway: [0, 0, 0, 0, 0, 0], damage: 0, smoke: 0, awake: true, body: true }, extra) as Wreck;
    bodies.push(body);
    if (!still.includes(body)) still.push(body);
    return body;
  };

  const hideParked = ({ tile, index }: Home) => {
    const cell = getWorld()!.game.detailTiles.get(tile);
    if (!cell?.park || cell.park[index] === HIDDEN || !(index < cell.park.length)) return;
    cell.park[index] = HIDDEN;
    if (cell.drawnParkedCars) cell.drawnParkedCars[index] = HIDDEN;
    version++;
  };

  const loosenParked = ({ cell, index }: ParkedPlace) => {
    const [x, y, turn, color] = cell.park.slice(index, index + 4);
    const home = { tile: getWorld()!.game.tileOf(cell.origin[0] + 250, cell.origin[1] + 250), index };
    const body = loosen({ x: cell.origin[0] + x, y: cell.origin[1] - y, yaw: Math.PI - turn, colorSeed: color % 1, z: (color >= 1 ? 0.17 : 0.03) - 0.05, lit: 0 }, { home, grip: 1 });
    hideParked(home);
    return body;
  };

  const loosenTraffic = (car: StreetCar) => {
    const { x, y, z = 0, yaw, speed: v = 0, colorSeed: c, kind: k, big, wide, long } = car;
    const index = getWorld()!.game.cars.indexOf(car);
    if (index < 0) return null;
    game.carTraffic!.kill(index);
    return loosen({ x, y, z, yaw, colorSeed: c, kind: k, big, wide, long, lit: 1 }, { vx: sin(yaw) * v, vy: cos(yaw) * v, grip: 0.75, driver: true });
  };

  const parkedAt = ({ origin: o, park }: DetailTile, index: number) => ({ x: o[0] + park[index], y: o[1] - park[index + 1], yaw: Math.PI - park[index + 2] });

  const clearAround = (body: Standing) => {
    const { detailTiles: det, tileOf } = getWorld()!.game;
    const corners = [-TILE_MARGIN, TILE_MARGIN].flatMap((dx) => [-TILE_MARGIN, TILE_MARGIN].map((dy) => tileOf(body.x + dx, body.y + dy)));
    for (const tile of new Set(corners)) {
      const cell = det.get(tile);
      if (!cell?.park) continue;
      const [right, down] = [body.x - cell.origin[0], cell.origin[1] - body.y];
      for (let index = 0; index < cell.park.length; index += 4) {
        const near = abs(cell.park[index] - right) < TILE_MARGIN && abs(cell.park[index + 1] - down) < TILE_MARGIN;
        if (near && overlaps(body, parkedAt(cell, index))) hideParked({ tile, index });
      }
    }
  };

  return {
    bodies,
    get version() {
      return version;
    },
    /** Тело для задетой машины. null, если она останется на месте: общая машина боя, автобус, трамвай, едва задетая в потоке. */
    take(ref: StruckCar, closing: number): Wreck | null {
      if (ref.anchored) return null;
      if (ref.body) return ref as Wreck;
      if (ref.loose) return ref.loose;
      if (ref.cell) return (ref.loose = loosenParked(ref as ParkedPlace));
      if (getWorld()!.game.still.includes(ref as StandingCar)) return loosen(ref as StandingCar, { grip: 1 });
      if (ref.bus || ref.convoyPlace !== undefined || closing < DRIVER_NOTICES) return null;
      return (ref.loose = loosenTraffic(ref as StreetCar)!);
    },
    /** Убирает припаркованные машины движка, внутри которых стоят эти. */
    clearParked(bodies: Standing[]) {
      if (getWorld()) bodies.forEach(clearAround);
    },
    /** Город подгружается заново вместе с машиной, которую уже сдвинули. */
    keepHidden(body: Wreck) {
      if (body.home) hideParked(body.home);
    },
    forgetFar() {
      const world = getWorld()!;
      const { still } = world.game;
      const distance = (body: Wreck) => hypot(body.x - game.player.x, body.y - game.player.y);
      const farthest = bodies.length > LIMIT ? max(...bodies.map(distance)) : Infinity;
      for (let i = bodies.length - 1; i >= 0; i--) {
        const body = bodies[i];
        const present = still.indexOf(body);
        if (present >= 0 && distance(body) < min(FORGET_DISTANCE, farthest)) continue;
        if (present >= 0 && body !== world.parked()) still.splice(present, 1);
        bodies.splice(i, 1);
        body.body = false;
      }
    },
  };
};

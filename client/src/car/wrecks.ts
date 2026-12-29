// @ts-nocheck
import { CIRCLES } from './collision.ts';

const DRIVER_NOTICES = 1.2;
const LIMIT = 40;
const FORGET_DISTANCE = 220;
const HIDDEN = 1e9;

const { cos, hypot, max, min, sin } = Math;

const ROOM = CIRCLES.radius * 2;
const TILE_MARGIN = 5;

const circlesOf = ({ x, y, yaw }) => CIRCLES.offsets.map((offset) => [x + sin(yaw) * offset, y + cos(yaw) * offset]);
const overlaps = (first, second) =>
  hypot(first.x - second.x, first.y - second.y) < TILE_MARGIN &&
  circlesOf(first).some(([x, y]) => circlesOf(second).some(([u, v]) => hypot(x - u, y - v) < ROOM));

/** Учёт сдвинутых машин: забирает их с парковки и из потока, забывает далёкие. */
export const createWrecks = (game, getWorld) => {
  const bodies = [];
  let version = 0;

  const loosen = (source, extra) => {
    const { still } = getWorld().game;
    const body = Object.assign(source, { on: 1, vx: 0, vy: 0, w: 0, mass: 0.8, bodySway: [0, 0, 0, 0, 0, 0], damage: 0, smoke: 0, awake: true, body: true }, extra);
    bodies.push(body);
    if (!still.includes(body)) still.push(body);
    return body;
  };

  const hideParked = ({ tile, index }) => {
    const cell = getWorld().game.detailTiles.get(tile);
    if (!cell?.park || cell.park[index] === HIDDEN || !(index < cell.park.length)) return;
    cell.park[index] = HIDDEN;
    if (cell.drawnParkedCars) cell.drawnParkedCars[index] = HIDDEN;
    version++;
  };

  const loosenParked = ({ cell, index }) => {
    const [x, y, turn, color] = cell.park.slice(index, index + 4);
    const home = { tile: getWorld().game.tileOf(cell.origin[0] + 250, cell.origin[1] + 250), index };
    const body = loosen({ x: cell.origin[0] + x, y: cell.origin[1] - y, yaw: Math.PI - turn, colorSeed: color % 1, z: (color >= 1 ? 0.17 : 0.03) - 0.05, lit: 0 }, { home, grip: 1 });
    hideParked(home);
    return body;
  };

  const loosenTraffic = (car) => {
    const { x, y, z = 0, yaw, speed: v = 0, colorSeed: c, kind: k, big, wide, long } = car;
    const index = getWorld().game.cars.indexOf(car);
    if (index < 0) return null;
    game.carTraffic.kill(index);
    return loosen({ x, y, z, yaw, colorSeed: c, kind: k, big, wide, long, lit: 1 }, { vx: sin(yaw) * v, vy: cos(yaw) * v, grip: 0.75, driver: true });
  };

  const parkedAt = ({ origin: o, park }, index: number) => ({ x: o[0] + park[index], y: o[1] - park[index + 1], yaw: Math.PI - park[index + 2] });

  const clearAround = (body) => {
    const { detailTiles: det, tileOf } = getWorld().game;
    const corners = [-TILE_MARGIN, TILE_MARGIN].flatMap((dx) => [-TILE_MARGIN, TILE_MARGIN].map((dy) => tileOf(body.x + dx, body.y + dy)));
    for (const tile of new Set(corners)) {
      const cell = det.get(tile);
      for (let index = 0; index < (cell?.park?.length ?? 0); index += 4)
        if (overlaps(body, parkedAt(cell, index))) hideParked({ tile, index });
    }
  };

  return {
    bodies,
    get version() {
      return version;
    },
    /** Тело для задетой машины. null, если она останется на месте: общая машина боя, автобус, трамвай, едва задетая в потоке. */
    take(ref, closing: number) {
      if (ref.anchored) return null;
      if (ref.body) return ref;
      if (ref.loose) return ref.loose;
      if (ref.cell) return (ref.loose = loosenParked(ref));
      if (getWorld().game.still.includes(ref)) return loosen(ref, { grip: 1 });
      if (ref.bus || ref.convoyPlace !== undefined || closing < DRIVER_NOTICES) return null;
      return (ref.loose = loosenTraffic(ref));
    },
    /** Убирает припаркованные машины движка, внутри которых стоят эти. */
    clearParked(bodies) {
      if (getWorld()) bodies.forEach(clearAround);
    },
    /** Город подгружается заново вместе с машиной, которую уже сдвинули. */
    keepHidden(body) {
      if (body.home) hideParked(body.home);
    },
    forgetFar() {
      const world = getWorld();
      const { still } = world.game;
      const distance = (body) => hypot(body.x - game.player.x, body.y - game.player.y);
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

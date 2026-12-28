import { createGame } from './game.js';
import { loadPeople } from './subjects/people.js';
import { createWorld } from './world.js';

const STEP = 1 / 30;

export const NORTH = [0, 0, -1];
export const EAST = [1, 0, 0];

export const createMan = (props = {}) => ({ x: 0, y: 10, yaw: 0, h: 1, r: 'road', v0: 1.2, dir: 1, c: 0.5, pk: { h: 1, wk: 'walk' }, ...props });

class SceneMan {
  constructor(props) {
    Object.assign(this, { x: 0, y: 0, z: 0, a: 0, h: 1, p: { tilt: 0, dy: 0 }, m: [{ elements: [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1] }] }, props);
  }

  pose(pose) {
    this.p = { ...pose };
    this.drawnAt = [this.x, this.y, this.z];
    return this;
  }
}

/** Уличная сцена движка со своими местными координатами: центр сцены в точке (x, y) города. */
export const createScene = ({ x = 0, y = 10, men = [{}], ground = 0, bad = false } = {}) => ({
  d: { x, y },
  S: {
    d: { z: 0 },
    bad,
    men: men.map((props) => new SceneMan(props)),
    world: (localX, localZ) => [x + localX, y - localZ],
    at: (worldX, worldY) => [worldX - x, y - worldY],
    ground: () => ground,
  },
});

export const createStreet = async ({ men = [], scenes = [], car, seed = 1, ...overrides } = {}) => {
  createWorld({ seed });
  const { createPeople } = await loadPeople();
  const street = { crowd: men, car, spots: [], moans: [] };
  const game = createGame({ SCN: { L: scenes }, ...overrides });
  game.SN.ouch = (voice) => street.moans.push(voice);
  const pools = { add: (spot) => street.spots.push(spot) };
  const people = createPeople(game, { pools, crowd: () => street.crowd, car: () => street.car });
  const shoot = (from, dir, force) => {
    const found = people.trace(from, dir, 200);
    people.hit(found.target, dir, force);
    return found;
  };
  return Object.assign(street, {
    game,
    people,
    shoot,
    shootDown: (man, dir = NORTH, force) => shoot([man.x - dir[0] * 0.5, 1.2 + (man.z ?? 0), -man.y - dir[2] * 0.5], dir, force),
    advance(seconds, step = STEP, onStep = () => {}) {
      for (let i = 0; i < Math.round(seconds / step); i++) {
        game.G.uTime.value += step;
        onStep(step);
        people.step();
      }
    },
    drive(seconds, onStep) {
      this.advance(seconds, STEP, (dt) => {
        const { a, v, vl } = this.car;
        this.car.x += (Math.sin(a) * v + Math.cos(a) * vl) * dt;
        this.car.y += (Math.cos(a) * v - Math.sin(a) * vl) * dt;
        onStep?.();
      });
    },
  });
};

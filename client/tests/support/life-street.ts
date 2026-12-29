// @ts-nocheck
import { createGame } from './game.ts';
import { loadPeople } from './subjects/people.ts';
import { createWorld } from './world.ts';

const STEP = 1 / 30;

export const NORTH = [0, 0, -1];
export const EAST = [1, 0, 0];

export const createMan = (props = {}) => ({ x: 0, y: 10, yaw: 0, heightScale: 1, r: 'road', walkSpeed: 1.2, dir: 1, seed: 0.5, appearance: { heightScale: 1, walkClip: 'walk' }, ...props });

class SceneMan {
  constructor(props) {
    Object.assign(this, { x: 0, y: 0, z: 0, a: 0, heightScale: 1, currentPose: { tilt: 0, dy: 0 }, boneMatrices: [{ elements: [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1] }] }, props);
  }

  pose(pose) {
    this.currentPose = { ...pose };
    this.drawnAt = [this.x, this.y, this.z];
    return this;
  }
}

/** Уличная сцена движка со своими местными координатами: центр сцены в точке (x, y) города. */
export const createScene = ({ x = 0, y = 10, people: men = [{}], ground = 0, bad = false } = {}) => ({
  description: { x, y },
  stage: {
    description: { z: 0 },
    hasFailed: bad,
    people: men.map((props) => new SceneMan(props)),
    world: (localX: number, localZ: number) => [x + localX, y - localZ],
    at: (worldX: number, worldY: number) => [worldX - x, y - worldY],
    ground: () => ground,
  },
});

export const createStreet = async ({ people: men = [], scenes = [], car, seed = 1, ...overrides } = {}) => {
  createWorld({ seed });
  const { createPeople } = await loadPeople();
  const street = { crowd: men, car, spots: [], moans: [] };
  const game = createGame({ sceneManager: { entries: scenes }, ...overrides });
  game.citySound.ouch = (voice) => street.moans.push(voice);
  const pools = { add: (spot) => street.spots.push(spot) };
  const people = createPeople(game, { pools, crowd: () => street.crowd, car: () => street.car });
  const shoot = (from, dir: number[], force?) => {
    const found = people.trace(from, dir, 200);
    people.hit(found.target, dir, force);
    return found;
  };
  return Object.assign(street, {
    game,
    people,
    shoot,
    shootDown: (man, dir = NORTH, force?) => shoot([man.x - dir[0] * 0.5, 1.2 + (man.z ?? 0), -man.y - dir[2] * 0.5], dir, force),
    advance(seconds, step = STEP, onStep = () => {}) {
      for (let i = 0; i < Math.round(seconds / step); i++) {
        game.sharedUniforms.uTime.value += step;
        onStep(step);
        people.step();
      }
    },
    drive(seconds: number, onStep?) {
      this.advance(seconds, STEP, (dt: number) => {
        const { a, speed: v, sideSpeed: vl } = this.car;
        this.car.x += (Math.sin(a) * v + Math.cos(a) * vl) * dt;
        this.car.y += (Math.cos(a) * v - Math.sin(a) * vl) * dt;
        onStep?.();
      });
    },
  });
};

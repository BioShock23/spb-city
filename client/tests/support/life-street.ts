import { createGame } from './game.ts';
import { loadPeople } from './subjects/people.ts';
import { createWorld } from './world.ts';
import type { Pose } from '../../src/engine/page/people/pose-library.ts';
import type { Walker } from '../../src/engine/page/people/walkers/kit.ts';
import type { SceneEntry } from '../../src/engine/page/places/scene-engine.ts';
import type { People } from '../../src/people/index.ts';
import type { Spill } from '../../src/world/blood-pools.ts';
import type { GameDouble } from './game.ts';

interface SceneOptions {
  x?: number;
  y?: number;
  people?: object[];
  ground?: number | null;
  bad?: boolean;
}

export interface SceneManDouble {
  x: number;
  y: number;
  z: number;
  a: number;
  heightScale: number;
  currentPose: Pose;
  /** где стоял, когда его последний раз ставили в позу */
  drawnAt?: number[];
}

export type SceneDouble = SceneEntry & { stage: { people: SceneManDouble[] } };

interface StreetCarDouble {
  x: number;
  y: number;
  a: number;
  speed: number;
  sideSpeed: number;
}

interface LifeStreetOptions {
  people?: Walker[];
  scenes?: SceneDouble[];
  car?: StreetCarDouble | null;
  seed?: number;
  /** остальное: поля поддельной игры */
  [field: string]: unknown;
}

type Found = NonNullable<ReturnType<People['trace']>>;

export interface LifeStreet {
  crowd: Walker[] | undefined;
  car: StreetCarDouble | null | undefined;
  spots: Spill[];
  moans: unknown[];
  game: GameDouble;
  people: People;
  shoot: (from: number[], dir: number[], force?: number) => Found;
  shootDown: (man: Walker, dir?: number[], force?: number) => Found;
  advance: (seconds: number, step?: number, onStep?: (dt: number) => void) => void;
  drive: (seconds: number, onStep?: () => void) => void;
}

const STEP = 1 / 30;

export const NORTH = [0, 0, -1];
export const EAST = [1, 0, 0];

export const createMan = (props: object = {}): Walker => (({ x: 0, y: 10, yaw: 0, heightScale: 1, r: 'road', walkSpeed: 1.2, dir: 1, seed: 0.5, appearance: { heightScale: 1, walkClip: 'walk' }, ...props }) as unknown as Walker);

class SceneMan {
  declare x: number;
  declare y: number;
  declare z: number;
  declare a: number;
  declare heightScale: number;
  declare currentPose: Pose;
  declare drawnAt?: number[];

  constructor(props: object) {
    Object.assign(this, { x: 0, y: 0, z: 0, a: 0, heightScale: 1, currentPose: { tilt: 0, dy: 0 }, boneMatrices: [{ elements: [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1] }] }, props);
  }

  pose(pose: Pose) {
    this.currentPose = { ...pose };
    this.drawnAt = [this.x, this.y, this.z];
    return this;
  }
}

/** Уличная сцена движка со своими местными координатами: центр сцены в точке (x, y) города. */
export const createScene = ({ x = 0, y = 10, people: men = [{}], ground = 0, bad = false }: SceneOptions = {}): SceneDouble => (({
  description: { x, y },
  stage: {
    description: { z: 0 },
    hasFailed: bad,
    people: men.map((props) => new SceneMan(props)),
    world: (localX: number, localZ: number) => [x + localX, y - localZ],
    at: (worldX: number, worldY: number) => [worldX - x, y - worldY],
    ground: () => ground,
  },
}) as unknown as SceneDouble);

export const createStreet = async ({ people: men = [], scenes = [], car, seed = 1, ...overrides }: LifeStreetOptions = {}): Promise<LifeStreet> => {
  createWorld({ seed });
  const { createPeople } = await loadPeople();
  const street: Pick<LifeStreet, 'crowd' | 'car' | 'spots' | 'moans'> = { crowd: men, car, spots: [], moans: [] };
  const game = createGame({ sceneManager: { entries: scenes }, ...overrides });
  game.citySound.ouch = (voice: unknown) => street.moans.push(voice);
  const pools = { add: (spot: Spill) => street.spots.push(spot) };
  const people: People = createPeople(game, { pools, crowd: () => street.crowd, car: () => street.car });
  const shoot = (from: number[], dir: number[], force?: number): Found => {
    const found = people.trace(from, dir, 200)!;
    people.hit(found.target as Parameters<People['hit']>[0], dir, force!);
    return found;
  };
  return Object.assign(street, {
    game,
    people,
    shoot,
    shootDown: (man: Walker, dir = NORTH, force?: number) => shoot([man.x - dir[0] * 0.5, 1.2 + (man.z ?? 0), -man.y - dir[2] * 0.5], dir, force),
    advance(seconds: number, step = STEP, onStep: (dt: number) => void = () => {}) {
      for (let i = 0; i < Math.round(seconds / step); i++) {
        game.sharedUniforms.uTime.value += step;
        onStep(step);
        people.step();
      }
    },
    drive(this: LifeStreet, seconds: number, onStep?: () => void) {
      this.advance(seconds, STEP, (dt: number) => {
        const { a, speed: v, sideSpeed: vl } = this.car!;
        this.car!.x +=  (Math.sin(a) * v + Math.cos(a) * vl) * dt;
        this.car!.y +=  (Math.cos(a) * v - Math.sin(a) * vl) * dt;
        onStep?.();
      });
    },
  });
};

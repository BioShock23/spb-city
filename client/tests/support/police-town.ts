import { createGame } from './game.ts';
import type { GameDouble } from './game.ts';

/** прямоугольная стена: края по x и y города */
export interface WallDouble {
  left: number;
  right: number;
  low: number;
  high: number;
}

export interface TraceDouble {
  surface: string | null;
  distance: number;
  point: number[];
}

export interface TracerDouble {
  from: number[];
  to: number[];
}

export interface TownDouble {
  walls: WallDouble[];
  /** через любое место ничего не видно */
  blind: boolean;
  impacts: TraceDouble[];
  shots: { kind: string; name: string; volume: number; side: number }[];
  wounds: { amount: number; cause: string }[];
  /** игрока нельзя ранить */
  protected: boolean;
  blocked: (x: number, y: number) => boolean;
  game: GameDouble;
  people: {
    fallen: Map<object, { buried: boolean }>;
    tough: Map<object, (damage: number) => boolean>;
    fell?: (man: object, dir: number[]) => void;
  };
  weapon: {
    people: TownDouble['people'];
    state: { tracers: TracerDouble[] };
    world: { trace: (from: number[], dir: number[], range: number) => TraceDouble; impact: (hit: TraceDouble) => void };
    sound: { play: (kind: string, name: string, volume: number, side: number) => void };
  };
  health: { state: { dead: number }; hurt: (amount: number, cause: string) => boolean };
}

export type TownOptions = { walls?: WallDouble[] } & Record<string, unknown>;

const within = ({ left, right, low, high }: WallDouble, x: number, y: number) => x > left && x < right && y > low && y < high;

/** Город из прямоугольных стен. Стены мешают ходить, видеть и стрелять. */
export const createTown = ({ walls = [], ...overrides }: TownOptions = {}) => {
  const town = { walls, blind: false, impacts: [], shots: [], wounds: [], protected: false } as unknown as TownDouble;

  town.blocked = (x: number, y: number) => town.walls.some((wall) => within(wall, x, y));
  town.game = createGame({
    isInsideBuilding: town.blocked,
    sceneManager: { entries: [] },
    collideWithParkedCars: (fromX: number, fromY: number, x: number, y: number) => [x, y],
    ...overrides,
  });

  const trace = (from: number[], dir: number[], range: number) => {
    if (town.blind) return { surface: 'wall', distance: 0, point: from };
    const at = (distance: number) => from.map((value: number, i: number) => value + dir[i] * distance);
    for (let distance = 0; distance < range; distance += 0.1) {
      const [x, height, z] = at(distance);
      if (height < 0) return { surface: 'ground', distance, point: at(distance) };
      if (town.blocked(x, -z)) return { surface: 'wall', distance, point: at(distance) };
    }
    return { surface: null, distance: range, point: at(range) };
  };

  town.people = { fallen: new Map(), tough: new Map() };
  town.weapon = {
    people: town.people,
    state: { tracers: [] },
    world: { trace, impact: (hit: TraceDouble) => void town.impacts.push(hit) },
    sound: { play: (kind: string, name: string, volume: number, side: number) => void town.shots.push({ kind, name, volume, side }) },
  };
  town.health = {
    state: { dead: 0 },
    hurt(amount: number, cause: string) {
      if (town.protected) return false;
      town.wounds.push({ amount, cause });
      return true;
    },
  };
  return town;
};

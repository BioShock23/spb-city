import { spread } from '../shared/random.ts';
import type { Game } from '../engine/page/boot/startup/game-object.ts';
import type { RigidBody } from '../engine/page/math/rigid-body/rigid-body.ts';
import type { Vec3 } from '../engine/shared/math/vec3.ts';
import type { People } from '../people/index.ts';
import type { Ballistics, Hit, Surface } from './ballistics.ts';

/** сноп частиц */
interface Burst {
  count: number;
  scatter: number;
  size: number;
  life: number;
  gravity: number;
  color: number[];
  alpha: number;
}

/** сила удара: punch толкает предметы, force роняет людей */
interface Blow {
  punch: number;
  force: number;
  pellets?: number;
}

interface Strike extends Hit, Blow {
  dir: number[];
  /** точка чуть перед поверхностью */
  at: number[];
  back: number[];
  zoom: number;
  loudness: number;
}

export type Impact = ReturnType<typeof createImpact>;

const STAIN_REACH = 4.5;
const STAIN_STEP = 0.06;
const FOOT_OF_WALL = 0.35;

const { min, round, sqrt } = Math;

const GORE = [
  { count: 75, push: 4.5, lift: 1.8, scatter: 3.4, size: 0.03, life: 0.9, gravity: 9.8, color: [0.26, 0.006, 0.006], alpha: 1 },
  { count: 40, push: -2.8, lift: 1.6, scatter: 2.8, size: 0.026, life: 0.8, gravity: 9.8, color: [0.32, 0.008, 0.008], alpha: 1 },
  { count: 16, push: 1.5, lift: 3, scatter: 3, size: 0.065, life: 1.2, gravity: 9.8, color: [0.13, 0.004, 0.004], alpha: 1 },
  { count: 12, push: 0.8, lift: 0.4, scatter: 1.6, size: 0.2, life: 0.5, gravity: 1, color: [0.24, 0.01, 0.01], alpha: 0.4 },
];
const SPLINTERS = { count: 14, scatter: 2, size: 0.025, life: 0.6, gravity: 9.8, color: [0.7, 0.62, 0.48], alpha: 1 };
const THING_DUST = { count: 4, scatter: 0.8, size: 0.1, life: 0.6, gravity: 0.3, color: [0.4, 0.37, 0.33], alpha: 0.2 };
const METAL_SPARKS = { count: 26, scatter: 4, size: 0.02, life: 0.6, gravity: 9.8, color: [6, 3.2, 0.9], alpha: 1 };
const METAL_FLASH = { count: 2, scatter: 0, size: 0.12, life: 0.07, gravity: 9.8, color: [6, 4, 1.8], alpha: 0.8 };
const CRUMBS = { count: 18, scatter: 2, size: 0.028, life: 0.7, gravity: 9.8, color: [0.5, 0.46, 0.4], alpha: 1 };
const STONE_DUST = { count: 8, scatter: 1.1, size: 0.13, life: 1, gravity: 0.3, color: [0.36, 0.33, 0.3], alpha: 0.2 };
const STONE_SPARKS = { count: 5, scatter: 2.8, size: 0.012, life: 0.2, gravity: 6, color: [5, 2.8, 0.9], alpha: 1 };

const pushThing = (body: RigidBody, dir: number[], punch: number) => {
  const speed = punch * min(1, body.inverseMass * 4);
  Object.assign(body, { up: true, stillTime: 0 });
  body.vx += dir[0] * speed;
  body.vy += dir[1] * speed + speed * 0.25;
  body.vz += dir[2] * speed;
  body.spinX += spread(6) * min(1, body.inverseMass * 4);
  body.spinZ += spread(6) * min(1, body.inverseMass * 4);
};

/** Что остаётся от попадания: частицы, звук, толчок предмета, падение человека и пятна на стене за ним. */
export const createImpact = (game: Game, people: Pick<People, 'hit' | 'pools'>, { solidAt, wallNormal }: Pick<Ballistics, 'solidAt' | 'wallNormal'>) => {
  const emit = (at: number[], speed: number[], { count, scatter, size, life, gravity, color, alpha }: Burst, zoom: number) =>
    game.particles?.emit(count, ...(at as Vec3), ...(speed as Vec3), scatter, size * zoom, life, gravity, ...(color as Vec3), alpha);

  const stainWall = (point: number[], ray: number[], first: boolean) => {
    const along = (distance: number) => point.map((value: number, axis: number) => value + ray[axis] * distance);
    for (let t = 0.3; t < STAIN_REACH; t += STAIN_STEP) {
      const at = along(t);
      if (at[1] < FOOT_OF_WALL) return;
      if (solidAt(at) !== 'stone') continue;
      const [x, y, z] = along(t - STAIN_STEP);
      const normal = wallNormal([x, y, z]);
      if (normal) people.pools.add({ x, y, z, normal, size: (first ? 0.6 : 0.25) + Math.random() * 0.35, delay: t * 0.1, grow: 6 });
      return;
    }
  };

  const stainWalls = (point: number[], dir: number[], count: number) => {
    for (let i = 0; i < count; i++) stainWall(point, dir.map((value: number, axis: number) => value + (i ? spread(axis === 1 ? 0.3 : 0.4) : 0)), i === 0);
  };

  const wound = ({ target, point, at, dir, force, zoom, loudness }: Strike) => {
    const fresh = !target!.body && !target!.grazed && target!.kind !== 'player';
    people.hit(target!, dir, force);
    stainWalls(point, dir, fresh ? 7 : 1);
    for (const { push, lift, ...drops } of GORE)
      emit(at, [dir[0] * push, dir[1] * push + lift, dir[2] * push], { ...drops, count: round(drops.count * (fresh ? 1 : 0.22)) }, min(2.5, zoom));
    game.citySound.hit('melon', min(1, loudness * (fresh ? 1.8 : 0.9)));
    if (fresh) game.citySound.hit('box', loudness);
  };

  const strikeThing = ({ body, at, dir, back, punch, zoom, loudness }: Strike) => {
    pushThing(body!, dir, punch);
    emit(at, [back[0], back[1] + 0.8, back[2]], SPLINTERS, zoom);
    emit(at, back.map((value: number) => value * 0.3), THING_DUST, zoom);
    game.citySound.hit('box', loudness);
  };

  const strikeWater = ({ at, loudness }: Strike) => {
    game.particles?.splash(...(at as Vec3), 0.35);
    game.citySound.hit('splash', loudness);
  };

  const strikeMetal = ({ at, back, zoom, loudness }: Strike) => {
    emit(at, [back[0], back[1] + 0.8, back[2]], METAL_SPARKS, zoom);
    emit(at, [0, 0, 0], METAL_FLASH, zoom);
    game.citySound.hit('metal', loudness);
  };

  const strikeStone = ({ surface, at, back, zoom }: Strike) => {
    const lift = surface === 'ground' ? [back[0] * 0.4, 1.8, back[2] * 0.4] : back;
    emit(at, lift, CRUMBS, zoom);
    emit(at, [lift[0] * 0.35, lift[1] * 0.35 + 0.25, lift[2] * 0.35], STONE_DUST, zoom);
    emit(at, back, STONE_SPARKS, zoom);
  };

  const strikes: Partial<Record<Surface, (strike: Strike) => void>> = { water: strikeWater, metal: strikeMetal };

  return (hit: Hit, dir: number[], { punch, force, pellets = 1 }: Blow) => {
    const { surface, body, target, point, distance } = hit;
    if (!surface) return;
    const isMetal = target?.kind === 'player' && target.isMetal;
    const strike = isMetal ? strikeMetal : target ? wound : body ? strikeThing : strikes[surface] ?? strikeStone;
    strike({
      ...hit, dir, punch, force,
      at: point.map((value: number, i: number) => value - dir[i] * (surface === 'metal' ? 0.2 : 0.05)),
      back: dir.map((value: number) => -value * 1.6),
      zoom: min(5, 1 + distance / 9),
      loudness: 0.5 / (1 + (distance / 25) ** 2) / sqrt(pellets),
    });
  };
};

import { clamp } from '../../shared/math.ts';
import { LOWERED } from '../../shared/stance.ts';
import { WEAPONS } from '../../weapon/catalog.ts';
import { handlingOf, intervalOf } from './gun.ts';
import type { Ray, Stance } from '../../net/protocol.ts';
import type { WeaponName } from '../../weapon/catalog.ts';
import type { Chance } from './chance.ts';
import type { Point } from './ground.ts';

/** боец, каким его видно: где стоит и насколько пригнулся */
export interface Standing extends Point {
  height: number;
  mode: string;
  stance?: Stance;
}

interface Attempt {
  weapon: WeaponName;
  skill: number;
  distance: number;
  /** скорость цели */
  speed: number;
  /** скорость самого бота */
  pace: number;
  aimed: number;
  human: boolean;
}

interface Volley {
  from: Standing;
  target: Standing & { id: number };
  weapon: WeaponName;
  chance: Chance;
  /** шанс попасть */
  hit: number;
}

/** Сколько здоровья в секунду снимает средняя очередь вблизи по неподвижному. Разное оружие опасно примерно одинаково. */
const POWER = 34;
/** Бег мешает попасть: чем больше, тем сильнее. */
const DODGE = 0.16;
/** По человеку стреляют заметно лучше, но пристреливаются не сразу. */
const HUMAN = { power: 60, dodge: 0.09, warming: 1200, cold: 0.45 };
/** По другим ботам стреляют хуже, иначе бой кончится раньше последнего круга. */
const RIVAL = 0.62;
const BEYOND = 14;
const CHEST = 1.3;
const SEAT = 0.9;

export const chestOf = ({ height, mode, stance = 'stand' }: Omit<Standing, 'x' | 'y'>) => height + (mode === 'car' ? SEAT : CHEST - LOWERED[stance] * 0.9);

/** Шанс попасть одной пулей или дробиной. aimed: сколько миллисекунд бот уже держит цель. */
export const hitChance = ({ weapon, skill, distance, speed, pace, aimed, human }: Attempt) => {
  const { damage, pellets = 1 } = WEAPONS[weapon];
  const { reach, most } = handlingOf(weapon)!;
  const close = clamp(1.2 - (distance / reach) * 1.05, 0.12, 1);
  const moving = 1 / (1 + speed * (human ? HUMAN.dodge : DODGE));
  const steady = 1 / (1 + pace * 0.07);
  const power = human ? HUMAN.power * (HUMAN.cold + (1 - HUMAN.cold) * clamp(aimed / HUMAN.warming, 0, 1)) : POWER * RIVAL;
  return clamp((power * skill * close * moving * steady * intervalOf(weapon)) / (damage * pellets), 0.01, most);
};

/** Куда ушли пули одного выстрела. Мимо летят рядом с целью и дальше неё, чтобы было видно, во что попали. */
export const aimRays = ({ from, target, weapon, chance, hit }: Volley): Ray[] => {
  const { pellets = 1, spread } = WEAPONS[weapon];
  const chest = chestOf(target);
  const [dx, dy] = [target.x - from.x, target.y - from.y];
  const distance = Math.hypot(dx, dy) || 1;
  const [ux, uy] = [dx / distance, dy / distance];
  const drift = pellets > 1 ? { side: 0, up: 0 } : { side: chance.between(0.45, 1.5) * chance.side(), up: chance.between(-0.5, 0.8) };
  return Array.from({ length: pellets }, () => {
    if (chance.happens(hit)) {
      const [side, up] = [chance.between(-0.15, 0.15), chance.between(-0.35, 0.2)];
      return { x: target.x + uy * side, y: target.y - ux * side, height: chest + up, target: target.id, officer: 0 };
    }
    const wide = 0.4 + distance * spread;
    const side = pellets > 1 ? chance.between(0.4, wide + 0.3) * chance.side() : drift.side;
    const up = pellets > 1 ? chance.between(-wide, wide) : drift.up;
    const share = (distance + BEYOND) / distance;
    const muzzle = chestOf(from);
    return {
      x: from.x + (dx + uy * side) * share, y: from.y + (dy - ux * side) * share,
      height: Math.max(0.1, muzzle + (chest + up - muzzle) * share), target: 0, officer: 0,
    };
  });
};

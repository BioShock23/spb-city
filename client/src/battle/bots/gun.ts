import { WEAPONS } from '../../weapon/catalog.ts';
import type { Weapon } from '../../net/protocol.ts';
import type { WeaponName } from '../../weapon/catalog.ts';
import type { Chance } from './chance.ts';

export type BotGun = ReturnType<typeof createGun>;

export interface Handling {
  reach: number;
  burst: [from: number, to: number];
  tempo: number;
  rest: [from: number, to: number];
  reload: number;
  most: number;
  rank: number;
}

/**
 * Как бот обращается с оружием. reach: дальше не стреляет. burst: сколько выстрелов подряд. tempo: во сколько раз медленнее предела.
 * rest: пауза между очередями, reload: перезарядка, секунды. most: самый большой шанс попасть. rank: что лучше, когда есть выбор.
 */
const HANDLING: Record<WeaponName, Handling> = {
  rifle: { reach: 75, burst: [3, 6], tempo: 1.2, rest: [0.5, 1.1], reload: 2.3, most: 0.5, rank: 5 },
  scar: { reach: 85, burst: [2, 5], tempo: 1.15, rest: [0.55, 1.2], reload: 2.6, most: 0.5, rank: 6 },
  mp9: { reach: 45, burst: [5, 10], tempo: 1.2, rest: [0.5, 1], reload: 2.1, most: 0.5, rank: 3 },
  apc9: { reach: 50, burst: [4, 9], tempo: 1.2, rest: [0.5, 1], reload: 2.2, most: 0.5, rank: 4 },
  pistol: { reach: 45, burst: [1, 3], tempo: 2.2, rest: [0.4, 0.9], reload: 1.7, most: 0.5, rank: 1 },
  beretta: { reach: 45, burst: [1, 3], tempo: 2.2, rest: [0.45, 1], reload: 1.7, most: 0.5, rank: 2 },
  shotgun: { reach: 18, burst: [1, 2], tempo: 1.25, rest: [0.4, 0.9], reload: 3.4, most: 0.4, rank: 3 },
  aa12: { reach: 15, burst: [2, 4], tempo: 1.2, rest: [0.5, 1], reload: 3, most: 0.4, rank: 4 },
  mrad: { reach: 110, burst: [1, 1], tempo: 1.5, rest: [0.9, 1.8], reload: 3, most: 0.2, rank: 5 },
  barrett: { reach: 110, burst: [1, 1], tempo: 2, rest: [1.2, 2.2], reload: 3.8, most: 0.14, rank: 5 },
};

export const handlingOf = (weapon: Weapon): Handling | null => HANDLING[weapon as WeaponName] ?? null;
export const isGun = (weapon: string): weapon is WeaponName => weapon in HANDLING;

export const intervalOf = (weapon: WeaponName) => WEAPONS[weapon].interval * HANDLING[weapon].tempo;

/** Магазин, очередь и паузы одного бота. Время в миллисекундах. */
export const createGun = (weapon: WeaponName) => ({ weapon, left: WEAPONS[weapon].capacity, burst: 0, next: 0, reloading: 0 });

export const isReloading = (gun: BotGun, now: number) => now < gun.reloading;

/** Нажимает спуск. true: в этот миг прозвучал выстрел. */
export const pull = (gun: BotGun, now: number, chance: Chance) => {
  if (now < gun.next || isReloading(gun, now)) return false;
  const { burst, rest, reload } = HANDLING[gun.weapon];
  if (gun.burst <= 0) gun.burst = Math.round(chance.between(...burst));
  gun.burst--;
  gun.left--;
  gun.next = now + intervalOf(gun.weapon) * 1000 + (gun.burst ? 0 : chance.between(...rest) * 1000);
  if (gun.left <= 0) Object.assign(gun, { left: WEAPONS[gun.weapon].capacity, reloading: now + reload * 1000, burst: 0 });
  return true;
};

/** Начинает ли следующий выстрел новую очередь: перед ней стоит проверить, видно ли цель. */
export const startsBurst = (gun: BotGun, now: number) => gun.burst <= 0 && now >= gun.next && !isReloading(gun, now);

/** Спокойная минута: дозарядить начатый магазин. */
export const refill = (gun: BotGun, now: number) => {
  const { capacity } = WEAPONS[gun.weapon];
  if (gun.left > capacity * 0.5 || isReloading(gun, now)) return;
  Object.assign(gun, { left: capacity, burst: 0, reloading: now + HANDLING[gun.weapon].reload * 1000 });
};

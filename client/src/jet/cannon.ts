import type { Ballistics } from '../world/ballistics.ts';

export const RANGE = 450;
export const RADIUS = 10;
export const damageAt = (distance: number) => Math.max(0, 115 * (1 - distance / RADIUS));

// Часы в секундах. Короткие очереди можно разделять паузой для охлаждения.
export const cannon = () => {
  let next = 0,
    count = 0,
    hotUntil = 0;
  return {
    heat(now: number) {
      if (now < hotUntil) return (hotUntil - now) / 2.4;
      return now > next + 0.5 ? 0 : count / 24;
    },
    locked: (now: number) => now < hotUntil,
    fire(now: number) {
      if (now < next) return false;
      if (now > next + 0.5) count = 0;
      next = Math.max(now - 0.02, next) + 0.08;
      if (++count === 24) {
        hotUntil = next = now + 2.4;
        count = 0;
      }
      return true;
    },
  };
};

/** До поверхности цели луч не доводим, иначе её заслонит она сама. */
const SKIN = 0.2;
/** Сидящих в машине не заслоняет её собственный кузов: от середины до угла 2,4 м. */
export const CAR_SHELL = 2.6;

export function exposure(world: Pick<Ballistics, 'trace'>, center: number[], target: number[], shell = SKIN) {
  const delta = target.map((v, i) => v - center[i]);
  const distance = Math.hypot(...delta);
  if (distance >= RADIUS) return 0;
  if (
    distance > shell &&
    world.trace(
      center,
      delta.map((v) => v / distance),
      distance - shell,
      { people: false },
    ).surface
  )
    return 0;
  return damageAt(distance);
}

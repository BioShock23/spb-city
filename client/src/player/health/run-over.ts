// @ts-nocheck
import { touches, velocityOf } from './car-contact.ts';
import { damage, RUN_OVER } from './life.ts';

const CAR_FORGET = 1;
const CARRY = 0.8;
const BRAKING = 4;
const SLOWEST = 0.3;

/** Наезд: каждая машина ранит один раз за касание и отбрасывает пешехода. */
export const createRunOver = (game, hurt) => {
  const met = new Map();
  let pushed = [0, 0];

  const forget = (dt: number) => {
    for (const [car, left] of met) left > dt ? met.set(car, left - dt) : met.delete(car);
  };

  const meet = (car) => {
    const velocity = velocityOf(car);
    const fresh = !met.has(car);
    if (!fresh || hurt(damage(Math.hypot(...velocity), RUN_OVER), 'Под колёсами')) met.set(car, CAR_FORGET);
    if (fresh && met.has(car)) pushed = velocity.map((value) => value * CARRY);
  };

  const slide = (dt: number) => {
    if (Math.hypot(...pushed) < SLOWEST) return;
    const { x, y } = game.player;
    const next = [x + pushed[0] * dt, y + pushed[1] * dt];
    if (game.mode === 'walk' && !game.isInsideBuilding(...next) && game.ground(...next, 1) !== null)
      Object.assign(game.player, { x: next[0], y: next[1] });
    else pushed = [0, 0];
    pushed = pushed.map((value) => value * Math.exp(-dt * BRAKING));
  };

  return {
    step(dt: number) {
      forget(dt);
      if (game.mode === 'walk') for (const car of [...game.cars, ...game.still]) if (touches(car, game.player)) meet(car);
      slide(dt);
    },
  };
};

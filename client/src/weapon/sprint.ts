import { createFollower } from '../shared/follower.ts';
import { RUN } from '../shared/run.ts';
import { lookSway, placeFreeHand, placeGun } from './sprint/pose.ts';
import { createShiftTaps } from './sprint/shift-taps.ts';
import type { WeaponName } from './catalog.ts';
import type { Carried } from './lean.ts';

const FRESH = 150;
const HOLD_OFF = 0.35;
const MOVING = 5;
const READY = 0.3;

export const createSprint = ({ battle = false } = {}) => {
  const { run, dash } = RUN[battle ? 'battle' : 'city'];
  const [carry, raise] = [createFollower(), createFollower()];
  const taps = createShiftTaps();
  let [askedAt, tactical, pause] = [-Infinity, false, 0];
  const follow = () => ({ carry: carry.value, raise: raise.value });

  const interrupt = () => {
    taps.forget();
    pause = HOLD_OFF;
  };

  const ask = (wanted: unknown, forward: number, busy: boolean) => {
    if (busy) interrupt();
    const running = Boolean(wanted) && pause <= 0;
    tactical = running && taps.doubled && forward > 0;
    if (running) askedAt = performance.now();
    return running;
  };

  const step = (dt: number, { speed, reloading }: { speed: number; reloading: boolean }) => {
    pause = Math.max(0, pause - dt);
    const running = performance.now() - askedAt < FRESH && pause <= 0 && speed > MOVING && !reloading;
    carry.step(running ? 1 : 0, dt);
    raise.step(running && tactical ? 1 : 0, dt);
  };

  return {
    ask, step, interrupt,
    place: (name: WeaponName, hip: Carried, phase: number) => placeGun(name, hip, phase, follow()),
    hand: placeFreeHand,
    look: (phase: number) => lookSway(phase, follow()),
    boost: () => (tactical ? dash : run),
    get carry() { return carry.value; },
    get raise() { return raise.value; },
    get ready() { return Math.max(carry.value, raise.value) < READY; },
  };
};

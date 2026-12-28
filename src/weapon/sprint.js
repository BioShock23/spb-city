import { createFollower } from './sprint/follower.js';
import { lookSway, placeFreeHand, placeGun } from './sprint/pose.js';
import { createShiftTaps } from './sprint/shift-taps.js';

const FRESH = 150;
const BOOST = 1.2;
const HOLD_OFF = 0.35;
const MOVING = 5;
const READY = 0.3;
const WALK_SPEED = 4.2;
const STRIDE = 1.75;
const RUN_STRIDE = 0.5;

export const cadence = (speed) => Math.min(speed, WALK_SPEED) * STRIDE + Math.max(0, speed - WALK_SPEED) * RUN_STRIDE;

export const createSprint = () => {
  const [carry, raise] = [createFollower(), createFollower()];
  const taps = createShiftTaps();
  let [askedAt, tactical, pause] = [-Infinity, false, 0];
  const follow = () => ({ carry: carry.value, raise: raise.value });

  const interrupt = () => {
    taps.forget();
    pause = HOLD_OFF;
  };

  const ask = (wanted, forward, busy) => {
    if (busy) interrupt();
    const running = Boolean(wanted) && pause <= 0;
    tactical = running && taps.doubled && forward > 0;
    if (running) askedAt = performance.now();
    return running;
  };

  const step = (dt, { speed, reloading }) => {
    pause = Math.max(0, pause - dt);
    const running = performance.now() - askedAt < FRESH && pause <= 0 && speed > MOVING && !reloading;
    carry.step(running ? 1 : 0, dt);
    raise.step(running && tactical ? 1 : 0, dt);
  };

  return {
    ask, step, interrupt,
    place: (name, hip, phase) => placeGun(name, hip, phase, follow()),
    hand: placeFreeHand,
    look: (phase) => lookSway(phase, follow()),
    boost: () => (tactical ? BOOST : 1),
    get carry() { return carry.value; },
    get raise() { return raise.value; },
    get ready() { return Math.max(carry.value, raise.value) < READY; },
  };
};

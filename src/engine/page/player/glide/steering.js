import { clamp, lerp, wrapAngle } from '../../../shared/math/scalar.js';

const TRIM = { speed: 14, sink: 7.6 };
const FAST = { speed: 24, sink: 11 };
const SLOW = { speed: 11, sink: 5.2 };
/** падение без купола: просто, головой вниз и плашмя */
const FALL = { speed: 14, sink: 48 };
const DIVE = { speed: 24, sink: 62 };
const SPREAD = { speed: 8, sink: 38 };
const LEAST_SINK = 4;
const SWOOP = 0.3;
const TURN_COST = 12;

const TURN_BANK = 0.62;
const LOOK_BANK = 0.42;
const LOOK_GAIN = 1.4;
const LOOK_FADES = 1.2;
const LOOK_ENDS = 2.4;
const MOST_BANK = 0.7;
const AGILITY = 14.7;

const between = (middle, most, least) => (pitch) => {
  const edge = pitch > 0 ? most : least;
  const share = Math.abs(clamp(pitch, -1, 1));
  return { speed: lerp(middle.speed, edge.speed, share), sink: lerp(middle.sink, edge.sink, share) };
};

/** к какой скорости и снижению ведут клямки: 1 отпущены, -1 затянуты до конца */
export const trimFor = between(TRIM, FAST, SLOW);

/** то же для падения без купола: 1 головой вниз, -1 плашмя */
export const fallFor = between(FALL, DIVE, SPREAD);

/** снижение с учётом крена и запаса скорости: торможение после разгона ненадолго подхватывает купол */
export const sinkFor = (trim, speed, bank) =>
  clamp(trim.sink + (trim.speed - speed) * SWOOP + (1 - Math.cos(bank)) * TURN_COST, LEAST_SINK, FAST.sink);

/** крен, который просит взгляд: вбок ведёт мягко, взгляд назад курса не меняет */
export function bankForLook(lookYaw, course) {
  const offset = wrapAngle(lookYaw - course);
  const attention = clamp((LOOK_ENDS - Math.abs(offset)) / (LOOK_ENDS - LOOK_FADES), 0, 1);
  return clamp(offset * LOOK_GAIN, -1, 1) * LOOK_BANK * attention;
}

export const bankForTurn = (turn) => clamp(turn, -1, 1) * TURN_BANK;

export const limitBank = (bank) => clamp(bank, -MOST_BANK, MOST_BANK);

/** на скорости тот же крен поворачивает шире */
export const turnRate = (bank, speed) => (AGILITY * Math.tan(bank)) / Math.max(speed, 9);

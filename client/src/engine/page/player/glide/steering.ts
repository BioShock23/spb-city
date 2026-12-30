import { clamp, lerp, wrapAngle } from '../../../shared/math/scalar.ts';
import type { FlightControls } from './flight.ts';

const TRIM = { speed: 14, sink: 7.6 };
const FAST = { speed: 24, sink: 11 };
const SLOW = { speed: 11, sink: 5.2 };
/** падение без купола, метры в секунду: вперёд, вбок, назад и вниз */
const FALL = { sink: 46 };
const TRACK = { ahead: 42, sink: 34 };
const DIVE = { ahead: 16, sink: 70 };
const ASIDE = 28;
const BACK = { ahead: -14, sink: 32 };
/** на сколько радиан опустить взгляд, чтобы полёт вперёд начал переходить в пике и стал им целиком */
const DIVE_LOOK = { from: 0.45, to: 1.15 };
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

/** Установившийся полёт: скорость и снижение. */
export interface Trim {
  speed: number;
  sink: number;
}

/** к какой скорости и снижению ведут клямки: 1 отпущены, -1 затянуты до конца */
export function trimFor(pitch: number): Trim {
  const edge = pitch > 0 ? FAST : SLOW;
  const share = Math.abs(clamp(pitch, -1, 1));
  return { speed: lerp(TRIM.speed, edge.speed, share), sink: lerp(TRIM.sink, edge.sink, share) };
}

/**
 * К какой скорости тянет тело в падении без купола: { ahead, aside, sink } относительно взгляда. push: насколько сильно просят.
 * Вперёд несёт туда, куда смотришь: у горизонта далеко, вниз быстро. gaze: наклон взгляда, вниз меньше нуля.
 */
export function fallFor({ pitch, turn, gaze = 0 }: Pick<FlightControls, 'pitch' | 'turn' | 'gaze'>) {
  const length = Math.max(1, Math.hypot(pitch, turn));
  const [along, across] = [pitch / length, turn / length];
  const dive = clamp((-gaze - DIVE_LOOK.from) / (DIVE_LOOK.to - DIVE_LOOK.from), 0, 1);
  const way = along > 0 ? { ahead: lerp(TRACK.ahead, DIVE.ahead, dive), sink: lerp(TRACK.sink, DIVE.sink, dive) } : { ahead: -BACK.ahead, sink: BACK.sink };
  return { ahead: way.ahead * along, aside: ASIDE * across, sink: lerp(FALL.sink, way.sink, Math.abs(along)), push: Math.hypot(along, across) };
}

/** снижение с учётом крена и запаса скорости: торможение после разгона ненадолго подхватывает купол */
export const sinkFor = (trim: Trim, speed: number, bank: number) =>
  clamp(trim.sink + (trim.speed - speed) * SWOOP + (1 - Math.cos(bank)) * TURN_COST, LEAST_SINK, FAST.sink);

/** крен, который просит взгляд: вбок ведёт мягко, взгляд назад курса не меняет */
export function bankForLook(lookYaw: number, course: number) {
  const offset = wrapAngle(lookYaw - course);
  const attention = clamp((LOOK_ENDS - Math.abs(offset)) / (LOOK_ENDS - LOOK_FADES), 0, 1);
  return clamp(offset * LOOK_GAIN, -1, 1) * LOOK_BANK * attention;
}

export const bankForTurn = (turn: number) => clamp(turn, -1, 1) * TURN_BANK;

export const limitBank = (bank: number) => clamp(bank, -MOST_BANK, MOST_BANK);

/** на скорости тот же крен поворачивает шире */
export const turnRate = (bank: number, speed: number) => (AGILITY * Math.tan(bank)) / Math.max(speed, 9);

import { airMode, isInAir } from '../shared/air-mode.ts';
import { wrapAngle } from '../shared/angles.ts';
import { jumpOf } from './track.ts';
import type { Game } from '../engine/page/boot/startup/game-object.ts';
import type { Mode, Motion, Stance, Weapon } from './protocol.ts';

type Tracked = Pick<Game, 'mode' | 'glider' | 'player' | 'carState'>;

/** где стоит и что держит, без скорости и времени */
export type Place = Omit<Motion, 'at' | 'vx' | 'vy' | 'spin'>;

type Spot = Pick<Place, 'mode' | 'x' | 'y' | 'yaw'>;

const EYES = 1.72;
const EVERY = 50;
const REMIND = 500;
const LONG_GAP = 300;

const placeOf = ({ mode, glider, player: pl, carState: drv }: Tracked): Omit<Place, 'weapon'> =>
  mode === 'car'
    ? { mode, stance: 'stand', x: drv.x, y: drv.y, height: drv.g, yaw: drv.a, pitch: 0 }
    : {
        mode: mode === 'fly' && pl.jet ? 'jet' : mode === 'roof' || mode === 'top' ? 'walk' : airMode({ mode, glider }) as Mode,
        stance: (pl as { stance?: Stance }).stance ?? 'stand',
        x: pl.x,
        y: pl.y,
        height: pl.eyeHeight - EYES,
        yaw: pl.yaw,
        pitch: pl.pitch,
      };

export const speedBetween = (from: Spot, to: Spot, time: number) => {
  const [dx, dy] = [to.x - from.x, to.y - from.y];
  if ((from.mode !== to.mode && !(isInAir(from.mode) && isInAir(to.mode))) || time > LONG_GAP || Math.hypot(dx, dy) > jumpOf(to.mode)) return { vx: 0, vy: 0, spin: 0 };
  const seconds = time / 1000;
  return { vx: dx / seconds, vy: dy / seconds, spin: wrapAngle(to.yaw - from.yaw) / seconds };
};

const isSame = (a: Place, b: Place) => (['mode', 'stance', 'weapon', 'x', 'y', 'height', 'yaw', 'pitch'] as const).every((key) => a[key] === b[key]);

/** Решает, когда и что рассказать серверу о своём движении. Стоящий на месте напоминает о себе реже. */
export const createSelf = (game: Tracked, weaponInHands: () => Weapon = () => 'empty') => {
  let last: { now: number; place: Place } | null = null;
  let resting = false;
  return {
    /** Движение для отправки или null, если рассказывать пока нечего. */
    report(now: number, at: number): Motion | null {
      const time = last ? now - last.now : Infinity;
      if (time < EVERY - 5) return null;
      const place = { ...placeOf(game), weapon: weaponInHands() };
      const same = Boolean(last) && isSame(last!.place, place);
      if (same && resting && time < REMIND) return null;
      const speed = last ? speedBetween(last.place, place, time) : { vx: 0, vy: 0, spin: 0 };
      last = { now, place };
      resting = same;
      return { at, ...place, ...speed };
    },
    forget: () => (last = null),
  };
};

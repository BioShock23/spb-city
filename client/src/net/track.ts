// @ts-nocheck
import { isInAir } from '../shared/air-mode.ts';
import { wrapAngle } from '../shared/angles.ts';
import { clamp } from '../shared/math.ts';
import { approach, lerp } from '../shared/smoothing.ts';

const BEHIND = 120;
const LONGEST_GUESS = 400;
const MEMORY = 1000;
const STEP = 50;
const JUMP = 25;
const CORRECTION = 9;
/** Толчок виден здесь раньше, чем хозяин машины расскажет о новом движении. Дольше стольких секунд ответа не ждём. */
const AHEAD = 0.4;
const NONE = { x: 0, y: 0, height: 0, yaw: 0 };

const { cos, hypot, sin } = Math;

/** Где окажется игрок через столько миллисекунд, если не сменит скорость и поворот. */
export const predict = (motion, later: number) => {
  const time = clamp(later, 0, LONGEST_GUESS) / 1000;
  const half = (motion.spin * time) / 2;
  const [s, c] = [sin(half), cos(half)];
  return {
    ...motion,
    x: motion.x + (motion.vx * c + motion.vy * s) * time,
    y: motion.y + (motion.vy * c - motion.vx * s) * time,
    yaw: motion.yaw + motion.spin * time,
  };
};

const between = (from, to, time: number) => {
  const start = Math.max(from.at, to.at - 3 * STEP);
  const part = clamp((time - start) / (to.at - start || 1), 0, 1);
  const turn = (a: number, b: number) => a + wrapAngle(b - a) * part;
  return {
    ...to,
    x: lerp(from.x, to.x, part),
    y: lerp(from.y, to.y, part),
    height: lerp(from.height, to.height, part),
    yaw: turn(from.yaw, to.yaw),
    pitch: turn(from.pitch, to.pitch),
  };
};

const isSameWay = (from, to) => from.mode === to.mode || (isInAir(from.mode) && isInAir(to.mode));

const isJump = (from, to) => !isSameWay(from, to) || hypot(to.x - from.x, to.y - from.y) > JUMP;

/** Хозяин уже рассказал о движении после толчка. */
const hasFelt = ({ vx, vy }, { x, y, before }) => (vx - before.vx) * x + (vy - before.vy) * y > (x * x + y * y) / 2;

/** Движение другого игрока. Пеший виден чуть в прошлом, зато точно, машина там, где она сейчас по прогнозу. */
export const createTrack = (behind = BEHIND) => {
  let samples = [];
  let offset = null;
  let outdated = null;
  let shove = null;
  let shoved = -Infinity;

  const newest = () => samples.at(-1);

  const past = (time: number) => {
    const after = samples.findIndex(({ at }) => at > time);
    if (after < 0) return predict(newest(), time - newest().at);
    return after === 0 ? samples[0] : between(samples[after - 1], samples[after], time);
  };

  const corrected = (place) => ({
    ...place,
    x: place.x + offset.x,
    y: place.y + offset.y,
    height: place.height + offset.height,
    yaw: place.yaw + offset.yaw,
  });

  const present = (motion, now: number) => predict(motion, now - motion.at);

  /** Новое положение не двигает машину рывком: разница с тем, что уже показано, гаснет постепенно. */
  const keepSmooth = (now: number) => {
    const [before, after] = [corrected(present(outdated, now)), present(newest(), now)];
    const forgotten = now - outdated.at > LONGEST_GUESS && now - shoved > LONGEST_GUESS;
    outdated = null;
    offset = forgotten ? { ...NONE } : { x: before.x - after.x, y: before.y - after.y, height: before.height - after.height, yaw: wrapAngle(before.yaw - after.yaw) };
  };

  return {
    push(motion) {
      const last = newest();
      if (last && motion.at <= last.at) return;
      if (!last || isJump(last, motion)) {
        samples = [motion];
        offset = { ...NONE };
        outdated = null;
        shove = null;
        return;
      }
      if (shove && hasFelt(motion, shove)) shove = null;
      outdated ??= last;
      samples = [...samples.filter(({ at }) => at > motion.at - MEMORY), motion];
    },
    /** Машину толкнули в этой игре: она отлетает сразу, не дожидаясь ответа хозяина. */
    nudge({ x, y, spin }) {
      shove = { x: x + (shove?.x ?? 0), y: y + (shove?.y ?? 0), spin: spin + (shove?.spin ?? 0), left: AHEAD, before: shove?.before ?? newest() };
    },
    show(now: number, dt: number) {
      if (newest().mode !== 'car') return past(now - behind);
      if (outdated) keepSmooth(now);
      if (!shove) {
        const fade = 1 - approach(dt, CORRECTION);
        for (const key of Object.keys(offset)) offset[key] *= fade;
        return corrected(present(newest(), now));
      }
      shoved = now;
      const { x, y, spin } = shove;
      offset = { ...offset, x: offset.x + x * dt, y: offset.y + y * dt, yaw: offset.yaw + spin * dt };
      shove = shove.left > dt ? { ...shove, left: shove.left - dt } : null;
      const place = corrected(present(newest(), now));
      return { ...place, vx: place.vx + x, vy: place.vy + y, spin: place.spin + spin };
    },
  };
};

import { wrapAngle } from '../shared/angles.js';
import { clamp } from '../shared/math.js';
import { approach, lerp } from '../shared/smoothing.js';

const BEHIND = 120;
const LONGEST_GUESS = 400;
const MEMORY = 1000;
const STEP = 50;
const JUMP = 25;
const CORRECTION = 9;
const NONE = { x: 0, y: 0, height: 0, yaw: 0 };

const { cos, hypot, sin } = Math;

/** Где окажется игрок через столько миллисекунд, если не сменит скорость и поворот. */
export const predict = (motion, later) => {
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

const between = (from, to, time) => {
  const start = Math.max(from.at, to.at - 3 * STEP);
  const part = clamp((time - start) / (to.at - start || 1), 0, 1);
  const turn = (a, b) => a + wrapAngle(b - a) * part;
  return {
    ...to,
    x: lerp(from.x, to.x, part),
    y: lerp(from.y, to.y, part),
    height: lerp(from.height, to.height, part),
    yaw: turn(from.yaw, to.yaw),
    pitch: turn(from.pitch, to.pitch),
  };
};

const isJump = (from, to) => from.mode !== to.mode || hypot(to.x - from.x, to.y - from.y) > JUMP;

/** Движение другого игрока. Пеший виден чуть в прошлом, зато точно, машина там, где она сейчас по прогнозу. */
export const createTrack = (behind = BEHIND) => {
  let samples = [];
  let offset = null;
  let outdated = null;

  const newest = () => samples.at(-1);

  const past = (time) => {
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

  const present = (motion, now) => predict(motion, now - motion.at);

  /** Новое положение не двигает машину рывком: разница с тем, что уже показано, гаснет постепенно. */
  const keepSmooth = (now) => {
    const [before, after] = [corrected(present(outdated, now)), present(newest(), now)];
    const forgotten = now - outdated.at > LONGEST_GUESS;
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
        return;
      }
      outdated ??= last;
      samples = [...samples.filter(({ at }) => at > motion.at - MEMORY), motion];
    },
    show(now, dt) {
      if (newest().mode !== 'car') return past(now - behind);
      if (outdated) keepSmooth(now);
      const fade = 1 - approach(dt, CORRECTION);
      for (const key of Object.keys(offset)) offset[key] *= fade;
      return corrected(present(newest(), now));
    },
  };
};

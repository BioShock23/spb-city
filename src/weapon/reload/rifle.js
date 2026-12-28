import { add } from '../../shared/vectors.js';
import { createPlan, FLUNG, FREE_FALL, RELEASE, SEAT, swapMagazine, ZERO } from './plan.js';

export const RIFLE_GRAB = [-0.004, -0.07, 0.165];
const POUCH = [[-0.1, -0.5, 0.15], [0.4, 0, 0.3]];
const TAP = { lift: 0.007, pitch: 0.022, roll: 0.02, view: { pitch: 0.002 } };
const SLAP = { side: 0.008, back: 0.01, yaw: 0.03, roll: 0.06, view: { yaw: 0.002, roll: 0.004 } };

const gunKeys = (dry, end) => [
  [0, ZERO, ZERO],
  [0.2, [0, 0.05, -0.05], [0.16, 0.14, -0.2]],
  ...(dry
    ? [[0.38, [0.02, 0.075, -0.09], [0.22, 0.26, 0.02]], [0.52, [-0.01, 0.1, -0.1], [0.3, 0.34, -0.72]], [0.74, [0.01, 0.1, -0.1], [0.26, 0.38, -0.46]]]
    : [[0.42, [0.01, 0.1, -0.1], [0.27, 0.36, -0.48]]]),
  [1.1, [0.01, 0.088, -0.1], [0.23, 0.36, -0.4]],
  [1.42, [0.012, 0.096, -0.09], [0.2, 0.34, -0.33]],
  ...(dry
    ? [[1.8, [0.02, 0.07, -0.09], [0.1, 0.36, 0.12]], [2, [0.018, 0.064, -0.08], [0.08, 0.33, 0.1]], [2.2, [0, 0.004, 0.006], [-0.03, -0.02, 0.05]]]
    : [[1.72, [0, 0.004, 0.008], [-0.035, -0.02, 0.06]]]),
  [end, ZERO, ZERO],
];

const handKeys = (dry, end) => [
  [0, ZERO, ZERO],
  [0.1, [-0.012, -0.02, 0.01], [0, 0, 0.1]],
  [0.4, ...POUCH],
  [0.74, ...POUCH],
  [1.02, [-0.035, -0.2, 0.185], [0.4, 0, 0.16]],
  [1.13, [-0.006, -0.115, 0.168], [0.08, 0, 0.02]],
  [1.2, RIFLE_GRAB, ZERO],
  [1.27, RIFLE_GRAB, ZERO],
  [1.36, add(RIFLE_GRAB, [-0.004, -0.05, 0]), [0.06, 0, 0]],
  [1.42, RIFLE_GRAB, ZERO],
  [1.47, RIFLE_GRAB, ZERO],
  ...(dry
    ? [[1.72, [-0.085, -0.01, 0.175], [0, -0.2, 0.35]], [1.88, [-0.038, 0.03, 0.17], [0, 0, 0.1]], [1.95, [-0.038, 0.03, 0.17], [0, 0, 0.1]], [2.12, [-0.045, -0.03, 0.06], [0, 0, 0.14]]]
    : [[1.65, [-0.03, -0.05, 0.06], [0, 0, 0.12]]]),
  [end - 0.08, ZERO, ZERO],
];

const steps = (dry) => [
  { at: 0.46, sound: 'magazineOut', nudge: RELEASE, drop: dry ? FLUNG : FREE_FALL },
  { at: 1.18, sound: 'magazineIn', nudge: SEAT },
  { at: 1.4, nudge: TAP, load: true },
  ...(dry ? [{ at: 1.88, sound: 'bolt', nudge: SLAP, unlock: true }] : []),
];

export const rifle = ({ dry }) => {
  const duration = dry ? 2.4 : 1.95;
  return createPlan({
    duration,
    gun: gunKeys(dry, duration),
    hand: handKeys(dry, duration),
    magazine: swapMagazine({ removed: 0.46, taken: 0.6, fitted: 1.24 }),
    steps: steps(dry),
  });
};

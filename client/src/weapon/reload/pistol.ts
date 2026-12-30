import { createPlan, FLUNG, FREE_FALL, RELEASE, SEAT, swapMagazine, ZERO } from './plan.ts';
import type { CurveKey } from './curve.ts';
import type { ReloadStep } from './plan.ts';

const POUCH = [[-0.08, -0.5, 0.1], [0.4, 0, 0.3]];
const SLIDE_RELEASE = { back: -0.012, pitch: -0.07, roll: 0.03, view: { pitch: -0.002 } };

const gunKeys = (dry: boolean, end: number) => [
  [0, ZERO, ZERO],
  ...(dry
    ? [[0.16, [-0.01, 0.06, -0.06], [0.24, 0.2, 0.14]], [0.31, [-0.02, 0.1, -0.1], [0.3, 0.5, -0.6]], [0.5, [-0.01, 0.1, -0.1], [0.24, 0.56, -0.28]]]
    : [[0.24, [-0.01, 0.1, -0.1], [0.26, 0.54, -0.3]]]),
  [0.8, [-0.01, 0.09, -0.1], [0.22, 0.55, -0.24]],
  [0.98, [-0.01, 0.095, -0.09], [0.18, 0.5, -0.18]],
  ...(dry
    ? [[1.22, [-0.01, 0.06, -0.07], [0.1, 0.3, 0.06]], [1.34, [-0.008, 0.05, -0.06], [0.08, 0.25, 0.05]], [1.52, [0, 0.003, 0.004], [-0.04, -0.01, 0.02]]]
    : [[1.17, [0, 0.003, 0.004], [-0.04, -0.01, 0.02]]]),
  [end, ZERO, ZERO],
] as CurveKey[];

const handKeys = (end: number): CurveKey[] => [
  [0, ...POUCH],
  [0.5, ...POUCH],
  [0.74, [-0.03, -0.17, 0.03], [0.4, 0, 0.18]],
  [0.83, [-0.004, -0.075, 0.008], [0.08, 0, 0.03]],
  [0.89, ZERO, ZERO],
  [1, ZERO, ZERO],
  [1.25, ...POUCH],
  [end, ...POUCH],
];

const steps = (dry: boolean): ReloadStep[] => [
  { at: 0.27, sound: 'magazineOut', nudge: RELEASE, drop: dry ? FLUNG : FREE_FALL },
  { at: 0.87, sound: 'magazineIn', nudge: { ...SEAT, pitch: 0.09 }, load: true },
  ...(dry ? [{ at: 1.28, sound: 'bolt', nudge: SLIDE_RELEASE, unlock: true }] : []),
];

export const pistol = ({ dry }: { dry: boolean }) => {
  const duration = dry ? 1.7 : 1.35;
  return createPlan({
    duration,
    gun: gunKeys(dry, duration),
    hand: handKeys(duration),
    magazine: swapMagazine({ removed: 0.27, taken: 0.45, fitted: 0.95 }),
    steps: steps(dry),
  });
};

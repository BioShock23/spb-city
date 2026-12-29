// @ts-nocheck
import { createCurve } from './curve.ts';

export const ZERO = [0, 0, 0];

export const FREE_FALL = { velocity: [-0.05, -0.55, 0.05], spin: [0.8, 0.3, 0.6] };
export const FLUNG = { velocity: [-1.15, -0.15, -0.1], spin: [1.5, 1, 7] };
export const SEAT = { lift: 0.012, pitch: 0.045, roll: 0.03, view: { pitch: 0.004, roll: 0.003 } };
export const RELEASE = { lift: -0.004, pitch: 0.012, roll: -0.03 };

const toPose = (values) => ({ shift: values.slice(0, 3), turn: values.slice(3, 6) });

export const createPlan = ({ gun, hand, magazine, steps, duration }) => {
  const [gunAt, handAt] = [createCurve(gun), createCurve(hand)];
  return { duration, steps, pose: (now: number) => ({ gun: toPose(gunAt(now)), hand: toPose(handAt(now)), magazine: magazine(now) }) };
};

export const atTempo = ({ duration, steps, pose }, tempo: number) => ({
  duration: duration * tempo,
  steps: steps.map((step) => ({ ...step, at: step.at * tempo })),
  pose: (now: number) => pose(now / tempo),
});

export const swapMagazine = ({ removed, taken, fitted }) => (now: number) => {
  if (now < removed) return 'fitted';
  if (now < taken) return 'none';
  return now < fitted ? 'held' : 'fitted';
};

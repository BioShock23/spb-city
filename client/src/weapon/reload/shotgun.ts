import { add } from '../../shared/vectors.ts';
import { createPlan, ZERO } from './plan.ts';
import type { CurveKey } from './curve.ts';
import type { ReloadStep } from './plan.ts';

export const PUMP_TIME = 0.45;
const SHELL_TIME = 0.52;
const SHELL_START = 0.34;
const SHELL_IN = 0.64;
const PORT = [0, -0.035, 0.255];
const POUCH = [[-0.07, -0.3, 0.28], [0.5, 0, 0.35]];
const LOADING = { shift: [0, 0.1, -0.1], turn: [0.2, 0.3, -0.55] };
const PUSH = { lift: 0.006, back: -0.008, pitch: 0.025, roll: 0.02, view: { pitch: 0.0015 } };

const wobble = (start: number, i: number): CurveKey => {
  const odd = i % 2;
  return [
    start + SHELL_TIME * 0.3,
    add(LOADING.shift, [0, odd ? 0.004 : -0.003, 0]),
    add(LOADING.turn, [odd ? 0.02 : -0.01, 0, odd ? -0.03 : 0.03]),
  ];
};

const gunKeys = (dry: boolean, shells: number[], loaded: number, end: number) => [
  [0, ZERO, ZERO],
  [0.3, LOADING.shift, LOADING.turn],
  ...shells.map(wobble),
  [loaded - 0.1, LOADING.shift, LOADING.turn],
  ...(dry
    ? [[loaded + 0.12, [-0.01, 0.03, -0.02], [0.08, 0.1, -0.12]], [loaded + 0.45, [-0.005, 0.012, 0], [0.02, 0.02, -0.04]]]
    : [[loaded + 0.12, [0, 0.004, 0.006], [-0.03, -0.01, 0.05]]]),
  [end, ZERO, ZERO],
] as CurveKey[];

const insertShell = (start: number): CurveKey[] => [
  [start, ...POUCH],
  [start + SHELL_TIME * 0.36, add(PORT, [-0.02, -0.06, 0.02]), [0.32, 0, 0.1]],
  [start + SHELL_TIME * 0.52, PORT, [0.05, 0, 0]],
  [start + SHELL_TIME * 0.66, add(PORT, [0, 0.014, -0.035]), ZERO],
  [start + SHELL_TIME * 0.76, add(PORT, [0, 0.01, -0.035]), ZERO],
];

const handKeys = (shells: number[], loaded: number): CurveKey[] => [[0, ZERO, ZERO], ...shells.flatMap(insertShell), [loaded + 0.05, ZERO, ZERO]];

const holdsShell = (start: number, now: number) => now >= start - 0.05 && now < start + SHELL_TIME * SHELL_IN;

const steps = (dry: boolean, shells: number[], loaded: number): ReloadStep[] => [
  ...shells.map((start: number) => ({ at: start + SHELL_TIME * SHELL_IN, sound: 'shell', nudge: PUSH, load: true })),
  ...(dry ? [{ at: loaded + 0.1, sound: 'pump', pump: true }] : []),
];

export const shotgun = ({ dry, count }: { dry: boolean; count: number }) => {
  const shells = Array.from({ length: count }, (_, i) => SHELL_START + SHELL_TIME * i);
  const loaded = SHELL_START + SHELL_TIME * count;
  const duration = loaded + (dry ? PUMP_TIME + 0.2 : 0.25);
  return createPlan({
    duration,
    gun: gunKeys(dry, shells, loaded, duration),
    hand: handKeys(shells, loaded),
    magazine: (now: number) => (shells.some((start) => holdsShell(start, now)) ? 'held' : 'none'),
    steps: steps(dry, shells, loaded),
  });
};

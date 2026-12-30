import type { Stance } from '../net/protocol.ts';

/** место оружия в руках */
export interface Carried {
  at: number[];
  turn: number[];
}

/** ноги игрока; доли от 0 до 1, lowered: на сколько метров опустился */
export interface Footing {
  readonly stance: Stance;
  readonly crouched: number;
  readonly sliding: number;
  readonly lowered: number;
}

const SLIDING = { at: [-0.025, 0.012, 0.02], turn: [0.03, 0.05, 0.34] };
const CROUCHED = { at: [-0.02, 0.01, 0.016], turn: [0.02, 0.04, 0.3] };
const STEADY = 0.3;
const SMOOTH_RIDE = 0.65;
const ON_WHEELS = 0.55;

/** Ноги игрока, пока о них ничего не известно: стоит прямо. */
export const UPRIGHT: Footing = { stance: 'stand', crouched: 0, sliding: 0, lowered: 0 };

/** В приседе и подкате оружие завалено набок и ближе к груди. */
export const lean = ({ at, turn }: Carried, { crouched, sliding }: Pick<Footing, 'crouched' | 'sliding'>) => {
  const share = (kind: keyof Carried, i: number) => CROUCHED[kind][i] * crouched * (1 - sliding) + SLIDING[kind][i] * sliding;
  return { at: at.map((value: number, i: number) => value + share('at', i)), turn: turn.map((value: number, i: number) => value + share('turn', i)) };
};

/** Из приседа разброс меньше. */
export const steadiness = ({ crouched }: Pick<Footing, 'crouched'>) => 1 - STEADY * crouched;

/** В подкате и на самокате руки качает слабее, чем на бегу с той же скоростью. */
export const shakySpeed = (speed: number, { sliding, stance }: Pick<Footing, 'sliding'> & Partial<Pick<Footing, 'stance'>>) => speed * (stance === 'ride' ? ON_WHEELS : 1 - SMOOTH_RIDE * sliding);

/** На самокате стреляют только от бедра. */
export const canAim = ({ stance }: Pick<Footing, 'stance'>) => stance !== 'ride';

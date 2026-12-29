// @ts-nocheck
const SLIDING = { at: [-0.025, 0.012, 0.02], turn: [0.03, 0.05, 0.34] };
const CROUCHED = { at: [-0.02, 0.01, 0.016], turn: [0.02, 0.04, 0.3] };
const STEADY = 0.3;
const SMOOTH_RIDE = 0.65;

/** Ноги игрока, пока о них ничего не известно: стоит прямо. */
export const UPRIGHT = { stance: 'stand', crouched: 0, sliding: 0, lowered: 0 };

/** В приседе и подкате оружие завалено набок и ближе к груди. */
export const lean = ({ at, turn }, { crouched, sliding }) => {
  const share = (kind: string, i: number) => CROUCHED[kind][i] * crouched * (1 - sliding) + SLIDING[kind][i] * sliding;
  return { at: at.map((value: number, i: number) => value + share('at', i)), turn: turn.map((value: number, i: number) => value + share('turn', i)) };
};

/** Из приседа разброс меньше. */
export const steadiness = ({ crouched }) => 1 - STEADY * crouched;

/** В подкате руки качает слабее, чем на бегу с той же скоростью. */
export const shakySpeed = (speed: number, { sliding }) => speed * (1 - SMOOTH_RIDE * sliding);

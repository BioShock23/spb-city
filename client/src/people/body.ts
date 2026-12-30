import type { Fallen } from './bodies.ts';

export const FALL_TIME = 0.45;
const SLIDE = 0.2;

export const fallAmount = (age: number) => Math.min(1, age / FALL_TIME) ** 2;

/** Где сейчас стоят ноги упавшего с учётом толчков. */
export const spotOf = ({ kind, man, x, z, push, amount }: Fallen) =>
  kind === 'crowd' ? [man.x, -man.y] : [x + push[0] * SLIDE * amount, z + push[1] * SLIDE * amount];

/** Точка на земле на заданном расстоянии от ног в сторону падения. */
export const pointAlong = (state: Fallen, distance: number) => {
  const [x, z] = spotOf(state);
  const reach = (state.sign * distance) / (Math.hypot(...state.forward) || 1);
  return [x + state.forward[0] * reach, z + state.forward[1] * reach];
};

export const bodyLine = (state: Fallen) => {
  const [x, z] = spotOf(state);
  const lean = (state.amount * Math.PI) / 2;
  const [headX, headZ] = pointAlong(state, state.height * Math.sin(lean));
  const bottom = state.bottom + 0.13;
  return { foot: [x, bottom, z], head: [headX, bottom + state.height * Math.cos(lean), headZ] };
};

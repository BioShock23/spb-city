import type { Hit } from '../world/ballistics.ts';

/** чем закончился последний выстрел по этому человеку */
export interface Aimed {
  head: boolean;
  distance: number;
}

export interface Kill extends Partial<Aimed> {
  name: string;
  officer?: boolean;
}

const POINTS = { player: 100, officer: 50, head: 25, far: 25 };
const HEAD = 0.3;
const WORTH_TELLING = 50;
const FAR = 100;

export const isHead = ({ target, point }: Pick<Hit, 'target' | 'point'>) => Boolean(target) && point[1] > target!.bottom + target!.height - HEAD;

/** Очки за убийство и чем оно особенное. */
export const rewardOf = ({ officer, head, distance = 0 }: Kill) => ({
  points: (officer ? POINTS.officer : POINTS.player) + (head ? POINTS.head : 0) + (distance >= FAR ? POINTS.far : 0),
  details: [head && 'В голову', distance >= WORTH_TELLING && `${Math.round(distance)} м`].filter(Boolean).join(' · '),
});

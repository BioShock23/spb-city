import { nextCircle } from '../zone/circle.ts';
import type { Circle } from '../../net/protocol.ts';
import type { Point } from '../../shared/point.ts';
import type { BattleRound } from '../round.ts';

const NEARBY = 70;
const WORTH_WALKING = 300;
const LONG_RUN = 120;
const SOON = 45000;

const { hypot } = Math;

const runTo = ({ x, y }: Point, circle: Circle) => hypot(x - circle.x, y - circle.y) - circle.radius;

/** За сколько метров показать свободную машину. hurry: до круга бежать долго, на машине быстрее. */
export const adviseCar = (round: BattleRound, player: Point, now: number) => {
  if (round.result || (round.phase !== 'fight' && round.phase !== 'flight')) return { reach: 0, hurry: false };
  const next = nextCircle(round, now);
  const hurry = round.phase === 'fight' && (round.isOutside(player, now) || (Boolean(next) && round.data!.zone.since - now < SOON && runTo(player, next!) > LONG_RUN));
  return { reach: hurry ? WORTH_WALKING : NEARBY, hurry };
};

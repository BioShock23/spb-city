import type { Circle } from '../../net/protocol.ts';
import type { BattleRound } from '../round.ts';
import type { Point } from '../../shared/point.ts';

/** что нужно от боя, чтобы узнать следующий круг */
interface CircleRound {
  circle: (now: number) => Circle | null;
  data: { zone: { to: Circle } } | null;
}

const { hypot } = Math;

/** Ближайшее к игроку место внутри круга. Для того, кто уже внутри, это он сам. */
export const nearestInside = ({ x, y }: Point, circle: Circle) => {
  const [dx, dy] = [x - circle.x, y - circle.y];
  const away = hypot(dx, dy);
  if (away <= circle.radius) return { x, y };
  const share = circle.radius / away;
  return { x: circle.x + dx * share, y: circle.y + dy * share };
};

/** Куда идти, чтобы оказаться в круге, или null, если игрок уже в нём. */
export const wayInside = (player: Point, circle: Circle) => (hypot(player.x - circle.x, player.y - circle.y) > circle.radius ? nearestInside(player, circle) : null);

const isSame = (one: Circle, two: Circle) => hypot(one.x - two.x, one.y - two.y) < 1 && Math.abs(one.radius - two.radius) < 1;

/** Следующий круг или null, когда нынешний уже дошёл до него. */
export const nextCircle = (round: CircleRound, now: number) => {
  const circle = round.circle(now);
  const next = round.data?.zone.to;
  return circle && next && !isSame(circle, next) ? next : null;
};

export const isShown = ({ phase }: Pick<BattleRound, 'phase'>) => phase === 'flight' || phase === 'fight';

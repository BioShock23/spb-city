// @ts-nocheck
const { hypot } = Math;

/** Ближайшее к игроку место внутри круга. Для того, кто уже внутри, это он сам. */
export const nearestInside = ({ x, y }, circle) => {
  const [dx, dy] = [x - circle.x, y - circle.y];
  const away = hypot(dx, dy);
  if (away <= circle.radius) return { x, y };
  const share = circle.radius / away;
  return { x: circle.x + dx * share, y: circle.y + dy * share };
};

const isSame = (one, two) => hypot(one.x - two.x, one.y - two.y) < 1 && Math.abs(one.radius - two.radius) < 1;

/** Следующий круг или null, когда нынешний уже дошёл до него. */
export const nextCircle = (round, now: number) => {
  const circle = round.circle(now);
  const next = round.data?.zone.to;
  return circle && next && !isSame(circle, next) ? next : null;
};

export const isShown = ({ phase }) => phase === 'flight' || phase === 'fight';

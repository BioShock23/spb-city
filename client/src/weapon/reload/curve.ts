// @ts-nocheck
const slopeBetween = (before, after, left, right) => {
  if (before * after <= 0) return 0;
  const [beforeWeight, afterWeight] = [2 * right + left, right + 2 * left];
  return (beforeWeight + afterWeight) / (beforeWeight / before + afterWeight / after);
};

const slopesAt = (points, gaps) => {
  const rates = gaps.map((gap, i) => points[i].map((value, axis) => (points[i + 1][axis] - value) / gap));
  const isEnd = (i) => i === 0 || i === points.length - 1;
  return points.map((point, i) => point.map((_, axis) =>
    (isEnd(i) ? 0 : slopeBetween(rates[i - 1][axis], rates[i][axis], gaps[i - 1], gaps[i]))));
};

const hermite = (part, gap) => ({
  from: (1 + 2 * part) * (1 - part) ** 2,
  leaving: part * (1 - part) ** 2 * gap,
  to: part * part * (3 - 2 * part),
  arriving: part * part * (part - 1) * gap,
});

/** Плавная кривая через ключи [время, ...векторы] без перелётов за значения ключей. */
export const createCurve = (keys) => {
  const times = keys.map(([time]) => time);
  const points = keys.map(([, ...vectors]) => vectors.flat());
  const gaps = times.slice(1).map((time, i) => time - times[i]);
  const slopes = slopesAt(points, gaps);
  return (time) => {
    if (time <= times[0]) return points[0];
    const next = times.findIndex((at) => at > time);
    if (next < 0) return points[points.length - 1];
    const last = next - 1;
    const { from, leaving, to, arriving } = hermite((time - times[last]) / gaps[last], gaps[last]);
    return points[last].map((value, axis) =>
      from * value + leaving * slopes[last][axis] + to * points[next][axis] + arriving * slopes[next][axis]);
  };
};

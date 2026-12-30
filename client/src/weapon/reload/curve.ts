/** ключ кривой: секунда и сдвиги */
export type CurveKey = [time: number, ...vectors: number[][]];

const slopeBetween = (before: number, after: number, left: number, right: number) => {
  if (before * after <= 0) return 0;
  const [beforeWeight, afterWeight] = [2 * right + left, right + 2 * left];
  return (beforeWeight + afterWeight) / (beforeWeight / before + afterWeight / after);
};

const slopesAt = (points: number[][], gaps: number[]) => {
  const rates = gaps.map((gap: number, i: number) => points[i].map((value: number, axis: number) => (points[i + 1][axis] - value) / gap));
  const isEnd = (i: number) => i === 0 || i === points.length - 1;
  return points.map((point, i: number) => point.map((_, axis: number) =>
    (isEnd(i) ? 0 : slopeBetween(rates[i - 1][axis], rates[i][axis], gaps[i - 1], gaps[i]))));
};

const hermite = (part: number, gap: number) => ({
  from: (1 + 2 * part) * (1 - part) ** 2,
  leaving: part * (1 - part) ** 2 * gap,
  to: part * part * (3 - 2 * part),
  arriving: part * part * (part - 1) * gap,
});

/** Плавная кривая через ключи [время, ...векторы] без перелётов за значения ключей. */
export const createCurve = (keys: CurveKey[]) => {
  const times = keys.map(([time]) => time);
  const points = keys.map(([, ...vectors]) => vectors.flat());
  const gaps = times.slice(1).map((time: number, i: number) => time - times[i]);
  const slopes = slopesAt(points, gaps);
  return (time: number) => {
    if (time <= times[0]) return points[0];
    const next = times.findIndex((at: number) => at > time);
    if (next < 0) return points[points.length - 1];
    const last = next - 1;
    const { from, leaving, to, arriving } = hermite((time - times[last]) / gaps[last], gaps[last]);
    return points[last].map((value: number, axis: number) =>
      from * value + leaving * slopes[last][axis] + to * points[next][axis] + arriving * slopes[next][axis]);
  };
};

// @ts-nocheck
import { clamp } from '../shared/math.ts';

/** Кривая Эрмита по точкам [x, значение, наклон], за краями держит крайние значения. */
export const createCurve = (...keys) => (x: number) => {
  const at = clamp(x, keys[0][0], keys.at(-1)[0]);
  const next = Math.max(1, keys.findIndex(([edge]) => edge >= at));
  const [[x0, y0, slope0], [x1, y1, slope1]] = [keys[next - 1], keys[next]];
  const width = x1 - x0;
  const t = (at - x0) / width;
  const [t2, t3] = [t * t, t * t * t];
  return (2 * t3 - 3 * t2 + 1) * y0 + (t3 - 2 * t2 + t) * slope0 * width + (3 * t2 - 2 * t3) * y1 + (t3 - t2) * slope1 * width;
};

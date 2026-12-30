import { wrapAngle } from '../../../shared/angles.ts';
import { clamp } from '../../../shared/math.ts';
import type { PathPoint } from '../roads/route.ts';

const CORNER = { mild: 0.3, sharp: 1.5, fast: 21, slow: 7.5 };

const { abs, atan2, hypot, max, min, sqrt } = Math;

/** Место на пути через reach метров и направление пути в нём. */
export const walkPath = (points: Pick<PathPoint, 'place'>[], reach: number) => {
  let left = reach;
  for (let i = 1; i < points.length; i++) {
    const [from, to] = [points[i - 1].place, points[i].place];
    const length = hypot(to[0] - from[0], to[1] - from[1]);
    if (length < 1e-6) continue;
    const way = [(to[0] - from[0]) / length, (to[1] - from[1]) / length];
    if (left <= length || i === points.length - 1) return { place: [from[0] + way[0] * min(left, length), from[1] + way[1] * min(left, length)], way };
    left -= length;
  }
  return { place: points[0].place, way: [0, 1] };
};

/** Скорость, с которой ещё можно успеть затормозить перед поворотами пути. */
export const cornerSpeed = (points: Pick<PathPoint, 'place'>[]) => {
  let [passed, allowed, before] = [0, Infinity, null] as [number, number, number | null];
  for (let i = 1; i < points.length; i++) {
    const [from, to] = [points[i - 1].place, points[i].place];
    const heading = atan2(to[0] - from[0], to[1] - from[1]);
    const turn = before === null ? 0 : abs(wrapAngle(heading - before));
    if (turn > CORNER.mild) {
      const share = clamp((turn - CORNER.mild) / (CORNER.sharp - CORNER.mild), 0, 1);
      const speed = CORNER.fast + (CORNER.slow - CORNER.fast) * sqrt(share);
      allowed = min(allowed, sqrt(speed * speed + 2 * 6 * max(0, passed - 5)));
    }
    passed += hypot(to[0] - from[0], to[1] - from[1]);
    before = heading;
  }
  return allowed;
};

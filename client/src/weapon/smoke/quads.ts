import { WISP_LIFE } from './simulation.ts';
import type { Puff, Wisp } from './simulation.ts';

/** камера для дыма: проекция точки, приближение и стороны экрана */
interface SmokeView {
  toClip: (point: number[]) => number[];
  zoom: number;
  aspect: number;
}

interface WispSpot extends Wisp {
  width: number;
  alpha: number;
  clip: number[];
}

const SMOOTHING = 5;
const NEAREST = 0.05;
const CORNERS = [[-1, -1], [1, -1], [1, 1], [-1, -1], [1, 1], [-1, 1]];

const wispShape = ({ age, strength }: Wisp) => ({
  width: 0.006 + age * 0.03,
  alpha: 0.95 * strength * Math.min(1, age / 0.08) * (1 - age / WISP_LIFE) ** 1.4,
});

const smoothed = (wisps: Wisp[], i: number) => {
  const reach = Math.min(SMOOTHING, i, wisps.length - 1 - i);
  const near = wisps.slice(i - reach, i + reach + 1).filter(({ trail }) => trail === wisps[i].trail);
  return wisps[i].at.map((_, axis: number) => near.reduce((sum, { at }) => sum + at[axis], 0) / near.length);
};

const joined = (spot?: WispSpot, near?: WispSpot) => spot && near && spot.trail === near.trail && spot.clip[3] > NEAREST && near.clip[3] > NEAREST;

const onScreen = ({ clip }: WispSpot, aspect: number) => [(clip[0] / clip[3]) * aspect, clip[1] / clip[3]];

const sideways = (before: number[], after: number[]) => {
  const [x, y] = [after[0] - before[0], after[1] - before[1]];
  const length = Math.hypot(x, y);
  return length > 1e-5 ? [-y / length, x / length] : [1, 0];
};

const wispEdge = (spots: WispSpot[], i: number, { zoom, aspect }: SmokeView, color: number[]) => {
  const spot = spots[i];
  const [before, after] = [spots[i - 1], spots[i + 1]].map((near) => onScreen(joined(spot, near) ? near : spot, aspect));
  const side = sideways(before, after);
  const reach = spot.width * zoom;
  return [-1, 1].map((across) => [
    spot.clip[0] + (side[0] / aspect) * reach * across, spot.clip[1] + side[1] * reach * across, 0, spot.clip[3],
    ...color, spot.alpha, across, spot.mark * 7,
  ]);
};

export const wispQuads = (wisps: Wisp[], view: SmokeView, color: number[]) => {
  const spots = wisps.map((wisp, i: number) => ({ ...wisp, ...wispShape(wisp), clip: view.toClip(smoothed(wisps, i)) }));
  const edges = spots.map((_, i: number) => wispEdge(spots, i, view, color));
  return edges.slice(1).flatMap(([nextLeft, nextRight], i: number) => {
    if (!joined(spots[i], spots[i + 1])) return [];
    const [left, right] = edges[i];
    return [left, right, nextRight, left, nextRight, nextLeft].flat();
  });
};

const puffQuad = ({ at, age, life, size, seed }: Puff, { toClip, zoom, aspect }: SmokeView, color: number[]) => {
  const clip = toClip(at);
  if (clip[3] < NEAREST) return [];
  const reach = (size + Math.sqrt(age) * 0.13) * zoom;
  const alpha = 0.3 * Math.min(1, age / 0.03) * (1 - age / life) ** 1.5;
  const [sin, cos] = [Math.sin(seed + age), Math.cos(seed + age)];
  return CORNERS.flatMap(([u, v]) => [
    clip[0] + ((u * cos - v * sin) * reach) / aspect, clip[1] + (u * sin + v * cos) * reach, 0, clip[3], ...color, alpha, u, v,
  ]);
};

export const puffQuads = (puffs: Puff[], view: SmokeView, color: number[]) => puffs.flatMap((puff) => puffQuad(puff, view, color));

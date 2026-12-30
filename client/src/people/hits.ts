import { clamp } from '../shared/math.ts';

/** стоящий человек для пуль: середина, низ, рост и толщина */
export interface Cylinder {
  x: number;
  z: number;
  bottom: number;
  height: number;
  radius: number;
}

const PARALLEL = 1e-6;

const dot = (left: number[], right: number[]) => left[0] * right[0] + left[1] * right[1] + left[2] * right[2];

/** Расстояние вдоль луча до стоящего цилиндра или null. Строго вертикальный луч считается промахом. */
export const hitCylinder = (from: number[], dir: number[], { x, z, bottom, height, radius }: Cylinder) => {
  const [dx, dz] = [from[0] - x, from[2] - z];
  const steep = dir[0] ** 2 + dir[2] ** 2;
  const approach = dx * dir[0] + dz * dir[2];
  const outside = dx * dx + dz * dz - radius * radius;
  const root = approach * approach - steep * outside;
  if (steep < PARALLEL || root < 0) return null;
  const near = Math.max(0, (-approach - Math.sqrt(root)) / steep);
  const far = (-approach + Math.sqrt(root)) / steep;
  if (far < 0) return null;
  const [enter, leave] = [near, far].map((distance) => from[1] + dir[1] * distance);
  const [low, high] = [Math.min(enter, leave), Math.max(enter, leave)];
  return high < bottom || low > bottom + height ? null : near;
};

/** Расстояние вдоль луча до капсулы, натянутой от ног к голове, или null. */
export const hitCapsule = (from: number[], dir: number[], foot: number[], head: number[], radius: number) => {
  const axis = head.map((value: number, i: number) => value - foot[i]);
  const gap = from.map((value: number, i: number) => value - foot[i]);
  const [axisAxis, axisDir, axisGap, dirGap] = [dot(axis, axis), dot(axis, dir), dot(axis, gap), dot(dir, gap)];
  const flat = axisAxis - axisDir * axisDir;
  const along = clamp(flat > PARALLEL ? (axisGap - axisDir * dirGap) / flat : 0, 0, 1);
  const distance = along * axisDir - dirGap;
  if (distance < 0) return null;
  const miss = Math.hypot(...gap.map((value: number, i: number) => value + dir[i] * distance - axis[i] * along));
  return miss < radius ? Math.max(0, distance - Math.sqrt(radius * radius - miss * miss)) : null;
};

import { isInAir } from '../../shared/air-mode.ts';
import { wrapAngle } from '../../shared/angles.ts';
import { headingOf } from '../../shared/heading.ts';
import { clamp } from '../../shared/math.ts';
import { approach } from '../../shared/smoothing.ts';
import type { Mover } from '../../shared/heading.ts';
import type { Point } from '../../shared/point.ts';

/** кто рядом: игрок, сосед или бот */
export interface Flyer extends Point, Mover {
  id: number;
  mode: string;
  height: number;
  dead?: boolean | number;
  bank?: number;
  /** скорость поворота */
  spin?: number;
  /** насколько раскрыт купол, от 0 до 1; без него раскрывается сам */
  canopy?: number;
}

/** параплан: место плеч, курс, крен и раскрытие */
export interface Wing extends Point {
  id: number;
  shoulders: number;
  heading: number;
  bank: number;
  open: number;
  /** под ним летят, иначе складывается на земле */
  flying: boolean;
}

const SHOULDERS = 1.42;
const OPENING = 1.1;
const FOLDING = 1.3;
const CLOSING = 0.4;
const BEHIND = 3.5;
const TURNING = 5;
const LEANING = 4;
const STEEPEST = 0.7;
const LEAN = 0.65;

const { cos, sin } = Math;

/** Крен по скорости поворота: вправо больше нуля. */
export const bankOf = ({ spin = 0 }: Pick<Flyer, 'spin'>) => clamp(spin * LEAN, -STEEPEST, STEEPEST);

export const shouldersOf = ({ x, y, height }: Pick<Flyer, 'x' | 'y' | 'height'>) => ({ x, y, shoulders: height + SHOULDERS });

/** Парапланы всех, кто летит. Раскрываются и складываются в полёте, а после посадки складываются за спиной. */
export const createGliders = () => {
  const wings = new Map<number, Wing>();
  let aboard = new Set<number>();

  const fly = (wing: Wing, flyer: Flyer, dt: number) => {
    const heading = headingOf(flyer);
    Object.assign(wing, {
      flying: true,
      ...shouldersOf(flyer),
      heading: wing.heading + wrapAngle(heading - wing.heading) * approach(dt, TURNING),
      bank: wing.bank + ((flyer.bank ?? bankOf(flyer)) - wing.bank) * approach(dt, LEANING),
      open: flyer.canopy ?? clamp(wing.open + (flyer.mode === 'fall' ? -dt / CLOSING : dt / OPENING), 0, 1),
    });
  };

  const fold = (wing: Wing, dt: number) => {
    const left = Math.max(0, wing.open - dt / FOLDING);
    const step = (wing.open - left) * BEHIND;
    Object.assign(wing, { flying: false, open: left, x: wing.x - sin(wing.heading) * step, y: wing.y - cos(wing.heading) * step, shoulders: wing.shoulders - step * 0.8 });
  };

  return {
    /** flyers: все, кто рядом, с режимом. Возвращает парапланы, которые сейчас видно. */
    step(flyers: Flyer[], dt: number) {
      const gliding = new Map(flyers.filter(({ mode, dead }) => isInAir(mode) && !dead).map((flyer) => [flyer.id, flyer]));
      for (const [id, flyer] of gliding) {
        if (!wings.has(id)) wings.set(id, { id, heading: headingOf(flyer), bank: 0, open: Number(flyer.mode === 'glide' && !aboard.has(id)) } as Wing);
        fly(wings.get(id)!, flyer, dt);
      }
      for (const [id, wing] of wings) {
        if (gliding.has(id)) continue;
        fold(wing, dt);
        if (!wing.open) wings.delete(id);
      }
      aboard = new Set(flyers.filter(({ mode }) => mode === 'plane').map(({ id }) => id));
      return [...wings.values()].filter(({ open }) => open).map((wing) => ({ ...wing }));
    },
  };
};

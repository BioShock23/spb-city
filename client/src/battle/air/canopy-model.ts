import { createShape, wingSection } from './shape.ts';
import type { Quad } from './shape.ts';

/** стропа: откуда, куда и какая доля пути от подвески к куполу у её концов */
type Line = [from: number[], to: number[], low: number, high: number];

export const CELLS = 19;
export const KIND = { cloth: 0, line: 1, strap: 2, seat: 3, pilot: 4 };

const SLICES = 4;
const ARC = 1.06;
const RADIUS = 5;
const CHORD = 2.9;
const BULGE = 0.075;
/** Подвеска: место плеч человека, от него считается всё остальное. */
const HANG = 6.6;
const SECTION = wingSection(0.17, 9);
const RISER = [0.24, 0.12, -0.04];
const HAND = [0.33, 0.42, -0.2];
const FORK = 0.68;

const { cos, max, min, PI, sin, sqrt } = Math;

const chordAt = (span: number) => CHORD * sqrt(max(0.08, 1 - (0.94 * span) ** 2));

/** Точка крыла. span: от -1 слева до 1 справа, along: по хорде от 0 спереди до 1, up: над хордой в метрах. Оси: x вправо, y вверх, -z вперёд. */
export const wingPoint = (span: number, along: number, up = 0) => {
  const angle = span * ARC;
  const chord = chordAt(span);
  return [sin(angle) * (RADIUS + up), HANG - RADIUS + cos(angle) * (RADIUS + up), -0.95 + (CHORD - chord) * 0.42 + along * chord];
};

/** Стропы: куда цепляются к крылу по размаху и хорде и где собираются в подвеске. Тормозные идут к рукам. */
export const createLines = (): Line[] =>
  [1, -1].flatMap((side) => {
    const rows = [0.12, 0.42, 0.72].map((along) => ({ along, low: RISER, forks: [0.16, 0.48, 0.8], fan: [-0.11, 0, 0.11] }));
    const brake = { along: 0.99, low: HAND, forks: [0.4, 0.76], fan: [-0.14, 0, 0.14] };
    return [...rows, brake].flatMap(({ along, low, forks, fan }) =>
      forks.flatMap((span): Line[] => {
        const start = [side * low[0], low[1], low[2]];
        const top = wingPoint(side * span, along);
        const knot = start.map((value, i) => value + (top[i] - value) * FORK);
        return [[start, knot, 0, FORK], ...fan.map((step): Line => [knot, wingPoint(side * min(0.97, span + step), along), FORK, 1])];
      }));
  });

/**
 * Купол, стропы, подвеска и простая фигурка на случай, когда настоящую движок не рисует, одной сеткой.
 * look вершины: вид поверхности, секция с долей внутри неё (у строп край ленты), место по хорде, доля пути от подвески к куполу.
 */
export const createCanopyShape = () => {
  const shape = createShape();
  const steps = CELLS * SLICES;
  const rows = Array.from({ length: steps + 1 }, (_, i) => {
    const span = -1 + (2 * i) / steps;
    const full = BULGE * sin(((i % SLICES) / SLICES) * PI) * sqrt(max(0, 1 - span * span * 0.8));
    return SECTION.map(([along, up]) => wingPoint(span, along, up * chordAt(span) + Math.sign(up) * full * min(1, along * 6) * (1 - along ** 4)));
  });
  for (let cell = 0; cell < CELLS; cell++)
    shape.surface(rows.slice(cell * SLICES, (cell + 1) * SLICES + 1), (step: number, i: number) => [KIND.cloth, cell + 0.001 + (0.998 * step) / SLICES, SECTION[i][1] < 0 ? -SECTION[i][0] : SECTION[i][0], 1], { closed: true });
  for (const end of [rows[0], rows.at(-1)!]) shape.face(end, [KIND.cloth, 0.5, 0.5, 1]);

  const ribbon = (from: number[], to: number[], low: number, high: number, kind: number) => {
    const along = to.map((value: number, i: number) => value - from[i]);
    const ids = ([[from, -1, low], [from, 1, low], [to, 1, high], [to, -1, high]] as [number[], number, number][]).map(([point, side, share]) => shape.vertex(point, along, [kind, side, 0, share]));
    shape.quad(...(ids as Quad));
  };
  for (const [from, to, low, high] of createLines()) ribbon(from, to, low, high, KIND.line);
  for (const side of [1, -1]) ribbon([side * 0.19, -0.42, 0.02], [side * RISER[0], RISER[1], RISER[2]], 0, 0, KIND.strap);

  const seat = [KIND.seat, 0, 0, 0];
  shape.box([0, -0.4, 0.27], [0.4, 0.62, 0.2], seat);
  shape.box([0, -0.68, 0.02], [0.4, 0.12, 0.5], seat);

  const pilot = (part: number) => [KIND.pilot, part, 0, 0];
  shape.box([0, -0.28, 0.08], [0.4, 0.58, 0.22], pilot(0));
  shape.box([0, 0.16, 0.02], [0.17, 0.24, 0.2], pilot(1));
  for (const side of [1, -1]) {
    shape.tube([side * 0.24, -0.04, 0.05], HAND.map((value, axis) => (axis ? value : side * value)), 0.055, pilot(0), 5);
    shape.tube([side * 0.11, -0.52, 0], [side * 0.13, -0.46, -0.48], 0.085, pilot(2), 5);
    shape.tube([side * 0.13, -0.46, -0.48], [side * 0.13, -0.86, -0.66], 0.065, pilot(2), 5);
  }
  return shape.data;
};

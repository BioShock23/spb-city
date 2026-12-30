import { createShape, outline, paint, wingSection } from './shape.ts';
import type { Section } from './shape.ts';

/** крыло: размах в одну сторону, хорда, где передний край, высота, насколько поднят кончик */
interface WingSpec {
  span: number;
  chord: number;
  front: number;
  y: number;
  rise: number;
  thickness: number;
}

/** Что шейдер делает с поверхностью. */
export const KIND = { paint: 0, body: 1, glass: 2, blade: 3, light: 4, cloth: 5 };

const [CREAM, RED, DARK, STEEL, TYRE] = ['#ece7d8', '#c5281c', '#1a1c1f', '#8d9298', '#141414'].map(paint);
const SIDES = 28;

const BODY = [
  { at: 3.75, width: 0.8, height: 0.84, power: 2.2 },
  { at: 3.3, width: 0.84, height: 0.98, power: 2.8 },
  { at: 2.4, width: 0.87, height: 1.08, power: 3.6 },
  { at: 1, width: 0.88, height: 1.1, power: 4 },
  { at: -1.4, width: 0.86, height: 1.08, power: 4 },
  { at: -2.6, y: 0.06, width: 0.74, height: 0.96, power: 3.4 },
  { at: -4, y: 0.2, width: 0.5, height: 0.72, power: 2.8 },
  { at: -5.4, y: 0.34, width: 0.28, height: 0.48, power: 2.4 },
  { at: -6.5, y: 0.44, width: 0.08, height: 0.26, power: 2 },
];
const COWL = [
  { at: 3.72, width: 0.66, height: 0.66 },
  { at: 3.72, width: 0.86, height: 0.86 },
  { at: 4.3, width: 0.89, height: 0.89 },
  { at: 5, width: 0.87, height: 0.87 },
  { at: 5.36, width: 0.78, height: 0.78 },
  { at: 5.48, width: 0.66, height: 0.66 },
  { at: 5.3, width: 0.58, height: 0.58 },
];
const COCKPIT = [
  { at: 3.42, y: 0.82, width: 0.5, height: 0.06 },
  { at: 3.05, y: 0.82, width: 0.82, height: 0.42, power: 2.6 },
  { at: 2.7, y: 0.84, width: 0.96, height: 0.56, power: 3 },
  { at: 2, y: 0.84, width: 0.96, height: 0.56, power: 3 },
  { at: 1.5, y: 0.84, width: 0.72, height: 0.4, power: 3 },
];

const PROPELLER = 5.78;
const BLADES = 4;
/** Насколько самолёт крупнее настоящего: так его проще найти в небе. */
export const SIZE = 1.25;

/** Форма самолёта. look вершины: цвет и вид поверхности. */
export const createPlaneShape = () => {
  const shape = createShape();
  const look = (color: number[], kind = KIND.paint) => [...color, kind];

  const hull = (sections: Section[], extra: number[]) => shape.surface(sections.map((section) => outline(section, SIDES)), () => extra, { closed: true });

  /** Крыло от кончика до кончика: у края хорда скругляется, концы красные. */
  const wing = ({ span, chord, front, y, rise, thickness }: WingSpec) => {
    const section = wingSection(thickness, 9);
    const steps = [-1, -0.985, -0.95, -0.9, -0.8, -0.6, -0.3, 0, 0.3, 0.6, 0.8, 0.9, 0.95, 0.985, 1];
    const rows = steps.map((share) => {
      const size = chord * Math.sqrt(1 - Math.max(0, (Math.abs(share) - 0.88) / 0.125) ** 2 * 0.92);
      return section.map(([along, up]) => [share * span, y + Math.abs(share) * rise + up * size, -(front - (chord - size) * 0.4) + along * size]);
    });
    shape.surface(rows, (row: number) => look(Math.abs(steps[row]) > 0.89 ? RED : CREAM, KIND.cloth), { closed: true });
  };

  const fin = () => {
    const edge = [[-4.3, 0.75], [-4.75, 1.5], [-5.15, 2.25], [-5.6, 2.62], [-6.15, 2.62], [-6.55, 2.2], [-6.72, 1.4], [-6.7, 0.35]];
    for (const side of [1, -1]) {
      const points = edge.map(([at, y]) => [side * 0.055, y, -at]);
      shape.face(side > 0 ? points : points.reverse(), look(RED));
    }
    shape.surface(edge.map(([at, y]) => [-0.055, 0, 0.055].map((x) => [x, y + (x ? 0 : 0.05), -at + (x ? 0 : 0.05 * Math.sign(-5.6 - at))])), () => look(RED));
  };

  const strut = (side: number) => {
    const [bottom, top] = [-0.72, 1.62];
    const plate = [[bottom, 0.62], [-0.45, 0.24], [0.45, 0.16], [1.3, 0.24], [top, 0.66]];
    for (const face of [-1, 1])
      shape.surface(plate.map(([y, half]) => [-1, 0, 1].map((k) => [side * 5.5 + face * (k ? 0 : 0.05), y, -0.75 + k * half * face])), () => look(CREAM));
  };

  const wheel = ([x, y, z]: number[], radius: number, width: number) => {
    shape.tube([x - width / 2, y, z], [x + width / 2, y, z], radius, look(TYRE), 14);
    shape.tube([x - width / 2 - 0.02, y, z], [x + width / 2 + 0.02, y, z], radius * 0.5, look(STEEL), 10);
  };

  hull(BODY, look(CREAM, KIND.body));
  hull(COWL, look(RED));
  shape.face(outline({ at: 5.2, width: 0.62, height: 0.62 }, SIDES), look(DARK));
  for (let i = 0; i < 9; i++) {
    const [s, c] = [Math.sin((i / 9) * 2 * Math.PI), Math.cos((i / 9) * 2 * Math.PI)];
    shape.tube([s * 0.2, c * 0.2, -5.22], [s * 0.54, c * 0.54, -5.22], 0.075, look(STEEL), 5);
  }
  hull(COCKPIT, look(CREAM, KIND.glass));

  wing({ span: 9.1, chord: 2.4, front: 2, y: 1.5, rise: 0.3, thickness: 0.13 });
  wing({ span: 7.1, chord: 2, front: 1.75, y: -0.86, rise: 0.26, thickness: 0.13 });
  shape.box([0, 1.24, -0.85], [0.7, 0.5, 1.9], look(CREAM));
  wing({ span: 3.5, chord: 1.55, front: -4.75, y: 0.6, rise: 0, thickness: 0.09 });
  fin();

  for (const side of [1, -1]) {
    strut(side);
    for (const z of [-1.4, -0.2]) {
      shape.tube([side * 0.8, -0.8, z], [side * 5.4, 1.62, z], 0.018, look(DARK), 3);
      shape.tube([side * 0.4, 1.45, z], [side * 5.4, -0.68, z], 0.018, look(DARK), 3);
    }
    shape.tube([side * 0.35, 0.3, 5.1], [side * 2, 0.58, 5.4], 0.035, look(CREAM), 5);
    shape.tube([side * 0.6, -0.9, -1.7], [side * 1.45, -2.05, -1.9], 0.09, look(CREAM), 7);
    shape.tube([side * 0.6, -0.9, -0.3], [side * 1.42, -2.02, -1.85], 0.06, look(CREAM), 6);
    wheel([side * 1.62, -2.1, -1.9], 0.46, 0.28);
    shape.tube([side * 0.62, -0.55, -3.9], [side * 0.68, -0.72, -2.9], 0.09, look(DARK), 7);
  }
  shape.tube([0, -0.1, 5.4], [0, -0.55, 5.9], 0.05, look(CREAM), 6);
  wheel([0, -0.62, 5.95], 0.22, 0.14);

  shape.tube([0, 0, -5.2], [0, 0, -PROPELLER - 0.1], 0.13, look(STEEL, KIND.blade), 10);
  shape.tube([0, 0, -PROPELLER - 0.1], [0, 0, -PROPELLER - 0.42], 0.17, look(RED, KIND.blade), 12, 0.02);
  for (let i = 0; i < BLADES; i++) {
    const [s, c] = [Math.sin((i / BLADES) * 2 * Math.PI), Math.cos((i / BLADES) * 2 * Math.PI)];
    const at = (along: number, wide: number, z: number) => [s * along + c * wide, c * along - s * wide, -PROPELLER + z];
    const steps = [[0.12, 0.05], [0.5, 0.12], [1.1, 0.14], [1.55, 0.13], [1.62, 0.13], [1.8, 0.09]];
    shape.surface(steps.map(([along, half]) => [at(along, -half, 0.06), at(along, 0, -0.03), at(along, half, -0.06)]), (row: number) => look(row > 3 ? paint('#e8b52a') : DARK, KIND.blade));
  }

  for (const [side, color] of [[-1, [1, 0.05, 0.03]], [1, [0.05, 1, 0.25]]] as [number, number[]][]) shape.box([side * 9.08, 1.82, -0.95], [0.16, 0.12, 0.3], look(color, KIND.light));
  shape.box([0, 2.68, 5.85], [0.1, 0.12, 0.24], look([1, 0.95, 0.85], KIND.light));
  return shape.data;
};

export const PROPELLER_DISC = { at: PROPELLER, radius: 1.82 };

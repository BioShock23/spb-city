import { ironColor } from './colors.ts';
import type { PropShape } from '../../../shared/geometry/prop-shape.ts';

/** подъезд с козырьком и лавкой */
export const drawPorch = (shape: PropShape) => {
  const concreteColor = [0.36, 0.35, 0.34, 0];
  shape.box(0, 0, 0.9, 2.6, 0.18, 1.8, concreteColor);
  shape.box(0, 0, 2, 2.6, 0.09, 0.5, concreteColor);
  shape.box(0, 2.62, 0.85, 2.7, 0.16, 1.9, concreteColor);
  for (const x of [-1.2, 1.2]) {
    shape.box(x, 0.18, 1.6, 0.1, 2.45, 0.1, [0.12, 0.14, 0.15, 0]);
  }
  shape.box(1.05, 0.18, 0.5, 0.5, 0.75, 0.5, [0.1, 0.13, 0.11, 0]);
  shape.box(-2.3, 0, 1.6, 1.7, 0.42, 0.4, [0.27, 0.17, 0.09, 0]);
  shape.box(0, 2.5, 0.6, 0.3, 0.08, 0.3, [1, 0.8, 0.5, 0.7]);
};

/** скамейка с урной */
export const drawBench = (shape: PropShape) => {
  const woodColor = [0.24, 0.15, 0.08, 0];
  for (const x of [-0.75, 0.75]) {
    shape.box(x, 0, 0, 0.07, 0.42, 0.42, ironColor);
    shape.box(x, 0.42, -0.2, 0.06, 0.42, 0.06, ironColor);
  }
  for (let slatIndex = 0; slatIndex < 4; slatIndex++) {
    shape.box(0, 0.42, -0.15 + slatIndex * 0.115, 1.9, 0.035, 0.09, woodColor);
  }
  for (let slatIndex = 0; slatIndex < 3; slatIndex++) {
    shape.box(0, 0.52 + slatIndex * 0.13, -0.235 - slatIndex * 0.02, 1.9, 0.09, 0.03, woodColor);
  }
  shape.cylinder(
    1.55,
    0,
    0,
    [
      [0.2, 0],
      [0.24, 0.62],
      [0.26, 0.64],
    ],
    [0.05, 0.07, 0.06, 0],
    9,
  );
};

import type { PropShape } from '../../../shared/geometry/prop-shape.ts';

const pedestalColor = [0.33, 0.25, 0.22, 0];

const bronzeColor = [0.075, 0.095, 0.08, 0];

/** бронзовая фигура в рост или бюст */
const addFigure = (shape: PropShape, baseY: number, scale: number, isBust: number) => {
  if (!isBust) {
    shape.cylinder(
      0,
      baseY,
      0,
      [
        [0.2 * scale, 0],
        [0.2 * scale, 0.1 * scale],
        [0.17 * scale, 0.9 * scale],
      ],
      bronzeColor,
      9,
      1,
      0.75,
    );
    shape.box(0, baseY, 0, 0.7 * scale, 0.08 * scale, 0.6 * scale, bronzeColor);
  }
  shape.cylinder(
    0,
    baseY + (isBust ? 0 : 0.85 * scale),
    0,
    isBust
      ? [
          [0.16 * scale, 0],
          [0.3 * scale, 0.22 * scale],
          [0.3 * scale, 0.42 * scale],
          [0.1 * scale, 0.55 * scale],
          [0.08 * scale, 0.62 * scale],
        ]
      : [
          [0.2 * scale, 0],
          [0.19 * scale, 0.25 * scale],
          [0.25 * scale, 0.55 * scale],
          [0.22 * scale, 0.66 * scale],
          [0.08 * scale, 0.74 * scale],
          [0.07 * scale, 0.8 * scale],
        ],
    bronzeColor,
    10,
    1,
    0.62,
  );
  shape.cylinder(
    0,
    baseY + (isBust ? 0.58 : 1.6) * scale,
    0.01,
    [
      [0.04 * scale, 0],
      [0.1 * scale, 0.05 * scale],
      [0.118 * scale, 0.15 * scale],
      [0.1 * scale, 0.25 * scale],
      [0.03 * scale, 0.3 * scale],
    ],
    bronzeColor,
    9,
    0.9,
    1,
  );
  if (!isBust) {
    for (const side of [-1, 1]) {
      shape.cylinder(
        side * 0.29 * scale,
        baseY + 0.85 * scale,
        side > 0 ? 0.1 * scale : 0,
        [
          [0.05 * scale, 0],
          [0.075 * scale, 0.35 * scale],
          [0.08 * scale, 0.62 * scale],
          [0.03 * scale, 0.7 * scale],
        ],
        bronzeColor,
        6,
      );
    }
  }
};

/** памятник в рост на ступенчатом постаменте */
export const drawStatue = (shape: PropShape) => {
  shape.box(0, 0, 0, 3.4, 0.35, 3.4, pedestalColor);
  shape.box(0, 0.35, 0, 2, 0.4, 2, pedestalColor);
  shape.box(0, 0.75, 0, 1.5, 2.1, 1.5, pedestalColor, 0.93, 0.93);
  shape.box(0, 2.85, 0, 1.7, 0.2, 1.7, pedestalColor);
  addFigure(shape, 3.05, 1.45, 0);
};

/** бюст на постаменте */
export const drawBust = (shape: PropShape) => {
  shape.box(0, 0, 0, 1.3, 0.25, 1.3, pedestalColor);
  shape.box(0, 0.25, 0, 0.72, 1.55, 0.72, pedestalColor, 0.85, 0.85);
  addFigure(shape, 1.8, 1.15, 1);
};

import type { PropShape } from '../../../shared/geometry/prop-shape.ts';

const lampPostColor = [0.035, 0.045, 0.042, 0];

const lampGlowColor = [1, 0.78, 0.42, 0.7];

/** двухрожковый фонарь Невского */
export const drawNevskyLamp = (shape: PropShape) => {
  shape.cylinder(
    0,
    0.1,
    0,
    [
      [0.36, 0],
      [0.36, 0.16],
      [0.27, 0.24],
      [0.23, 0.8],
      [0.29, 0.9],
      [0.29, 1],
      [0.15, 1.12],
      [0.24, 1.4],
      [0.24, 1.5],
      [0.13, 1.62],
      [0.12, 2.4],
      [0.09, 2.5],
      [0.075, 5.3],
      [0.12, 5.4],
      [0.12, 5.52],
      [0.07, 5.6],
      [0.055, 8.9],
      [0.11, 9],
      [0.11, 9.1],
      [0.03, 9.2],
      [0.07, 9.45],
      [0.005, 9.8],
    ],
    lampPostColor,
    8,
  );
  for (const side of [1, -1]) {
    const armPoints = [
      [0, 7.6],
      [0.22, 8.35],
      [0.55, 8.85],
      [0.98, 8.98],
    ];
    shape.loft(
      armPoints.map(([x, y]) => [
        [side * x, y - 0.05, -0.035],
        [side * x, y + 0.05, -0.035],
        [side * x, y + 0.05, 0.035],
        [side * x, y - 0.05, 0.035],
      ]),
      lampPostColor,
    );
    shape.cylinder(
      side * 0.98,
      8.1,
      0,
      [
        [0.04, 1.12],
        [0.05, 0.9],
        [0.03, 0.86],
        [0.03, 0.62],
        [0.1, 0.56],
        [0.24, 0.34],
        [0.26, 0.26],
        [0.2, 0.24],
      ].reverse(),
      lampPostColor,
      8,
    );
    shape.cylinder(
      side * 0.98,
      7.98,
      0,
      [
        [0.02, 0],
        [0.14, 0.08],
        [0.2, 0.22],
        [0.19, 0.37],
      ],
      lampGlowColor,
      8,
    );
    shape.box(side * 0.5, 8.3, 0, 0.8, 0.03, 0.03, lampPostColor);
  }
};

/** фонарь Невского издали */
export const drawNevskyLampFar = (shape: PropShape) => {
  shape.cylinder(
    0,
    0.1,
    0,
    [
      [0.3, 0],
      [0.22, 0.9],
      [0.1, 1.5],
      [0.05, 9.4],
    ],
    lampPostColor,
    4,
  );
  shape.box(0, 8.95, 0, 2, 0.07, 0.05, lampPostColor);
  for (const side of [1, -1]) {
    shape.cylinder(
      side * 0.98,
      7.98,
      0,
      [
        [0.05, 0],
        [0.23, 0.4],
        [0.02, 0.72],
      ],
      lampGlowColor,
      4,
    );
  }
};

/** старинный фонарь издали */
export const drawOldLampFar = (shape: PropShape) => {
  shape.cylinder(
    0,
    0.1,
    0,
    [
      [0.17, 0],
      [0.1, 0.95],
      [0.055, 4.5],
    ],
    lampPostColor,
    4,
  );
  shape.cylinder(
    0,
    4.55,
    0,
    [
      [0.09, 0],
      [0.17, 0.43],
      [0.02, 0.7],
    ],
    lampGlowColor,
    4,
  );
};

/** старинный фонарь с гранёной колбой */
export const drawOldLamp = (shape: PropShape) => {
  shape.cylinder(
    0,
    0.1,
    0,
    [
      [0.2, 0],
      [0.2, 0.25],
      [0.13, 0.4],
      [0.13, 0.95],
      [0.08, 1.05],
      [0.055, 4.2],
      [0.09, 4.3],
      [0.03, 4.5],
    ],
    lampPostColor,
  );
  shape.cylinder(
    0,
    4.55,
    0,
    [
      [0.09, 0],
      [0.17, 0.42],
      [0.17, 0.44],
    ],
    lampGlowColor,
    6,
  );
  shape.cylinder(
    0,
    4.98,
    0,
    [
      [0.2, 0],
      [0.1, 0.14],
      [0.02, 0.3],
    ],
    lampPostColor,
    6,
  );
};

/** современный уличный фонарь */
export const drawModernLamp = (shape: PropShape) => {
  shape.cylinder(
    0,
    0,
    0,
    [
      [0.12, 0],
      [0.1, 1],
      [0.06, 8.4],
    ],
    [0.2, 0.21, 0.22, 0],
    6,
  );
  shape.box(0, 8.3, 0.9, 0.07, 0.07, 1.9, [0.2, 0.21, 0.22, 0]);
  shape.box(0, 8.22, 1.75, 0.26, 0.09, 0.62, [0.95, 0.8, 0.55, 0.7]);
};

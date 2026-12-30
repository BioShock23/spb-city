import type { PropShape } from '../../../shared/geometry/prop-shape.ts';

/** слуховое окно на крыше */
export const drawDormer = (shape: PropShape) => {
  const roofColor = [0.13, 0.125, 0.12, 0];
  const wallColor = [0.42, 0.38, 0.3, 0];
  shape.box(0, -0.35, -0.75, 1.1, 1.07, 1.5, wallColor);
  for (const side of [1, -1]) {
    const roofCorners = [
      [side * 0.74, 0.7, 0.14],
      [0, 1.2, 0.14],
      [0, 1.2, -2.8],
      [side * 0.74, 0.7, -1.7],
    ].map((position) => shape.addVertex(position, [side * 0.56, 0.83, 0], roofColor));
    shape.indices.push(roofCorners[0], roofCorners[1], roofCorners[2], roofCorners[0], roofCorners[2], roofCorners[3]);
  }
  {
    const gableCorners = [
      [-0.55, 0.72, 0.005],
      [0.55, 0.72, 0.005],
      [0, 1.16, 0.005],
    ].map((position) => shape.addVertex(position, [0, 0, 1], wallColor));
    shape.indices.push(gableCorners[0], gableCorners[1], gableCorners[2]);
  }
  {
    const windowCorners = [
      [-0.34, 0.08, 0.012],
      [0.34, 0.08, 0.012],
      [0.34, 0.68, 0.012],
      [-0.34, 0.68, 0.012],
    ].map((position) => shape.addVertex(position, [0, 0, 1], [0.022, 0.026, 0.032, 0]));
    shape.indices.push(windowCorners[0], windowCorners[1], windowCorners[2], windowCorners[0], windowCorners[2], windowCorners[3]);
  }
  shape.box(0, 0.06, 0.02, 0.05, 0.64, 0.03, wallColor);
  shape.box(0, 0.42, 0.02, 0.68, 0.05, 0.03, wallColor);
};

/** телевизионная антенна */
export const drawAntenna = (shape: PropShape) => {
  const metalColor = [0.16, 0.165, 0.17, 0];
  shape.cylinder(
    0,
    -0.4,
    0,
    [
      [0.025, 0],
      [0.018, 3.8],
    ],
    metalColor,
    5,
  );
  for (const [height, width] of [
    [2.2, 1.1],
    [2.5, 1],
    [2.8, 0.9],
    [3.1, 0.8],
  ]) {
    shape.box(0, height, 0, width, 0.025, 0.025, metalColor);
  }
  shape.box(0, 2.62, 0, 0.025, 0.03, 1, metalColor);
};

/** кирпичная труба */
export const drawChimney = (shape: PropShape) => {
  const brickColor = [0.33, 0.22, 0.17, 0.4];
  shape.box(0, 0, 0, 1, 1, 1, brickColor);
  shape.box(0, 1, 0, 1.12, 0.08, 1.12, [0.45, 0.43, 0.4, 0]);
};

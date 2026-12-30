import type { PropShape } from '../../../shared/geometry/prop-shape.ts';

const letterColor = [0.02, 0.13, 0.62, 0.7];

/** буква М над входом */
const addMetroLetter = (shape: PropShape, centerX: number, baseY: number, centerZ: number) => {
  const addStroke = (bottomEdge: number[], topEdge: number[]) => {
    for (const offsetZ of [0.03, -0.03]) {
      const corners = [
        [bottomEdge[0], bottomEdge[1]],
        [bottomEdge[2], bottomEdge[3]],
        [topEdge[0], topEdge[1]],
        [topEdge[2], topEdge[3]],
      ].map(([x, y]) => shape.addVertex([centerX + x, y + baseY, centerZ + offsetZ], [0, 0, Math.sign(offsetZ)], letterColor));
      shape.indices.push(corners[0], corners[1], corners[2], corners[0], corners[2], corners[3]);
    }
  };
  addStroke([-0.75, 0, -0.5, 0], [-0.32, 1.25, -0.5, 1.25]);
  addStroke([-0.5, 1.25, -0.32, 1.25], [0.08, 0.35, -0.08, 0.35]);
  addStroke([0.5, 1.25, 0.32, 1.25], [-0.08, 0.35, 0.08, 0.35]);
  addStroke([0.75, 0, 0.5, 0], [0.32, 1.25, 0.5, 1.25]);
};

/** вход в метро через двери дома */
export const drawMetroDoors = (shape: PropShape) => {
  const stoneColor = [0.36, 0.34, 0.32, 0.55];
  const glowColor = [0.05, 0.043, 0.032, 0.7];
  const metalColor = [0.3, 0.31, 0.32, 0];
  for (const x of [-2.45, 2.45]) {
    shape.box(x, -0.1, 0.18, 0.5, 3.2, 0.42, stoneColor);
  }
  shape.box(0, 2.62, 0.18, 4.5, 0.48, 0.42, stoneColor);
  shape.box(0, 3.1, 0.9, 5.5, 0.22, 1.85, [0.12, 0.13, 0.14, 0]);
  shape.box(0, -0.15, 1, 5.6, 0.22, 1.7, stoneColor);
  shape.box(0, 0.07, 0.1, 4.5, 2.55, 0.12, glowColor);
  for (let postIndex = 0; postIndex <= 4; postIndex++) {
    shape.box(-2.2 + postIndex * 1.1, 0.07, 0.18, 0.08, 2.55, 0.1, metalColor);
  }
  shape.box(0, 2.05, 0.18, 4.4, 0.07, 0.1, metalColor);
  for (let handleIndex = 0; handleIndex < 4; handleIndex++) {
    shape.box(-1.65 + handleIndex * 1.1, 1.02, 0.2, 0.9, 0.07, 0.05, [0.75, 0.55, 0.05, 0]);
  }
  shape.box(0, 2.95, 1.1, 4.6, 0.1, 0.12, [1, 0.86, 0.62, 0.7]);
  addMetroLetter(shape, 0, 3.36, 1.45);
};

/** лестница в подземный вестибюль */
export const drawMetroStairs = (shape: PropShape) => {
  const wallColor = [0.33, 0.28, 0.25, 0];
  const copingColor = [0.42, 0.37, 0.34, 0];
  for (const x of [-1.95, 1.95]) {
    shape.box(x, -0.1, 0, 0.36, 1.1, 7.4, wallColor);
    shape.box(x, 1, 0, 0.46, 0.1, 7.5, copingColor);
  }
  shape.box(0, -0.1, -3.52, 3.6, 1.1, 0.36, wallColor);
  shape.box(0, 1, -3.52, 3.6, 0.1, 0.46, copingColor);
  for (let stepIndex = 0; stepIndex < 16; stepIndex++) {
    const brightness = 0.3 * Math.pow(1 - stepIndex / 15, 1.7) + 0.004;
    const stepZ = 3.4 - stepIndex * 0.42;
    const corners = [
      [-1.77, stepZ],
      [1.77, stepZ],
      [1.77, stepZ - 0.42],
      [-1.77, stepZ - 0.42],
    ].map(([x, z], cornerIndex) =>
      shape.addVertex(
        [x, 0.03, z],
        [0, 1, 0],
        [
          brightness * (cornerIndex < 2 ? 1 : 0.45),
          brightness * 0.93 * (cornerIndex < 2 ? 1 : 0.45),
          brightness * 0.88 * (cornerIndex < 2 ? 1 : 0.45),
          0,
        ],
      ),
    );
    shape.indices.push(corners[0], corners[1], corners[2], corners[0], corners[2], corners[3]);
  }
  for (const x of [-1.72, 1.72]) {
    shape.box(x * 0.97, 0.75, 1.7, 0.05, 0.05, 3.6, [0.3, 0.31, 0.32, 0]);
  }
  shape.cylinder(
    1.95,
    1,
    3.45,
    [
      [0.06, 0],
      [0.05, 1.9],
    ],
    [0.2, 0.21, 0.22, 0],
    8,
  );
  addMetroLetter(shape, 1.95, 2.85, 3.45);
};

/** столб с буквой М */
export const drawMetroSign = (shape: PropShape) => {
  const addStroke = (bottomEdge: number[], topEdge: number[]) => {
    for (const offsetZ of [0.05, -0.05]) {
      const corners = [
        [bottomEdge[0], bottomEdge[1]],
        [bottomEdge[2], bottomEdge[3]],
        [topEdge[0], topEdge[1]],
        [topEdge[2], topEdge[3]],
      ].map(([x, y]) => shape.addVertex([x, y + 3, offsetZ], [0, 0, Math.sign(offsetZ)], letterColor));
      shape.indices.push(corners[0], corners[1], corners[2], corners[0], corners[2], corners[3]);
    }
  };
  shape.cylinder(
    0,
    0,
    0,
    [
      [0.1, 0],
      [0.08, 3.1],
    ],
    [0.2, 0.21, 0.22, 0],
    8,
  );
  addStroke([-0.86, 0, -0.52, 0], [-0.32, 1.35, -0.6, 1.35]);
  addStroke([-0.6, 1.35, -0.32, 1.35], [0.12, 0.3, -0.12, 0.3]);
  addStroke([0.6, 1.35, 0.32, 1.35], [-0.12, 0.3, 0.12, 0.3]);
  addStroke([0.86, 0, 0.52, 0], [0.32, 1.35, 0.6, 1.35]);
  shape.box(0, 3, 0, 1.9, 0.05, 0.16, [0.2, 0.21, 0.22, 0]);
};

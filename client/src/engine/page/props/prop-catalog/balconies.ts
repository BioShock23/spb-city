import { ironColor, stoneColor } from './colors.ts';
import type { PropShape } from '../../../shared/geometry/prop-shape.ts';

const slabColor = [0.5, 0.49, 0.46, 0];

const panelColor = [1, 1, 1, 0.2];

const frameColor = [0.62, 0.62, 0.6, 0];

const glassColor = [0, 0, 0, 0.3];

/** балкон с кованой решёткой издали */
export const drawIronBalconyFar = (shape: PropShape) => {
  shape.box(0, -0.16, 0.45, 1, 0.16, 0.95, stoneColor);
  for (const x of [-0.485, -0.24, 0, 0.24, 0.485]) {
    shape.box(x, 0, 0.88, 0.03, 0.92, 0.02, ironColor);
  }
  shape.box(0, 0.92, 0.88, 1, 0.06, 0.05, ironColor);
  for (const x of [-0.485, 0.485]) {
    shape.box(x, 0.92, 0.45, 0.03, 0.06, 0.88, ironColor);
  }
};

/** балкон с кованой решёткой */
export const drawIronBalcony = (shape: PropShape) => {
  shape.box(0, -0.16, 0.45, 1, 0.16, 0.95, stoneColor);
  for (const x of [-0.4, 0.4]) {
    shape.box(x, -0.5, 0.3, 0.09, 0.36, 0.5, stoneColor, 0.3);
  }
  const barCount = 11;
  for (let barIndex = 0; barIndex <= barCount; barIndex++) {
    shape.box(-0.48 + (0.96 * barIndex) / barCount, 0, 0.88, 0.012, 0.92, 0.022, ironColor);
  }
  for (const x of [-0.485, 0.485]) {
    for (let barIndex = 0; barIndex < 5; barIndex++) {
      shape.box(x, 0, 0.08 + 0.2 * barIndex, 0.014, 0.92, 0.022, ironColor);
    }
  }
  shape.box(0, 0.92, 0.88, 1, 0.05, 0.05, ironColor);
  shape.box(0, 0.1, 0.88, 1, 0.025, 0.025, ironColor);
  for (const x of [-0.485, 0.485]) {
    shape.box(x, 0.92, 0.45, 0.022, 0.05, 0.88, ironColor);
  }
};

/** открытый балкон панельного дома */
export const drawPanelBalcony = (shape: PropShape) => {
  shape.box(0, -0.12, 0.47, 1, 0.12, 0.96, slabColor);
  shape.box(0, 0.06, 0.92, 1, 0.9, 0.03, panelColor);
  for (const x of [-0.487, 0.487]) {
    shape.box(x, 0.06, 0.46, 0.012, 0.9, 0.92, panelColor);
  }
  shape.box(0, 0.96, 0.92, 1.01, 0.05, 0.06, slabColor);
};

/** застеклённый балкон панельного дома */
export const drawGlazedBalcony = (shape: PropShape) => {
  drawPanelBalcony(shape);
  shape.box(0, 1, 0.9, 0.98, 1.35, 0.02, glassColor);
  for (const x of [-0.48, 0.48]) {
    shape.box(x, 1, 0.45, 0.008, 1.35, 0.88, glassColor);
  }
  for (const x of [-0.485, -0.245, 0, 0.245, 0.485]) {
    shape.box(x, 1, 0.92, 0.02, 1.4, 0.05, frameColor);
  }
  shape.box(0, 2.36, 0.48, 1.03, 0.07, 1.02, frameColor);
  shape.box(0, 2, 0.92, 0.97, 0.04, 0.04, frameColor);
};

/** открытый балкон издали */
export const drawPanelBalconyFar = (shape: PropShape) => {
  shape.box(0, -0.12, 0.47, 1, 0.12, 0.96, slabColor);
  shape.box(0, 0, 0.5, 1, 0.98, 0.88, panelColor);
};

/** застеклённый балкон издали */
export const drawGlazedBalconyFar = (shape: PropShape) => {
  shape.box(0, -0.12, 0.47, 1, 0.12, 0.96, slabColor);
  shape.box(0, 0, 0.5, 1, 1, 0.88, panelColor);
  shape.box(0, 1, 0.49, 0.98, 1.36, 0.86, glassColor);
  shape.box(0, 2.36, 0.48, 1.03, 0.07, 1.02, frameColor);
};

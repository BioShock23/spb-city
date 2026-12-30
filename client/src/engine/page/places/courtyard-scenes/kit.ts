import { DEGREE, HIDDEN_PLACE, addSphereShape, addTubePath, ellipseRing, linearColor } from '../scene-kit.ts';
import { vectorLength } from '../../../shared/math/vector-length.ts';
import { clampUnit } from '../../../shared/math/scalar.ts';
import type { PropShape } from '../../../shared/geometry/prop-shape.ts';
import type { Stage } from '../scene-engine/stage.ts';
import type { DrawProp } from '../../../shared/geometry/prop-shape.ts';

/** фасадная стенка с карнизами и окнами позади сценки */
export const addHouseFacade = (stage: Stage, wallZ: number, width: number, height: number, wallColor: string, windows: number[][], options: { paint?: DrawProp } = {}) => {
  const paintWall = linearColor(wallColor);
  const trimColor = linearColor('#efe7d6');
  const glassColor = [0.03, 0.04, 0.05, 0.3];
  stage.mesh(
    {
      z: wallZ,
    },
    (painter: PropShape) => {
      painter.box(0, 0, 0, width, height, 0.16, paintWall);
      painter.box(0, 0, 0.05, width + 0.06, 0.7, 0.2, linearColor('#8d8578'));
      painter.box(0, height, 0.06, width + 0.3, 0.22, 0.5, trimColor);
      if (height > 5) {
        painter.box(0, 3.05, 0.05, width, 0.14, 0.16, trimColor);
      }
      for (const [windowX, windowY, windowWidth, windowHeight] of windows) {
        painter.box(windowX, windowY, 0.075, windowWidth + 0.24, windowHeight + 0.2, 0.05, trimColor);
        painter.box(windowX, windowY + 0.1, 0.09, windowWidth, windowHeight, 0.03, glassColor);
        painter.box(windowX, windowY + 0.1, 0.115, 0.05, windowHeight, 0.03, trimColor);
        painter.box(windowX, windowY + 0.1 + windowHeight * 0.62, 0.115, windowWidth, 0.05, 0.03, trimColor);
        painter.box(windowX, windowY - 0.06, 0.14, windowWidth + 0.36, 0.08, 0.2, trimColor);
      }
      if (options.paint) {
        options.paint(painter);
      }
    },
  );
};

/** бюст соседа в окне: причёска, колпак или бигуди */
export const createWindowNeighbor = (stage: Stage, variant: number) => {
  const bone = stage.bone(HIDDEN_PLACE);
  const skinColor = linearColor(['#d8a888', '#c89878', '#e0b498'][variant % 3]);
  const hairColor = linearColor(['#e8e4da', '#3a2414', '#c8a050', '#8a8f98'][variant % 4]);
  const clothColor = linearColor(['#f4f4f0', '#7ab0d8', '#e0a0b8', '#c8d890'][variant % 4]);
  stage.mesh(
    {
      bone,
    },
    (painter: PropShape) => {
      painter.loft(
        [ellipseRing(-0.35, 0, 0, 0.3, 0.14), ellipseRing(-0.1, 0, 0, 0.27, 0.13), ellipseRing(0.02, 0, 0, 0.09, 0.08)],
        clothColor,
        1,
      );
      addSphereShape(painter, 0, 0.2, 0, 0.15, skinColor, 10, 1.2);
      addSphereShape(painter, 0, 0.27, -0.04, 0.155, hairColor, 9, 0.95);
      for (const side of [-1, 1]) {
        addSphereShape(painter, side * 0.055, 0.22, 0.135, 0.02, [0.01, 0.01, 0.01, 0.1], 5);
      }
      painter.box(0, 0.1, 0.14, 0.09, 0.05, 0.02, linearColor('#5a1a1a'));
      if (variant % 4 == 0) {
        painter.cylinder(
          0,
          0.3,
          -0.03,
          [
            [0.165, 0],
            [0.13, 0.1],
            [0.04, 0.32],
            [0, 0.33],
          ],
          linearColor('#5a7ac0'),
          9,
        );
      }
      if (variant % 4 == 2) {
        for (let i = 0; i < 5; i++) {
          addTubePath(
            painter,
            [
              [-0.12 + i * 0.06, 0.4, 0.02],
              [-0.12 + i * 0.06, 0.4, 0.09],
            ],
            0.035,
            linearColor('#e0467a'),
            6,
          );
        }
      }
    },
  );
  return bone;
};

export const polylineLength = (points: number[][]) => {
  let total = 0;
  for (let i = 1; i < points.length; i++) {
    total += vectorLength(points[i][0] - points[i - 1][0], points[i][1] - points[i - 1][1]);
  }
  return total;
};

export const pointOnPolyline = (points: number[][], distance: number) => {
  let i = 0;
  for (distance = Math.max(0, distance); i < points.length - 2; i++) {
    const segmentLength = vectorLength(points[i + 1][0] - points[i][0], points[i + 1][1] - points[i][1]);
    if (distance <= segmentLength) {
      break;
    }
    distance -= segmentLength;
  }
  const dx = points[i + 1][0] - points[i][0];
  const dz = points[i + 1][1] - points[i][1];
  const lastLength = vectorLength(dx, dz);
  const t = clampUnit(distance / lastLength);
  return [points[i][0] + dx * t, points[i][1] + dz * t, Math.atan2(dx, dz) / DEGREE];
};

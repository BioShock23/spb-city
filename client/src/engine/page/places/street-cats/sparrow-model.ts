import { catRingXY, mergeSkinnedParts } from './skinned-parts.ts';
import type { PropShape } from '../../../shared/geometry/prop-shape.ts';
import type { WorldContext } from '../../player/on-foot.ts';
import type { DrawProp } from '../../../shared/geometry/prop-shape.ts';
import type { SkinOf, SkinnedPart } from './skinned-parts.ts';

/** модель воробья с головой и крыльями */
export function createSparrowGeometry(toGeometry: WorldContext['proto']) {
  const parts: SkinnedPart[] = [];
  const bodyColor = [0.16, 0.175, 0.2, 0];
  const darkColor = [0.06, 0.065, 0.08, 0];
  const addPart = (draw: DrawProp, skinOf: SkinOf) => parts.push([toGeometry(draw), skinOf, 0]);
  addPart(
    (painter: PropShape) => {
      painter.loft(
        [
          [-0.17, 0.1, 0.018, 0.006],
          [-0.09, 0.105, 0.03, 0.022],
          [0, 0.11, 0.05, 0.048],
          [0.05, 0.125, 0.044, 0.046],
          [0.08, 0.155, 0.024, 0.026],
        ].map(([z, y, halfWidth, halfHeight]) => catRingXY(0, y, z, halfWidth, halfHeight, 6)),
        bodyColor,
        1,
      );
      for (const side of [1, -1]) {
        painter.box(side * 0.018, 0, 0.005, 0.006, 0.07, 0.006, [0.35, 0.08, 0.06, 0]);
      }
    },
    () => [0, 0, 0],
  );
  addPart(
    (painter: PropShape) => {
      painter.loft(
        [
          [0.06, 0.15, 0.022, 0.024],
          [0.08, 0.185, 0.022, 0.022],
          [0.105, 0.187, 0.012, 0.012],
        ].map(([z, y, halfWidth, halfHeight]) => catRingXY(0, y, z, halfWidth, halfHeight, 5)),
        [0.04, 0.1, 0.075, 0],
        1,
      );
      painter.box(0, 0.182, 0.115, 0.006, 0.006, 0.022, darkColor);
    },
    () => [1, 1, 0],
  );
  for (const side of [1, -1]) {
    addPart(
      (painter: PropShape) => {
        const wingVertices = [
          [side * 0.035, 0.145, 0.05],
          [side * 0.05, 0.13, -0.13],
          [side * 0.2, 0.14, -0.1],
          [side * 0.24, 0.145, 0],
          [side * 0.12, 0.147, 0.06],
        ].map((corner, cornerIndex) => painter.addVertex(corner, [0, 1, 0], cornerIndex == 1 || cornerIndex == 2 ? darkColor : bodyColor));
        painter.indices.push(
          wingVertices[0],
          wingVertices[1],
          wingVertices[2],
          wingVertices[0],
          wingVertices[2],
          wingVertices[3],
          wingVertices[0],
          wingVertices[3],
          wingVertices[4],
        );
      },
      () => [side > 0 ? 2 : 3, 0, 0],
    );
  }
  return mergeSkinnedParts(parts);
}

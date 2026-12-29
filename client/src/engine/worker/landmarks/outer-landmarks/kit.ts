// @ts-nocheck
import { addStrokeText } from '../city-landmarks/kit.ts';

export const placeAlongArc = (mesh, centerX, centerY, radius, fromAngle, toAngle, count, addPart) => {
  for (let i = 0; i < count; i++) {
    const angle = fromAngle + (toAngle - fromAngle) * (count > 1 ? i / (count - 1) : 0.5);
    mesh.at(centerX + Math.sin(angle) * radius, centerY + Math.cos(angle) * radius, 180 - (angle * 180) / Math.PI);
    addPart(mesh, i, angle);
  }
};

export const addArcLettering = (
  mesh,
  text,
  centerX,
  centerY,
  radius,
  midAngle,
  angleStep,
  letterY,
  letterHeight,
  thickness,
  material,
  color,
) =>
  placeAlongArc(
    mesh,
    centerX,
    centerY,
    radius,
    midAngle - (angleStep * (text.length - 1)) / 2,
    midAngle + (angleStep * (text.length - 1)) / 2,
    text.length,
    (letterMesh, i) =>
      addStrokeText(
        letterMesh,
        text[text.length - 1 - i],
        0,
        letterY,
        0,
        letterHeight,
        (1.9 * letterHeight) / 3 + 0.2,
        thickness,
        material,
        color,
      ),
  );

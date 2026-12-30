import { archOutline } from '../../facade-kit/kit.ts';
import { addFlatPolygon, addMedallion, addWallSlab } from '../../../../shared/geometry/relief-primitives.ts';
import type { MeshBuilder } from '../../../../shared/geometry/mesh-builder.ts';

/** контур стрельчатой арки */
const pointedArch = (x: number, y: number, width: number, height: number, archRise: number) => {
  const outline = [
    [x - width / 2, y],
    [x + width / 2, y],
    [x + width / 2, y + height - archRise],
  ];
  for (let i = 1; i <= 6; i++) {
    const t = i / 6;
    outline.push([x + (width / 2) * (1 - t ** 1.7), y + height - archRise + archRise * Math.sin(t * 1.5708)]);
  }
  for (let i = 5; i >= 0; i--) {
    const t = i / 6;
    outline.push([x - (width / 2) * (1 - t ** 1.7), y + height - archRise + archRise * Math.sin(t * 1.5708)]);
  }
  return outline;
};

/** майоликовый портал мечети со стрельчатой аркой */
export const addMosquePortal = (mesh: MeshBuilder) => {
  const turquoise = [72, 160, 176];
  const lightTurquoise = [118, 196, 200];
  const deepBlue = [34, 74, 86];
  const creamColor = [214, 214, 200];
  mesh.at(448.4, 1816.7, 195.7);
  addFlatPolygon(mesh, archOutline(0, 0, 11.8, 21.4), 4.2, turquoise);
  addFlatPolygon(mesh, pointedArch(0, 0, 9, 15.6, 6.6), 4.24, creamColor);
  addFlatPolygon(mesh, pointedArch(0, 0, 8.2, 15, 6.3), 4.28, deepBlue);
  for (let row = 0; row < 5; row++) {
    const rowY = 8.6 + row * 1.15;
    const rowWidth = 7.4 * (1 - (row / 5.6) ** 1.8);
    const count = Math.max(1, Math.round(rowWidth / 1.25));
    for (let i = 0; i < count; i++) {
      addMedallion(mesh, ((i - (count - 1) / 2) * rowWidth) / count, rowY, 4.3, 0.56, 0.62, row % 2 ? turquoise : lightTurquoise, 0.35, 6);
    }
  }
  addFlatPolygon(mesh, archOutline(0, 0, 3.4, 5.6), 4.34, turquoise);
  addFlatPolygon(mesh, archOutline(0, 0, 2.6, 5), 4.38, [74, 50, 36]);
  for (const side of [1, -1]) {
    addFlatPolygon(mesh, archOutline(side * 2.9, 1, 1.3, 5, 0.65), 4.34, lightTurquoise);
    addFlatPolygon(mesh, archOutline(side * 2.9, 1.3, 0.8, 4.3, 0.4), 4.38, turquoise);
  }
  for (const side of [1, -1]) {
    addWallSlab(mesh, side * 4.75, 0, 0.14, 18.2, 4.2, 4.32, creamColor);
    addWallSlab(mesh, side * 5.85, 0, 0.18, 21.4, 4.2, 4.34, creamColor);
    for (let i = 0; i < 11; i++) {
      addMedallion(mesh, side * 5.3, 1.2 + i * 1.72, 4.22, 0.36, 0.62, i % 2 ? creamColor : lightTurquoise, 0.1, 6);
    }
  }
  addWallSlab(mesh, 0, 18.1, 11.8, 0.16, 4.2, 4.32, creamColor);
  addWallSlab(mesh, 0, 21.2, 11.8, 0.2, 4.2, 4.34, creamColor);
  for (let i = 0; i < 9; i++) {
    addMedallion(mesh, (i - 4) * 1.28, 19.7, 4.22, 0.5, 0.85, i % 2 ? creamColor : lightTurquoise, 0.12, 6);
  }
  for (let i = 0; i < 12; i++) {
    const u = (i / 11) * 2 - 1;
    if (!(Math.abs(u) < 0.2)) {
      addMedallion(mesh, u * 4.1, 15.2 + Math.abs(u) * 1.4, 4.22, 0.3, 0.45, creamColor, 0.08, 6);
    }
  }
};

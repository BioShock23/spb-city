import { addDentils, bankPlinth, bankRoof, bankWhite, bankYellow } from '../../arches-and-bank.ts';
import { addColumn, addWindow } from '../../facade-kit/kit.ts';
import { addMedallion, addWallSlab } from '../../../../shared/geometry/relief-primitives.ts';
import { placeCampus } from './campus.ts';
import type { MeshBuilder } from '../../../../shared/geometry/mesh-builder.ts';

/** галереи с колоннами между главным корпусом и подковой */
export const addCourtGalleries = (mesh: MeshBuilder) => {
  for (const [fromX, toX] of [
    [25, 61.2],
    [-60.1, -21.9],
  ]) {
    const wingWidth = toX - fromX;
    const centerX = (fromX + toX) / 2;
    const bayCount = 9;
    const bayWidth = wingWidth / bayCount;
    placeCampus(mesh, centerX, -53.5);
    mesh.box(0, 0, -8.1, wingWidth, 10.6, 16.2, 15, bankYellow);
    addWallSlab(mesh, 0, 0, wingWidth, 0.8, 0, 0.35, bankPlinth, 2);
    addWallSlab(mesh, 0, 7.5, wingWidth, 0.7, 0, 0.5, bankWhite);
    addWallSlab(mesh, 0, 10, wingWidth, 0.6, 0, 0.75, bankWhite);
    addDentils(mesh, -wingWidth / 2, wingWidth / 2, 9.78, 0.1);
    for (let i = 0; i <= bayCount; i++) {
      addColumn(
        mesh,
        Math.max(-wingWidth / 2 + 0.5, Math.min(wingWidth / 2 - 0.5, -wingWidth / 2 + i * bayWidth)),
        0.8,
        0.3,
        0.4,
        6.7,
        bankWhite,
        bankWhite,
        8,
      );
    }
    for (let i = 0; i < bayCount; i++) {
      const bayX = -wingWidth / 2 + (i + 0.5) * bayWidth;
      addWindow(mesh, bayX, 1.3, 2.1, 4.9, 0, {
        r: 1.05,
        uv: [3, 7],
        segments: 6,
      });
      addWallSlab(mesh, bayX, 8.45, 2.4, 1.1, 0, 0.1, bankWhite, 15, 0);
      addMedallion(mesh, bayX, 9, 0.1, 0.8, 0.38, bankWhite, 0.12, 8);
    }
    for (const side of [1, -1]) {
      mesh.face(
        [
          [-wingWidth / 2 - 3, 10.6, -8.1 + side * 8.9],
          [wingWidth / 2 + 3, 10.6, -8.1 + side * 8.9],
          [wingWidth / 2 + 3, 14.4, -8.1],
          [-wingWidth / 2 - 3, 14.4, -8.1],
        ],
        [0, 1, 0],
        3,
        bankRoof,
      );
    }
  }
};

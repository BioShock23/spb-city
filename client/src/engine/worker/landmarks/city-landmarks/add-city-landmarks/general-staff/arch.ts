import { addColumn } from '../../../facade-kit/kit.ts';
import { plasterWhite } from '../colors.ts';
import { addMedallion, addWallSlab } from '../../../../../shared/geometry/relief-primitives.ts';
import { addRoofStatue } from '../../../facade-kit/build-winter-palace-facades.ts';
import { addTrophyStatue } from '../../../facade-kit.ts';
import { staffGranite, staffYellow } from './facades.ts';
import type { MeshBuilder } from '../../../../../shared/geometry/mesh-builder.ts';

const sculptureBronze = [104, 102, 78];

/** кессоны внутри свода */
const addCoffers = (mesh: MeshBuilder) => {
  for (let i = 0; i < 9; i++) {
    const angle = ((i + 0.5) / 9) * Math.PI;
    for (const depthOffset of [-4.3, -1.5, 1.5, 4.3]) {
      for (const unusedOffset of [0]) {
        const radial = [Math.cos(angle), Math.sin(angle)];
        const cofferPoint = (radius: number, across: number, depth: number) => [
          radial[0] * radius - radial[1] * across,
          10.8 + radial[1] * radius + radial[0] * across,
          depth,
        ];
        mesh.face(
          [
            cofferPoint(8.42, -1.05, depthOffset - 1),
            cofferPoint(8.42, 1.05, depthOffset - 1),
            cofferPoint(8.42, 1.05, depthOffset + 1),
            cofferPoint(8.42, -1.05, depthOffset + 1),
          ],
          [-radial[0], -radial[1], 0],
          15,
          [120, 96, 62],
        );
      }
    }
  }
};

/** колонны, трофеи и фриз на обеих сторонах арки */
const addArchDecor = (mesh: MeshBuilder) => {
  for (const side of [1, -1]) {
    mesh.at(81, -109, 36.2 + (side > 0 ? 0 : 180));
    for (const columnX of [-12.2, -9.9, 9.9, 12.2]) {
      mesh.box(columnX, 0, 7, 1.7, 3.8, 1.6, 2, staffGranite);
      addWallSlab(mesh, columnX, 3.8, 1.5, 6, 6.5, 7.7, staffYellow);
      addWallSlab(mesh, columnX, 9.8, 1.7, 0.6, 6.5, 8, plasterWhite);
      addColumn(mesh, columnX, 10.4, 7.2, 0.56, 10.2, plasterWhite, plasterWhite, 8);
      addWallSlab(mesh, columnX, 20.6, 1.5, 1.9, 6.5, 8.1, plasterWhite);
    }
    for (const flank of [-1, 1]) {
      mesh.box(flank * 11.05, 0, 6.9, 3.4, 3.75, 1.5, 2, staffGranite).box(flank * 11.05, 3.4, 7, 2, 0.5, 1.9, 2, staffGranite);
      addMedallion(mesh, flank * 11.05, 6.4, 7.05, 1.25, 2.3, sculptureBronze, 0.7, 9);
      addMedallion(mesh, flank * 11.05, 8.9, 7.2, 0.5, 0.6, sculptureBronze, 0.4, 8);
      addRoofStatue(mesh, flank * 11.05, 10.6, 7, 2.2, sculptureBronze, 2);
      addMedallion(mesh, flank * 11.05, 17.9, 6.6, 0.75, 1.6, sculptureBronze, 0.35, 9);
      addMedallion(mesh, flank * 11.05, 19.3, 6.6, 0.95, 0.35, sculptureBronze, 0.3, 8);
      addTrophyStatue(mesh, flank * 7.35, 17.35, 6.95, 1.85, flank, 23, sculptureBronze);
      addMedallion(mesh, flank * 8.6, 15.9, 6.6, 0.42, 0.42, sculptureBronze, 0.25, 8);
    }
    for (let i = 0; i < 13; i++) {
      addMedallion(mesh, (i - 6) * 1.75, 25.3, 6.72, i & 1 ? 0.55 : 0.7, 0.72, sculptureBronze, 0.18, 8);
    }
    addWallSlab(mesh, 0, 24.3, 23.6, 0.14, 6.7, 6.85, sculptureBronze);
    addWallSlab(mesh, 0, 26.2, 23.6, 0.14, 6.7, 6.85, sculptureBronze);
    for (let i = 0; i < 22; i++) {
      addWallSlab(mesh, (i - 10.5) * 1.2, 22, 0.55, 0.5, 7.1, 7.6, plasterWhite, 15, 5);
    }
  }
};

/** триумфальная арка */
export const addTriumphalArch = (mesh: MeshBuilder) => {
  mesh.at(81, -109, 36.2);
  mesh
    .arch(0, 0, 0, 26.4, 20.6, 13, 17, 19.3, 15, staffYellow, {
      in: [214, 178, 112],
    })
    .box(0, 20.6, 0, 27, 1.9, 14.2, 15, plasterWhite)
    .box(0, 22.5, 0, 28.4, 1.1, 15.8, 15, plasterWhite)
    .box(0, 23.6, 0, 26.4, 3.4, 13.4, 15, staffYellow)
    .box(0, 27, 0, 27.6, 0.8, 14.6, 15, plasterWhite)
    .box(0, 27.8, 0, 17.6, 1.7, 9, 15, staffYellow);
  addCoffers(mesh);
  addArchDecor(mesh);
};

/** вторая арка в глубине проезда */
export const addRearArch = (mesh: MeshBuilder) => {
  mesh.at(100.2, -134.6, 36.2);
  mesh.arch(0, 0, 0, 17.4, 19.4, 7, 13.4, 17, 13, staffYellow, {
    in: [214, 178, 112],
  });
  addWallSlab(mesh, 0, 17.6, 17.4, 0.5, 3.5, 3.8, plasterWhite);
  mesh.box(0, 19.4, 0, 18, 1.3, 7.8, 15, plasterWhite).box(0, 20.7, 0, 17.4, 0.9, 7, 15, staffYellow);
  for (const side of [-1, 1]) {
    addMedallion(mesh, side * 6.6, 15.6, 3.5, 1, 1.2, sculptureBronze, 0.4, 8);
  }
};

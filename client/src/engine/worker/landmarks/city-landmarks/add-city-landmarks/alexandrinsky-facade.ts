import { plasterWhite, lampGold } from './colors.ts';
import { addColumnShaft } from '../../../../shared/landmarks/statues.ts';
import { addWallSlab, addMedallion } from '../../../../shared/geometry/relief-primitives.ts';
import { addWindow } from '../../facade-kit/kit.ts';
import type { MeshBuilder } from '../../../../shared/geometry/mesh-builder.ts';
import type { AddChariot } from './chariot.ts';

/** боковые крыльца, колесница и лоджия Александринского театра */
export function addAlexandrinskyFacade(addChariot: AddChariot, mesh: MeshBuilder) {
  const theatreYellow = [224, 178, 96];
  addChariot(1136.5, -808.5, 76.6, 40.6, 24.55, 4, 1.75, {
    isFanned: 1,
  });
  mesh.at(1136.5, -808.5, 76.6);
  for (const side of [1, -1]) {
    mesh.box(0, 0, side * 29.4, 36, 6.6, 4.4, 15, theatreYellow).box(0, 6.6, side * 29.4, 37, 0.5, 5, 15, plasterWhite);
    for (let i = 0; i < 8; i++) {
      addColumnShaft(mesh, -15.4 + i * 4.4, 7.1, side * 30.6, 0.72, 11.4, 15, plasterWhite, {
        isFluted: 1,
      });
    }
    mesh.box(0, 18.5, side * 29.6, 36, 1.8, 4.8, 15, plasterWhite).addPediment(0, 20.3, side * 29.4, 37, 5.4, 4.6, 15, theatreYellow);
    mesh.solid(0, side * 29.4, 36, 4.4);
  }
  for (const turn of [0, 180]) {
    mesh.at(1136.5, -808.5, 76.6 + turn);
    addWallSlab(mesh, 0, 0, 36.3, 0.9, 31.5, 31.85, [150, 142, 134], 2);
    for (let i = 0; i < 7; i++) {
      addWindow(mesh, -13.2 + i * 4.4, 1.5, 1.9, 3.5, 31.6, {
        r: 0.95,
        frameColor: plasterWhite,
        uv: [3, 5],
        frameWidth: 0.32,
        segments: 8,
      });
    }
    for (let i = 0; i < 42; i++) {
      addWallSlab(mesh, (i - 20.5) * 0.86, 19.85, 0.42, 0.36, 31.9, 32.3, plasterWhite);
    }
    addMedallion(mesh, 0, 22.6, 31.7, 1.25, 1.25, plasterWhite, 0.14, 24);
    {
      const wreath = [];
      for (let i = 0; i <= 28; i++) {
        const angle = (i / 28) * Math.PI * 2;
        wreath.push([Math.cos(angle) * 1.3, 22.6 + Math.sin(angle) * 1.3, 31.74, i & 1 ? 0.15 : 0.11]);
      }
      mesh.tube(wreath, 15, plasterWhite, {
        segments: 6,
        sub: 1,
      });
    }
    for (const side of [1, -1]) {
      mesh
        .tube(
          [
            [side * 0.12, 21.95, 31.82, 0.07],
            [side * 0.5, 22.2, 31.8, 0.08],
            [side * 0.36, 22.7, 31.8, 0.07],
            [side * 0.55, 23.2, 31.78, 0.06],
            [side * 0.42, 23.32, 31.78, 0.04],
          ],
          15,
          lampGold,
          {
            segments: 7,
            sub: 2,
          },
        )
        .tube(
          [
            [side * 1.35, 22.1, 31.74, 0.1],
            [side * 2.4, 21.55, 31.76, 0.17],
            [side * 3.7, 21.35, 31.76, 0.19],
            [side * 5, 21.6, 31.74, 0.13],
            [side * 5.9, 22, 31.72, 0.05],
          ],
          15,
          plasterWhite,
          {
            segments: 7,
            sub: 2,
          },
        );
    }
    mesh.bar(-0.45, 22.95, 31.8, 0.45, 22.95, 31.8, 0.05, 15, lampGold);
    for (const stringX of [-0.15, 0, 0.15]) {
      mesh.bar(stringX, 22, 31.83, stringX, 22.95, 31.82, 0.02, 15, lampGold);
    }
  }
}

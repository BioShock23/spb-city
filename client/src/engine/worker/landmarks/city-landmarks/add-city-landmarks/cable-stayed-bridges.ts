import { pedestalGranite } from '../kit.ts';
import type { MeshBuilder } from '../../../../shared/geometry/mesh-builder.ts';

/** вантовые мосты: два на ЗСД и Обуховский */
export function addCableStayedBridges(mesh: MeshBuilder) {
  const makeDeckProfile = (endHeight: number, rise: number, rampLength: number) => (x: number) => {
    const share = Math.min(1, Math.max(0, (Math.abs(x) - 200) / rampLength));
    return endHeight + rise * (1 - share * share * (3 - 2 * share));
  };
  const pylonWhite = [226, 229, 232];
  const cableGrey = [206, 212, 218];
  const beaconRed = [255, 40, 30];
  const addPylonLeg = (x1: number, y1: number, z1: number, x2: number, y2: number, z2: number, bottomWidth: number, bottomDepth: number, topWidth: number, topDepth: number, color = pylonWhite) =>
    mesh.beam(x1, y1, z1, x2, y2, z2, bottomWidth, bottomDepth, topWidth, topDepth, 15, color);
  const addCable = (x1: number, y1: number, z1: number, x2: number, y2: number, z2: number) => mesh.bar(x1, y1, z1, x2, y2, z2, 0.13, 17, cableGrey);
  {
    mesh.at(-5856.5, -2175.5, -95.8);
    const deckHeight = makeDeckProfile(9, 28, 930);
    for (const side of [1, -1]) {
      const pylonX = side * 160;
      const legX = (y: number) => pylonX - side * (y - deckHeight(160)) * 0.2126;
      for (const flank of [1, -1]) {
        const legZ = flank * 20.5;
        mesh.box(pylonX, -5, legZ, 13, 8.5, 9, 2, pedestalGranite);
        addPylonLeg(legX(3), 3, legZ, legX(126), 126, legZ - flank * 2.2, 3.6, 2.2, 1.9, 1.5);
        mesh.lathe(
          legX(126),
          126,
          legZ - flank * 2.2,
          [
            [0.01, 0],
            [0.6, 0.3],
            [0.6, 0.9],
            [0.01, 1.3],
          ],
          19,
          beaconRed,
          {
            segments: 8,
          },
        );
        for (let i = 0; i < 17; i++) {
          const anchorY = 66 + i * 3.4;
          const anchorX = legX(anchorY);
          for (const reach of [1, -1]) {
            const deckX = pylonX + reach * (22 + i * 7.9);
            addCable(anchorX, anchorY, legZ - flank * ((anchorY / 126) * 2.2), deckX, deckHeight(deckX) + 0.3, legZ - flank * 2.4);
          }
        }
      }
      mesh.box(pylonX, deckHeight(160) - 4.4, 0, 5, 2.6, 44, 15, pylonWhite);
    }
  }
  {
    mesh.at(-5542, 3057.5, 94.4);
    const deckHeight = makeDeckProfile(15.4, 12.5, 430);
    for (const side of [1, -1]) {
      const pylonX = side * 120;
      mesh.box(pylonX, -5, 0, 15, 9, 30, 2, pedestalGranite);
      mesh.box(pylonX, 4, 0, 5, deckHeight(120) - 7, 5, 15, pylonWhite).box(pylonX, deckHeight(120) - 4.6, 0, 5, 2.4, 40, 15, pylonWhite);
      addPylonLeg(pylonX, deckHeight(120) - 3, 0, pylonX, 124, 0, 2.6, 1.5, 1.5, 1.1);
      mesh.lathe(
        pylonX,
        124,
        0,
        [
          [0.01, 0],
          [0.6, 0.3],
          [0.6, 0.9],
          [0.01, 1.3],
        ],
        19,
        beaconRed,
        {
          segments: 8,
        },
      );
      for (let i = 0; i < 10; i++) {
        const anchorY = 70 + i * 5.2;
        for (const reach of [1, -1]) {
          const deckX = pylonX + reach * (18 + i * 9.9);
          for (const cableZ of [-18.6, 0, 18.6]) {
            addCable(pylonX, anchorY, cableZ * 0.05, deckX, deckHeight(deckX) + 0.3, cableZ);
          }
        }
      }
    }
  }
  for (const carriageway of [1, -1]) {
    mesh.at(9874 - carriageway * 1.2, -9484 + carriageway * 17.6, 3.9);
    const deckHeight = makeDeckProfile(14.6, 18, 640);
    for (const side of [1, -1]) {
      const pylonX = side * 191;
      for (const flank of [1, -1]) {
        mesh.box(pylonX, -3, flank * 11.5, 11, 6, 8, 2, pedestalGranite);
        addPylonLeg(pylonX, 2, flank * 11.5, pylonX, deckHeight(191) - 2, flank * 10.6, 3, 1.7, 2.6, 1.5);
        addPylonLeg(pylonX, deckHeight(191) - 2, flank * 10.6, pylonX, 126, flank * 4.4, 2.6, 1.5, 1.7, 1.2);
        mesh.lathe(
          pylonX,
          126,
          flank * 4.4,
          [
            [0.01, 0],
            [0.5, 0.3],
            [0.5, 0.9],
            [0.01, 1.3],
          ],
          19,
          beaconRed,
          {
            segments: 8,
          },
        );
        for (let i = 0; i < 14; i++) {
          const anchorY = 78 + i * 3.2;
          for (const reach of [1, -1]) {
            const deckX = pylonX + reach * (20 + i * 12.6);
            if (Math.abs(deckX) > 375) {
              continue;
            }
            const anchorZ = 10.6 - ((anchorY - deckHeight(191)) / (126 - deckHeight(191))) * 6.2;
            addCable(pylonX, anchorY, flank * anchorZ, deckX, deckHeight(deckX) + 0.3, flank * 9.2);
          }
        }
      }
      mesh
        .box(pylonX, deckHeight(191) - 4.2, 0, 4.6, 2.4, 21, 15, pylonWhite)
        .box(pylonX, 74, 0, 3.6, 3.2, 14, 15, pylonWhite)
        .box(pylonX, 121, 0, 3, 2.6, 9, 15, pylonWhite);
    }
  }
}

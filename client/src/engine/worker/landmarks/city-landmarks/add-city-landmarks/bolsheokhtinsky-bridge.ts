import type { MeshBuilder } from '../../../../shared/geometry/mesh-builder.ts';
/** Большеохтинский мост */
export function addBolsheokhtinskyBridge(mesh: MeshBuilder) {
  const trussSteel = [124, 132, 134];
  const towerStone = [162, 154, 144];
  const towerBrick = [152, 120, 108];
  const deckLevel = 3.6;
  mesh.at(4762, 402.5, -3.2);
  const panelCount = 17;
  const topChord = (t: number) => deckLevel + 9.5 + 46.5 * t - 39 * t * t;
  const bottomChord = (t: number) => deckLevel + 0.6 + 17.2 * Math.sin(Math.PI * t) ** 0.92;
  for (const side of [1, -1]) {
    for (const flank of [1, -1]) {
      const trussZ = flank * 10.4;
      const spanX = (t: number) => side * (26 + 136 * t);
      for (let i = 0; i < panelCount; i++) {
        const t = i / panelCount;
        const nextT = (i + 1) / panelCount;
        mesh
          .bar(spanX(t), topChord(t), trussZ, spanX(nextT), topChord(nextT), trussZ, 0.52, 17, trussSteel)
          .bar(spanX(t), bottomChord(t), trussZ, spanX(nextT), bottomChord(nextT), trussZ, 0.6, 17, trussSteel)
          .bar(spanX(t), bottomChord(t), trussZ, spanX(t), topChord(t), trussZ, 0.27, 17, trussSteel);
        if (i < panelCount / 2) {
          mesh.bar(spanX(t), topChord(t), trussZ, spanX(nextT), bottomChord(nextT), trussZ, 0.25, 17, trussSteel);
        } else {
          mesh.bar(spanX(t), bottomChord(t), trussZ, spanX(nextT), topChord(nextT), trussZ, 0.25, 17, trussSteel);
        }
        if (i && bottomChord(t) > deckLevel + 2.5) {
          mesh.bar(spanX(t), deckLevel - 0.5, trussZ, spanX(t), bottomChord(t), trussZ, 0.16, 17, trussSteel);
        }
        if (flank > 0 && bottomChord(t) > deckLevel + 7) {
          mesh.bar(spanX(t), topChord(t), -10.4, spanX(t), topChord(t), 10.4, 0.22, 17, trussSteel);
          if (bottomChord(nextT) > deckLevel + 7) {
            mesh
              .bar(spanX(t), topChord(t), -10.4, spanX(nextT), topChord(nextT), 10.4, 0.13, 17, trussSteel)
              .bar(spanX(t), topChord(t), 10.4, spanX(nextT), topChord(nextT), -10.4, 0.13, 17, trussSteel);
          }
        }
      }
      mesh
        .bar(spanX(0), deckLevel + 1, trussZ, spanX(1), deckLevel + 1, trussZ, 0.42, 17, trussSteel)
        .box(spanX(0), deckLevel + 0.6, trussZ, 1.3, 10.8, 1.3, 17, trussSteel)
        .box(spanX(0), deckLevel + 11.4, trussZ, 1.7, 1.2, 1.7, 17, trussSteel);
      mesh
        .box(spanX(1), 0, flank * 11.3, 2.4, deckLevel + 20, 2.2, 17, trussSteel)
        .box(spanX(1), deckLevel + 15.4, flank * 11.3, 2.9, 0.5, 2.7, 17, trussSteel)
        .box(spanX(1), deckLevel + 19.4, flank * 11.3, 2.9, 0.5, 2.7, 17, trussSteel)
        .lathe(
          spanX(1),
          deckLevel + 19.9,
          flank * 11.3,
          [
            [1.25, 0],
            [1.2, 0.7],
            [0.8, 1.3],
            [0.05, 1.55],
          ],
          17,
          trussSteel,
          {
            segments: 10,
          },
        )
        .solid(spanX(1), flank * 11.3, 2.4, 2.2);
      if (flank > 0) {
        let previous = null;
        for (let i = 0; i <= 12; i++) {
          const angle = (i / 12) * Math.PI;
          const portalPoint = [deckLevel + 8.4 + Math.sin(angle) ** 0.7 * 7.4, -Math.cos(angle) * 10.3];
          if (previous) {
            const crownY = deckLevel + 17.6 + Math.sin(angle) * 1.1;
            for (const faceOffset of [-0.5, 0.5]) {
              mesh.face(
                [
                  [spanX(1) + faceOffset, previous[0], previous[1]],
                  [spanX(1) + faceOffset, portalPoint[0], portalPoint[1]],
                  [spanX(1) + faceOffset, crownY, portalPoint[1]],
                  [spanX(1) + faceOffset, crownY, previous[1]],
                ],
                [faceOffset, 0, 0],
                17,
                trussSteel,
              );
            }
            mesh.beam(spanX(1), previous[0], previous[1], spanX(1), portalPoint[0], portalPoint[1], 1.3, 0.3, 1.3, 0.3, 17, trussSteel);
          }
          previous = portalPoint;
        }
        mesh
          .box(spanX(1), deckLevel + 17.6, 0, 1.5, 1, 20.6, 17, trussSteel)
          .box(spanX(1), deckLevel + 18.4, 0, 1.5, 1.5, 3.6, 17, trussSteel);
      }
      const towerX = side * 24;
      const towerZ = flank * 15.6;
      mesh.box(towerX, -4, towerZ, 7, 9.2, 6.4, 2, towerStone).box(towerX, 5.2, towerZ, 5.4, 14.6, 5, 2, towerBrick);
      for (const cornerX of [1, -1]) {
        for (const cornerZ of [1, -1]) {
          mesh.box(towerX + cornerX * 2.45, 5.2, towerZ + cornerZ * 2.25, 0.9, 14.6, 0.9, 2, towerStone);
        }
      }
      for (const face of [1, -1]) {
        for (const y of [7.5, 11.6, 15.2]) {
          mesh
            .box(towerX, y, towerZ + face * 2.5, 0.7, 1.5, 0.1, 18, [40, 48, 54], 191)
            .box(towerX + face * 2.7, y, towerZ, 0.1, 1.5, 0.7, 18, [40, 48, 54], 191);
        }
        for (const offset of [-1.2, 0, 1.2]) {
          mesh
            .box(towerX + offset, 18, towerZ + face * 2.52, 0.6, 1.3, 0.1, 18, [40, 48, 54])
            .box(towerX + face * 2.72, 18, towerZ + offset, 0.1, 1.3, 0.6, 18, [40, 48, 54]);
        }
      }
      mesh.box(towerX, 17.3, towerZ, 5.8, 0.35, 5.4, 2, towerStone).box(towerX, 19.8, towerZ, 6.3, 0.9, 5.9, 2, towerStone);
      for (const cornerX of [1, -1]) {
        for (const cornerZ of [1, -1]) {
          mesh.box(towerX + cornerX * 2.6, 20.7, towerZ + cornerZ * 2.4, 0.9, 0.8, 0.9, 2, towerStone);
        }
      }
      mesh
        .lathe(
          towerX,
          20.7,
          towerZ,
          [
            [2.1, 0],
            [2.1, 0.9],
            [1.75, 0.9],
            [1.75, 3.3],
          ],
          18,
          [70, 80, 84],
          {
            segments: 8,
          },
        )
        .lathe(
          towerX,
          24,
          towerZ,
          [
            [2.15, 0],
            [2.15, 0.4],
            [1.1, 1.3],
            [0.2, 2],
            [0.06, 3.2],
          ],
          17,
          [176, 180, 178],
          {
            segments: 8,
            hard: 1,
          },
        );
      for (let i = 0; i < 8; i++) {
        const angle = ((i + 0.5) * Math.PI) / 4;
        mesh.box(towerX + Math.sin(angle) * 1.8, 20.7, towerZ + Math.cos(angle) * 1.8, 0.24, 3.4, 0.24, 17, [176, 180, 178]);
      }
      mesh
        .lathe(
          towerX - side * 2.2,
          -3,
          towerZ + flank * 2.6,
          [
            [1.7, 0],
            [1.7, 12.6],
            [1.95, 12.6],
            [1.95, 13],
            [0.05, 16],
          ],
          2,
          towerBrick,
          {
            segments: 12,
          },
        )
        .solid(towerX, towerZ, 7, 6.4);
    }
  }
}

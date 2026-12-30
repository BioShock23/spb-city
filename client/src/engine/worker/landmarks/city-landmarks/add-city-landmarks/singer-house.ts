import { vectorLength } from '../../../../shared/math/vector-length.ts';
import { pedestalGranite } from '../kit.ts';
import { addFlatPolygon, addMedallion, addWallSlab } from '../../../../shared/geometry/relief-primitives.ts';
import type { MeshBuilder } from '../../../../shared/geometry/mesh-builder.ts';
import type { AddSignText } from './sign-text.ts';

/** фасады дома Зингера и вывеска «Дом книги» */
export function addSingerHouse(mesh: MeshBuilder, addSignText: AddSignText) {
  const singerStone = [128, 122, 116];
  const singerTrim = [158, 150, 142];
  const singerGlass = [44, 52, 62];
  const singerCopper = [70, 96, 88];
  const addSingerFacade = (x1: number, y1: number, x2: number, y2: number) => {
    const facadeLength = vectorLength(x2 - x1, y2 - y1);
    const bayCount = Math.round(facadeLength / 4.5);
    const bayWidth = facadeLength / bayCount;
    mesh.at((x1 + x2) / 2, (y1 + y2) / 2, (Math.atan2(y2 - y1, x2 - x1) * 180) / Math.PI);
    mesh
      .box(0, 0, 0.12, facadeLength, 23, 0.5, 15, singerStone)
      .box(0, 0, 0.3, facadeLength, 0.9, 0.5, 2, pedestalGranite)
      .box(0, 8.5, 0.5, facadeLength, 0.45, 0.7, 15, singerTrim)
      .box(0, 22.6, 0.55, facadeLength + 0.8, 0.6, 1.5, 15, singerTrim)
      .box(0, 24.2, 0.7, facadeLength + 0.4, 0.25, 0.5, 15, singerTrim);
    for (let i = 0; i < bayCount; i++) {
      const x = (i + 0.5) * bayWidth - facadeLength / 2;
      mesh
        .box(x, 0.9, 0.36, bayWidth - 0.95, 3.5, 0.12, 18, singerGlass)
        .box(x, 5, 0.36, bayWidth - 0.95, 3.1, 0.12, 18, singerGlass)
        .box(x, 4.45, 0.42, bayWidth - 0.8, 0.5, 0.14, 23, singerCopper);
      for (let floor = 0; floor < 4; floor++) {
        const y = 9.4 + floor * 3.35;
        mesh.box(x, y, 0.36, bayWidth - 1.25, 2.3, 0.12, 18, singerGlass).box(x, y - 0.3, 0.46, bayWidth - 1.1, 0.22, 0.3, 15, singerTrim);
        for (const side of [-1, 1]) {
          mesh.box(x + (side * (bayWidth - 1.25)) / 6, y, 0.44, 0.13, 2.3, 0.1, 15, [88, 62, 44]);
        }
      }
      for (let i = 0; i < 5; i++) {
        mesh.box(x + ((i - 2) * bayWidth) / 5, 23.2, 0.7, 0.22, 1, 0.22, 15, singerTrim);
      }
    }
    for (let i = 0; i < bayCount; i++) {
      const x = (i + 0.5) * bayWidth - facadeLength / 2;
      const halfOpening = (bayWidth - 0.95) / 2;
      const rightArc = [];
      const leftArc = [];
      for (let i = 0; i <= 6; i++) {
        const angle = (i / 12) * Math.PI;
        rightArc.push([x + Math.sin(angle) * halfOpening, 20.75 + Math.cos(angle) * 1.35]);
        leftArc.push([x - Math.cos(angle) * halfOpening, 20.75 + Math.sin(angle) * 1.35]);
      }
      addFlatPolygon(mesh, [[x + halfOpening + 0.3, 22.6], [x, 22.6], ...rightArc, [x + halfOpening + 0.3, 20.75]], 0.7, singerTrim);
      addFlatPolygon(mesh, [[x - halfOpening - 0.3, 22.6], [x - halfOpening - 0.3, 20.75], ...leftArc, [x, 22.6]], 0.7, singerTrim);
      addMedallion(mesh, x, 22.05, 0.72, 0.5, 0.5, singerCopper, 0.2, 7);
      for (const floor of [1, 2]) {
        addWallSlab(mesh, x, 9.4 + floor * 3.35 - 0.95, bayWidth - 1.3, 0.5, 0.4, 0.62, singerCopper, 23);
      }
      if (i % 2 == 0) {
        addWallSlab(mesh, x, 8.95, bayWidth - 1.2, 0.9, 0.9, 1.02, singerCopper, 23);
      }
    }
    for (let i = 0; i <= bayCount; i++) {
      const x = Math.max(-facadeLength / 2 + 0.4, Math.min(facadeLength / 2 - 0.4, i * bayWidth - facadeLength / 2));
      addWallSlab(mesh, x, 0.9, 0.84, 7.4, 0.74, 0.84, [112, 96, 90], 16);
      addMedallion(mesh, x, 18.6, 0.8, 0.5, 1.1, singerCopper, 0.24, 7);
      addWallSlab(mesh, x, 21.6, 0.95, 0.35, 0.74, 0.95, singerTrim);
      mesh.box(x, 0, 0.5, 0.72, 22.6, 0.5, 15, singerTrim);
      if (i % 2 && i < bayCount && (facadeLength > 40 || i == 1 || i == bayCount - 1)) {
        mesh.man(x, 8.95, 1.05, 1.7, 23, singerCopper, {});
      }
    }
    return facadeLength;
  };
  addSingerFacade(543, -377.8, 567.6, -383.9);
  addSignText('ДОМ КНИГИ', 10.55, 1.05, 1.5, 1.35, 0.1, 19, [255, 214, 130]);
  addSingerFacade(571.9, -382.2, 582.4, -331.9);
  mesh
    .at(569.2, -381.4, 0)
    .lathe(
      0,
      0,
      0,
      [
        [3.5, 0],
        [3.5, 4.3],
        [3.75, 4.4],
        [3.75, 4.9],
        [3.5, 5],
        [3.5, 8.3],
        [3.8, 8.4],
        [3.8, 8.9],
        [3.5, 9],
      ],
      15,
      singerTrim,
      {
        segments: 28,
      },
    )
    .lathe(
      0,
      9,
      0,
      [
        [3.45, 0],
        [3.45, 13.6],
      ],
      15,
      singerStone,
      {
        segments: 28,
      },
    )
    .lathe(
      0,
      22.4,
      0,
      [
        [3.6, 0],
        [4.3, 0.3],
        [4.3, 0.8],
        [3.7, 0.9],
        [3.7, 2],
        [3.9, 2.1],
      ],
      15,
      singerTrim,
      {
        segments: 28,
      },
    );
  for (let i = 0; i < 9; i++) {
    const angle = -0.5 + i * 0.36;
    for (const [y, windowHeight] of [[5.2, 2.9], ...[0, 1, 2, 3].map((floor) => [9.4 + floor * 3.35, 2.3])]) {
      mesh.lathe(
        0,
        y,
        0,
        [
          [3.53, 0],
          [3.53, windowHeight],
        ],
        18,
        singerGlass,
        {
          segments: 2,
          startAngle: angle - 0.13,
          arc: 0.26,
        },
      );
    }
    if (i > 1 && i < 6) {
      mesh.lathe(
        0,
        0.2,
        0,
        [
          [3.54, 0],
          [3.54, 3.8],
        ],
        18,
        singerGlass,
        {
          segments: 2,
          startAngle: angle - 0.14,
          arc: 0.28,
        },
      );
    }
  }
}

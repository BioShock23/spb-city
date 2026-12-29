import { addBalustrade, addPediment, statuePatina, trimWhite } from '../kit.ts';
import { GILT_COLOR, addFlatPolygon, addMedallion, addWallSlab } from '../../../../shared/geometry/relief-primitives.ts';
import { roofBase, wallDepth, wallGreen } from './dimensions.ts';
import { addRoofStatue, addUrn } from './roof-figures.ts';
import type { MeshBuilder } from '../../../../shared/geometry/mesh-builder.ts';
import type { FacadeLayout } from './facade-layout.ts';

/** малые фронтоны над парами колонн */
export const addSmallPediments = (builder: MeshBuilder, { pediments }: FacadeLayout) => {
  for (const [x, width] of pediments) {
    addPediment(builder, x, 21.9, width, 1.5, wallDepth - 0.6, wallDepth + 1.25, trimWhite, 1);
    addPediment(builder, x, 21.9, width - 0.9, 1.1, wallDepth, wallDepth + 1.3, [196, 206, 194], 1);
    addMedallion(builder, x, 21.6, wallDepth + 1.3, 0.85, 1.05, GILT_COLOR, 0.25, 8);
  }
};

/** главный фронтон с часами, статуями и флагштоком */
export const addClockPediment = (builder: MeshBuilder) => {
  addWallSlab(builder, 0, roofBase, 14.6, 1.2, -0.6, wallDepth + 0.7, trimWhite, 15, 3);
  addPediment(builder, 0, roofBase + 1.2, 15.2, 3.6, -0.6, wallDepth + 1, trimWhite);
  addFlatPolygon(
    builder,
    [
      [-5.6, roofBase + 1.6],
      [5.6, roofBase + 1.6],
      [0, roofBase + 4.2],
    ],
    wallDepth + 1.04,
    wallGreen,
  );
  addMedallion(builder, 0, roofBase + 2.5, wallDepth + 1.05, 0.95, 0.95, [30, 32, 34], 0.05, 12);
  for (const [offsetX, offsetY, handWidth] of [
    [0, 0.62, 0.09],
    [0.42, 0.12, 0.09],
  ]) {
    builder.bar(0, roofBase + 2.5, wallDepth + 1.16, offsetX, roofBase + 2.5 + offsetY, wallDepth + 1.16, handWidth * 0.6, 15, GILT_COLOR);
  }
  for (let i = 0; i < 12; i++) {
    const angle = (i * Math.PI) / 6;
    addWallSlab(
      builder,
      Math.cos(angle) * 0.76,
      roofBase + 2.44 + Math.sin(angle) * 0.76,
      0.12,
      0.12,
      wallDepth + 1.05,
      wallDepth + 1.12,
      GILT_COLOR,
      15,
      0,
    );
  }
  for (const side of [1, -1]) {
    addRoofStatue(builder, side * 4.4, roofBase + 2.6, 0, 1.35, statuePatina, side > 0 ? 1 : 0);
  }
  builder
    .lathe(
      0,
      roofBase + 4.7,
      0,
      [
        [1.1, 0],
        [0.9, 0.5],
        [1.05, 1],
        [0.7, 1.6],
        [0.15, 1.9],
      ],
      15,
      statuePatina,
      {
        segments: 10,
      },
    )
    .bar(0, roofBase + 6.4, 0, 0, roofBase + 13, 0, 0.09, 17, [214, 216, 214], 0.05);
};

/** балюстрада с вазами и статуями: figures.count считает фигуры по всему дворцу */
export const addParapet = (builder: MeshBuilder, { halfLength, isMainFront, isPlainFront, columnOffsets, pediments }: FacadeLayout, figures: { count: number }) => {
  const statueOffsets = columnOffsets.filter(
    (offset: number, index: number) =>
      !columnOffsets.some((other: number, otherIndex: number) => otherIndex < index && Math.abs(other - offset) < 2) &&
      !pediments.some((pediment: number[]) => Math.abs(pediment[0] - offset) < pediment[1] / 2) &&
      !(isMainFront && Math.abs(offset) < 8),
  );
  const solidSpans = [
    ...statueOffsets.map((offset: number) => [offset - 0.5, offset + 0.5]),
    ...pediments.map((pediment: number[]) => [pediment[0] - pediment[1] / 2, pediment[0] + pediment[1] / 2]),
  ];
  if (isMainFront) {
    solidSpans.push([-7.4, 7.4]);
  }
  solidSpans.sort((a, b) => a[0] - b[0]);
  let cursor = -halfLength;
  for (const [spanStart, spanEnd] of [...solidSpans, [halfLength, halfLength]]) {
    if (spanStart - cursor > 3.4 && !isPlainFront) {
      const middle = (spanStart + cursor) / 2;
      addBalustrade(builder, cursor, middle - 0.35, roofBase, 0.3);
      addBalustrade(builder, middle + 0.35, spanStart, roofBase, 0.3);
      builder.box(middle, roofBase, 0.3, 0.7, 1.15, 0.7, 15, trimWhite);
      addUrn(builder, middle, roofBase + 1.15, 0.3, 0.95);
    } else {
      addBalustrade(builder, cursor, spanStart, roofBase, 0.3);
    }
    cursor = Math.max(cursor, spanEnd);
  }
  for (const x of statueOffsets) {
    builder.box(x, roofBase, 0.35, 1, 1.3, 1, 15, trimWhite);
    if (figures.count++ % 3 == 1) {
      addUrn(builder, x, roofBase + 1.3, 0.35, 1.15);
    } else {
      addRoofStatue(builder, x, roofBase + 1.3, 0.35, 1.5, statuePatina, figures.count % 4);
    }
  }
};

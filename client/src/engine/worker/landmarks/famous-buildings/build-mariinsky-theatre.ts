import { alignToEdge, glassDark, ironBlack } from './kit.ts';
import { addFlatPolygon, addMedallion, addWallSlab } from '../../../shared/geometry/relief-primitives.ts';
import { addBalustrade, addColumn, addPediment, addWindow, archOutline } from '../facade-kit/kit.ts';
import { addUrn } from '../facade-kit/build-winter-palace-facades.ts';
import type { MeshBuilder } from '../../../shared/geometry/mesh-builder.ts';

/** Мариинский театр: фасад, боковые башни, купол */
export function buildMariinskyTheatre(builder: MeshBuilder) {
  const wallGreen = [148, 182, 160];
  const darkGreen = [132, 166, 146];
  const white = [226, 224, 212];
  const roofColor = [132, 146, 150];
  const frontWidth = alignToEdge(builder, [-1067, -1485.2], [-1076.4, -1464.6]);
  builder.box(0, 0, -2.6, frontWidth, 17, 5.6, 15, wallGreen);
  addWallSlab(builder, 0, 0, frontWidth, 0.8, 0.1, 0.5, [150, 142, 132], 2);
  for (let i = 0; i < 6; i++) {
    addWallSlab(builder, 0, 0.9 + i * 0.62, frontWidth, 0.1, 0.2, 0.34, darkGreen, 15, 1);
  }
  for (let i = -2; i <= 2; i++) {
    const x = i * 4.4;
    if (Math.abs(i) < 2) {
      addFlatPolygon(builder, archOutline(x, 0.2, 2.5, 3.6), 0.42, white);
      addFlatPolygon(builder, archOutline(x, 0.2, 2, 3.3), 0.46, [122, 78, 42]);
      addFlatPolygon(builder, archOutline(x, 1.5, 1.5, 1.6), 0.5, glassDark, 18, [2, 2]);
    } else {
      addWindow(builder, x, 1.4, 1.2, 2, 0.3, {
        frameColor: white,
        uv: [2, 2],
      });
    }
    addWindow(builder, x, 6.2, 2.3, 4.4, 0.2, {
      r: 1.15,
      frameColor: white,
      frameWidth: 0.5,
      depth: 0.25,
      uv: [3, 5],
      segments: 8,
    });
    addMedallion(builder, x, 11, 0.5, 0.4, 0.45, white, 0.2, 7);
    for (const side of [1, -1]) {
      addWindow(builder, x + side * 0.68, 11.9, 0.95, 1.9, 0.2, {
        frameColor: white,
        frameWidth: 0.16,
        uv: [1, 2],
      });
    }
  }
  addWallSlab(builder, 0, 5.1, frontWidth, 0.7, 0.2, 0.7, white);
  for (let i = 0; i < 6; i++) {
    const x = (i - 2.5) * 4.4;
    addColumn(builder, x, 5.8, 0.75, 0.42, 8.3, white, white, 8);
  }
  addWallSlab(builder, 0, 14.1, frontWidth, 0.5, 0.2, 1.3, white);
  addWallSlab(builder, 0, 14.6, frontWidth, 0.8, 0.2, 1, wallGreen);
  addWallSlab(builder, 0, 15.4, frontWidth + 0.4, 0.5, 0.2, 1.8, white);
  for (let i = 0; i < 28; i++) {
    addWallSlab(builder, (i - 13.5) * 0.8, 15, 0.35, 0.4, 1, 1.5, white, 15, 3);
  }
  addBalustrade(builder, -frontWidth / 2, frontWidth / 2, 15.9, 1.2, white, 1.3, 0.55);
  for (let i = -2; i <= 2; i++) {
    addWallSlab(builder, i * 4.4, 15.9, 0.8, 1.5, 0.8, 1.6, white);
    addUrn(builder, i * 4.4, 17.4, 1.2, 1, white);
  }
  builder.box(0, 4.5, 2.4, frontWidth + 1.6, 0.25, 4, 17, [70, 78, 82]);
  for (let i = 0; i < 7; i++) {
    builder.bar((i - 3) * 3.7, 4.7, 4.2, (i - 3) * 3.7, 6.4, 0.5, 0.05, 17, ironBlack);
  }
  for (const side of [1, -1]) {
    const pavilionX = side * (frontWidth / 2 + 3.2);
    const frontZ = 2.3;
    builder.box(pavilionX, 0, -2, 6.8, 16, 8.6, 15, wallGreen).box(pavilionX, 0, -2, 7.1, 0.8, 9, 2, [150, 142, 132]);
    addWallSlab(builder, pavilionX, 5.1, 7.2, 0.6, frontZ, frontZ + 0.4, white);
    addWallSlab(builder, pavilionX, 11.1, 7.1, 0.4, frontZ, frontZ + 0.35, white);
    addWallSlab(builder, pavilionX, 14.9, 7.2, 0.5, frontZ, frontZ + 0.5, white);
    addWallSlab(builder, pavilionX, 15.4, 7.8, 0.6, frontZ - 0.2, frontZ + 1, white);
    for (let i = 0; i < 22; i++) {
      for (const side of [1, -1]) {
        if (i < 6 || i > 7) {
          addWallSlab(builder, pavilionX + side * 3, 0.95 + i * 0.62, 0.8, 0.42, frontZ, frontZ + 0.16, white, 15, 1);
        }
      }
    }
    addWindow(builder, pavilionX, 2.2, 1.1, 1.6, frontZ, {
      frameColor: white,
      frameWidth: 0.4,
      uv: [2, 2],
    });
    addFlatPolygon(builder, archOutline(pavilionX, 6.4, 2.2, 4.2, 1.1), frontZ + 0.1, white);
    addFlatPolygon(builder, archOutline(pavilionX, 6.5, 1.7, 3.9, 0.85), frontZ + 0.14, [112, 144, 124]);
    for (const side of [1, -1]) {
      addColumn(builder, pavilionX + side * 1.55, 6, frontZ + 0.35, 0.24, 4.8, white, white, 7);
    }
    addMedallion(builder, pavilionX, 13.1, frontZ + 0.1, 0.85, 0.85, white, 0.12, 14);
    addMedallion(builder, pavilionX, 13.1, frontZ + 0.2, 0.5, 0.5, glassDark, 0.08, 12);
    addPediment(builder, pavilionX, 14, 2.8, 0.8, frontZ, frontZ + 0.4, white);
    builder.lathe(
      pavilionX,
      16,
      -2,
      [
        [5.2, 0],
        [4.4, 1.6],
        [2.4, 2.4],
        [2.3, 2.5],
      ],
      3,
      roofColor,
      {
        segments: 4,
        flat: 1,
        startAngle: Math.PI / 4,
      },
    );
    for (const k of [-1, 0, 1]) {
      addMedallion(builder, pavilionX + k * 1.5, 17 - Math.abs(k) * 0.35, frontZ + 0.2, 1.1, 0.75, [160, 164, 158], 0.6, 8);
    }
    for (let i = 0; i < 5; i++) {
      builder.bar(pavilionX + (i - 2) * 0.7, 18.3, -1, pavilionX + (i - 2) * 0.7, 20.6 - Math.abs(i - 2) * 0.4, -1, 0.05, 17, ironBlack);
    }
    builder.bar(pavilionX - 1.5, 19.2, -1, pavilionX + 1.5, 19.2, -1, 0.05, 17, ironBlack);
  }
  const hallZ = -30;
  builder
    .lathe(
      0,
      14,
      hallZ,
      [
        [12.6, 0],
        [12.6, 7.4],
        [13.1, 7.6],
        [13.1, 8.1],
        [12.2, 8.2],
        [12.2, 11.2],
        [12.9, 11.5],
        [12.9, 12],
      ],
      15,
      wallGreen,
      {
        segments: 40,
      },
    )
    .lathe(
      0,
      25.9,
      hallZ,
      [
        [13, 0],
        [7, 3],
        [2, 4.2],
      ],
      3,
      roofColor,
      {
        segments: 40,
      },
    );
  for (let i = 0; i < 20; i++) {
    const angle = (i / 20) * 6.2832;
    const cosA = Math.cos(angle);
    const sinA = Math.sin(angle);
    builder
      .lathe(
        0,
        23,
        hallZ,
        [
          [12.24, 0],
          [12.24, 1.7],
        ],
        15,
        white,
        {
          segments: 3,
          startAngle: angle - 0.12,
          arc: 0.24,
        },
      )
      .lathe(
        0,
        23.2,
        hallZ,
        [
          [12.3, 0],
          [12.3, 1.3],
        ],
        18,
        glassDark,
        {
          segments: 3,
          startAngle: angle - 0.09,
          arc: 0.18,
        },
      );
    builder.bar(cosA * 12.8, 25.9, hallZ + sinA * 12.8, cosA * 12.8, 26.9, hallZ + sinA * 12.8, 0.06, 17, ironBlack);
  }
  builder.lathe(
    0,
    29.6,
    hallZ,
    [
      [2.2, 0],
      [1.7, 0.5],
      [1.7, 2.4],
      [2.4, 2.8],
      [1.2, 3.8],
      [0.2, 4.2],
      [0.1, 6],
    ],
    15,
    wallGreen,
    {
      segments: 16,
    },
  );
  return builder;
}

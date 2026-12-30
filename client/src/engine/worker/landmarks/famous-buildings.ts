import { addFlatRoof, alignToEdge, darkGlass } from './famous-buildings/kit.ts';
import { addFlatPolygon, addWallSlab } from '../../shared/geometry/relief-primitives.ts';
import { archOutline } from './facade-kit/kit.ts';
import type { MeshBuilder } from '../../shared/geometry/mesh-builder.ts';
import type { AddSignText } from './city-landmarks/add-city-landmarks/sign-text.ts';

/** гостиница «Москва» с вывеской на крыше */
export function buildHotelMoskva(builder: MeshBuilder, addLettering: AddSignText) {
  const wallColor = [196, 198, 198];
  const darkColor = [104, 106, 110];
  const outline = [
    [3884.6, -1630.8],
    [3889.8, -1628.8],
    [3896, -1643.4],
    [3957.2, -1617],
    [3969.2, -1609.2],
    [3981.6, -1597.8],
    [3989, -1588],
    [3993.6, -1580.8],
    [3996.4, -1574.4],
    [4000.8, -1561.4],
    [4003.4, -1547.8],
    [4017.8, -1403.8],
    [4002.2, -1402.4],
  ];
  const wallHeight = 33.4;
  for (let i = 2; i < outline.length - 1; i++) {
    const wallLength = alignToEdge(builder, outline[i], outline[i + 1], 0.35);
    const bayCount = Math.max(1, Math.round(wallLength / 5.6));
    const bayWidth = wallLength / bayCount;
    addWallSlab(builder, 0, 0, wallLength + 0.3, wallHeight, -0.6, 0, wallColor, 15, 3);
    addFlatPolygon(builder, archOutline(0, 0.5, wallLength, 4.6), 0.05, darkGlass, 18, [bayCount * 3, 3]);
    addWallSlab(builder, 0, 5, wallLength + 0.8, 0.35, 0, 3.4, darkColor, 17, 6);
    addWallSlab(builder, 0, 5.35, wallLength + 0.2, 1.9, 0, 0.3, wallColor);
    addFlatPolygon(builder, archOutline(0, 7.6, wallLength, 15.2), 0.05, [62, 78, 96], 18, [bayCount * 4, 8], 191);
    for (let i2 = 0; i2 <= bayCount; i2++) {
      if (i2 < bayCount || i == outline.length - 2) {
        addWallSlab(builder, (i2 - bayCount / 2) * bayWidth, 7.2, 0.9, 16, 0, 0.55, wallColor, 15, 1);
      }
    }
    for (const y of [7.3, 11.4, 15, 18.8, 22.6]) {
      addWallSlab(builder, 0, y, wallLength + 0.2, 0.55, 0, 0.35, wallColor);
    }
    const windowCount = Math.max(1, Math.round(wallLength / 2.8));
    const windowWidth = wallLength / windowCount;
    addFlatPolygon(builder, archOutline(0, 23.4, wallLength, 3), 0.06, darkGlass, 18, [windowCount * 2, 2]);
    for (let i = 0; i < windowCount; i++) {
      const x = (i + 0.5 - windowCount / 2) * windowWidth;
      addWallSlab(builder, x, 23.6, 1.5, 2.6, 0, 1.1, wallColor, 15, 7);
      addFlatPolygon(builder, archOutline(x, 23.9, 1.1, 2), 1.14, darkGlass, 18, [1, 2]);
    }
    addWallSlab(builder, 0, 26.6, wallLength + 0.5, 0.9, 0, 0.9, wallColor);
    addFlatPolygon(builder, archOutline(0, 27.6, wallLength, 4.4), 0.3, [58, 76, 98], 18, [windowCount * 2, 3], 191);
    addWallSlab(builder, 0, 32, wallLength + 0.7, 1.4, -0.6, 0.9, wallColor);
  }
  alignToEdge(builder, outline[3], outline[2]);
  const unused = alignToEdge(builder, outline[2], outline[3], -3);
  addLettering('ОТЕЛЬ', 40.6, 0, 2, 1.9, 0.16, 19, [96, 120, 220]);
  addLettering('МОСКВА', 35.4, 0, 4.4, 4.6, 0.34, 19, [84, 110, 226]);
  for (let i = 0; i < 8; i++) {
    builder
      .bar(-14 + i * 4, wallHeight - 0.6, -0.2, -14 + i * 4, 40.4, -0.2, 0.07, 23, [70, 72, 76])
      .bar(-14 + i * 4, 39, -0.2, -14 + i * 4, wallHeight - 0.6, -4, 0.06, 23, [70, 72, 76]);
  }
  for (const y of [35.4, 40.6]) {
    builder.bar(-15, y, -0.2, 15, y, -0.2, 0.06, 23, [70, 72, 76]);
  }
  return builder;
}

/** гостиница «Прибалтийская» с вывеской */
export function buildPribaltiyskayaHotel(builder: MeshBuilder, addLettering: AddSignText) {
  const wallColor = [128, 118, 110];
  const darkColor = [84, 78, 76];
  const baseHeight = 6.5;
  const roofHeight = 49.4;
  const outline = [
    [-5728.2, 4.4],
    [-5720.8, -12],
    [-5657, 3.2],
    [-5655.6, 0],
    [-5659, -1.6],
    [-5637, -50],
    [-5633.6, -48.6],
    [-5632.2, -51.8],
    [-5685.6, -89.8],
    [-5678.2, -106.2],
    [-5616.8, -62.4],
    [-5571.8, -53.2],
    [-5579.2, -36.8],
    [-5613.8, -44],
    [-5615.2, -40.8],
    [-5612, -39.2],
    [-5634.4, 10],
    [-5637.6, 8.6],
    [-5639, 11.8],
    [-5610.8, 33],
    [-5618.2, 49.4],
    [-5655, 21.6],
  ];
  for (let i = 0; i < outline.length; i++) {
    const from = outline[i];
    const to = outline[(i + 1) % outline.length];
    const wallLength = alignToEdge(builder, from, to, 0.5);
    if (wallLength < 14) {
      addWallSlab(builder, 0, baseHeight, wallLength + 0.9, roofHeight - baseHeight, -0.9, 0, darkColor, 15, 3);
      continue;
    }
    if (wallLength < 20) {
      for (let i = 0; i < 3; i++) {
        const x = ((i - 1) * wallLength) / 3;
        addWallSlab(
          builder,
          x,
          baseHeight,
          wallLength / 3 - 0.7,
          roofHeight - baseHeight + (i == 1 ? 1.4 : 0),
          -0.9,
          1.5,
          wallColor,
          15,
          7,
        );
        for (let k = 0; k < 5; k++) {
          addWallSlab(
            builder,
            x + ((k - 2) * wallLength) / 19,
            baseHeight + 1,
            0.28,
            roofHeight - baseHeight - 3,
            1.4,
            1.75,
            darkColor,
            15,
            1,
          );
        }
      }
      continue;
    }
    const bayCount = Math.round(wallLength / 3.4);
    const bayWidth = wallLength / bayCount;
    addWallSlab(builder, 0, baseHeight, wallLength, roofHeight - baseHeight, -0.9, 0, wallColor, 15, 3);
    addFlatPolygon(
      builder,
      archOutline(0, baseHeight + 1, wallLength - 0.4, roofHeight - baseHeight - 6),
      0.05,
      darkGlass,
      18,
      [bayCount * 2, 28],
      191,
    );
    for (let floorY = baseHeight + 3; floorY < roofHeight - 6; floorY += 2.95) {
      addWallSlab(builder, 0, floorY, wallLength - 0.2, 1.25, 0, 0.22, wallColor, 15, 2);
    }
    for (let i = 0; i <= bayCount; i++) {
      addWallSlab(builder, (i - bayCount / 2) * bayWidth, baseHeight, 0.75, roofHeight - baseHeight - 3, 0, 0.75, wallColor, 15, 1);
    }
    addWallSlab(builder, 0, roofHeight - 5, wallLength + 0.4, 5, 0, 0.95, darkColor);
    for (let i = 0; i < bayCount * 2; i++) {
      addWallSlab(builder, ((i + 0.5 - bayCount) * bayWidth) / 2, roofHeight - 4.6, 0.3, 4, 0.9, 1.2, wallColor, 15, 1);
    }
  }
  alignToEdge(builder, [-5612, -39.2], [-5634.4, 10], 0);
  builder.box(0, roofHeight - 1, -12, 50, 8.4, 18, 15, darkColor);
  for (let i = 0; i < 16; i++) {
    addWallSlab(builder, (i - 7.5) * 3.1, roofHeight - 0.4, 0.5, 7.6, -3.1, -2.6, wallColor, 15, 1);
  }
  addFlatPolygon(builder, archOutline(0, roofHeight + 1.2, 46, 2.6), -2.9, darkGlass, 18, [32, 2], 191);
  addLettering('ПРИБАЛТИЙСКАЯ', roofHeight + 8, -4, 3.2, 3, 0.24, 19, [110, 140, 226]);
  for (let i = 0; i < 9; i++) {
    builder.bar((i - 4) * 4.6, roofHeight + 7.2, -4.2, (i - 4) * 4.6, roofHeight + 11, -4.2, 0.07, 23, [70, 72, 76]);
  }
  for (const railY of [8.2, 10.8]) {
    builder.bar(-21, roofHeight + railY, -4.2, 21, roofHeight + railY, -4.2, 0.07, 23, [70, 72, 76]);
  }
  builder.bar(5.5, roofHeight + 10.8, -4.2, 5.5, roofHeight + 12.3, -4.2, 0.07, 23, [70, 72, 76]);
  return builder;
}

/** колонна-маяк с фонарём и мачтой, что за объект неясно */
export function buildLighthouseColumn(builder: MeshBuilder) {
  const shaftColor = [118, 116, 116];
  const collarColor = [78, 78, 80];
  const ironColor = [40, 42, 46];
  builder.at(-6414.2, 4732.5, 0);
  builder
    .lathe(
      0,
      0,
      0,
      [
        [3.6, 0],
        [3.6, 0.5],
        [3.1, 0.5],
        [3.1, 1],
        [2.6, 1],
        [2.6, 1.5],
      ],
      2,
      [150, 140, 134],
      {
        segments: 12,
        flat: 1,
      },
    )
    .lathe(
      0,
      1.5,
      0,
      [
        [1.75, 0],
        [1.7, 0.5],
        [1.55, 8],
        [1.4, 17.2],
      ],
      2,
      shaftColor,
      {
        segments: 20,
      },
    );
  for (const [y, radius] of [
    [7.2, 1.56],
    [16.4, 1.42],
  ]) {
    builder.lathe(
      0,
      y,
      0,
      [
        [radius, 0],
        [radius + 0.55, 0.5],
        [radius + 0.55, 1],
        [radius, 1.2],
      ],
      2,
      collarColor,
      {
        segments: 20,
      },
    );
    for (let i = 0; i < 8; i++) {
      const angle = (i * Math.PI) / 4;
      builder.bar(
        Math.cos(angle) * (radius + 0.45),
        y - 0.7,
        Math.sin(angle) * (radius + 0.45),
        Math.cos(angle) * (radius + 0.6),
        y + 1.7,
        Math.sin(angle) * (radius + 0.6),
        0.17,
        2,
        collarColor,
      );
    }
  }
  builder
    .lathe(
      0,
      17.6,
      0,
      [
        [1, 0],
        [1, 1.9],
      ],
      19,
      [255, 214, 140],
      {
        segments: 10,
      },
    )
    .lathe(
      0,
      19.5,
      0,
      [
        [1.35, 0],
        [1.35, 0.2],
        [0.5, 0.9],
        [0.06, 1.4],
      ],
      17,
      ironColor,
      {
        segments: 12,
      },
    );
  for (let i = 0; i < 5; i++) {
    const angle = i * 1.2566;
    builder.bar(
      Math.cos(angle) * 1.06,
      17.6,
      Math.sin(angle) * 1.06,
      Math.cos(angle) * 1.06,
      19.5,
      Math.sin(angle) * 1.06,
      0.07,
      17,
      ironColor,
    );
  }
  builder.bar(0, 20.6, 0, 0, 24.8, 0, 0.07, 17, ironColor);
  for (const y of [22.4, 24.5]) {
    builder.bar(0, y, 0, 3.2, y, 0, 0.09, 17, ironColor);
  }
  builder
    .bar(3.2, 22.4, 0, 3.2, 24.5, 0, 0.07, 17, ironColor)
    .bar(0, 22.4, 0, 3.2, 24.5, 0, 0.09, 17, ironColor)
    .bar(0, 24.5, 0, 3.2, 22.4, 0, 0.09, 17, ironColor)
    .round(0, 0, 3.7);
  const baseCorners = [
    [-6424, 4725.1],
    [-6407.2, 4720.7],
    [-6393.6, 4773.3],
    [-6410.5, 4777.6],
  ];
  for (let i = 0; i < 4; i++) {
    const edgeLength = alignToEdge(builder, baseCorners[i], baseCorners[(i + 1) % 4]);
    builder.box(0, 0, 0, edgeLength + 0.6, 0.27, 0.6, 2, [120, 112, 108]);
  }
  addFlatRoof(builder, baseCorners, 0.25, 2, [176, 172, 166]);
  return builder;
}

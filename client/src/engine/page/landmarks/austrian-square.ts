import { extrudeOutline } from '../../shared/landmarks/fortress-details.ts';
import { PI, atan2, cos, sin } from '../../shared/landmarks/austrian-square.ts';
import type { MeshBuilder } from '../../shared/geometry/mesh-builder.ts';
import type { Vec3 } from '../../shared/math/vec3.ts';

const extrudeOutlineColored = (builder: MeshBuilder, outline: number[][], backZ: number, frontZ: number, material: number, color: number[]) =>
  extrudeOutline(builder, outline, backZ, frontZ, color, material);

const archOutline = (centerX: number, baseY: number, radiusX: number, radiusY: number, segments = 10) =>
  Array.from(
    {
      length: segments + 1,
    },
    (unused, i) => [centerX + cos((i / segments) * PI) * radiusX, baseY + sin((i / segments) * PI) * radiusY],
  );

const glassColor = [36, 42, 50];

const buildWindow = (builder: MeshBuilder, x: number, y: number, z: number, width: number, height: number, isSideways?: number) => {
  builder
    .box(x, y - 0.12, z, ...((isSideways ? [0.14, height + 0.3, width + 0.4] : [width + 0.4, height + 0.3, 0.14]) as Vec3), 15, [232, 228, 220])
    .box(x, y, z, ...((isSideways ? [0.14 + 0.08, height, width] : [width, height, 0.14 + 0.08]) as Vec3), 18, glassColor);
};

/** башни и щипцы домов на Австрийской площади */
function* buildAustrianSquareTowers(builder: MeshBuilder) {
  const plasterColor = [226, 218, 208];
  const redColor = [166, 78, 58];
  const copperGreen = [112, 134, 104];
  const greyColor = [186, 183, 176];
  const darkGreenRoof = [78, 104, 92];
  const yellowPlaster = [196, 190, 174];
  const greyRoof = [158, 166, 170];
  builder.at(117.4, 2330.6, -98.7);
  builder
    .box(0, 20.6, 0, 5.4, 4, 5.4, 15, plasterColor)
    .box(0, 24.6, 0, 5.9, 0.35, 5.9, 15, plasterColor)
    .box(0, 24.95, 0, 5.1, 3.4, 5.1, 15, redColor);
  for (const side of [1, -1]) {
    for (const cornerSide of [1, -1]) {
      builder.box(side * 2.4, 24.95, cornerSide * 2.4, 0.75, 4.3, 0.75, 15, plasterColor);
    }
    for (const windowOffset of [-1.35, 0, 1.35]) {
      buildWindow(builder, windowOffset, 21.4, side * 2.7, 1, 2.5);
      buildWindow(builder, side * 2.7, 21.4, windowOffset, 1, 2.5, 1);
    }
    buildWindow(builder, 0, 25.2, side * 2.56, 1.5, 1.7);
    buildWindow(builder, side * 2.56, 25.2, 0, 1.5, 1.7, 1);
  }
  for (let faceIndex = 0; faceIndex < 4; faceIndex++) {
    builder.at(117.4, 2330.6, -98.7 + faceIndex * 90);
    extrudeOutlineColored(builder, [[-2.1, 28.2], [2.1, 28.2], ...archOutline(0, 28.2, 2.1, 2.1)], 2.2, 2.56, 15, plasterColor);
    extrudeOutlineColored(builder, [[-1.6, 28.2], [1.6, 28.2], ...archOutline(0, 28.2, 1.6, 1.6)], 2.4, 2.62, 15, redColor);
  }
  builder.at(117.4, 2330.6, 0);
  builder
    .lathe(
      0,
      28.3,
      0,
      [
        [2.5, 0],
        [2.5, 2.1],
        [2.9, 2.2],
        [2.9, 2.5],
      ],
      15,
      plasterColor,
      {
        segments: 8,
      },
    )
    .lathe(
      0,
      30.8,
      0,
      [
        [2.8, 0],
        [2.75, 0.9],
        [2.3, 2],
        [1.3, 2.8],
        [0.3, 3.2],
        [0.1, 3.6],
        [0.04, 5.4],
      ],
      3,
      copperGreen,
      {
        segments: 16,
      },
    );
  yield;
  builder.at(115.2, 2337.6, 0);
  builder
    .lathe(
      0,
      5.4,
      0,
      [
        [0.3, 0],
        [1.7, 1.1],
        [1.9, 1.3],
        [1.9, 17.2],
        [2.15, 17.3],
        [2.15, 17.7],
      ],
      15,
      plasterColor,
      {
        segments: 12,
      },
    )
    .lathe(
      0,
      23.1,
      0,
      [
        [2.2, 0],
        [1.9, 1],
        [1.1, 1.8],
        [0.2, 2.2],
        [0.05, 3.8],
      ],
      3,
      copperGreen,
      {
        segments: 12,
      },
    );
  for (const windowY of [8, 12.2, 16.6]) {
    for (let windowIndex = 0; windowIndex < 4; windowIndex++) {
      const angle = PI * (0.62 + windowIndex * 0.2);
      builder.at(115.2 + cos(angle) * 1.86, 2337.6 + sin(angle) * 1.86, (angle * 180) / PI + 90);
      buildWindow(builder, 0, windowY, 0, 0.75, 2.3);
    }
  }
  builder.at(115.2, 2337.6, 0);
  builder.lathe(
    0,
    20.2,
    0,
    [
      [1.96, 0],
      [1.96, 1.6],
    ],
    15,
    redColor,
    {
      segments: 12,
    },
  );
  builder.at(108.5, 2289.9, -66);
  extrudeOutlineColored(
    builder,
    [
      [-3.4, 21.3],
      [3.4, 21.3],
      [2.6, 23.4],
      [1.1, 25.4],
      [0, 26.4],
      [-1.1, 25.4],
      [-2.6, 23.4],
    ],
    -0.3,
    0.3,
    15,
    plasterColor,
  );
  extrudeOutlineColored(
    builder,
    [
      [-2.1, 21.8],
      [2.1, 21.8],
      [1.6, 23.2],
      [0, 25.2],
      [-1.6, 23.2],
    ],
    -0.36,
    0.36,
    15,
    redColor,
  );
  yield;
  {
    const facadeStart = [79.4, 2289.6];
    const facadeEnd = [65.4, 2292.8];
    builder.at(
      (facadeStart[0] + facadeEnd[0]) / 2,
      (facadeStart[1] + facadeEnd[1]) / 2,
      (atan2(facadeEnd[1] - facadeStart[1], facadeEnd[0] - facadeStart[0]) * 180) / PI,
    );
    builder
      .box(0, 18.4, -2.2, 14.4, 5.6, 4, 15, greyColor)
      .box(0, 24, -2.1, 14.9, 0.4, 4.6, 15, plasterColor)
      .box(-1, 19.6, -0.24, 5.4, 3.6, 0.2, 15, [214, 212, 206]);
    for (let column = 0; column < 5; column++) {
      for (let row = 0; row < 3; row++) {
        builder.box(-3.1 + column * 1.05, 19.75 + row * 1.15, -0.14, 0.95, 1.05, 0.12, 18, glassColor);
      }
    }
    buildWindow(builder, 5, 19.8, -0.2, 1.6, 2.6);
  }
  builder.at(82.4, 2287.4, 22.5);
  builder
    .lathe(
      0,
      17.6,
      0,
      [
        [2.7, 0],
        [2.7, 5],
        [3, 5.2],
        [3, 5.6],
        [2.2, 5.9],
        [2.1, 10],
        [2.5, 10.3],
        [2.5, 10.6],
      ],
      15,
      greyColor,
      {
        segments: 8,
      },
    )
    .lathe(
      0,
      28.2,
      0,
      [
        [2.4, 0],
        [2.1, 0.8],
        [1.3, 1.5],
        [1.05, 2.6],
        [1.55, 2.9],
        [1.5, 3.2],
        [0.8, 3.9],
        [0.4, 4.8],
        [0.05, 8.6],
      ],
      3,
      darkGreenRoof,
      {
        segments: 8,
      },
    );
  for (let faceIndex = 0; faceIndex < 8; faceIndex++) {
    const angle = (faceIndex * PI) / 4;
    builder.at(82.4 + cos(angle) * 2.52, 2287.4 + sin(angle) * 2.52, (angle * 180) / PI + 90);
    buildWindow(builder, 0, 18.8, 0, 0.8, 2.6);
    builder.at(82.4 + cos(angle) * 2.02, 2287.4 + sin(angle) * 2.02, (angle * 180) / PI + 90);
    buildWindow(builder, 0, 24.2, 0, 0.7, 2.4);
  }
  yield;
  builder.at(50.4, 2354, 0);
  builder
    .lathe(
      0,
      0,
      0,
      [
        [2.8, 0],
        [2.8, 0.9],
        [2.6, 1],
        [2.6, 24.6],
        [3, 24.8],
        [3, 25.3],
      ],
      15,
      yellowPlaster,
      {
        segments: 16,
      },
    )
    .lathe(
      0,
      25.3,
      0,
      [
        [3.1, 0],
        [3.05, 1.2],
        [2.6, 1.9],
        [1.5, 2.6],
        [1.2, 3.2],
        [1.15, 5.4],
        [1.4, 5.6],
        [1.35, 5.9],
        [0.6, 6.8],
        [0.25, 8.6],
        [0.04, 12.5],
      ],
      3,
      greyRoof,
      {
        segments: 16,
      },
    );
  for (const windowY of [2, 6.6, 11, 15.4, 20.6]) {
    for (const angle of [-0.95, -0.15]) {
      builder.at(50.4 + cos(angle) * 2.55, 2354 + sin(angle) * 2.55, (angle * 180) / PI + 90);
      buildWindow(builder, 0, windowY, 0, 0.9, windowY > 20 ? 2.8 : 2);
    }
  }
  builder.at(43.4, 2339.4, 66);
  extrudeOutlineColored(
    builder,
    [[-4.6, 20.9], [4.6, 20.9], [4.4, 22.6], ...archOutline(0, 23, 3.6, 3), [-4.4, 22.6]],
    -0.5,
    0.25,
    15,
    yellowPlaster,
  );
  for (const windowX of [-1.1, 1.1]) {
    buildWindow(builder, windowX, 21.5, 0.3, 1.2, 2.5);
  }
}

export const austrianSquareDetail = {
  x: 85,
  y: 2318,
  r: 44,
  see: [180, 330, 480],
  build: buildAustrianSquareTowers,
};

export const austrianSquareColliders = () => {
  const segments = [];
  for (let i = 0; i < 8; i++) {
    const startAngle = (i * PI) / 4;
    const endAngle = startAngle + PI / 4;
    segments.push([50.4 + cos(startAngle) * 2.8, 2354 + sin(startAngle) * 2.8, 50.4 + cos(endAngle) * 2.8, 2354 + sin(endAngle) * 2.8]);
  }
  return segments;
};

import { addWallSlab } from '../../shared/geometry/relief-primitives.ts';
import { addInscription } from '../../shared/geometry/lettering.ts';
import type { MeshBuilder } from '../../shared/geometry/mesh-builder.ts';
import type { Vec3 } from '../../shared/math/vec3.ts';

export const strelnaClearings = [
  [-14356, -9528, 31],
  [-14392, -9522, 15],
  [-14322, -9528, 13],
  [-14415, -9467, 12],
  [-14392, -9463, 12],
  [-14370, -9462, 12],
  [-14348, -9464, 12],
  [-14326, -9466, 12],
  [-14304, -9470, 13],
  [-14285, -9490, 12],
  [-14428, -9495, 12],
  [-14300, -9525, 13],
];

export const { PI, cos, sin, hypot, atan2, round, max, min, floor } = Math;

const DEGREES_PER_RADIAN = 180 / PI;

const placeAlongSegment = (builder: MeshBuilder, start: number[], end: number[]) => {
  builder.at((start[0] + end[0]) / 2, (start[1] + end[1]) / 2, atan2(end[1] - start[1], end[0] - start[0]) * DEGREES_PER_RADIAN);
  return hypot(end[0] - start[0], end[1] - start[1]);
};

export const buildLatticePanel = (builder: MeshBuilder, leftX: number, rightX: number, baseY: number, z: number, height: number, patternIndex = 0, color = [22, 24, 24]) => {
  const patternCode = patternIndex * 64 + round(height * 20);
  const panelVertex = (x: number, localY: number, normalZ: number) =>
    builder.addVertex(x, baseY + localY, z, 0, 0, normalZ, 10, color, x - leftX, localY, patternCode);
  builder.addQuad(panelVertex(leftX, 0, 1), panelVertex(rightX, 0, 1), panelVertex(rightX, height, 1), panelVertex(leftX, height, 1));
  builder.addQuad(panelVertex(rightX, 0, -1), panelVertex(leftX, 0, -1), panelVertex(leftX, height, -1), panelVertex(rightX, height, -1));
};

const gold = [226, 168, 62];

export const streetFenceLine = [
  [-3351.7, 4916.8],
  [-3335.4, 4915.4],
  [-3317.5, 4913.9],
  [-3317.8, 4976.2],
  [-3353.4, 4977.1],
];

export const innerFenceLine = [
  [-3353.4, 4977.1],
  [-3353.6, 4969.3],
  [-3350.2, 4970],
  [-3350, 4967.4],
  null,
  [-3350.1, 4964.2],
  [-3350.8, 4941.4],
  null,
  [-3350.7, 4938.4],
  [-3349.5, 4937],
  [-3351.7, 4916.8],
];

/** ограда, ворота, львы, молитвенные барабаны и флажки дацана */
export function* buildDatsanYard(builder: MeshBuilder) {
  const sandColor = [204, 164, 108];
  const creamColor = [232, 224, 206];
  const plinthColor = [176, 130, 116];
  const brickColor = [134, 58, 44];
  const blueColor = [62, 96, 122];
  const crimsonColor = [150, 20, 30];
  const roofColor = [62, 54, 52];
  const buildFenceRun = (start: number[], end: number[], startGap: number, endGap: number) => {
    const runLength = placeAlongSegment(builder, start, end);
    const startX = -runLength / 2 + startGap;
    const endX = runLength / 2 - endGap;
    const wallLength = endX - startX;
    const centerX = (startX + endX) / 2;
    const sectionCount = max(1, round(wallLength / 4.1));
    builder
      .box(centerX, -0.3, 0, wallLength, 0.62, 0.34, 15, plinthColor)
      .box(centerX, 0.32, 0, wallLength, 1.42, 0.26, 15, sandColor)
      .box(centerX, 1.74, 0, wallLength, 0.3, 0.32, 15, brickColor)
      .box(centerX, 2.04, 0, wallLength, 0.07, 0.42, 15, roofColor);
    for (const side of [1, -1]) {
      const stripeVertex = (x: number, y: number) => builder.addVertex(x, y, side * 0.166, 0, 0, side, 15, blueColor, x, y);
      if (side > 0) {
        builder.addQuad(stripeVertex(startX, 1.76), stripeVertex(endX, 1.76), stripeVertex(endX, 1.83), stripeVertex(startX, 1.83));
      } else {
        builder.addQuad(stripeVertex(endX, 1.76), stripeVertex(startX, 1.76), stripeVertex(startX, 1.83), stripeVertex(endX, 1.83));
      }
    }
    for (let i = 0; i <= sectionCount; i++) {
      const pillarX = startX + (wallLength * i) / sectionCount;
      builder.box(pillarX, -0.3, 0, 0.46, 2.66, 0.44, 15, sandColor).box(pillarX, 2.36, 0, 0.56, 0.09, 0.54, 15, roofColor);
      if (i < sectionCount) {
        buildLatticePanel(builder, pillarX + 0.23, pillarX + wallLength / sectionCount - 0.23, 2.11, 0, 0.6, 2);
      }
    }
  };
  buildFenceRun(streetFenceLine[0], streetFenceLine[1], 0, 4.7);
  buildFenceRun(streetFenceLine[1], streetFenceLine[2], 4.7, 0);
  yield;
  buildFenceRun(streetFenceLine[2], streetFenceLine[3], 0, 0);
  yield;
  buildFenceRun(streetFenceLine[3], streetFenceLine[4], 0, 0);
  yield;
  for (let i = 0; i < innerFenceLine.length - 1; i++) {
    if (!innerFenceLine[i] || !innerFenceLine[i + 1]) {
      continue;
    }
    const runLength = placeAlongSegment(builder, innerFenceLine[i]!, innerFenceLine[i + 1]!);
    builder.box(0, -0.2, 0, runLength, 0.42, 0.3, 15, plinthColor);
    const postCount = max(1, round(runLength / 2.6));
    for (let postIndex = 0; postIndex <= postCount; postIndex++) {
      builder.box(-runLength / 2 + (runLength * postIndex) / postCount, 0, 0, 0.09, 2.1, 0.09, 3, [24, 26, 26]);
    }
    buildLatticePanel(builder, -runLength / 2, runLength / 2, 0.2, 0, 1.8, 0);
  }
  yield;
  builder.at(-3335.4, 4915.4, -4.8);
  const buildRoofTier = (tierX: number, tierY: number, tierWidth: number, tierDepth: number) =>
    builder
      .box(tierX, tierY, 0, tierWidth + 0.16, 0.12, tierDepth + 0.16, 15, blueColor)
      .box(tierX, tierY + 0.12, 0, tierWidth, 0.62, tierDepth, 15, [122, 48, 40])
      .box(tierX, tierY + 0.74, 0, tierWidth + 0.2, 0.1, tierDepth + 0.2, 15, creamColor)
      .box(tierX, tierY + 0.84, 0, tierWidth + 0.36, 0.12, tierDepth + 0.36, 15, blueColor)
      .box(tierX, tierY + 0.96, 0, tierWidth + 0.56, 0.12, tierDepth + 0.56, 15, roofColor);
  for (const side of [1, -1]) {
    builder.box(side * 1.95, -0.3, 0, 0.7, 0.7, 0.72, 15, plinthColor).box(side * 1.95, 0.4, 0, 0.66, 3, 0.66, 15, creamColor);
    builder
      .box(side * 4.4, -0.3, 0, 0.5, 0.6, 0.5, 15, plinthColor)
      .box(side * 4.4, 0.3, 0, 0.46, 2.1, 0.46, 15, creamColor)
      .box(side * 3.23, 2.05, 0, 1.9, 0.35, 0.42, 15, creamColor);
    buildRoofTier(side * 3.33, 2.4, 2.6, 0.62);
    builder.box(side * 2.52, 0, 0, 0.5, 2.06, 0.4, 15, creamColor);
    addWallSlab(builder, side * 3.47, 0.12, 1.36, 1.02, -0.03, 0.03, crimsonColor, 15, 3);
    addWallSlab(builder, side * 3.47, 1.9, 1.36, 0.12, -0.03, 0.03, crimsonColor, 15, 3);
    buildLatticePanel(builder, side * 3.47 - 0.68, side * 3.47 + 0.68, 1.12, 0, 0.8, 0, gold);
  }
  buildRoofTier(0, 3.4, 4.5, 0.86);
  builder.box(0, 3.3, 0, 4.56, 0.12, 0.7, 15, creamColor);
  const unusedAngle = 0.42;
  builder.box(0, 3.56, 0, 3.9, 0.5, 0.98, 15, [86, 34, 30]);
  for (const side of [1, -1]) {
    addInscription(builder, 'ДАЦАН ГУНЗЭЧОЙНЭЙ', [0, 3.68, side * 0.5], [side, 0, 0], [0, 0, side], 0.27, 11, gold);
  }
  yield;
  for (const leafSide of [1, -1]) {
    const leafX = leafSide * 1.56;
    const leafZ = -1.62 / 2 - 0.1;
    builder.box(leafX, 0.1, leafZ, 0.07, 1.05, 1.56, 17, crimsonColor).box(leafX, 2.5, leafZ, 0.07, 0.1, 1.56, 17, crimsonColor);
    for (const leafEdge of [-0.78, 0.78]) {
      builder.box(leafX, 0.1, leafZ + leafEdge, 0.08, 2.5, 0.08, 17, crimsonColor);
    }
    for (const wheelRadius of [0.62, 0.4, 0.16]) {
      builder.tube(
        Array.from(
          {
            length: 17,
          },
          (unused, i) => [leafX, 1.82 + sin((i * PI) / 8) * wheelRadius, leafZ + cos((i * PI) / 8) * wheelRadius, 0.022, 0.022],
        ),
        17,
        gold,
        {
          segments: 4,
          sub: 1,
          referenceAxis: [1, 0, 0],
        },
      );
    }
    for (let spokeIndex = 0; spokeIndex < 8; spokeIndex++) {
      const angle = (spokeIndex * PI) / 4 + 0.39;
      builder.bar(
        leafX,
        1.82 + sin(angle) * 0.16,
        leafZ + cos(angle) * 0.16,
        leafX,
        1.82 + sin(angle) * 0.62,
        leafZ + cos(angle) * 0.62,
        0.016,
        17,
        gold,
      );
    }
  }
  builder.box(0, 2.62, 0, 3.24, 0.08, 0.08, 17, crimsonColor);
  buildLatticePanel(builder, -1.62, 1.62, 2.7, 0, 0.6, 2, gold);
  yield;
  for (const [lionX, lionY, lionSide] of [
    [-3330, 4936, 1],
    [-3343, 4936, -1],
  ]) {
    const lionColor = [142, 116, 110];
    const pedestalColor = [128, 94, 90];
    builder.at(lionX, lionY, 1.5);
    builder
      .box(0, -0.2, 0, 1.5, 0.4, 1.7, 2, pedestalColor)
      .box(0, 0.2, 0, 1.1, 1.1, 1.36, 16, pedestalColor)
      .box(0, 1.3, 0, 1.24, 0.26, 1.5, 16, pedestalColor);
    for (let ornamentIndex = 0; ornamentIndex < 5; ornamentIndex++) {
      addWallSlab(builder, -0.46 + ornamentIndex * 0.23, 1.37, 0.14, 0.11, 0.74, 0.758, [196, 170, 160]);
    }
    addWallSlab(builder, 0, 0.36, 0.78, 0.8, 0.67, 0.686, [168, 140, 96]);
    addWallSlab(builder, 0, 0.4, 0.72, 0.72, 0.68, 0.692, pedestalColor);
    builder.at(lionX, lionY, 1.5 - 90);
    builder.lion(0, 1.56, 0, 1.36, 0, 2, lionColor);
    builder.ball(0.5, 1.72, lionSide * 0.17, 0.17, 0.17, 0.17, 2, lionColor, 10);
    yield;
  }
  const buildPrayerWheels = (start: number[], end: number[], wheelCount: number) => {
    const rowLength = placeAlongSegment(builder, start, end);
    for (let postIndex = 0; postIndex <= 2; postIndex++) {
      for (const postZ of [-0.34, 0.34]) {
        builder.box(-rowLength / 2 + (rowLength * postIndex) / 2, 0, postZ, 0.13, 2.3, 0.13, 15, [162, 30, 38]);
      }
    }
    for (const railY of [0.62, 1.72]) {
      for (const railZ of [-0.34, 0.34]) {
        builder.box(0, railY, railZ, rowLength, 0.1, 0.09, 15, [162, 30, 38]);
      }
    }
    for (const side of [1, -1]) {
      for (const isUnderside of [0, 1]) {
        builder.face(
          [
            [-rowLength / 2 - 0.35, 2.24 - isUnderside * 0.05, side * 0.8],
            [rowLength / 2 + 0.35, 2.24 - isUnderside * 0.05, side * 0.8],
            [rowLength / 2 + 0.35, 2.72 - isUnderside * 0.05, 0],
            [-rowLength / 2 - 0.35, 2.72 - isUnderside * 0.05, 0],
          ],
          [0, isUnderside ? -1 : 1, side * 0.5],
          15,
          [104, 44, 40],
        );
      }
    }
    for (let wheelIndex = 0; wheelIndex < wheelCount; wheelIndex++) {
      const wheelX = -rowLength / 2 + ((wheelIndex + 0.5) * rowLength) / wheelCount;
      builder
        .lathe(
          wheelX,
          0.7,
          0,
          [
            [0.05, 0],
            [0.2, 0.02],
            [0.21, 0.1],
            [0.19, 0.13],
          ],
          15,
          gold,
          {
            segments: 10,
          },
        )
        .lathe(
          wheelX,
          0.83,
          0,
          [
            [0.19, 0],
            [0.19, 0.56],
          ],
          15,
          [182, 22, 30],
          {
            segments: 10,
          },
        )
        .lathe(
          wheelX,
          1.39,
          0,
          [
            [0.2, 0],
            [0.22, 0.05],
            [0.2, 0.12],
            [0.1, 0.2],
            [0.03, 0.26],
          ],
          15,
          gold,
          {
            segments: 10,
          },
        );
      for (const side of [1, -1]) {
        addWallSlab(builder, wheelX, 0.98, 0.1, 0.26, side * 0.196 - 0.006, side * 0.196 + 0.006, gold, 15, 3);
      }
    }
  };
  buildPrayerWheels([-3323.4, 4925.2], [-3323.4, 4931], 9);
  yield;
  buildPrayerWheels([-3347.7, 4925.1], [-3347.7, 4931], 9);
  yield;
  buildPrayerWheels([-3331.2, 4921.4], [-3326.3, 4921.4], 8);
  buildPrayerWheels([-3343.3, 4921.6], [-3337.9, 4921.6], 8);
  yield;
  const flagColors = [
    [44, 92, 186],
    [236, 234, 226],
    [196, 40, 42],
    [56, 140, 72],
    [232, 190, 52],
  ];
  const hangFlags = (start: number[], end: number[], sag: number) => {
    builder.at(0, 0, 0);
    const ropeLength = hypot(end[0] - start[0], end[1] - start[1]);
    const flagCount = round(ropeLength / 0.42);
    const ropePoints = [];
    for (let i = 0; i <= flagCount; i++) {
      const t = i / flagCount;
      ropePoints.push([
        start[0] + (end[0] - start[0]) * t,
        start[2] + (end[2] - start[2]) * t - sag * 4 * t * (1 - t),
        -(start[1] + (end[1] - start[1]) * t),
      ]);
    }
    for (let i = 0; i < flagCount; i += 4) {
      builder.bar(...(ropePoints[i] as Vec3), ...(ropePoints[min(flagCount, i + 4)] as Vec3), 0.008, 23, [120, 116, 108]);
    }
    const addFlag = (ropeStart: number[], ropeEnd: number[], color: number[], drop: number, sway: number) => {
      const direction = [ropeEnd[0] - ropeStart[0], ropeEnd[1] - ropeStart[1], ropeEnd[2] - ropeStart[2]];
      const topStart = ropeStart.map((coordinate: number, axis: number) => coordinate + direction[axis] * 0.1);
      const topEnd = ropeStart.map((coordinate: number, axis: number) => coordinate + direction[axis] * 0.9);
      const horizontalLength = hypot(direction[0], direction[2]) || 1;
      const dropVector = [(-direction[2] / horizontalLength) * sway, -drop, (direction[0] / horizontalLength) * sway];
      builder.plate(
        [
          [topStart[0] + dropVector[0], topStart[1] + dropVector[1], topStart[2] + dropVector[2]],
          [topEnd[0] + dropVector[0] * 0.6, topEnd[1] + dropVector[1], topEnd[2] + dropVector[2] * 0.6],
          topEnd,
          topStart,
        ],
        15,
        color,
      );
    };
    for (let flagIndex = 0; flagIndex < flagCount; flagIndex++) {
      addFlag(ropePoints[flagIndex], ropePoints[flagIndex + 1], flagColors[flagIndex % 5], 0.32, 0.05 + 0.07 * sin(flagIndex * 2.4));
    }
  };
  for (const side of [1, -1]) {
    hangFlags([-3335.4 + side * 2.2, 4915.6, 4.4], [-3336 + side * 6.2, 4937, 6.4], 1);
    yield;
  }
  hangFlags([-3318.2, 4920, 3], [-3330.6, 4937, 6.2], 0.9);
  hangFlags([-3350.6, 4920, 3], [-3341.8, 4937, 6.2], 0.9);
  yield;
  hangFlags([-3349.2, 4924.5, 2.9], [-3338, 4915.4, 3.9], 0.6);
  hangFlags([-3322.6, 4924.5, 2.9], [-3332.6, 4915.2, 3.9], 0.6);
}

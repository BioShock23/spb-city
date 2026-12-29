import { addLion } from './statues.ts';
import { addWallSlab } from '../geometry/relief-primitives.ts';
import type { MeshBuilder } from '../geometry/mesh-builder.ts';

/** окно дворца: фасад, место вдоль фасада, низ, ширина, высота, глубина, арочное ли */
type PalaceWindow = [facade: string, x: number, y: number, width: number, height: number, z: number, isArched?: number];

export const { PI, cos, sin, hypot, atan2, round, max, min } = Math;

const DEGREES_PER_RADIAN = 180 / PI;

const placeAlongSegment = (builder: MeshBuilder, start: number[], end: number[]) => {
  builder.at((start[0] + end[0]) / 2, (start[1] + end[1]) / 2, atan2(end[1] - start[1], end[0] - start[0]) * DEGREES_PER_RADIAN);
  return hypot(end[0] - start[0], end[1] - start[1]);
};

const eastFacadeStart = [-2541.4, 4463.4];

const eastFacadeEnd = [-2539.4, 4509.6];

export const placeAtEastFacade = (builder: MeshBuilder) => placeAlongSegment(builder, eastFacadeStart, eastFacadeEnd);

export const placeAtWestFacade = (builder: MeshBuilder) =>
  builder.at(
    -2567.2,
    4487.7,
    atan2(eastFacadeEnd[1] - eastFacadeStart[1], eastFacadeEnd[0] - eastFacadeStart[0]) * DEGREES_PER_RADIAN + 180,
  );

export const whiteStone = [238, 239, 235];

const windowWood = [156, 98, 52];

export const plinthStone = [186, 178, 162];

export const rotundaX = -0.4;

export const rotundaZ = -3.2;

export const palaceWindows: PalaceWindow[] = [];

for (const side of [1, -1]) {
  for (const eastX of [7.7, 10.2, 12.8]) {
    palaceWindows.push(['E', side * eastX, 3, 1.35, 2.5, -2.6], ['E', side * eastX, 8.6, 1.35, 1.8, -2.6]);
  }
  for (const westX of [11.4, 13.6]) {
    palaceWindows.push(['W', side * westX, 3, 1.3, 2.5, 0.05], ['W', side * westX, 8.6, 1.3, 1.8, 0.05]);
  }
  for (const facade of ['E', 'W']) {
    palaceWindows.push([facade, side * 19, 2.6, 1.5, 2.7, 0.02], [facade, side * 19, 8.6, 1.4, 1.8, 0.02]);
  }
  for (const atticX of [9.6, 7.6]) {
    palaceWindows.push(['W', side * atticX, 12.9, 1.3, 2.3, -3.8]);
  }
}

for (const x of [-7, -3.5, 0, 3.5, 7]) {
  palaceWindows.push(['W', x, 2.1, 1.5, 3.1, 0.05, 1], ['W', x, 8.6, 1.3, 1.8, 0.05]);
}

for (const x of [-3, 0, 3]) {
  palaceWindows.push(['W', x, 12.9, 1.7, 2.3, -3.8]);
}

for (const side of [1, -1]) {
  palaceWindows.push(['E', side * 9, 12.9, 1.4, 2.3, -3.95]);
}

for (const facade of ['N', 'S']) {
  for (let i = 0; i < 8; i++) {
    palaceWindows.push([facade, -10.6 + i * 3.03, 3, 1.25, 2.3, 0], [facade, -10.6 + i * 3.03, 8.6, 1.25, 1.8, 0]);
  }
}

export const placeAtFacade = (builder: MeshBuilder, facade: string) => {
  if (facade == 'E') {
    return placeAtEastFacade(builder);
  }
  if (facade == 'W') {
    return placeAtWestFacade(builder);
  }
  placeAtEastFacade(builder);
  const side = facade == 'N' ? 1 : -1;
  const facadePoint = builder.w(side * 23.1, -13.45);
  builder.at(
    facadePoint[0],
    -facadePoint[1],
    atan2(eastFacadeEnd[1] - eastFacadeStart[1], eastFacadeEnd[0] - eastFacadeStart[0]) * DEGREES_PER_RADIAN + side * 90,
  );
};

export const palaceColumns: [facade: string, x: number, z: number][] = [];

for (const side of [1, -1]) {
  for (const facade of ['E', 'W']) {
    for (const offset of [3.55, 2.25, -2.25, -3.55]) {
      palaceColumns.push([facade, side * 19 + offset, 0.95]);
    }
  }
}

for (let i = 0; i < 6; i++) {
  palaceColumns.push(['W', -8.75 + i * 3.5, 2.6]);
}

const rotundaColumns: number[][] = [];

for (let i = 0; i < 8; i++) {
  const angle = (i - 3.5) * 0.42;
  rotundaColumns.push([rotundaX + sin(angle) * 6.55, rotundaZ + cos(angle) * 6.55]);
}

for (const [x, z] of rotundaColumns) {
  palaceColumns.push(['E', x, z]);
}

const buildBalustradeRun = (builder: MeshBuilder, startX: number, endX: number, baseY: number, z: number, sectionCount?: number) => {
  const runLength = endX - startX;
  sectionCount = sectionCount || max(1, round(runLength / 2.6));
  for (let i = 0; i <= sectionCount; i++) {
    builder.box(startX + (runLength * i) / sectionCount, baseY, z, 0.2, 0.95, 0.2, 15, whiteStone);
  }
  builder.box((startX + endX) / 2, baseY + 0.84, z, runLength, 0.09, 0.14, 15, whiteStone);
  builder.buildLatticePanel!(builder, startX, endX, baseY + 0.05, z, 0.8, 1, whiteStone);
};

/** ваза с ручками на постаменте */
const buildVaseOnPedestal = (builder: MeshBuilder, x: number, z: number, pedestalHeight: number) => {
  builder
    .box(x, 0, z, 1.5, pedestalHeight, 1.5, 2, plinthStone)
    .box(x, pedestalHeight - 0.14, z, 1.66, 0.16, 1.66, 15, whiteStone)
    .lathe(
      x,
      pedestalHeight + 0.02,
      z,
      [
        [0.42, 0],
        [0.42, 0.12],
        [0.16, 0.3],
        [0.17, 0.44],
        [0.34, 0.6],
        [0.56, 1.05],
        [0.64, 1.5],
        [0.63, 1.62],
        [0.74, 1.68],
        [0.74, 1.76],
        [0.5, 1.86],
        [0.3, 2.02],
        [0.12, 2.1],
        [0.15, 2.24],
        [0.04, 2.42],
        [0, 2.44],
      ],
      15,
      whiteStone,
      {
        segments: 18,
      },
    );
  for (const side of [1, -1]) {
    builder.tube(
      [
        [x + side * 0.6, pedestalHeight + 1.62, z, 0.045, 0.045],
        [x + side * 0.84, pedestalHeight + 1.5, z, 0.045, 0.045],
        [x + side * 0.8, pedestalHeight + 1.2, z, 0.045, 0.045],
        [x + side * 0.58, pedestalHeight + 1.1, z, 0.045, 0.045],
      ],
      15,
      whiteStone,
      {
        segments: 5,
        sub: 2,
      },
    );
  }
};

/** прямой марш ступеней */
const buildSteps = (builder: MeshBuilder, leftX: number, rightX: number, startZ: number, topY: number, stepCount: number, treadDepth: number, riserHeight: number) => {
  for (let stepIndex = 0; stepIndex < stepCount; stepIndex++) {
    const stepY = topY - (stepIndex + 1) * riserHeight;
    const stepZ = startZ + (stepIndex + 1) * treadDepth;
    builder
      .face(
        [
          [leftX, stepY + riserHeight, stepZ],
          [rightX, stepY + riserHeight, stepZ],
          [rightX, stepY, stepZ],
          [leftX, stepY, stepZ],
        ],
        [0, 0, 1],
        15,
        [168, 160, 146],
      )
      .face(
        [
          [leftX, stepY, stepZ],
          [rightX, stepY, stepZ],
          [rightX, stepY, stepZ + treadDepth],
          [leftX, stepY, stepZ + treadDepth],
        ],
        [0, 1, 0],
        15,
        [206, 198, 182],
      );
    for (const side of [1, -1]) {
      builder.face(
        [
          [side > 0 ? rightX : leftX, 0, stepZ - treadDepth],
          [side > 0 ? rightX : leftX, 0, stepZ],
          [side > 0 ? rightX : leftX, stepY + riserHeight, stepZ],
          [side > 0 ? rightX : leftX, stepY + riserHeight, stepZ - treadDepth],
        ],
        [side, 0, 0],
        15,
        plinthStone,
      );
    }
  }
};

/** Елагин дворец: колонны, рамы, террасы, лестницы, львы */
function* buildElaginPalace(builder: MeshBuilder) {
  let currentFacade: string | number = 0;
  let columnCount = 0;
  for (const [columnFacade, columnX, columnZ] of palaceColumns) {
    if (columnFacade != currentFacade) {
      placeAtFacade(builder, (currentFacade = columnFacade));
    }
    builder
      .box(columnX, 2, columnZ, 1.12, 0.16, 1.12, 15, whiteStone)
      .lathe(
        columnX,
        2.16,
        columnZ,
        [
          [0.55, 0],
          [0.55, 0.14],
          [0.44, 0.24],
          [0.43, 0.5],
          [0.44, 3],
          [0.37, 7.1],
          [0.4, 7.16],
          [0.38, 7.24],
          [0.46, 7.62],
          [0.44, 7.66],
          [0.55, 8],
        ],
        15,
        whiteStone,
        {
          segments: 14,
        },
      )
      .box(columnX, 10.16, columnZ, 1.06, 0.24, 1.06, 15, whiteStone);
    if (++columnCount % 6 == 0) {
      yield;
    }
  }
  currentFacade = 0;
  for (const [windowFacade, windowX, windowY, windowWidth, windowHeight, windowZ, isArched] of palaceWindows) {
    if (windowFacade != currentFacade) {
      placeAtFacade(builder, (currentFacade = windowFacade));
      yield;
    }
    addWallSlab(
      builder,
      windowX,
      windowY,
      0.09,
      windowHeight + (isArched ? windowWidth / 2 : 0),
      windowZ + 0.1,
      windowZ + 0.17,
      windowWood,
      15,
      3,
    );
    for (const barFraction of isArched ? [0, 0.45, 1] : [0, 0.6]) {
      addWallSlab(
        builder,
        windowX,
        windowY + windowHeight * barFraction - (barFraction == 1 ? 0.08 : 0),
        windowWidth,
        0.09,
        windowZ + 0.1,
        windowZ + 0.16,
        windowWood,
        15,
        2,
      );
    }
    for (const side of [1, -1]) {
      addWallSlab(
        builder,
        windowX + side * (windowWidth / 2 - 0.05),
        windowY,
        0.1,
        windowHeight,
        windowZ + 0.1,
        windowZ + 0.17,
        windowWood,
        15,
        3,
      );
    }
  }
  placeAtEastFacade(builder);
  for (let rotundaIndex = -3; rotundaIndex < 4; rotundaIndex++) {
    const rotundaAngle = rotundaIndex * 0.42;
    const arcPoint = (arcRadius: number, arcOffset: number) => [
      rotundaX + sin(rotundaAngle + arcOffset / arcRadius) * arcRadius,
      rotundaZ + cos(rotundaAngle + arcOffset / arcRadius) * arcRadius,
    ];
    for (const [glassRadius, glassBase, glassWidth, glassHeight, transomOffset] of [
      [6.02, 2.05, 1.4, 4, 3.1],
      [6.02, 8.4, 1.3, 1.8, 1.1],
      [6.33, 13.2, 1.35, 2.4, 1.5],
    ]) {
      for (const frameOffset of [-glassWidth / 2, 0, glassWidth / 2]) {
        const framePoint = arcPoint(glassRadius, frameOffset);
        builder.box(framePoint[0], glassBase, framePoint[1], 0.1, glassHeight, 0.1, 15, windowWood);
      }
      for (const barY of [glassBase, glassBase + transomOffset, glassBase + glassHeight]) {
        const barStart = arcPoint(glassRadius, -glassWidth / 2);
        const barEnd = arcPoint(glassRadius, glassWidth / 2);
        builder.bar(barStart[0], barY, barStart[1], barEnd[0], barY, barEnd[1], 0.1, 15, windowWood);
      }
    }
    yield;
  }
  for (let pilasterIndex = 0; pilasterIndex < 8; pilasterIndex++) {
    for (const angleOffset of [-0.05, 0.05]) {
      const pilasterAngle = (pilasterIndex - 3.5) * 0.42 + angleOffset;
      builder.lathe(
        rotundaX + sin(pilasterAngle) * 6.32,
        12.42,
        rotundaZ + cos(pilasterAngle) * 6.32,
        [
          [0.24, 0],
          [0.2, 3.4],
          [0.28, 3.7],
        ],
        15,
        whiteStone,
        {
          segments: 8,
        },
      );
    }
  }
  placeAtWestFacade(builder);
  for (const atticX of [-10.4, -8.6, -6.6, -1.5, 1.5, -4.6, 4.6, 6.6, 8.6, 10.4]) {
    builder.lathe(
      atticX,
      13,
      -3.95,
      [
        [0.26, 0],
        [0.22, 3],
        [0.3, 3.4],
      ],
      15,
      whiteStone,
      {
        segments: 8,
      },
    );
  }
  for (let postIndex = 0; postIndex < 9; postIndex++) {
    for (const postZ of [-3.9, -22.6]) {
      builder.box(-11.8 + postIndex * 2.95, 17, postZ, 0.34, 1.05, 0.34, 15, whiteStone);
    }
  }
  yield;
  for (const railZ of [-3.9, -22.6]) {
    builder.buildLatticePanel!(builder, -11.8, 11.8, 17.05, railZ, 0.8, 0, [196, 200, 202]);
  }
  placeAtEastFacade(builder);
  for (const side of [1, -1]) {
    buildBalustradeRun(builder, side > 0 ? 9.6 : -24.6, side > 0 ? 24.6 : -9.6, 2, 1.6);
    for (const bandY of [0.05, 1.75]) {
      builder.box(side * 17, bandY, 1.86, 15.4, 0.22, 0.1, 2, [206, 198, 182]);
    }
  }
  yield;
  for (const facade of ['N', 'S']) {
    placeAtFacade(builder, facade);
    buildBalustradeRun(builder, -14.8, 14.8, 2, 1.5);
  }
  yield;
  placeAtEastFacade(builder);
  {
    const unusedProfile: number[][] = [];
    for (let profileIndex = 0; profileIndex <= 11; profileIndex++) {
      unusedProfile.push([8.9 + profileIndex * 0.36, 2 - (profileIndex * 2) / 11]);
      if (profileIndex < 11) {
        unusedProfile.push([8.9 + profileIndex * 0.36 + 0.36, 2 - (profileIndex * 2) / 11]);
      }
    }
    const stepProfile: number[][] = [];
    for (let stepIndex = 0; stepIndex < 11; stepIndex++) {
      stepProfile.push(
        [8.9 + (stepIndex + 1) * 0.36, 2.02 - ((stepIndex + 1) * 2) / 11 + 2 / 11],
        [8.9 + (stepIndex + 1) * 0.36, 2.02 - ((stepIndex + 1) * 2) / 11],
      );
    }
    builder.lathe(rotundaX, 0, rotundaZ, [[8.6, 2.02], ...stepProfile], 15, [204, 196, 180], {
      segments: 26,
      hard: 1,
      startAngle: PI / 2 - 0.92,
      arc: 1.84,
    });
  }
  for (const side of [1, -1]) {
    for (const [vaseRadius, vaseAngle, vaseHeight] of [
      [9.4, 1.02, 2.7],
      [12.4, 1, 1.35],
    ]) {
      buildVaseOnPedestal(builder, rotundaX + side * sin(vaseAngle) * vaseRadius, rotundaZ + cos(vaseAngle) * vaseRadius, vaseHeight);
    }
  }
  yield;
  placeAtWestFacade(builder);
  for (const side of [1, -1]) {
    buildBalustradeRun(builder, side > 0 ? 6.2 : -9.8, side > 0 ? 9.8 : -6.2, 2, 8, 1);
    builder.box(side * 6.4, 0, 11, 0.5, 1.1, 5.8, 2, plinthStone);
  }
  buildSteps(builder, -6.1, 6.1, 8.2, 2.02, 5, 0.34, 0.2);
  builder.box(0, 0, 10.6, 12.2, 1.02, 1.4, 15, [206, 198, 182]);
  buildSteps(builder, -6.1, 6.1, 11.3, 1.02, 5, 0.34, 0.2);
  yield;
  for (const side of [1, -1]) {
    const lionX = side * 6.2;
    const lionZ = 13.9;
    builder
      .box(lionX, 0, lionZ, 1.9, 0.25, 1.15, 2, plinthStone)
      .box(lionX, 0.25, lionZ, 1.6, 1.05, 0.9, 15, [214, 212, 204])
      .box(lionX, 1.3, lionZ, 1.8, 0.14, 1.06, 15, [222, 220, 212]);
    addLion(builder, lionX, 1.44, lionZ, 0.92, (side > 0 as boolean, PI / 2), 15, [226, 226, 220], {
      pose: 'walk',
      ball: 1,
    });
    builder.ball(lionX + 0, 1.62, lionZ + 0.5, 0.17, 0.17, 0.17, 15, [226, 226, 220]);
    yield;
  }
  for (const side of [1, -1]) {
    let previousSection: [outer: number[], inner: number[], y: number] | null = null;
    for (let sectionIndex = 0; sectionIndex <= 9; sectionIndex++) {
      const t = sectionIndex / 9;
      const angle = 0.215 + t * 0.6;
      const rampY = 2 * (1 - t) + 0.02;
      const rampPoint = (radius: number) => [side * sin(angle) * radius, 49.5 - cos(angle) * radius + 0];
      const outerPoint = rampPoint(50.6);
      const innerPoint = rampPoint(45.4);
      const section: [outer: number[], inner: number[], y: number] = [outerPoint, innerPoint, rampY];
      if (previousSection) {
        const [previousOuter, previousInner, previousY] = previousSection;
        builder.face(
          [
            [previousOuter[0], previousY, previousOuter[1]],
            [outerPoint[0], rampY, outerPoint[1]],
            [innerPoint[0], rampY, innerPoint[1]],
            [previousInner[0], previousY, previousInner[1]],
          ],
          [0, 1, 0],
          15,
          [150, 146, 140],
        );
        for (const [edgeStart, edgeEnd, edgeSide] of [
          [previousOuter, outerPoint, -1],
          [previousInner, innerPoint, 1],
        ] as [start: number[], end: number[], side: number][]) {
          const edgeNormal = [
            -sin(angle) * side * edgeSide * -1 * 0 + (edgeStart[0] - 0) * 0 + (edgeSide < 0 ? side * sin(angle) : -side * sin(angle)),
            0,
            edgeSide < 0 ? -cos(angle) : cos(angle),
          ];
          builder
            .face(
              [
                [edgeStart[0], 0, edgeStart[1]],
                [edgeEnd[0], 0, edgeEnd[1]],
                [edgeEnd[0], rampY + 0.5, edgeEnd[1]],
                [edgeStart[0], previousY + 0.5, edgeStart[1]],
              ],
              edgeNormal,
              2,
              plinthStone,
            )
            .face(
              [
                [edgeStart[0], 0, edgeStart[1]],
                [edgeEnd[0], 0, edgeEnd[1]],
                [edgeEnd[0], rampY + 0.5, edgeEnd[1]],
                [edgeStart[0], previousY + 0.5, edgeStart[1]],
              ],
              edgeNormal.map((component) => -component),
              2,
              plinthStone,
            );
          builder.bar(edgeStart[0], previousY + 0.52, edgeStart[1], edgeEnd[0], rampY + 0.52, edgeEnd[1], 0.3, 15, [214, 208, 194]);
        }
      }
      previousSection = section;
    }
    for (const endRadius of [50.6, 45.4]) {
      builder
        .box(side * sin(0.815) * endRadius, 0, 49.5 - cos(0.815) * endRadius, 0.9, 0.9, 0.9, 2, plinthStone)
        .ball(side * sin(0.815) * endRadius, 1.26, 49.5 - cos(0.815) * endRadius, 0.4, 0.4, 0.4, 15, whiteStone);
    }
    yield;
  }
}

export const spitParapetLine = [
  [-4428, 4583.4],
  [-4427, 4571.3],
  [-4420.8, 4554.4],
];

/** парапет и львы с шарами на Стрелке Елагина острова */
function* buildElaginSpit(builder: MeshBuilder) {
  const graniteColor = [142, 124, 116];
  const copingColor = [164, 146, 138];
  const lionColor = [206, 204, 198];
  for (let i = 0; i < 2; i++) {
    const wallLength = placeAlongSegment(builder, spitParapetLine[i], spitParapetLine[i + 1]);
    builder.box(0, -1.2, 0, wallLength + 0.3, 2.05, 0.5, 2, graniteColor).box(0, 0.85, 0, wallLength + 0.4, 0.14, 0.62, 15, copingColor);
  }
  yield;
  for (const [start, end, side] of [
    [[-4427.8, 4581.6], [-4427.2, 4574], 1],
    [[-4421.3, 4556], [-4424, 4563], -1],
  ] as [start: number[], end: number[], side: number][]) {
    builder.at(start[0], start[1], atan2(end[1] - start[1], end[0] - start[0]) * DEGREES_PER_RADIAN);
    builder
      .box(0, -0.6, 0, 2.7, 2.5, 1.35, 2, graniteColor)
      .box(0, 1.9, 0, 2.85, 0.16, 1.5, 15, copingColor)
      .box(0, 2.06, 0, 2.3, 0.1, 0.95, 15, lionColor);
    addLion(builder, -0.1, 2.16, 0, 1.18, 0, 15, lionColor, {
      pose: 'walk',
      ball: 1,
    });
    builder.ball(0.62, 2.35, side * 0.13, 0.2, 0.2, 0.2, 15, lionColor);
    builder.box(-2.1, 0.1, -side * 0, 1.5, 0.36, 0.7, 2, graniteColor).box(-2.1, 0.46, 0, 1.6, 0.1, 0.8, 15, copingColor);
    yield;
  }
}

export const birdFeeders = [
  [-2641.5, 4424],
  [-2476.5, 4313],
  [-2833, 4537],
  [-3436, 4749],
  [-4367, 4563],
  [-877, 8354],
  [1747, 8097],
];

/** построитель деревянной кормушки в точке */
const makeBirdFeeder = (x: number, y: number) =>
  function* (builder: MeshBuilder) {
    const woodColor = [150, 104, 62];
    const darkWoodColor = [92, 64, 40];
    builder.at(x, y, (x * 7 + y * 3) % 360);
    builder.box(0, -0.2, 0, 0.1, 1.75, 0.1, 15, darkWoodColor).box(0, 1.5, 0, 0.62, 0.04, 0.46, 15, woodColor);
    for (let logIndex = 0; logIndex < 5; logIndex++) {
      for (const side of [1, -1]) {
        builder.bar(
          -0.26,
          1.58 + logIndex * 0.07,
          side * 0.16,
          0.26,
          1.58 + logIndex * 0.07,
          side * 0.16,
          0.075,
          15,
          logIndex & 1 ? woodColor : [164, 116, 72],
        );
        builder.bar(side * 0.2, 1.58 + logIndex * 0.07, -0.2, side * 0.2, 1.58 + logIndex * 0.07, 0.2, 0.075, 15, woodColor);
      }
    }
    for (const side of [1, -1]) {
      builder
        .face(
          [
            [side * 0.36, 1.86, 0.27],
            [side * 0.36, 1.86, -0.27],
            [0, 2.12, -0.27],
            [0, 2.12, 0.27],
          ],
          [side, 1, 0],
          15,
          darkWoodColor,
        )
        .face(
          [
            [side * 0.36, 1.84, 0.27],
            [side * 0.36, 1.84, -0.27],
            [0, 2.1, -0.27],
            [0, 2.1, 0.27],
          ],
          [-side, -1, 0],
          15,
          woodColor,
        )
        .face(
          [
            [-0.22, 1.88, side * 0.2],
            [0.22, 1.88, side * 0.2],
            [0, 2.08, side * 0.2],
            [0, 2.08, side * 0.2],
          ],
          [0, 0, side],
          15,
          woodColor,
        );
    }
    const segments = 8;
    for (const face of [1, -1]) {
      for (let i = 0; i < segments; i++) {
        const startAngle = (i * PI) / 4;
        const endAngle = startAngle + PI / 4;
        const holeZ = face * 0.202;
        const holeColor = [28, 22, 18];
        const holeVertex = (localX: number, localY: number) => builder.addVertex(localX, localY, holeZ, 0, 0, face, 15, holeColor, localX, localY);
        const triangle = [
          holeVertex(0, 1.72),
          holeVertex(cos(startAngle) * 0.085, 1.72 + sin(startAngle) * 0.085),
          holeVertex(cos(endAngle) * 0.085, 1.72 + sin(endAngle) * 0.085),
        ];
        builder.indices.push(triangle[0], triangle[face > 0 ? 1 : 2], triangle[face > 0 ? 2 : 1]);
      }
    }
    yield;
  };

export const elaginDetails = [
  {
    x: -2553,
    y: 4487,
    r: 32,
    see: [110, 200, 280],
    build: buildElaginPalace,
  },
  {
    x: -4422,
    y: 4569,
    r: 16,
    see: [110, 200, 280],
    build: buildElaginSpit,
  },
  ...birdFeeders.map(([x, y]) => ({
    x,
    y,
    r: 1,
    see: [30, 45, 60],
    build: makeBirdFeeder(x, y),
  })),
];

export const elaginClearings = [
  [-2553, 4487, 27],
  [-2575, 4487, 20],
  [-2575, 4510, 9],
  [-2575, 4466, 9],
  [-2790, 4505, 42],
  [-2742, 4516, 58],
  [-2690, 4516, 54],
  [-2636, 4492, 42],
  [-2606, 4486, 26],
  [-2510, 4487, 24],
  [-2476, 4489, 28],
  [-2440, 4492, 28],
  [-4422, 4568, 15, 15],
  [-4413, 4582, 8],
  ...birdFeeders.map(([x, y]) => [x, y, 0.7]),
];

export const spitPavedAreas = [
  {
    outline: [
      ...spitParapetLine,
      [-4413.2, 4551.1],
      [-4403.4, 4557.8],
      [-4406.8, 4562],
      [-4410.9, 4569.1],
      [-4413, 4574.5],
      [-4414.7, 4581.1],
      [-4414.2, 4586],
    ].flat(),
    layer: 1,
    isHole: 0,
  },
];

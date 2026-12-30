import { buildFacade } from '../../../facade-kit/build-facade.ts';
import { vectorLength } from '../../../../../shared/math/vector-length.ts';
import { addPortico } from '../../../facade-kit.ts';
import type { MeshBuilder } from '../../../../../shared/geometry/mesh-builder.ts';
import type { FacadeSpec } from '../../../facade-kit/build-facade.ts';

/** жёлтая штукатурка, общая с башней */
export const admiraltyYellow = [226, 184, 104];
const wingHeight = 13.6;
const wingStyle = {
  wallHeight: wingHeight,
  depth: 0.4,
  wallColor: admiraltyYellow,
  back: 8,
  roof: [126, 132, 132],
  bayWidth: 4.2,
  startMargin: 1,
  endMargin: 1,
  plinth: [1.2, [150, 142, 134]],
  floorRows: [
    [2.2, 1.6, 3, 0.5, 'k'],
    [7.6, 1.7, 3.5, 0, 'b'],
  ],
  belt: [
    [6, 0.4, 0.14],
    [11.9, 0.6, 0.12],
    [12.5, 0.35, 0.45],
    [12.85, 0.75, 0.75],
  ],
} satisfies FacadeSpec;
const westPath = [
  [-659.4, -175],
  [-645.8, -192.6],
  [-643.2, -190.6],
  [-616.8, -224.8],
  [-621.4, -228.4],
  [-598.4, -258.6],
  [-593.8, -255],
  [-567.8, -288],
  [-570.2, -290],
  [-557.4, -306.6],
  [-542.8, -295.2],
  [-544, -293.6],
  [-529.4, -282.4],
  [-524.8, -288.4],
  [-495.8, -265.4],
  [-500.2, -259.6],
  [-484.8, -247.8],
  [-483.2, -249.8],
  [-468.6, -238.6],
  [-470.4, -236.6],
  [-409.2, -189.2],
];
const eastPath = [
  [-385.4, -170.8],
  [-323.6, -123],
  [-322.4, -124.6],
  [-308.2, -113.6],
  [-309.4, -112],
  [-294.6, -100.6],
  [-290.2, -106.2],
  [-260.4, -83],
  [-265, -77.2],
  [-250.4, -65.8],
  [-249, -67.4],
  [-236.2, -57.6],
  [-276, -6.2],
  [-271.2, -2.6],
  [-293.8, 27],
  [-298.8, 23],
  [-323.4, 54.8],
  [-320.6, 57],
  [-332.6, 72.4],
];

/** портик на выступе крыла */
const addWingPortico = (mesh: MeshBuilder, start: number[], end: number[], columnCount: number) => {
  const segmentLength = vectorLength(end[0] - start[0], end[1] - start[1]);
  mesh.at((start[0] + end[0]) / 2, (start[1] + end[1]) / 2, (Math.atan2(end[1] - start[1], end[0] - start[0]) * 180) / Math.PI);
  addPortico(mesh, 0, segmentLength - 1.2, columnCount, 1.2, 10.7, 0.62, {
    z: 0.4,
    out: 1.5,
    tympanumColor: admiraltyYellow,
    entablatureHeight: 1.9,
    back: 5,
  });
  mesh.solid(0, 1.9, segmentLength, 3.6);
};

/** два длинных крыла с портиками */
export const addWings = (mesh: MeshBuilder) => {
  buildFacade(mesh, westPath, wingStyle);
  buildFacade(mesh, eastPath, wingStyle);
  for (const [start, end, columnCount] of [
    [westPath[4], westPath[5], 12],
    [westPath[9], westPath[10], 6],
    [westPath[13], westPath[14], 12],
    [westPath[17], westPath[18], 6],
    [eastPath[2], eastPath[3], 6],
    [eastPath[6], eastPath[7], 12],
    [eastPath[10], eastPath[11], 6],
    [eastPath[13], eastPath[14], 12],
  ] satisfies [start: number[], end: number[], columnCount: number][]) {
    addWingPortico(mesh, start, end, columnCount);
  }
};

import {
  addFanGate,
  addFlatStrip,
  addGriffinEmblem,
  addIronArc,
  addIronRailing,
  bankGranite,
  bankOchre,
  bankPlinth,
  bankRoof,
  bankWhite,
  bankYellow,
} from '../../arches-and-bank.ts';
import { addInscription } from '../../../../shared/geometry/lettering.ts';
import { addWallSlab } from '../../../../shared/geometry/relief-primitives.ts';
import { withPlacement } from '../../../../shared/landmarks/statues/kit.ts';
import { vectorLength } from '../../../../shared/math/vector-length.ts';
import { placeCampus } from './campus.ts';
import type { MeshBuilder } from '../../../../shared/geometry/mesh-builder.ts';

/** изгибы ограды в обе стороны от ворот */
const FENCE_PATHS = [
  [
    [-7.9, -169.8],
    [-16, -171.4],
    [-25.5, -173.6],
    [-34, -174.9],
    [-46, -176.9],
    [-58.1, -178.5],
  ],
  [
    [9.9, -169.8],
    [16.5, -169.9],
    [22.2, -170.7],
    [25.9, -172.1],
    [27.8, -173.1],
    [32.7, -176.5],
    [50.6, -191.1],
  ],
];
const archWidth = 4.6;
const pierWidth = 1.9;

/** ворота у Банковского моста: колонны, решётки, вывеска */
const addColonnadeGate = (mesh: MeshBuilder) => {
  placeCampus(mesh, 1, -169.8, 180);
  const gateHalfWidth = 8.75;
  mesh
    .box(0, 4.05, -0.35, 2 * gateHalfWidth + 0.5, 0.65, 0.75, 15, [228, 204, 148])
    .box(0, 4.7, -0.35, 2 * gateHalfWidth + 0.9, 0.3, 1.2, 15, bankWhite)
    .box(0, 5, -0.35, 2 * gateHalfWidth, 0.65, 0.6, 15, [228, 204, 148])
    .box(0, 5.65, -0.35, 7.6, 0.5, 0.62, 15, [228, 204, 148])
    .box(0, 6.15, -0.35, 7.9, 0.1, 0.8, 3, bankRoof);
  for (const side of [-1, 1]) {
    mesh.box(side * 6.35, 5.65, -0.35, 4.9, 0.08, 0.75, 3, bankRoof);
  }
  addInscription(
    mesh,
    'САНКТ-ПЕТЕРБУРГСКИЙ ГОСУДАРСТВЕННЫЙ ЭКОНОМИЧЕСКИЙ УНИВЕРСИТЕТ',
    [0, 4.21, 0.05],
    [1, 0, 0],
    [0, 0, 1],
    0.335,
    15,
    [150, 112, 62],
  );
  addGriffinEmblem(mesh, 0, 5.02, 0, 0.95, [190, 120, 50]);
  for (let i = 0; i < 8; i++) {
    mesh.lathe(
      -gateHalfWidth + i * 2.5,
      0.45,
      -0.35,
      [
        [0.4, 0],
        [0.38, 0.1],
        [0.36, 1.4],
        [0.31, 3.15],
        [0.33, 3.2],
        [0.46, 3.4],
        [0.46, 3.6],
      ],
      16,
      bankGranite,
      {
        segments: 14,
      },
    );
  }
  for (let i = 0; i < 7; i++) {
    const spanX = -gateHalfWidth + 1.25 + i * 2.5;
    if (i != 3) {
      mesh.box(spanX, 0, -0.35, 2.5, 0.45, 0.95, 2, bankPlinth).solid(spanX, -0.35, 2.5, 0.95);
      addIronRailing(mesh, spanX - 0.9, spanX + 0.9, 0.5, 2.65, -0.35, 0.2);
      for (let i = 0; i < 5; i++) {
        addIronArc(mesh, spanX - 0.72 + i * 0.36, 0.92, -0.33, 0.16, 0, 2 * Math.PI, 6, 0.03);
      }
    }
  }
  for (const side of [-1, 1]) {
    mesh.box(side * 1.05, 0, -0.35, 0.4, 0.45, 0.95, 2, bankPlinth);
  }
  addFlatStrip(mesh, [-0.9, 3.2, -0.35], [0.9, 3.2], 0.06);
  for (const side of [-1, 1]) {
    withPlacement(mesh, side * 0.88, -0.7, side > 0 ? -Math.PI / 2 - 0.2 : Math.PI / 2 + 0.2, () =>
      addIronRailing(mesh, side > 0 ? -0.85 : 0, side > 0 ? 0 : 0.85, 0.08, 3, 0, 0.17),
    );
  }
};

/** измеренная ломаная: длина и точка на расстоянии от начала */
const measurePath = (fencePath: number[][]) => {
  const lengths = [0];
  for (let i = 1; i < fencePath.length; i++) {
    lengths.push(lengths[i - 1] + vectorLength(fencePath[i][0] - fencePath[i - 1][0], fencePath[i][1] - fencePath[i - 1][1]));
  }
  const pointAt = (distance: number) => {
    let i = 0;
    for (; i < fencePath.length - 2 && distance > lengths[i + 1];) {
      i++;
    }
    const t = (distance - lengths[i]) / (lengths[i + 1] - lengths[i]);
    return [fencePath[i][0] + (fencePath[i + 1][0] - fencePath[i][0]) * t, fencePath[i][1] + (fencePath[i + 1][1] - fencePath[i][1]) * t];
  };
  return { pointAt, totalLength: lengths[lengths.length - 1] };
};

/** арка ограды: с решёткой или, посередине, с открытыми воротами */
const addFenceArch = (mesh: MeshBuilder, spanLength: number, isGate: boolean) => {
  const solidCount = mesh.solids.length;
  mesh.arch(0, 0, -0.35, spanLength + 0.04, 4.35, 0.5, 3.9, 2.9, 15, bankYellow, {
    trimColor: bankWhite,
  });
  if (!isGate) {
    mesh.solids.length = solidCount;
    mesh.solid(0, -0.35, spanLength, 0.6);
    mesh.box(0, 0, -0.35, 3.9, 0.34, 0.62, 2, bankPlinth);
    addFanGate(mesh, 0, -0.35, 1.95);
  } else {
    for (const side of [-1, 1]) {
      withPlacement(mesh, side * 1.9, -0.6, side > 0 ? -Math.PI / 2 - 0.15 : Math.PI / 2 + 0.15, () =>
        addIronRailing(mesh, side > 0 ? -1.8 : 0, side > 0 ? 0 : 1.8, 0.1, 1.9, 0, 0.2),
      );
    }
  }
  addWallSlab(mesh, 0, 2.95, 0.5, 1.4, -0.1, 0.1, bankWhite);
  for (const side of [1, -1]) {
    for (const y of [1, 1.6, 2.2, 2.8, 3.4]) {
      addWallSlab(mesh, side * (spanLength / 2 - 0.1), y, y < 2.3 ? 0.2 : 0.8, 0.05, -0.1, -0.06, bankOchre, 15, 0);
    }
  }
  mesh.box(0, 4.35, -0.35, spanLength + 0.1, 0.3, 1.1, 15, bankWhite).box(0, 4.65, -0.35, spanLength + 0.1, 0.08, 1.3, 3, bankRoof);
};

/** ограда по одну сторону ворот: глухие стены и арки по очереди */
const addArchedFence = (mesh: MeshBuilder, fencePath: number[][], sideIndex: number) => {
  const { pointAt, totalLength } = measurePath(fencePath);
  const firstArchCenter = sideIndex ? 16.6 : 17.95;
  const firstArchStart = firstArchCenter - archWidth / 2 - 2 * (archWidth + pierWidth);
  const placeOnFence = (from: number, to: number, build: (spanLength: number) => void) => {
    const start = pointAt(from);
    const end = pointAt(to);
    const spanLength = vectorLength(end[0] - start[0], end[1] - start[1]);
    const heading = (Math.atan2(-(end[1] - start[1]), end[0] - start[0]) * 180) / Math.PI;
    placeCampus(mesh, (start[0] + end[0]) / 2, (start[1] + end[1]) / 2, sideIndex ? heading + 180 : heading);
    build(spanLength);
  };
  const addBlindWall = (from: number, to: number) =>
    placeOnFence(from, to, (spanLength: number) => {
      mesh
        .box(0, 0, -0.35, spanLength + 0.04, 0.95, 0.86, 15, bankYellow)
        .box(0, 0.95, -0.35, spanLength + 0.04, 3.4, 0.8, 15, bankWhite)
        .box(0, 4.35, -0.35, spanLength + 0.25, 0.3, 1.15, 15, bankWhite)
        .box(0, 4.65, -0.35, spanLength + 0.25, 0.08, 1.3, 3, bankRoof)
        .solid(0, -0.35, spanLength, 0.8);
    });
  addBlindWall(0, firstArchStart);
  for (let i = 0; ; i++) {
    const archStart = firstArchStart + i * (archWidth + pierWidth);
    const archEnd = archStart + archWidth;
    if (archEnd + 0.6 > totalLength) {
      addBlindWall(archStart, totalLength);
      break;
    }
    placeOnFence(archStart, archEnd, (spanLength: number) => addFenceArch(mesh, spanLength, i == 2));
    addBlindWall(archEnd, Math.min(archEnd + pierWidth, totalLength));
    if (archEnd + pierWidth >= totalLength) {
      break;
    }
  }
};

/** ограда со стороны канала */
export const addCanalFence = (mesh: MeshBuilder) => {
  addColonnadeGate(mesh);
  FENCE_PATHS.forEach((fencePath, sideIndex) => addArchedFence(mesh, fencePath, sideIndex));
};

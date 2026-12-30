import { addBalustrade, addColumn, addPediment, addWindow, archOutline } from '../facade-kit/kit.ts';
import { buildFacade } from '../facade-kit/build-facade.ts';
import { alignToEdge } from '../famous-buildings/kit.ts';
import { addFlatPolygon, addMedallion, addWallSlab } from '../../../shared/geometry/relief-primitives.ts';
import { ivoryWhite } from './kit.ts';
import type { MeshBuilder } from '../../../shared/geometry/mesh-builder.ts';
import type { FacadeSpec } from '../facade-kit/build-facade.ts';

/** Мариинский дворец с крыльцом, аркадой и флагштоком */
export function addMariinskyPalace(mesh: MeshBuilder) {
  const facadeSand = [200, 176, 140];
  const trimStone = [222, 210, 188];
  const facadeStyle = {
    wallHeight: 11.5,
    depth: 0.35,
    wallColor: facadeSand,
    w: trimStone,
    bayWidth: 3.4,
    uv: [2, 4],
    windowFrameWidth: 0.24,
    plinth: [1, [140, 128, 120]],
    floorRows: [
      [1.5, 1.5, 2.6, 0.75],
      [6, 1.4, 3.1, 0, 'x'],
    ],
    belt: [
      [4.8, 0.4, 0.25],
      [9.9, 0.35, 0.12],
      [10.6, 0.35, 0.3],
      [10.95, 0.55, 0.8],
    ],
    hasBalustrade: 1,
  } satisfies FacadeSpec;
  for (const wingPath of [
    [
      [-275, -942.4],
      [-311.6, -866.4],
    ],
    [
      [-325.4, -880.4],
      [-347.8, -890.6],
    ],
    [
      [-365.8, -899],
      [-388, -909.2],
    ],
  ]) {
    buildFacade(mesh, wingPath, facadeStyle);
  }
  for (const [pavilionStart, pavilionEnd] of [
    [
      [-311.6, -866.4],
      [-328.4, -874.2],
    ],
    [
      [-391, -902.8],
      [-407.4, -910.2],
    ],
  ]) {
    const pavilion = buildFacade(mesh, [pavilionStart, pavilionEnd], {
      ...facadeStyle,
      hasBalustrade: 0,
      bayWidth: 5,
    });
    const pavilionWidth = alignToEdge(mesh, pavilionStart, pavilionEnd);
    for (let i = 0; i < 8; i++) {
      addColumn(mesh, ((-3.5 + i) * (pavilionWidth - 1.6)) / 7 + (i & 1 ? -0.55 : 0.55), 5.2, 0.75, 0.36, 5.4, trimStone, trimStone, 7);
    }
    mesh.addPediment(0, 11.5, -2.2, pavilionWidth + 1.6, 3, 6, 15, facadeSand);
    addPediment(mesh, 0, 11.5, pavilionWidth + 1.8, 3.2, 0.7, 1.1, trimStone);
    addFlatPolygon(
      mesh,
      [
        [-pavilionWidth / 2 + 2, 12],
        [pavilionWidth / 2 - 2, 12],
        [0, 14],
      ],
      0.85,
      trimStone,
    );
    addMedallion(mesh, 0, 12.6, 0.85, 0.6, 0.6, facadeSand, 0.15, 10);
  }
  const centerStart = [-350.6, -884.4];
  const centerEnd = [-368.8, -892.6];
  const centerWidth = alignToEdge(mesh, centerStart, centerEnd);
  mesh
    .box(0, 0, -3, centerWidth, 15.4, 6.6, 15, facadeSand)
    .box(0, 10.6, -3, centerWidth + 1.6, 0.9, 8.4, 15, trimStone)
    .box(0, 15.2, -3, centerWidth + 1.2, 0.6, 7.8, 15, trimStone);
  mesh.box(0, 3.8, 3.1, centerWidth + 1, 0.7, 6, 15, trimStone);
  addWallSlab(mesh, 0, 0, centerWidth + 0.5, 3.8, 5, 5.75, facadeSand);
  for (let i = 0; i < 5; i++) {
    addFlatPolygon(mesh, archOutline((i - 2) * 3.8, 0, 3, 3.5, 1.5, 10), 5.8, trimStone);
    addFlatPolygon(mesh, archOutline((i - 2) * 3.8, 0, 2.5, 3.25, 1.25, 10), 5.84, [62, 56, 52]);
  }
  for (let i = 0; i <= 5; i++) {
    addWallSlab(mesh, (i - 2.5) * 3.8, 0, 0.5, 3.8, 5.7, 5.95, trimStone, 15, 1);
  }
  for (let i = 0; i < 5; i++) {
    const x = (i - 2) * 3.8;
    addFlatPolygon(mesh, archOutline(x, 0.2, 2.4, 3.4, 1.2), 0.35, [90, 80, 72]);
    addWindow(mesh, x, 5.6, 1.6, 3.6, 0.3, {
      r: 0.8,
      frameColor: trimStone,
      uv: [3, 5],
    });
    addWallSlab(mesh, x, 12, 2.9, 2.4, 0.3, 0.45, trimStone, 15, 1);
    addMedallion(mesh, x, 13.2, 0.45, 1, 0.8, facadeSand, 0.15, 9);
  }
  for (let i = 0; i <= 5; i++) {
    addColumn(mesh, (i - 2.5) * 3.8, 5, 0.85, 0.45, 5.6, trimStone, trimStone, 8);
  }
  addBalustrade(mesh, -centerWidth / 2, centerWidth / 2, 4.5, 5.7, trimStone, 0.9, 0.6);
  mesh.bar(0, 15.8, -1, 0, 22, -1, 0.07, 15, ivoryWhite);
  return mesh;
}

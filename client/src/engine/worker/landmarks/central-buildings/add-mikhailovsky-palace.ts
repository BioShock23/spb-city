import { addBalustrade, addColumn, addPediment, addWindow, archOutline } from '../facade-kit/kit.ts';
import { addRoofStatue } from '../facade-kit/build-winter-palace-facades.ts';
import { buildFacade } from '../facade-kit/build-facade.ts';
import { addFlatPolygon, addMedallion, addWallSlab } from '../../../shared/geometry/relief-primitives.ts';
import { alignToEdge } from '../famous-buildings/kit.ts';
import type { MeshBuilder } from '../../../shared/geometry/mesh-builder.ts';
import type { FacadeSpec } from '../facade-kit/build-facade.ts';

/** Михайловский дворец: флигели, восьмиколонный портик, лестница и львы */
export function addMikhailovskyPalace(mesh: MeshBuilder) {
  const facadeYellow = [232, 200, 140];
  const trimWhite = [232, 226, 210];
  const graniteBase = [168, 150, 140];
  const facadeStyle = {
    wallHeight: 15.4,
    depth: 0.4,
    wallColor: facadeYellow,
    w: trimWhite,
    back: 12,
    roof: [140, 146, 142],
    uv: [2, 4],
    plinth: [1.2, graniteBase],
    belt: [
      [5.6, 0.4, 0.3],
      [6.1, 0.3, 0.15],
      [13.4, 0.35, 0.25],
      [14.4, 0.4, 0.5],
      [14.8, 0.6, 1],
    ],
    hasBalustrade: 1,
  } satisfies FacadeSpec;
  const addColonnadeWing = (path: number[][], bayCount: number) => {
    const facade = buildFacade(mesh, path, {
      ...facadeStyle,
      floorRows: [],
    });
    const bayWidth = (facade.totalLength - 1) / bayCount;
    for (let i = 0; i <= bayCount; i++) {
      facade.go(0.5 + i * bayWidth);
      addColumn(mesh, 0, 6.4, 0.85, 0.42, 7, trimWhite, trimWhite, 8);
      if (i < bayCount) {
        facade.go(0.5 + (i + 0.5) * bayWidth);
        addWindow(mesh, 0, 2, 1.4, 2.3, 0.4, {
          frameColor: trimWhite,
          uv: [2, 3],
        });
        addFlatPolygon(mesh, archOutline(0, 4.35, 1.9, 0.95, 0.95), 0.52, trimWhite);
        addWindow(mesh, 0, 7, 1.7, 4, 0.4, {
          r: 0.85,
          frameColor: trimWhite,
          frameWidth: 0.35,
          uv: [2, 5],
        });
        addWallSlab(mesh, 0, 11.8, 2.2, 1.1, 0.4, 0.5, trimWhite, 15, 1);
        for (const reliefX of [-0.7, 0, 0.7]) {
          addMedallion(mesh, reliefX, 12.3, 0.5, 0.3, 0.4, facadeYellow, 0.12, 6);
        }
      }
    }
  };
  addColonnadeWing(
    [
      [881.6, -47.6],
      [901.8, -52.2],
    ],
    5,
  );
  addColonnadeWing(
    [
      [931, -59.4],
      [952.4, -64.4],
    ],
    5,
  );
  for (const sidePath of [
    [
      [860.4, -50.6],
      [879.8, -55.2],
    ],
    [
      [950.8, -71.4],
      [969.4, -75.6],
    ],
  ]) {
    buildFacade(mesh, sidePath, {
      ...facadeStyle,
      bayWidth: 3.7,
      floorRows: [
        [2, 1.4, 2.3],
        [7, 1.6, 3.8, 0.8, 'k'],
      ],
    });
  }
  const centerWidth = alignToEdge(mesh, [900.4, -58.8], [929.6, -65.6]);
  mesh.box(0, 0, -5.2, centerWidth, 16.6, 11, 15, facadeYellow).box(0, 0, 2, centerWidth + 0.6, 1.2, 7, 2, graniteBase);
  for (let i = 0; i < 6; i++) {
    mesh.box(0, 0, 5.7 + i * 0.42, 15, 1.2 - (i + 1) * 0.18, 0.44, 2, graniteBase);
  }
  mesh.box(0, 5.2, 2.6, centerWidth, 0.9, 4.6, 15, facadeYellow).box(0, 6.1, 2.6, centerWidth + 0.5, 0.35, 5, 15, trimWhite);
  for (let i = 0; i < 8; i++) {
    const columnX = (i - 3.5) * 4;
    mesh.box(columnX, 1.2, 4.1, 1.2, 4.1, 1.4, 15, facadeYellow).box(columnX, 4.7, 4.1, 1.5, 0.3, 1.7, 15, trimWhite);
    mesh.col(columnX, 6.4, 4, 0.62, 8.4, 15, trimWhite);
    if (i < 7) {
      const bayX = columnX + 2;
      addFlatPolygon(mesh, archOutline(bayX, 1.2, 2.2, 3.9, 1.1), 0.45, [96, 84, 70]);
      addWindow(mesh, bayX, 7, 1.8, 4.4, 0.3, {
        r: 0.9,
        frameColor: trimWhite,
        uv: [2, 5],
      });
      addWallSlab(mesh, bayX, 12.4, 3, 1, 0.3, 0.4, trimWhite, 15, 1);
      addBalustrade(mesh, columnX + 0.7, columnX + 3.3, 6.45, 4.4, trimWhite, 1, 0.5);
    }
  }
  mesh.box(0, 14.8, 1.6, centerWidth + 0.4, 1.2, 6.8, 15, facadeYellow).box(0, 16, 1.6, centerWidth + 1.6, 0.6, 8.2, 15, trimWhite);
  for (let i = 0; i < 30; i++) {
    addWallSlab(mesh, (i - 14.5) * 1, 15.55, 0.45, 0.45, 4.9, 5.4, trimWhite, 15, 3);
  }
  mesh.addPediment(0, 16.6, 1.2, centerWidth + 1.6, 4.4, 8.4, 15, facadeYellow);
  addPediment(mesh, 0, 16.6, centerWidth + 2, 4.7, 5.3, 5.8, trimWhite);
  for (let i = -5; i <= 5; i++) {
    const figureHeight = (1 - Math.abs(i) / 6.2) * 1.9 + 0.35;
    addRoofStatue(mesh, i * 1.9, 16.8, 5.5, figureHeight, trimWhite, 1);
  }
  addMedallion(mesh, 0, 18.3, 5.75, 1, 1.2, trimWhite, 0.3, 10);
  for (const side of [1, -1]) {
    mesh.box(side * 10.6, 0, 7.4, 2.2, 1.7, 4, 2, graniteBase);
    mesh
      .tube(
        [
          [side * 10.6, 2.5, 6, 0.5, 0.6],
          [side * 10.6, 2.6, 7.2, 0.5, 0.6],
          [side * 10.6, 2.7, 8.4, 0.55, 0.65],
          [side * 10.6, 3.3, 8.9, 0.5, 0.55],
        ],
        15,
        trimWhite,
        {
          segments: 9,
        },
      )
      .ball(side * 10.6, 3.55, 9.2, 0.5, 0.55, 0.5, 15, trimWhite, 9);
    for (const pawOffset of [0.5, -0.5]) {
      mesh
        .bar(side * 10.6 + pawOffset, 2.6, 8.6, side * 10.6 + pawOffset, 1.7, 9, 0.17, 15, trimWhite)
        .bar(side * 10.6 + pawOffset, 2.5, 6.1, side * 10.6 + pawOffset, 1.7, 6, 0.2, 15, trimWhite);
    }
  }
  mesh.solid(0, 2, centerWidth, 7);
  return mesh;
}

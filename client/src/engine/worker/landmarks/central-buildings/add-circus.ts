import { addColumn, addWindow, archOutline } from '../facade-kit/kit.ts';
import { addRoofStatue } from '../facade-kit/build-winter-palace-facades.ts';
import { buildFacade } from '../facade-kit/build-facade.ts';
import { alignToEdge } from '../famous-buildings/kit.ts';
import { addFlatPolygon, addMedallion, addWallSlab } from '../../../shared/geometry/relief-primitives.ts';
import { ivoryWhite, windowSlate } from './kit.ts';
import type { MeshBuilder } from '../../../shared/geometry/mesh-builder.ts';
import type { FacadeSpec } from '../facade-kit/build-facade.ts';

/** цирк на Фонтанке: фасады, скульптуры и большой купол */
export function addCircus(mesh: MeshBuilder) {
  const facadePink = [208, 164, 136];
  const trimStone = [228, 214, 192];
  const facadeStyle = {
    wallHeight: 15,
    depth: 0.35,
    wallColor: facadePink,
    w: trimStone,
    bayWidth: 4.4,
    uv: [2, 4],
    plinth: [1, [150, 138, 128]],
    floorRows: [
      [1.4, 1.5, 2.6],
      [6.4, 2, 5, 1],
    ],
    belt: [
      [4.8, 0.5, 0.3],
      [12.3, 0.4, 0.2],
      [13.4, 0.4, 0.5],
      [13.8, 1.1, 1],
    ],
  } satisfies FacadeSpec;
  const frontPath = [
    [1365.4, -32.2],
    [1396, -77.2],
    [1397.6, -76],
    [1401.6, -78.8],
    [1405.8, -81],
    [1410.4, -82.4],
    [1417.4, -83],
  ];
  buildFacade(mesh, frontPath.slice(0, 2), facadeStyle);
  buildFacade(mesh, frontPath.slice(2), facadeStyle);
  buildFacade(
    mesh,
    [
      [1439, -67.6],
      [1442.6, -62.4],
      [1443.4, -57.6],
      [1443.4, -52.6],
      [1442.4, -47.8],
    ],
    facadeStyle,
  );
  buildFacade(
    mesh,
    [
      [1444.4, -46.4],
      [1413.2, -0.4],
    ],
    facadeStyle,
  );
  for (const [start, end] of [
    [
      [1422.6, -84.4],
      [1427.2, -91.4],
    ],
    [
      [1448, -77.2],
      [1444.2, -71.4],
    ],
  ]) {
    buildFacade(mesh, [start, end], {
      ...facadeStyle,
      floorRows: [],
    });
  }
  const entranceStart = [1427.2, -91.4];
  const entranceEnd = [1448, -77.2];
  buildFacade(mesh, [entranceStart, entranceEnd], {
    ...facadeStyle,
    floorRows: [],
  });
  const entranceWidth = alignToEdge(mesh, entranceStart, entranceEnd);
  for (const x of [-4.4, 0, 4.4]) {
    addWindow(mesh, x, 6, 2.6, 5.6, 0.35, {
      r: 1.3,
      frameColor: trimStone,
      frameWidth: 0.4,
      uv: [3, 5],
    });
    addRoofStatue(mesh, x, 5.9, 1.1, 2.1, trimStone, x > 0);
    addWallSlab(mesh, x, 5.3, 1.4, 0.6, 0.35, 1.7, trimStone);
  }
  for (const x of [-6.6, -2.2, 2.2, 6.6]) {
    addColumn(mesh, x, 5.6, 0.7, 0.34, 6.4, trimStone, trimStone, 7);
  }
  for (const x of [-9.8, 9.8]) {
    addWallSlab(mesh, x, 5.3, 3.6, 7, 0.35, 0.6, trimStone, 15, 1);
    addWallSlab(mesh, x, 5.7, 2.8, 6.2, 0.55, 0.7, facadePink, 15, 1);
    addMedallion(mesh, x, 8.6, 0.75, 0.9, 2.2, trimStone, 0.3, 9);
  }
  for (const x of [-4, 0, 4]) {
    addFlatPolygon(mesh, archOutline(x, 0.4, 2.4, 3.4), 0.5, trimStone);
    addFlatPolygon(mesh, archOutline(x, 0.5, 1.8, 3), 0.56, [104, 66, 42]);
  }
  mesh.box(0, 4, 1.8, 13, 0.25, 3.4, 17, [70, 78, 82]);
  addWallSlab(mesh, 0, 15, entranceWidth, 2, -1.4, 0.4, facadePink);
  addWallSlab(mesh, 0, 17, entranceWidth + 0.6, 0.4, -1.6, 0.8, trimStone);
  addWallSlab(mesh, 0, 17.4, 9, 1.6, -1.4, 0.4, facadePink);
  addWallSlab(mesh, 0, 19, 9.6, 0.35, -1.6, 0.7, trimStone);
  for (const x of [-10, 10]) {
    addFlatPolygon(mesh, archOutline(x, 14.9, 4.4, 3.6, 2.2), 0.85, trimStone);
    addMedallion(mesh, x, 16.6, 0.9, 1.4, 1.3, [196, 180, 156], 0.4, 9);
  }
  addWallSlab(mesh, 0, 19.35, 1.7, 0.95, -1.1, 0.5, trimStone);
  for (const x of [-1.7, 0, 1.7]) {
    mesh.hero(x, 19.3 + (x ? 0 : 0.9), -0.3, x ? 1.7 : 2.1, Math.PI / 2, 15, trimStone, {
      robe: 1,
      arm: 1,
    });
  }
  addWallSlab(mesh, 0, 13, 8, 0.6, 0.35, 0.5, trimStone, 15, 1);
  mesh
    .at(1411.5, -43.5, 0)
    .lathe(
      0,
      14,
      0,
      [
        [24, 0],
        [24, 6.4],
        [24.8, 6.8],
        [24.8, 7.5],
        [24, 7.6],
      ],
      15,
      facadePink,
      {
        segments: 64,
      },
    )
    .dome(0, 21.4, 0, 24.2, 8.6, 3, [122, 134, 134], {
      segments: 64,
    })
    .lathe(
      0,
      29.6,
      0,
      [
        [3, 0],
        [3, 2],
        [3.4, 2.2],
        [0.2, 3.8],
      ],
      15,
      ivoryWhite,
      {
        segments: 20,
      },
    );
  for (let i = 0; i < 32; i++) {
    const angle = (i * Math.PI) / 16;
    mesh.lathe(
      0,
      16.2,
      0,
      [
        [24.06, 0],
        [24.06, 3.4],
      ],
      18,
      windowSlate,
      {
        segments: 3,
        startAngle: angle - 0.045,
        arc: 0.09,
      },
    );
    mesh.box(Math.cos(angle + 0.098) * 24.1, 15.2, Math.sin(angle + 0.098) * 24.1, 0.7, 5.6, 0.7, 15, trimStone);
  }
  return mesh;
}

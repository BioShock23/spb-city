import { graniteRed, stuccoWhite, wroughtIronColor } from './kit.ts';
import { addColumn, addPediment, addWindow, archOutline } from '../facade-kit/kit.ts';
import { buildFacade } from '../facade-kit/build-facade.ts';
import { addFlatPolygon, addMedallion, addWallSlab } from '../../../shared/geometry/relief-primitives.ts';
import type { MeshBuilder } from '../../../shared/geometry/mesh-builder.ts';
import type { FacadeSpec, FloorRow, Facade } from '../facade-kit/build-facade.ts';

/** розовый дворец с белыми колоннами у Мойки (вероятно Строгановский) */
export function addStroganovPalace(mesh: MeshBuilder) {
  const facadePink = [236, 200, 188];
  const facadeHeight = 15;
  const gilt = [176, 140, 60];
  const facadeStyle = {
    wallHeight: facadeHeight,
    depth: 0.35,
    wallColor: facadePink,
    w: stuccoWhite,
    uv: [2, 4],
    plinth: [0.7, graniteRed],
    belt: [
      [3.9, 0.35, 0.2],
      [4.25, 0.2, 0.1],
      [13, 0.22, 0.16],
      [13.7, 0.35, 0.55],
      [14.05, 0.95, 0.9],
    ],
  } satisfies FacadeSpec;
  const floors = [
    [1, 1.35, 1.9, 0.25, 'k'],
    [5.1, 1.45, 3.3, 0.15],
    [11, 1.35, 1.4, 0.2],
  ] satisfies FloorRow[];
  const addWindowDecor = (facade: Facade) => {
    for (const offset of facade.at) {
      facade.go(offset);
      const wallZ = 0.35;
      addPediment(mesh, 0, 8.75, 2.3, 0.75, wallZ, wallZ + 0.3, stuccoWhite, 1);
      addMedallion(mesh, 0, 8.98, wallZ + 0.3, 0.42, 0.3, stuccoWhite, 0.1, 8);
      addMedallion(mesh, 0, 8.95, wallZ + 0.36, 0.2, 0.17, gilt, 0.06, 6);
      addMedallion(mesh, 0, 4.8, wallZ + 0.02, 0.5, 0.3, stuccoWhite, 0.14, 8);
      addWallSlab(mesh, 0, 12.55, 1.9, 0.2, wallZ, wallZ + 0.24, stuccoWhite);
      addMedallion(mesh, 0, 10.7, wallZ, 0.55, 0.22, stuccoWhite, 0.14, 7);
      addMedallion(mesh, 0, 3.25, wallZ + 0.05, 0.6, 0.32, stuccoWhite, 0.16, 8);
    }
  };
  const addAtticPediment = (facade: Facade, offset: number, pedimentWidth = 4.6) => {
    facade.go(offset);
    addPediment(mesh, 0, 14.4, pedimentWidth, 1.55, -1.6, 1.3, stuccoWhite, 1);
    addPediment(mesh, 0, 14.4, pedimentWidth - 1.1, 1.15, 0.3, 1.34, facadePink, 1);
    addMedallion(mesh, 0, 14.6, 1.34, 0.75, 0.6, stuccoWhite, 0.2, 9);
  };
  const addBalcony = (facade: Facade, offset: number, balconyWidth: number) => {
    facade.go(offset);
    addWallSlab(mesh, 0, 4.45, balconyWidth, 0.22, 0.3, 1.5, stuccoWhite, 15, 7);
    for (const railZ of [1.42]) {
      for (let i = 0; i <= balconyWidth * 4; i++) {
        addWallSlab(mesh, -balconyWidth / 2 + i / 4, 4.67, 0.05, 0.85, railZ - 0.02, railZ + 0.02, wroughtIronColor, 23, 0);
      }
    }
    addWallSlab(mesh, 0, 5.5, balconyWidth, 0.07, 1.38, 1.46, wroughtIronColor, 23);
    for (let i = 0; i < balconyWidth; i++) {
      mesh
        .box(-balconyWidth / 2 + 0.5 + i, 4.95, 1.45, 0.05, 0.4, 0.04, 11, gilt)
        .box(-balconyWidth / 2 + 0.5 + i, 5.12, 1.45, 0.4, 0.05, 0.04, 11, gilt);
    }
    for (const side of [1, -1]) {
      addWallSlab(mesh, side * (balconyWidth / 2 - 0.4), 3.7, 0.4, 0.75, 0.3, 1.2, stuccoWhite);
    }
  };
  const mainCorner = [308.4, -360.8];
  const moikaEnd = [237, -343.8];
  const moikaFacade = buildFacade(mesh, [mainCorner, moikaEnd], {
    ...facadeStyle,
    floorRows: floors,
    bayWidth: 3,
    startMargin: 0.7,
    endMargin: 0.7,
    skip: (distance: number) => Math.abs(distance - 36.7) < 8.6,
  });
  addWindowDecor(moikaFacade);
  addAtticPediment(moikaFacade, 8.3);
  addAtticPediment(moikaFacade, 65);
  addBalcony(moikaFacade, 8.3, 4.4);
  addBalcony(moikaFacade, 65, 4.4);
  moikaFacade.go(36.7);
  addWallSlab(mesh, 0, 0.7, 10, 14.3, 0.3, 1.05, facadePink, 15, 1);
  addWallSlab(mesh, 0, 0, 10.2, 0.8, 0.3, 1.2, graniteRed, 2, 1);
  addWallSlab(mesh, 0, 3.9, 10.2, 0.4, 0.3, 1.3, stuccoWhite);
  for (const side of [1, -1]) {
    for (const columnOffset of [3.3, 4.5, 7.6]) {
      const columnDepth = columnOffset > 5 ? 0.5 : 1.15;
      addWallSlab(mesh, side * columnOffset, 0.7, 1.05, 3.3, 0.3, columnDepth + 0.55, facadePink);
      addColumn(mesh, side * columnOffset, 4.3, columnDepth + 0.1, 0.4, 8.8, stuccoWhite, stuccoWhite, 8);
      addWallSlab(mesh, side * columnOffset, 13, 1.1, 1.9, 0.3, columnDepth + 0.75, stuccoWhite, 15, 5);
    }
    addWindow(mesh, side * 6.1, 5.1, 1.4, 3.3, 0.35, {
      frameColor: stuccoWhite,
    });
    addMedallion(mesh, side * 6.1, 11.6, 0.37, 1, 1.1, stuccoWhite, 0.08, 12);
    addFlatPolygon(mesh, archOutline(side * 6.1, 10.8, 1.3, 1.6, 0.65), 0.5, [44, 50, 56], 18, [2, 2]);
    addWindow(mesh, side * 6.1, 1, 1.3, 1.9, 0.35, {
      frameColor: stuccoWhite,
    });
  }
  addWallSlab(mesh, 0, 13.7, 10.6, 0.4, 0.3, 1.9, stuccoWhite);
  addWallSlab(mesh, 0, 14.1, 11.4, 0.9, 0.3, 2.3, stuccoWhite);
  addPediment(mesh, 0, 14.9, 10.8, 2.7, -1.4, 2.1, stuccoWhite, 1);
  addPediment(mesh, 0, 14.95, 9.2, 2.1, 1, 2.15, facadePink, 1);
  addMedallion(mesh, 0, 15.8, 2.15, 1.3, 0.95, stuccoWhite, 0.35, 10);
  mesh.lathe(
    0,
    17.4,
    1.4,
    [
      [0.7, 0],
      [0.8, 0.4],
      [0.55, 0.8],
    ],
    15,
    stuccoWhite,
    {
      segments: 8,
    },
  );
  addWindow(mesh, 0, 5.1, 1.8, 3.6, 1.05, {
    frameColor: stuccoWhite,
    r: 0.9,
  });
  addPediment(mesh, 0, 9.1, 2.9, 1, 1.05, 1.5, stuccoWhite, 1);
  addMedallion(mesh, 0, 11.7, 1.07, 1, 1.1, stuccoWhite, 0.08, 12);
  addFlatPolygon(mesh, archOutline(0, 10.9, 1.3, 1.6, 0.65), 1.2, [44, 50, 56], 18, [2, 2]);
  addFlatPolygon(mesh, archOutline(0, 0.05, 3.3, 3.7, 1.65, 8), 1.12, [30, 30, 32]);
  for (let i = -3; i <= 3; i++) {
    addWallSlab(mesh, i * 0.46, 0.1, 0.05, 3.3 - Math.abs(i) * 0.22, 1.14, 1.18, gilt, 23, 0);
  }
  addBalcony(moikaFacade, 36.7, 4);
  const sideFacade = buildFacade(mesh, [moikaEnd, [223.8, -393.2]], {
    ...facadeStyle,
    floorRows: floors,
    bayWidth: 2.75,
    startMargin: 0.5,
    endMargin: 0.5,
    skip: (distance: number) => Math.abs(distance - 24.6) < 6.9,
  });
  addWindowDecor(sideFacade);
  addAtticPediment(sideFacade, 5.2, 4);
  addAtticPediment(sideFacade, 46, 4);
  sideFacade.go(24.6);
  for (let i = -2; i <= 2; i++) {
    const x = i * 2.62;
    addWindow(mesh, x, 1, 1.4, 1.9, 0.35, {
      frameColor: stuccoWhite,
    });
    addWindow(mesh, x, 5, 1.65, 4.1, 0.35, {
      frameColor: stuccoWhite,
      r: 0.82,
      uv: [2, 5],
    });
    addMedallion(mesh, x, 9.55, 0.6, 0.6, 0.35, stuccoWhite, 0.16, 8);
    addPediment(mesh, x, 10.1, 2.1, 0.6, 0.35, 0.8, stuccoWhite);
    addWindow(mesh, x, 11.2, 1.45, 1.35, 0.35, {
      frameColor: stuccoWhite,
      r: 0.2,
    });
  }
  for (const columnX of [-3.93, -1.31, 1.31, 3.93]) {
    addWallSlab(mesh, columnX, 3.7, 0.9, 0.8, 0.3, 1.7, stuccoWhite);
    addColumn(mesh, columnX, 4.5, 1, 0.42, 8.6, stuccoWhite, stuccoWhite, 8);
    addWallSlab(mesh, columnX, 13, 1.1, 1.95, 0.3, 1.75, stuccoWhite, 15, 5);
  }
  for (const side of [1, -1]) {
    addWallSlab(mesh, side * 6.6, 4.5, 0.95, 8.6, 0.3, 0.62, stuccoWhite, 15, 1);
    addWallSlab(mesh, side * 6.6, 12, 1.2, 1, 0.3, 0.85, stuccoWhite);
    addMedallion(mesh, side * 6.6, 2.9, 0.4, 0.5, 1, stuccoWhite, 0.2, 9);
  }
  addWallSlab(mesh, 0, 14.1, 9.7, 0.9, 0.3, 2, stuccoWhite);
  addPediment(mesh, 0, 14.95, 10, 2.9, -1.4, 1.7, stuccoWhite);
  addPediment(mesh, 0, 15.15, 7.8, 2.1, 1, 1.75, facadePink);
  addMedallion(mesh, 0, 16.3, 1.75, 1.15, 1.35, stuccoWhite, 0.4, 10);
  mesh.lathe(
    0,
    17.4,
    1.4,
    [
      [0.6, 0],
      [0.85, 0.7],
      [0.6, 0.8],
    ],
    15,
    stuccoWhite,
    {
      segments: 8,
    },
  );
  addBalcony(sideFacade, 24.6, 9.6);
  return mesh;
}

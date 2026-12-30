import { graniteRed, stuccoWhite } from './kit.ts';
import { addColumn, addWindow, archOutline } from '../facade-kit/kit.ts';
import { buildFacade } from '../facade-kit/build-facade.ts';
import { addFlatPolygon, addMedallion, addWallSlab } from '../../../shared/geometry/relief-primitives.ts';
import type { MeshBuilder } from '../../../shared/geometry/mesh-builder.ts';
import type { FacadeSpec } from '../facade-kit/build-facade.ts';

/** светлое здание с большим ордером и зелёной крышей, смысл не ясен */
export function addColonnadedBuilding(mesh: MeshBuilder) {
  const facadeSand = [226, 212, 172];
  const mainStyle = {
    wallHeight: 22.4,
    depth: 0.6,
    wallColor: facadeSand,
    w: stuccoWhite,
    back: 4,
    roof: [92, 112, 88],
    bayWidth: 5.05,
    startMargin: 4.7,
    endMargin: 4.7,
    plinth: [0.8, graniteRed],
    floorRows: [
      [1.7, 1.5, 2.5],
      [5.3, 1.5, 2],
      [9.8, 1.5, 3],
      [14.6, 1.5, 2.4],
    ],
    belt: [
      [8.3, 0.55, 0.3],
      [18.5, 1.4, 0.3],
      [19.9, 0.35, 0.7],
      [20.25, 0.55, 1.3],
      [22.1, 0.3, 0.35],
    ],
  } satisfies FacadeSpec;
  const wingStyle = {
    ...mainStyle,
    wallHeight: 20.6,
    depth: 0.35,
    back: 0,
    startMargin: 1,
    endMargin: 1,
    bayWidth: 4.4,
    belt: [
      [8.3, 0.5, 0.2],
      [18.2, 1, 0.2],
      [19.2, 1.4, 0.7],
    ],
  } satisfies FacadeSpec;
  buildFacade(
    mesh,
    [
      [50, 163.4],
      [59.2, 151.2],
    ],
    wingStyle,
  );
  buildFacade(
    mesh,
    [
      [98.2, 99],
      [106.6, 88],
    ],
    wingStyle,
  );
  const mainFacade = buildFacade(
    mesh,
    [
      [51.6, 145.4],
      [91, 93.4],
    ],
    {
      ...mainStyle,
      skip: (distance, bayIndex: number, bayCount: number) => bayIndex == 0 || bayIndex == bayCount - 1,
    },
  );
  const facadeLength = mainFacade.totalLength;
  const columnStep = (facadeLength - 9.4) / 11;
  for (let i = 0; i < 12; i++) {
    mainFacade.go(4.7 + columnStep * i);
    addColumn(mesh, 0, 8.85, 1.2, 0.56, 9.65, stuccoWhite, stuccoWhite, 8);
    addWallSlab(mesh, 0, 8.3, 1.7, 0.6, 0.6, 2, stuccoWhite);
    if (i && i < 11) {
      addMedallion(mesh, 0, 4.6, 0.62, 0.45, 2.7, stuccoWhite, 0.12, 8);
    }
    addWallSlab(mesh, 0, 18.5, 1.4, 1.4, 0.6, 1.9, stuccoWhite, 15, 5);
  }
  for (const offset of [1.2, facadeLength - 1.2]) {
    mainFacade.go(offset);
    addWallSlab(mesh, 0, 8.85, 1.7, 9.65, 0.6, 0.95, stuccoWhite, 15, 1);
  }
  mainFacade.go(facadeLength / 2);
  addWallSlab(mesh, 0, 18.45, facadeLength - 7.6, 0.5, 0.6, 2, stuccoWhite);
  addWallSlab(mesh, 0, 20.25, facadeLength - 6, 0.55, 0.6, 2.6, stuccoWhite);
  for (const offset of [4.7 + columnStep * 0.5, facadeLength - 4.7 - columnStep * 0.5]) {
    mainFacade.go(offset);
    addWallSlab(mesh, 0, 0, 4.3, 8, 0.6, 1.15, stuccoWhite, 15, 3);
    addWallSlab(mesh, 0, 7.6, 5, 0.55, 0.6, 1.6, stuccoWhite);
    addFlatPolygon(mesh, archOutline(0, 0.2, 2.9, 7), 1.2, [210, 204, 190]);
    addWindow(mesh, 0, 4.7, 2.3, 2.3, 1.2, {
      frameColor: stuccoWhite,
      uv: [3, 3],
    });
    addFlatPolygon(mesh, archOutline(0, 0.2, 2, 3.4), 1.24, [126, 88, 52]);
    for (const side of [1, -1]) {
      addWallSlab(mesh, side * 1.2, 0.2, 0.2, 4, 1.2, 1.35, stuccoWhite);
    }
    addWindow(mesh, 0, 9.8, 1.5, 3, 0.6, {
      frameColor: stuccoWhite,
    });
    addWindow(mesh, 0, 14.6, 1.5, 2.4, 0.6, {
      frameColor: stuccoWhite,
    });
  }
  return mesh;
}

import { graniteRed } from './kit.ts';
import { addBalustrade, addWindow, archOutline } from '../facade-kit/kit.ts';
import { addRoofStatue } from '../facade-kit/build-winter-palace-facades.ts';
import { buildFacade } from '../facade-kit/build-facade.ts';
import { alignToEdge } from '../famous-buildings/kit.ts';
import { addFlatPolygon, addWallSlab } from '../../../shared/geometry/relief-primitives.ts';
import { vectorLength } from '../../../shared/math/vector-length.ts';
import { addInscription } from '../../../shared/geometry/lettering.ts';
import type { MeshBuilder } from '../../../shared/geometry/mesh-builder.ts';
import type { FacadeSpec } from '../facade-kit/build-facade.ts';

/** Российская национальная библиотека с закруглённым углом и колоннадой */
export function addNationalLibrary(mesh: MeshBuilder) {
  const facadeGrey = [206, 209, 214];
  const trimWhite = [236, 236, 232];
  const statueStone = [196, 196, 190];
  const facadeStyle = {
    wallHeight: 16.2,
    depth: 0.35,
    wallColor: facadeGrey,
    w: trimWhite,
    plinth: [0.8, graniteRed],
    floorRows: [
      [1.2, 1.7, 3.6, 0.85],
      [7.2, 1.5, 3, 0, 't'],
      [12, 1.3, 1.4],
    ],
    belt: [
      [5.9, 0.35, 0.25],
      [14, 0.3, 0.25],
      [14.5, 0.35, 0.9],
      [14.85, 0.3, 1.15],
    ],
  } satisfies FacadeSpec;
  const cornerStart = [1134.8, -567.2];
  const cornerPath = [];
  buildFacade(mesh, [cornerStart, [1124.6, -564.6]], {
    ...facadeStyle,
    bayWidth: 9,
    wallHeight: 17.2,
  });
  buildFacade(
    mesh,
    [
      [1124.4, -565.6],
      [1115.8, -563.6],
      [1107.2, -561.4],
    ],
    {
      ...facadeStyle,
      bayWidth: 4.3,
    },
  );
  buildFacade(
    mesh,
    [
      [1083.6, -566.4],
      [1070, -578.2],
    ],
    {
      ...facadeStyle,
      bayWidth: 4.4,
    },
  );
  buildFacade(
    mesh,
    [
      [1069.2, -577.4],
      [1057.2, -587.8],
    ],
    {
      ...facadeStyle,
      wallHeight: 17.2,
      bayWidth: 7.6,
      skip: (bayIndex, bayCount: number) => bayCount == 1,
    },
  );
  alignToEdge(mesh, [1069.2, -577.4], [1057.2, -587.8]);
  addFlatPolygon(mesh, archOutline(3.9, 0.1, 3, 4.8, 1.2), 0.4, [44, 42, 42]);
  addWindow(mesh, 3.9, 7.6, 3, 5, 0.35, {
    r: 1.5,
    frameColor: trimWhite,
    uv: [4, 5],
  });
  for (let i = 0; i <= 10; i++) {
    const t = i / 10;
    const startWeight = (1 - t) * (1 - t);
    const controlWeight = 2 * t * (1 - t);
    const endWeight = t * t;
    cornerPath.push([
      1107.4 * startWeight + 1093.2 * controlWeight + 1082.8 * endWeight,
      -560.2 * startWeight - 556.7 * controlWeight - 565.6 * endWeight,
    ]);
  }
  let cornerLength = 0;
  for (let i = 0; i < 10; i++) {
    cornerLength += vectorLength(cornerPath[i + 1][0] - cornerPath[i][0], cornerPath[i + 1][1] - cornerPath[i][1]);
  }
  const columnStep = (cornerLength - 1.6) / 5;
  const cornerFacade = buildFacade(mesh, cornerPath, {
    ...facadeStyle,
    wallHeight: 18.2,
    bayWidth: columnStep,
    startMargin: 0.8,
    endMargin: 0.8,
    floorRows: [
      [1.2, 2, 3.7, 1],
      [7.3, 2.1, 4.2, 1.05],
      [12.2, 1.4, 1.4],
    ],
    belt: [
      [5.9, 0.4, 0.9],
      [14, 0.4, 1],
      [14.5, 0.35, 1.5],
      [14.85, 0.3, 1.8],
    ],
    cols: [0.8, cornerLength - 0.8, 6.3, 7.7, 0.46, columnStep],
  });
  for (let i = 0; i < 5; i++) {
    cornerFacade.go(0.8 + columnStep * (i + 0.5));
    addBalustrade(mesh, -columnStep / 2 + 0.6, columnStep / 2 - 0.6, 6.3, 0.75, trimWhite, 0.95, 0.6);
  }
  for (const [word, share] of [
    ['РОССИЙСКАЯ', 0.23],
    ['НАЦИОНАЛЬНАЯ', 0.5],
    ['БИБЛИОТЕКА', 0.77],
  ] satisfies [word: string, share: number][]) {
    cornerFacade.go(cornerLength * share);
    addInscription(mesh, word, [0, 16.3, 0.42], [1, 0, 0], [0, 0, 1], 0.7, 17, [70, 72, 74]);
  }
  const longPath = [[1104.2, -687], cornerStart];
  const longLength = vectorLength(30.6, 119.8);
  const bayWidth = (longLength - 0.8) / 27;
  const longFacade = buildFacade(mesh, longPath, {
    ...facadeStyle,
    bayWidth,
    skip: (distance, bayIndex) => 0,
    cols: [0.4 + 5 * bayWidth, 0.4 + 22 * bayWidth, 6.3, 7.7, 0.5, bayWidth],
  });
  longFacade.strip(-0.4, 0.75, 16.2, 16.6, trimWhite);
  for (let i = 5; i < 22; i++) {
    longFacade.go(0.4 + bayWidth * (i + 0.5));
    if (i & 1) {
      mesh.box(0, 6.3, 0.75, 1.3, 0.6, 0.8, 15, trimWhite);
      addRoofStatue(mesh, 0, 6.9, 0.8, 1.45, statueStone, i % 4);
    } else {
      addBalustrade(mesh, -bayWidth / 2 + 0.6, bayWidth / 2 - 0.6, 6.3, 0.75, trimWhite, 0.95, 0.7);
    }
  }
  longFacade.go(longLength / 2);
  addWallSlab(mesh, 0, 16.2, 30, 1.9, -2, 0.5, facadeGrey);
  addWallSlab(mesh, 0, 18.1, 30.6, 0.35, -2, 0.8, trimWhite);
  mesh.box(0, 18.4, -0.5, 3, 0.8, 1.8, 15, trimWhite);
  addRoofStatue(mesh, 0, 19.2, -0.4, 2, statueStone, 2);
  return mesh;
}

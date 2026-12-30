import { bronzeDark, graniteRed, stuccoWhite } from './kit.ts';
import { addBalustrade, addColumn, addPediment, addWindow, archOutline } from '../facade-kit/kit.ts';
import { addRoofStatue } from '../facade-kit/build-winter-palace-facades.ts';
import { buildFacade } from '../facade-kit/build-facade.ts';
import { alignToEdge } from '../famous-buildings/kit.ts';
import { addFlatPolygon, addMedallion, addWallSlab } from '../../../shared/geometry/relief-primitives.ts';
import type { MeshBuilder } from '../../../shared/geometry/mesh-builder.ts';
import type { FacadeSpec, Facade } from '../facade-kit/build-facade.ts';
import type { Flag } from '../../../shared/math/scalar.ts';

/** Сенат и Синод с аркой над Галерной улицей */
export function addSenateAndSynod(mesh: MeshBuilder) {
  const facadeYellow = [232, 196, 120];
  const facadeHeight = 17.6;
  const facadeStyle = {
    wallHeight: facadeHeight,
    depth: 0.4,
    wallColor: facadeYellow,
    w: stuccoWhite,
    bayWidth: 4.2,
    plinth: [1.5, graniteRed],
    belt: [
      [5.9, 0.4, 0.3],
      [6.3, 0.25, 0.14],
      [14.9, 0.35, 0.16],
      [16.2, 0.35, 0.5],
      [16.55, 1.05, 0.95],
    ],
    floorRows: [
      [2.2, 1.5, 2.1, 0, 'k'],
      [7.2, 1.55, 3.3, 0, 'b'],
      [12.1, 1.4, 1.5],
    ],
  } satisfies FacadeSpec;
  const blankStyle = {
    ...facadeStyle,
    floorRows: [],
  } satisfies FacadeSpec;
  const addRusticatedBase = (facade: Facade) => facade.strip(0, 0.46, 1.5, 5.9, facadeYellow, 2, 4);
  const addPavilion = (start: number[], end: number[], hasStatues: Flag = 1) => {
    addRusticatedBase(
      buildFacade(mesh, [start, end], {
        ...blankStyle,
        startMargin: 0.1,
        endMargin: 0.1,
      }),
    );
    const pavilionWidth = alignToEdge(mesh, start, end);
    for (const side of [1, -1]) {
      const columnX = side * (pavilionWidth / 2 - 0.75);
      addWallSlab(mesh, (side * pavilionWidth) / 2, 0, 0.6, 17.6, -1.9, 0.4, facadeYellow, 15, 1);
      addWallSlab(mesh, columnX, 1.5, 1.5, 4.6, 0.4, 1.5, facadeYellow);
      addWallSlab(mesh, columnX, 0, 1.6, 1.5, 0.4, 1.65, graniteRed, 2);
      addColumn(mesh, columnX, 6.1, 1, 0.45, 8.8, stuccoWhite, stuccoWhite, 7);
      addWallSlab(mesh, columnX, 14.9, 1.4, 2.7, 0.4, 1.7, stuccoWhite, 15, 5);
      if (hasStatues) {
        addWallSlab(mesh, columnX, 17.6, 1.2, 1, 0.1, 1.5, stuccoWhite);
        mesh.hero(columnX, 18.55, 0.85, 1.15, Math.PI / 2, 23, bronzeDark, {
          robe: 1,
          wing: 1,
        });
      }
    }
    addFlatPolygon(mesh, archOutline(0, 7, 1.7, 4, 0.85), 0.44, [214, 176, 104]);
    addWallSlab(mesh, 0, 6.6, 1.8, 0.5, 0.4, 0.95, stuccoWhite);
    addRoofStatue(mesh, 0, 7.1, 0.62, 1.25, stuccoWhite);
    addWallSlab(mesh, 0, 12.1, 1.9, 1.9, 0.4, 0.5, stuccoWhite, 15, 0);
    addMedallion(mesh, 0, 13.05, 0.5, 0.7, 0.7, stuccoWhite, 0.2, 9);
    return pavilionWidth;
  };
  const addLoggia = (start: number[], end: number[]) => {
    addRusticatedBase(buildFacade(mesh, [start, end], blankStyle));
    const loggiaWidth = alignToEdge(mesh, start, end);
    const archWidth = Math.min(3.6, loggiaWidth - 1.2);
    addWindow(mesh, 0, 2.4, archWidth * 0.8, 2, 0.4, {
      r: archWidth * 0.4,
      frameColor: stuccoWhite,
      uv: [4, 3],
    });
    for (const windowX of [-archWidth * 0.36, 0, archWidth * 0.36]) {
      addWindow(mesh, windowX, 7, windowX ? archWidth * 0.17 : archWidth * 0.34, 3.6, 0.4, {
        frameColor: stuccoWhite,
        frameWidth: 0.16,
        uv: [windowX ? 1 : 2, 4],
      });
    }
    addWallSlab(mesh, 0, 10.9, archWidth + 0.9, 0.4, 0.4, 0.95, stuccoWhite);
    addWindow(mesh, 0, 11.6, archWidth * 0.72, archWidth * 0.36, 0.4, {
      r: archWidth * 0.36,
      frameColor: stuccoWhite,
      frameWidth: 0.3,
      uv: [4, 2],
    });
    addBalustrade(mesh, -loggiaWidth / 2 + 0.2, loggiaWidth / 2 - 0.2, 6.3, 0.95, stuccoWhite, 0.95, 0.55);
  };
  const addCentralPortico = (start: number[], end: number[], widthScale = 1, hasSteps = 1) => {
    const segmentWidth = alignToEdge(mesh, start, end);
    const halfWidth = 13.6 * widthScale;
    const columnCount = 8;
    addWallSlab(mesh, 0, 0, halfWidth * 2, 1.5, 0.4, 1.6, graniteRed, 2);
    addWallSlab(mesh, 0, 1.5, halfWidth * 2, 4.5, 0.4, 1.5, facadeYellow, 2);
    addWallSlab(mesh, 0, 5.95, halfWidth * 2 + 0.3, 0.45, 0.4, 1.75, stuccoWhite);
    for (let i = 0; i < 9; i++) {
      const x = ((i - 4) * halfWidth * 2) / 9.3;
      const isDoor = hasSteps && Math.abs(i - 4) < 2;
      addWindow(
        mesh,
        x,
        isDoor ? 1.5 : 2.3,
        isDoor ? 1.7 : 1.5,
        isDoor ? 3.3 : 2.1,
        1.5,
        isDoor
          ? {
              frameColor: [112, 78, 48],
              frameWidth: 0.14,
              uv: [2, 4],
            }
          : {
              frameColor: stuccoWhite,
              uv: [2, 3],
            },
      );
      addMedallion(mesh, x, 5.35, 1.55, 0.24, 0.36, stuccoWhite, 0.14, 7);
      addWindow(mesh, x, 7.3, 1.6, 3.2, 0.4, {
        frameColor: stuccoWhite,
        uv: [2, 4],
        frameWidth: 0.24,
      });
      addPediment(mesh, x, 11.1, 2.7, 0.75, 0.4, 0.85, stuccoWhite);
      addWindow(mesh, x, 12.7, 1.35, 1.4, 0.4, {
        frameColor: stuccoWhite,
        uv: [2, 2],
      });
    }
    for (let i = 0; i < columnCount; i++) {
      const x = ((i - 3.5) * halfWidth * 2) / 8.6;
      addColumn(mesh, x, 6.4, 1.15, 0.46, 8.5, stuccoWhite, stuccoWhite, 8);
    }
    for (const side of [1, -1]) {
      addWallSlab(mesh, side * (halfWidth - 0.45), 6.4, 0.9, 8.5, 0.4, 0.7, stuccoWhite, 15, 1);
      addWallSlab(mesh, side * (halfWidth - 0.45), 13.9, 1.1, 1, 0.4, 0.85, stuccoWhite);
    }
    addBalustrade(mesh, -halfWidth + 0.2, halfWidth - 0.2, 6.4, 1.55, stuccoWhite, 0.95, 0.6);
    addWallSlab(mesh, 0, 14.9, halfWidth * 2 + 0.2, 1.35, 0.4, 1.75, stuccoWhite, 15, 5);
    addWallSlab(mesh, 0, 16.25, halfWidth * 2 + 1, 0.4, 0.4, 2.1, stuccoWhite);
    addWallSlab(mesh, 0, 16.65, halfWidth * 2 + 1.8, 0.95, 0.4, 2.5, stuccoWhite, 15, 5);
    for (const [widthShare, y, tierHeight] of [
      [1, 17.6, 1.1],
      [0.72, 18.7, 0.75],
      [0.45, 19.45, 1.35],
    ]) {
      mesh.box(0, y, -0.1, halfWidth * 2 * widthShare, tierHeight, 2.6, 15, facadeYellow);
      mesh.box(0, y + tierHeight - 0.2, -0.1, halfWidth * 2 * widthShare + 0.5, 0.28, 3.1, 15, stuccoWhite);
    }
    addWallSlab(mesh, 0, 18.3, halfWidth * 0.74, 2, 1.15, 1.3, facadeYellow, 15, 0);
    addMedallion(mesh, 0, 19.35, 1.3, 0.85, 0.85, stuccoWhite, 0.3, 10);
    for (const side of [1, -1]) {
      addMedallion(mesh, side * 2.4, 19.2, 1.3, 1.9, 0.55, stuccoWhite, 0.22, 8);
    }
    if (hasSteps) {
      for (let i = 0; i < 4; i++) {
        mesh.box(0, 0, 2.6 + i * 0.4, 9.6 - 0 * i, 1.45 - i * 0.36, 2.2 + i * 0.8, 2, graniteRed);
      }
      for (const side of [1, -1]) {
        mesh
          .box(side * 5.4, 0, 3.1, 1.2, 2, 3.4, 2, graniteRed)
          .beam(side * 5.9, 0, 2.6, side * 5.9, 1.6, 2.6, 0.1, 1, 0.1, 1, 2, graniteRed)
          .plate(
            [
              [side * 6, 0, 3.8],
              [side * 12.5, 0, 3.8],
              [side * 12.5, 0.35, 3.8],
              [side * 6, 1.95, 3.8],
            ],
            2,
            graniteRed,
          );
        mesh.face(
          [
            [side * 6, 1.45, 1.7],
            [side * 12.5, 0.05, 1.7],
            [side * 12.5, 0.05, 3.8],
            [side * 6, 1.45, 3.8],
          ],
          [0, 1, 0],
          2,
          graniteRed,
        );
      }
      mesh.solid(0, 2.6, 12.4, 2.6);
    }
    return segmentWidth;
  };
  const senatePoints = [
    [-729.4, -463.4],
    [-732.4, -459.2],
    [-733.6, -460.2],
    [-737.2, -455.4],
    [-735.8, -454.4],
    [-738.8, -450.4],
    [-740, -451.2],
    [-771.2, -407.6],
    [-769.6, -406.6],
    [-772.4, -402.6],
    [-773.8, -403.6],
    [-777.4, -398.4],
    [-776, -397.4],
    [-779, -393],
  ];
  const synodPoints = [
    [-784.6, -385.8],
    [-787.6, -381.4],
    [-789, -382.6],
    [-792.4, -377.8],
    [-790.8, -376.8],
    [-794, -372.4],
    [-795.4, -373.4],
    [-826.2, -330],
    [-824.8, -329],
    [-827.8, -324.8],
    [-829.4, -325.8],
    [-832.8, -320.8],
    [-831.2, -319.6],
    [-834.2, -315.6],
  ];
  for (const points of [senatePoints, synodPoints]) {
    addPavilion(points[0], points[1], points == synodPoints);
    addLoggia(points[2], points[3]);
    addPavilion(points[4], points[5], points == synodPoints);
    const [porticoStart, porticoEnd] = [points[6], points[7]];
    addRusticatedBase(
      buildFacade(mesh, [porticoStart, porticoEnd], {
        ...facadeStyle,
        skip: (offset, bayIndex: number, bayCount: number) => bayIndex > 2 && bayIndex < bayCount - 3,
      }),
    );
    addCentralPortico(porticoStart, porticoEnd);
    addPavilion(points[8], points[9], points == senatePoints);
    addLoggia(points[10], points[11]);
    addPavilion(points[12], points[13], points == senatePoints);
  }
  const cornerPath = [
    [-835.6, -316.6],
    [-839.2, -312.6],
    [-843.6, -309.6],
    [-849, -308.2],
    [-854.4, -307.6],
    [-859.2, -308.8],
    [-864.6, -311.4],
  ];
  const cornerFacade = buildFacade(mesh, cornerPath, {
    ...facadeStyle,
    bayWidth: 3.9,
    startMargin: 0.6,
    endMargin: 0.6,
  });
  addRusticatedBase(cornerFacade);
  for (let i = 0; i <= 8; i++) {
    cornerFacade.go(0.7 + ((cornerFacade.totalLength - 1.4) * i) / 8);
    addColumn(mesh, 0, 6.4, 1.1, 0.45, 8.5, stuccoWhite, stuccoWhite, 7);
    addWallSlab(mesh, 0, 1.5, 1.3, 4.9, 0.4, 1.6, facadeYellow);
    addWallSlab(mesh, 0, 14.9, 1.3, 2.7, 0.4, 1.7, stuccoWhite, 15, 5);
  }
  cornerFacade.strip(-1.2, 0.6, 17.6, 18.9, facadeYellow);
  cornerFacade.strip(-1.4, 0.9, 18.9, 19.2, stuccoWhite);
  addPavilion([-865.6, -310.2], [-869.8, -313.6], 0);
  addLoggia([-868.8, -314.6], [-873.2, -318]);
  addPavilion([-874.2, -316.8], [-878.4, -320], 0);
  addRusticatedBase(
    buildFacade(
      mesh,
      [
        [-877.4, -321.2],
        [-895.2, -334.8],
      ],
      facadeStyle,
    ),
  );
  addPavilion([-896.2, -333.4], [-900.2, -336.6], 0);
  buildFacade(
    mesh,
    [
      [-899.2, -337.8],
      [-903.8, -341.4],
    ],
    {
      ...facadeStyle,
      startMargin: 0.8,
    },
  );
  addRusticatedBase(
    buildFacade(
      mesh,
      [
        [-788.4, -498.6],
        [-729.4, -463.4],
      ],
      facadeStyle,
    ),
  );
  mesh.at(-782.6, -390.4, 125.4);
  mesh.arch(0, 0, -4.2, 10.6, 17.6, 13.5, 7.6, 13.6, 15, facadeYellow, {
    in: [236, 224, 196],
  });
  for (const side of [1, -1]) {
    mesh.at(-782.6, -390.4, 125.4 + (side > 0 ? 0 : 180));
    const faceDepth = side > 0 ? 2.55 : 10.95;
    addWallSlab(mesh, 0, 14.9, 10.8, 0.4, faceDepth, faceDepth + 0.5, stuccoWhite);
    addWallSlab(mesh, 0, 16.2, 11, 0.35, faceDepth, faceDepth + 0.8, stuccoWhite);
    addWallSlab(mesh, 0, 16.55, 11.6, 1.05, faceDepth, faceDepth + 1.3, stuccoWhite);
    for (let i = 0; i < 10; i++) {
      const angle = (i / 10) * Math.PI;
      const nextAngle = ((i + 1) / 10) * Math.PI;
      const toUnit = (angle: number) => [Math.cos(angle), Math.sin(angle)];
      const from = toUnit(angle);
      const to = toUnit(nextAngle);
      addFlatPolygon(
        mesh,
        [
          [from[0] * 3.8, 9.8 + from[1] * 3.8],
          [from[0] * 4.4, 9.8 + from[1] * 4.4],
          [to[0] * 4.4, 9.8 + to[1] * 4.4],
          [to[0] * 3.8, 9.8 + to[1] * 3.8],
        ],
        faceDepth + 0.12,
        stuccoWhite,
      );
    }
    for (const flank of [1, -1]) {
      addWallSlab(mesh, flank * 4.3, 9.3, 1.4, 0.5, faceDepth, faceDepth + 0.4, stuccoWhite);
      addMedallion(mesh, flank * 4, 14, faceDepth + 0.05, 1, 0.7, stuccoWhite, 0.3, 8);
    }
  }
  mesh.at(-782.6, -390.4, 125.4);
  for (const [width, y, tierHeight] of [
    [30, 17.6, 2.5],
    [17, 20.1, 0.45],
    [13.5, 20.55, 0.45],
    [10, 21, 0.45],
  ]) {
    mesh.box(0, y, 1.1, width, tierHeight, 3, 15, facadeYellow).box(0, y + tierHeight - 0.18, 1.1, width + 0.4, 0.24, 3.5, 15, stuccoWhite);
  }
  for (const [reliefX, reliefWidth] of [
    [0, 8],
    [-11.4, 4],
    [11.4, 4],
  ]) {
    addWallSlab(mesh, reliefX, 18, reliefWidth, 1.7, 2.6, 2.7, [240, 226, 190], 15, 0);
    const figureCount = Math.round(reliefWidth / 0.62);
    for (let i = 0; i < figureCount; i++) {
      addRoofStatue(mesh, reliefX + (i - (figureCount - 1) / 2) * 0.62, 18.05, 2.7, 0.86, stuccoWhite, i & 3);
    }
  }
  mesh.box(0, 21.4, 1.1, 6, 0.4, 2.2, 15, stuccoWhite);
  for (const side of [1, -1]) {
    mesh.hero(side * 1.5, 22.7, 1.1, 1.15, Math.PI / 2, 23, bronzeDark, {
      seat: 1,
      robe: 1,
    });
  }
  mesh.lathe(
    0,
    21.8,
    1.1,
    [
      [0.75, 0],
      [0.5, 0.5],
      [0.7, 1],
      [0.62, 1.7],
      [0.35, 2.1],
      [0.12, 2.7],
    ],
    23,
    bronzeDark,
    {
      segments: 9,
    },
  );
  return mesh;
}

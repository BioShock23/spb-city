import { vectorLength } from '../../../../../shared/math/vector-length.ts';
import { buildFacade } from '../../../facade-kit/build-facade.ts';
import { addColumn } from '../../../facade-kit/kit.ts';
import { plasterWhite } from '../colors.ts';
import { addWallSlab } from '../../../../../shared/geometry/relief-primitives.ts';
import type { MeshBuilder } from '../../../../../shared/geometry/mesh-builder.ts';
import type { FacadeSpec, FacadeBelt, FloorRow } from '../../../facade-kit/build-facade.ts';

/** цвета, общие с аркой */
export const staffYellow = [226, 186, 116];
export const staffGranite = [134, 108, 98];
const facadeFloors = [
  [1.2, 1.4, 1.5, 0, 's'],
  [5, 1.45, 2.9],
  [11.6, 1.5, 3.6, 0.75],
  [17.3, 1.4, 2.4],
] satisfies FloorRow[];
const plainFloors = [
  [1.2, 1.4, 1.5, 0, 's'],
  [5, 1.45, 2.9],
  [11.4, 1.5, 3.5, 0, 'x'],
  [17.3, 1.4, 2.4],
] satisfies FloorRow[];
const staffBelts = [
  [3.6, 0.3, 0.16],
  [9.2, 1, 0.16],
  [10.2, 0.35, 0.4],
  [20.4, 1.5, 0.14],
  [21.9, 0.45, 0.5],
  [22.35, 0.55, 0.95],
] satisfies FacadeBelt[];
const staffStyle = {
  wallHeight: 24.3,
  depth: 0.8,
  wallColor: staffYellow,
  plinth: [3.6, staffGranite],
  back: 9,
  bayWidth: 3.35,
  belt: staffBelts,
} satisfies FacadeSpec;
const westCurve = [
  [69.4, -111.8],
  [60.2, -117.4],
  [53, -120.8],
  [45.4, -122.8],
  [35.6, -124.6],
  [27.4, -124.8],
  [18.6, -123.6],
];
const eastCurve = [
  [112.4, -52.6],
  [110.4, -62.4],
  [107.2, -71.2],
  [102, -81.8],
  [95.2, -91],
  [87, -99.2],
];

/** два вогнутых крыла по сторонам арки с колоннами */
const addCurvedWings = (mesh: MeshBuilder) => {
  for (const [curve, isEast] of [
    [westCurve, 0],
    [eastCurve, 1],
  ] satisfies [curve: number[][], isEast: number][]) {
    const curveLength = curve.reduce(
      (sum: number, point: number[], i: number) => (i ? sum + vectorLength(point[0] - curve[i - 1][0], point[1] - curve[i - 1][1]) : 0),
      0,
    );
    const facade = buildFacade(mesh, curve, {
      ...staffStyle,
      floorRows: facadeFloors,
      startMargin: isEast ? 1 : 5,
      endMargin: isEast ? 5 : 1,
      slope: isEast
        ? {
            z: 19.95,
            a: [121.3, -53.4],
          }
        : {
            z: 20.8,
            b: [16.7, -132.4],
          },
    });
    const startMargin = isEast ? 1 : 5;
    const endMargin = isEast ? 5 : 1;
    const columnSpans = Math.round((curveLength - startMargin - endMargin) / 3.35);
    for (let i = 0; i <= columnSpans; i++) {
      facade.go(startMargin + ((curveLength - startMargin - endMargin) * i) / columnSpans);
      addColumn(mesh, 0, 10.55, 1.3, 0.5, 9.85, plasterWhite, plasterWhite);
      addWallSlab(mesh, 0, 20.4, 1.2, 1.5, 0.8, 1.9, plasterWhite, 15, 5);
    }
  }
};

/** прямые фасады по краям */
const addStraightFacades = (mesh: MeshBuilder) => {
  buildFacade(
    mesh,
    [
      [18.6, -123.6],
      [-28, -110],
    ],
    {
      ...staffStyle,
      floorRows: plainFloors,
      slope: {
        z: 20.8,
        a: [16.7, -132.4],
        b: [-28.4, -119.2],
      },
    },
  );
  buildFacade(
    mesh,
    [
      [113.4, 24.6],
      [112.4, -52.6],
    ],
    {
      ...staffStyle,
      floorRows: plainFloors,
      hasBalustrade: 1,
      slope: {
        z: 19.95,
        a: [122.4, 20.1],
        b: [121.3, -53.4],
      },
    },
  );
  buildFacade(
    mesh,
    [
      [173.6, 70.6],
      [113.4, 24.6],
    ],
    {
      ...staffStyle,
      floorRows: plainFloors,
      hasBalustrade: 1,
      slope: {
        z: 19.95,
        a: [173.5, 59.2],
        b: [122.4, 20.1],
      },
    },
  );
};

/** фасады на Дворцовую площадь */
export const addFacades = (mesh: MeshBuilder) => {
  addCurvedWings(mesh);
  addStraightFacades(mesh);
};

import { vectorLength } from '../../../../shared/math/vector-length.js';
import { buildFacade } from '../../facade-kit/build-facade.js';
import { addColumn } from '../../facade-kit/kit.js';
import { plasterWhite } from './colors.js';
import { addMedallion, addWallSlab } from '../../../../shared/geometry/relief-primitives.js';
import { addRoofStatue } from '../../facade-kit/build-winter-palace-facades.js';
import { addEagleStatue, addTrophyStatue } from '../../facade-kit.js';

/** Главный штаб с аркой и колесницей */
export function addGeneralStaff(mesh) {
  const staffYellow = [226, 186, 116];
  const sculptureBronze = [104, 102, 78];
  const chariotBronze = [106, 104, 80];
  const staffGranite = [134, 108, 98];
  const facadeFloors = [
    [1.2, 1.4, 1.5, 0, 's'],
    [5, 1.45, 2.9],
    [11.6, 1.5, 3.6, 0.75],
    [17.3, 1.4, 2.4],
  ];
  const plainFloors = [
    [1.2, 1.4, 1.5, 0, 's'],
    [5, 1.45, 2.9],
    [11.4, 1.5, 3.5, 0, 'x'],
    [17.3, 1.4, 2.4],
  ];
  const staffBelts = [
    [3.6, 0.3, 0.16],
    [9.2, 1, 0.16],
    [10.2, 0.35, 0.4],
    [20.4, 1.5, 0.14],
    [21.9, 0.45, 0.5],
    [22.35, 0.55, 0.95],
  ];
  const staffStyle = {
    wallHeight: 24.3,
    depth: 0.8,
    wallColor: staffYellow,
    plinth: [3.6, staffGranite],
    back: 9,
    bayWidth: 3.35,
    belt: staffBelts,
  };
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
  for (const [curve, isEast] of [
    [westCurve, 0],
    [eastCurve, 1],
  ]) {
    const curveLength = curve.reduce(
      (sum, point, i) => (i ? sum + vectorLength(point[0] - curve[i - 1][0], point[1] - curve[i - 1][1]) : 0),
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
  mesh.at(81, -109, 36.2);
  mesh
    .arch(0, 0, 0, 26.4, 20.6, 13, 17, 19.3, 15, staffYellow, {
      in: [214, 178, 112],
    })
    .box(0, 20.6, 0, 27, 1.9, 14.2, 15, plasterWhite)
    .box(0, 22.5, 0, 28.4, 1.1, 15.8, 15, plasterWhite)
    .box(0, 23.6, 0, 26.4, 3.4, 13.4, 15, staffYellow)
    .box(0, 27, 0, 27.6, 0.8, 14.6, 15, plasterWhite)
    .box(0, 27.8, 0, 17.6, 1.7, 9, 15, staffYellow);
  for (let i = 0; i < 9; i++) {
    const angle = ((i + 0.5) / 9) * Math.PI;
    for (const depthOffset of [-4.3, -1.5, 1.5, 4.3]) {
      for (const unusedOffset of [0]) {
        const radial = [Math.cos(angle), Math.sin(angle)];
        const cofferPoint = (radius, across, depth) => [
          radial[0] * radius - radial[1] * across,
          10.8 + radial[1] * radius + radial[0] * across,
          depth,
        ];
        mesh.face(
          [
            cofferPoint(8.42, -1.05, depthOffset - 1),
            cofferPoint(8.42, 1.05, depthOffset - 1),
            cofferPoint(8.42, 1.05, depthOffset + 1),
            cofferPoint(8.42, -1.05, depthOffset + 1),
          ],
          [-radial[0], -radial[1], 0],
          15,
          [120, 96, 62],
        );
      }
    }
  }
  for (const side of [1, -1]) {
    mesh.at(81, -109, 36.2 + (side > 0 ? 0 : 180));
    for (const columnX of [-12.2, -9.9, 9.9, 12.2]) {
      mesh.box(columnX, 0, 7, 1.7, 3.8, 1.6, 2, staffGranite);
      addWallSlab(mesh, columnX, 3.8, 1.5, 6, 6.5, 7.7, staffYellow);
      addWallSlab(mesh, columnX, 9.8, 1.7, 0.6, 6.5, 8, plasterWhite);
      addColumn(mesh, columnX, 10.4, 7.2, 0.56, 10.2, plasterWhite, plasterWhite, 8);
      addWallSlab(mesh, columnX, 20.6, 1.5, 1.9, 6.5, 8.1, plasterWhite);
    }
    for (const flank of [-1, 1]) {
      mesh.box(flank * 11.05, 0, 6.9, 3.4, 3.75, 1.5, 2, staffGranite).box(flank * 11.05, 3.4, 7, 2, 0.5, 1.9, 2, staffGranite);
      addMedallion(mesh, flank * 11.05, 6.4, 7.05, 1.25, 2.3, sculptureBronze, 0.7, 9);
      addMedallion(mesh, flank * 11.05, 8.9, 7.2, 0.5, 0.6, sculptureBronze, 0.4, 8);
      addRoofStatue(mesh, flank * 11.05, 10.6, 7, 2.2, sculptureBronze, 2);
      addMedallion(mesh, flank * 11.05, 17.9, 6.6, 0.75, 1.6, sculptureBronze, 0.35, 9);
      addMedallion(mesh, flank * 11.05, 19.3, 6.6, 0.95, 0.35, sculptureBronze, 0.3, 8);
      addTrophyStatue(mesh, flank * 7.35, 17.35, 6.95, 1.85, flank, 23, sculptureBronze);
      addMedallion(mesh, flank * 8.6, 15.9, 6.6, 0.42, 0.42, sculptureBronze, 0.25, 8);
    }
    for (let i = 0; i < 13; i++) {
      addMedallion(mesh, (i - 6) * 1.75, 25.3, 6.72, i & 1 ? 0.55 : 0.7, 0.72, sculptureBronze, 0.18, 8);
    }
    addWallSlab(mesh, 0, 24.3, 23.6, 0.14, 6.7, 6.85, sculptureBronze);
    addWallSlab(mesh, 0, 26.2, 23.6, 0.14, 6.7, 6.85, sculptureBronze);
    for (let i = 0; i < 22; i++) {
      addWallSlab(mesh, (i - 10.5) * 1.2, 22, 0.55, 0.5, 7.1, 7.6, plasterWhite, 15, 5);
    }
  }
  const cosTurn = Math.cos((36.2 * Math.PI) / 180);
  const sinTurn = Math.sin((36.2 * Math.PI) / 180);
  for (let i = 0; i < 6; i++) {
    const along = (i - 2.5) * 2.25;
    const forward = i == 2 || i == 3 ? 2.6 : 1.9;
    mesh
      .at(81 + along * cosTurn - sinTurn * forward, -109 + along * sinTurn + cosTurn * forward, 126.2 + (i - 2.5) * -5)
      .horse(0, 29.5, 0, 1.95, 0.22, 23, chariotBronze, {
        step: 1,
      });
  }
  mesh.at(100.2, -134.6, 36.2);
  mesh.arch(0, 0, 0, 17.4, 19.4, 7, 13.4, 17, 13, staffYellow, {
    in: [214, 178, 112],
  });
  addWallSlab(mesh, 0, 17.6, 17.4, 0.5, 3.5, 3.8, plasterWhite);
  mesh.box(0, 19.4, 0, 18, 1.3, 7.8, 15, plasterWhite).box(0, 20.7, 0, 17.4, 0.9, 7, 15, staffYellow);
  for (const side of [-1, 1]) {
    addMedallion(mesh, side * 6.6, 15.6, 3.5, 1, 1.2, sculptureBronze, 0.4, 8);
  }
  mesh.at(81, -109, 36.2 + 180);
  for (const side of [1, -1]) {
    mesh
      .hero(side * 7.4, 29.5, 2.4, 2.3, side > 0 ? Math.PI * 0.85 : Math.PI * 0.15, 23, chariotBronze, {
        arm: side < 0,
        arm2: side > 0,
        cloak: 1,
        stride: 1,
      })
      .bar(side * 8.3, 29.4, 2.6, side * 8.7, 35.4, 2.4, 0.07, 23, chariotBronze, 0.05)
      .ball(side * 7.4, 33.8, 2.4, 0.28, 0.38, 0.42, 23, chariotBronze, 8);
  }
  mesh
    .lathe(
      0,
      29.5,
      -1.4,
      [
        [1.5, 0],
        [1.6, 0.4],
        [1.35, 0.6],
        [1.5, 2],
        [1.7, 2.3],
      ],
      23,
      chariotBronze,
      {
        segments: 14,
      },
    )
    .hero(0, 31.6, -1.4, 2.5, Math.PI / 2, 23, chariotBronze, {
      wing: 1,
      arm: 1,
      arm2: 'up',
      robe: 1,
    })
    .bar(0.8, 33, -1, 0.8, 38, -1, 0.07, 23, chariotBronze)
    .lathe(
      0.8,
      37,
      -1,
      [
        [0.05, 0],
        [0.5, 0.05],
        [0.5, 0.25],
        [0.05, 0.3],
      ],
      23,
      chariotBronze,
      {
        segments: 8,
      },
    );
  addEagleStatue(mesh, 0.8, 37.7, -1, 1.9, 23, chariotBronze);
  mesh.at(81, -109, 36.2);
}

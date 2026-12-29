import { buildFacade } from '../../facade-kit/build-facade.js';
import { vectorLength } from '../../../../shared/math/vector-length.js';
import { addPortico, addTrophyStatue } from '../../facade-kit.js';
import { lampGold, nightGlass, paleStone, plasterWhite } from './colors.js';
import { addFlatPolygon, addMedallion, addWallSlab } from '../../../../shared/geometry/relief-primitives.js';
import { addRoofStatue } from '../../facade-kit/build-winter-palace-facades.js';
import { addBalustrade, addWindow, archOutline } from '../../facade-kit/kit.js';
import { pedestalGranite } from '../kit.js';

/** Адмиралтейство */
export function addAdmiralty(mesh) {
  const admiraltyYellow = [226, 184, 104];
  const spireGilt = [196, 150, 58];
  const wingHeight = 13.6;
  const wingStyle = {
    wallHeight: wingHeight,
    depth: 0.4,
    wallColor: admiraltyYellow,
    back: 8,
    roof: [126, 132, 132],
    bayWidth: 4.2,
    startMargin: 1,
    endMargin: 1,
    plinth: [1.2, [150, 142, 134]],
    floorRows: [
      [2.2, 1.6, 3, 0.5, 'k'],
      [7.6, 1.7, 3.5, 0, 'b'],
    ],
    belt: [
      [6, 0.4, 0.14],
      [11.9, 0.6, 0.12],
      [12.5, 0.35, 0.45],
      [12.85, 0.75, 0.75],
    ],
  };
  const addWing = (path, overrides) =>
    buildFacade(mesh, path, {
      ...wingStyle,
      ...overrides,
    });
  const addWingPortico = (start, end, columnCount) => {
    const segmentLength = vectorLength(end[0] - start[0], end[1] - start[1]);
    mesh.at((start[0] + end[0]) / 2, (start[1] + end[1]) / 2, (Math.atan2(end[1] - start[1], end[0] - start[0]) * 180) / Math.PI);
    addPortico(mesh, 0, segmentLength - 1.2, columnCount, 1.2, 10.7, 0.62, {
      z: 0.4,
      out: 1.5,
      tympanumColor: admiraltyYellow,
      entablatureHeight: 1.9,
      back: 5,
    });
    mesh.solid(0, 1.9, segmentLength, 3.6);
  };
  const westPath = [
    [-659.4, -175],
    [-645.8, -192.6],
    [-643.2, -190.6],
    [-616.8, -224.8],
    [-621.4, -228.4],
    [-598.4, -258.6],
    [-593.8, -255],
    [-567.8, -288],
    [-570.2, -290],
    [-557.4, -306.6],
    [-542.8, -295.2],
    [-544, -293.6],
    [-529.4, -282.4],
    [-524.8, -288.4],
    [-495.8, -265.4],
    [-500.2, -259.6],
    [-484.8, -247.8],
    [-483.2, -249.8],
    [-468.6, -238.6],
    [-470.4, -236.6],
    [-409.2, -189.2],
  ];
  const eastPath = [
    [-385.4, -170.8],
    [-323.6, -123],
    [-322.4, -124.6],
    [-308.2, -113.6],
    [-309.4, -112],
    [-294.6, -100.6],
    [-290.2, -106.2],
    [-260.4, -83],
    [-265, -77.2],
    [-250.4, -65.8],
    [-249, -67.4],
    [-236.2, -57.6],
    [-276, -6.2],
    [-271.2, -2.6],
    [-293.8, 27],
    [-298.8, 23],
    [-323.4, 54.8],
    [-320.6, 57],
    [-332.6, 72.4],
  ];
  addWing(westPath);
  addWing(eastPath);
  for (const [start, end, columnCount] of [
    [westPath[4], westPath[5], 12],
    [westPath[9], westPath[10], 6],
    [westPath[13], westPath[14], 12],
    [westPath[17], westPath[18], 6],
    [eastPath[2], eastPath[3], 6],
    [eastPath[6], eastPath[7], 12],
    [eastPath[10], eastPath[11], 6],
    [eastPath[13], eastPath[14], 12],
  ]) {
    addWingPortico(start, end, columnCount);
  }
  mesh.at(-399, -176, 37.4);
  mesh
    .arch(0, 0, 0, 26, 20, 26, 8.6, 13.2, 15, admiraltyYellow, {
      in: [214, 178, 112],
    })
    .box(0, 20, 0, 27.4, 0.5, 27.4, 15, plasterWhite)
    .box(0, 20.5, 0, 25.2, 4.6, 25.2, 15, admiraltyYellow)
    .box(0, 25.1, 0, 27, 0.8, 27, 15, plasterWhite)
    .box(0, 17.4, 0, 26.5, 2.6, 26.5, 15, plasterWhite);
  for (const turn of [0, 180]) {
    mesh.at(-399, -176, 37.4 + turn);
    for (let i = 0; i < 17; i++) {
      const x = (i - 8) * 1.56;
      addWallSlab(mesh, x, 17.7, 0.62, 1.5, 13.25, 13.4, admiraltyYellow, 15, 0);
      addMedallion(mesh, x + 0.78, 18.45, 13.25, 0.42, 0.5, paleStone, 0.18, 14);
    }
    addWallSlab(mesh, 0, 19.7, 28, 0.5, 13.2, 14.1, plasterWhite);
    addWallSlab(mesh, 0, 21.2, 23.4, 3, 12.6, 12.75, plasterWhite, 15, 0);
    for (let i = 0; i < 21; i++) {
      const x = (i - 10) * 1.06 + Math.sin(i * 2.7) * 0.2;
      const isCenter = i == 10;
      addRoofStatue(
        mesh,
        x,
        21.3 + (isCenter ? 0.35 : 0),
        12.82,
        (isCenter ? 1.22 : 1.1) + Math.sin(i * 2.4) * 0.07,
        paleStone,
        i == 6 || i == 14 ? 2 : i & 1 ? 1 : 3,
      );
      if (i % 4 == 2) {
        addMedallion(mesh, x + 0.5, 21.95, 12.9, 0.3, 0.5, paleStone, 0.16, 9);
      }
    }
    addWallSlab(mesh, 0, 21.2, 23.4, 0.22, 12.6, 13, plasterWhite);
    addWallSlab(mesh, 0, 24, 23.4, 0.2, 12.6, 13, plasterWhite);
    for (const side of [-1, 1]) {
      addTrophyStatue(mesh, side * 5.7, 12.7, 13.72, 1.9, side, 15, paleStone);
      for (const y of [4.4, 9]) {
        addWindow(mesh, side * 10, y + 0.4, 1.7, y > 5 ? 2.6 : 2.8, 13, {
          uv: [2, 4],
          sill: 1,
        });
      }
      addWallSlab(mesh, side * 10, 13.6, 3.2, 2.2, 13, 13.12, plasterWhite, 15, 0);
      for (const flank of [-1, 1]) {
        mesh
          .bar(side * 10 - flank * 1.25, 13.85, 13.2, side * 10 + flank * 1.15, 15.5, 13.2, 0.055, 15, paleStone)
          .bar(side * 10 - flank * 1.35, 14.5, 13.2, side * 10 + flank * 1.3, 15, 13.2, 0.045, 15, paleStone)
          .tube(
            [
              [side * 10 + flank * 0.5, 15.2, 13.16, 0.3, 0.1],
              [side * 10 + flank * 0.95, 15.1, 13.16, 0.34, 0.1],
              [side * 10 + flank * 1.4, 14.75, 13.16, 0.2, 0.07],
            ],
            15,
            paleStone,
            {
              segments: 6,
              sub: 1,
            },
          );
      }
      addMedallion(mesh, side * 10, 14.55, 13.12, 0.55, 0.72, paleStone, 0.28, 14);
      addMedallion(mesh, side * 10, 14.6, 13.36, 0.2, 0.26, paleStone, 0.12, 10);
      mesh.ball(side * 10, 15.42, 13.24, 0.24, 0.26, 0.2, 15, paleStone, 9);
      addWallSlab(mesh, side * 8.8, 8.1, 8.2, 0.45, 13, 13.2, plasterWhite);
      mesh.box(side * 7.6, 0, 14.9, 4, 2.9, 3, 2, pedestalGranite);
      for (let i = 0; i < 3; i++) {
        const angle = i * 2.1 + 0.5;
        addRoofStatue(mesh, side * 7.6 + Math.cos(angle) * 0.75, 2.9, 14.9 + Math.sin(angle) * 0.6, 2.1, paleStone, 3);
      }
      mesh
        .ball(side * 7.6, 8, 14.9, 1.35, 1.35, 1.35, 15, paleStone, 26)
        .lathe(
          side * 7.6,
          7.86,
          14.9,
          [
            [1.34, 0],
            [1.45, 0.02],
            [1.45, 0.26],
            [1.34, 0.28],
          ],
          15,
          paleStone,
          {
            segments: 30,
          },
        )
        .ball(side * 7.6, 9.42, 14.9, 0.14, 0.18, 0.14, 15, paleStone, 8);
      for (const [ringTilt, ringWidth] of [
        [0.42, 0.085],
        [-0.42, 0.06],
        [1.57, 0.05],
      ]) {
        const ringPoints = [];
        for (let i = 0; i <= 24; i++) {
          const angle = (i / 24) * 6.2832;
          const cosA = Math.cos(angle) * 1.38;
          const sinA = Math.sin(angle) * 1.38;
          ringPoints.push([side * 7.6 + cosA * Math.cos(ringTilt), 8 + cosA * Math.sin(ringTilt), 14.9 + sinA, ringWidth, ringWidth]);
        }
        mesh.tube(ringPoints, 15, paleStone, {
          segments: 5,
          sub: 1,
          open: 1,
        });
      }
      mesh.lathe(
        side * 7.6,
        6.35,
        14.9,
        [
          [0.95, 0],
          [0.6, 0.15],
          [0.5, 0.45],
        ],
        15,
        paleStone,
        {
          segments: 14,
        },
      );
    }
    for (const side of [-1, 1]) {
      mesh.box(side * 11.6, 25.9, 11.6, 2.4, 1.3, 2.4, 15, plasterWhite);
      mesh.hero(side * 11.6, 28, 11.6, 1.9, Math.PI / 2, 15, paleStone, {
        seat: 1,
        cloak: 1,
      });
    }
  }
  mesh.at(-399, -176, 37.4);
  mesh.solid(0, 14.9, 19, 3);
  mesh.solid(0, -14.9, 19, 3);
  mesh
    .box(0, 25.9, 0, 19.6, 3.2, 19.6, 15, admiraltyYellow)
    .box(0, 29.1, 0, 20.4, 0.5, 20.4, 15, plasterWhite)
    .box(0, 29.6, 0, 12.4, 10, 12.4, 15, [214, 172, 98]);
  for (let i = 0; i < 4; i++) {
    mesh.at(-399, -176, 37.4 + i * 90);
    addBalustrade(mesh, -9, 9, 29.6, 9.2, plasterWhite, 1.1, 0.5);
    for (let i = 0; i < 3; i++) {
      const x = (i - 1) * 3.6;
      addFlatPolygon(mesh, archOutline(x, 30, 2, 7, 1, 6), 6.24, [120, 96, 60]);
    }
    for (let i = 0; i < 8; i++) {
      const x = -9 + i * 2.572;
      if (i < 7) {
        mesh.col(x, 29.6, 9, 0.5, 8.6, 15, plasterWhite);
        addRoofStatue(mesh, x, 41.4, 9, 1.55, plasterWhite, i & 3);
        mesh.box(x, 40.6, 9, 0.9, 0.8, 0.9, 15, plasterWhite);
      }
    }
    for (let i = 0; i < 30; i++) {
      addWallSlab(mesh, (i - 14.5) * 0.66, 39.4, 0.3, 0.3, 9.8, 10.1, plasterWhite, 15, 4);
    }
  }
  mesh.at(-399, -176, 37.4);
  mesh
    .box(0, 38.2, 0, 19.4, 1.2, 19.4, 15, plasterWhite)
    .box(0, 39.7, 0, 20.6, 0.5, 20.6, 15, plasterWhite)
    .box(0, 40.2, 0, 19, 0.4, 19, 3, [120, 72, 58]);
  mesh
    .lathe(
      0,
      40.4,
      0,
      [
        [7.2, 0],
        [7.2, 3.2],
        [7.6, 3.4],
        [7.6, 3.8],
      ],
      15,
      admiraltyYellow,
      {
        segments: 8,
        flat: 1,
        startAngle: Math.PI / 8,
      },
    )
    .lathe(
      0,
      44.2,
      0,
      [
        [7.4, 0],
        [7, 1.6],
        [5.8, 3.2],
        [4, 4.4],
        [3, 4.8],
      ],
      11,
      spireGilt,
      {
        segments: 8,
        flat: 1,
        startAngle: Math.PI / 8,
      },
    );
  for (let i = 0; i < 4; i++) {
    mesh.at(-399, -176, 37.4 + i * 90);
    mesh.box(0, 44.6, 6, 2.9, 2.9, 1.6, 11, spireGilt);
    addMedallion(mesh, 0, 46.1, 6.82, 1.2, 1.2, [236, 234, 226], 0.03, 18);
    for (const [handX, handY] of [
      [0.1, 0.85],
      [-0.55, 0.3],
    ]) {
      mesh.bar(0, 46.1, 6.92, handX, 46.1 + handY, 6.92, 0.05, 17, [26, 28, 34]);
    }
    for (let i = 0; i < 12; i++) {
      const angle = (i * Math.PI) / 6;
      addWallSlab(mesh, Math.cos(angle) * 1, 46.04 + Math.sin(angle) * 1, 0.12, 0.12, 6.84, 6.92, [26, 28, 34], 17, 0);
    }
  }
  mesh.at(-399, -176, 37.4);
  mesh
    .lathe(
      0,
      49,
      0,
      [
        [3.4, 0],
        [3.4, 0.25],
      ],
      17,
      [40, 42, 46],
      {
        segments: 16,
      },
    )
    .lathe(
      0,
      49,
      0,
      [
        [2.7, 0],
        [2.7, 3.3],
        [3.7, 3.7],
        [3.7, 4],
        [2.6, 4.6],
      ],
      15,
      [204, 204, 198],
      {
        segments: 16,
      },
    );
  for (let i = 0; i < 8; i++) {
    mesh.at(-399, -176, 37.4 + i * 45);
    addFlatPolygon(mesh, archOutline(0, 49.3, 1.1, 2.5, 0.55, 5), 2.72, nightGlass, 18, [2, 3]);
  }
  mesh.at(-399, -176, 37.4);
  mesh
    .lathe(
      0,
      53.4,
      0,
      [
        [1.9, 0],
        [1.6, 1.6],
        [0.24, 17],
        [0.14, 18],
      ],
      11,
      lampGold,
      {
        segments: 8,
        flat: 1,
      },
    )
    .ball(0, 69.6, 0, 0.6, 0.6, 0.6, 11, lampGold)
    .ball(0, 70.6, 0, 0.3, 0.3, 0.3, 11, lampGold);
  mesh
    .plate(
      [
        [-1.2, 71.5, 0],
        [-0.8, 70.9, 0],
        [0.9, 70.9, 0],
        [1.3, 71.8, 0],
      ],
      11,
      lampGold,
    )
    .plate(
      [
        [-0.85, 71.6, 0],
        [-0.1, 71.6, 0],
        [-0.15, 73.2, 0],
        [-0.7, 73, 0],
      ],
      11,
      lampGold,
    )
    .plate(
      [
        [0, 71.6, 0],
        [0.85, 71.6, 0],
        [0.7, 72.9, 0],
        [0.05, 73.3, 0],
      ],
      11,
      lampGold,
    )
    .bar(-0.05, 70.6, 0, -0.05, 73.6, 0, 0.05, 11, lampGold)
    .solid(0, 40, 0.1, 0.1);
}

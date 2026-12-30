import { vectorLength } from '../../shared/math/vector-length.ts';
import { addFlatPolygon, addMedallion, addWallSlab } from '../../shared/geometry/relief-primitives.ts';
import { DEG_BUILDER } from '../../shared/city/district-data.ts';
import { addBalustrade, addColumn, addPediment, addWindow, archOutline } from './facade-kit/kit.ts';
import { addRoofStatue, addUrn } from './facade-kit/build-winter-palace-facades.ts';
import { buildFacade } from './facade-kit/build-facade.ts';
import type { MeshBuilder } from '../../shared/geometry/mesh-builder.ts';
import type { QuadCorners } from '../tiles/tile-geometry.ts';

const marbleWhite = [222, 220, 210];

const domeGold = [255, 190, 70];

const porchGranite = [150, 132, 122];

const cathedralWindow = [44, 50, 58];

const gildedOchre = [202, 146, 46];

const toWorldPoints = (originX: number, originY: number, degrees: number, points: number[][]) =>
  points.map(([x, y]) => [
    originX + x * Math.cos(degrees * DEG_BUILDER) - y * Math.sin(degrees * DEG_BUILDER),
    originY + x * Math.sin(degrees * DEG_BUILDER) + y * Math.cos(degrees * DEG_BUILDER),
  ]);

const addColumnTiers = (mesh: MeshBuilder, x: number, z: number, radius: number, tiers: number[][], color = marbleWhite, capitalColor = color) => {
  for (const [y, columnHeight, corniceHeight] of tiers) {
    addWallSlab(mesh, x, y - 1.2, radius * 2.9, 1.2, z - radius, z + radius * 1.4, color, 15, 3);
    addColumn(mesh, x, y, z, radius, columnHeight, color, capitalColor);
    addWallSlab(mesh, x, y + columnHeight, radius * 2.9, corniceHeight, z - radius * 1.2, z + radius * 1.5, color, 15, 5);
    addWallSlab(
      mesh,
      x,
      y + columnHeight + corniceHeight * 0.65,
      radius * 3.6,
      corniceHeight * 0.35,
      z - radius * 1.2,
      z + radius * 2,
      color,
    );
  }
};

const addLanternDrum = (mesh: MeshBuilder, x: number, y: number, z: number, radius: number, color = marbleWhite, windowCount = 8) => {
  mesh.lathe(
    x,
    y,
    z,
    [
      [radius * 1.15, 0],
      [radius * 1.15, radius * 0.2],
      [radius, radius * 0.3],
      [radius, radius * 2],
      [radius * 1.25, radius * 2.15],
      [radius * 1.2, radius * 2.35],
    ],
    15,
    color,
    {
      segments: 12,
    },
  );
  for (let i = 0; i < windowCount; i++) {
    mesh.lathe(
      x,
      y + radius * 0.55,
      z,
      [
        [radius * 1.03, 0],
        [radius * 1.03, radius * 1.15],
      ],
      18,
      cathedralWindow,
      {
        segments: 1,
        startAngle: (i * 6.2832) / windowCount - 0.18,
        arc: 0.36,
      },
    );
  }
};

/** Смольный собор: голубые стены, белые колонны, пять глав */
export function addSmolnyCathedral(mesh: MeshBuilder) {
  const facadeBlue = [122, 172, 200];
  const domeSilver = [196, 202, 204];
  const localPlan = [
    [30, 0],
    [30, 15],
    [22, 15],
    [22, 22],
    [15, 22],
    [15, 28],
    [-15, 28],
    [-15, 22],
    [-22, 22],
    [-22, 15],
    [-30, 15],
    [-30, -15],
    [-22, -15],
    [-22, -22],
    [-15, -22],
    [-15, -28],
    [15, -28],
    [15, -22],
    [22, -22],
    [22, -15],
    [30, -15],
    [30, 0],
  ];
  const worldPlan = toWorldPoints(4438.3, 1097.9, -1.7, localPlan);
  mesh.at(4438.3, 1097.9, -1.7);
  for (const [blockWidth, blockDepth] of [
    [60, 30],
    [44, 44],
    [30, 56],
  ]) {
    mesh.box(0, 0, 0, blockWidth, 33, blockDepth, 15, facadeBlue);
    mesh.box(0, 33, 0, blockWidth, 0.15, blockDepth, 3, [150, 156, 158]);
    mesh.solid(0, 0, blockWidth, blockDepth);
  }
  buildFacade(mesh, worldPlan, {
    wallHeight: 33,
    depth: 0.4,
    wallColor: facadeBlue,
    bayWidth: 4.6,
    startMargin: 5.6,
    endMargin: 5.6,
    w: marbleWhite,
    uv: [3, 6],
    plinth: [1.6, [166, 150, 140]],
    floorRows: [
      [4.6, 2.2, 7.6, 1.1, 'b'],
      [21, 2, 6, 1, 'a'],
    ],
    belt: [
      [1.6, 0.5, 0.2],
      [15.6, 1, 0.2],
      [16.6, 0.5, 0.8],
      [17.1, 0.6, 1.2],
      [29.6, 1.3, 0.2],
      [30.9, 0.6, 0.9],
      [31.5, 0.6, 1.4],
      [32.1, 1.4, 0.3],
    ],
    skip: (offset, bayIndex, bayCount: number) => bayCount == 6,
  });
  for (let i = 1; i < localPlan.length - 2; i++) {
    const from = worldPlan[i];
    const to = worldPlan[i + 1];
    const wallLength = vectorLength(to[0] - from[0], to[1] - from[1]);
    mesh.at((from[0] + to[0]) / 2, (from[1] + to[1]) / 2, Math.atan2(to[1] - from[1], to[0] - from[0]) / DEG_BUILDER);
    const columnTiers = [
      [3, 12.6, 2.1],
      [19.4, 10.2, 2.5],
    ];
    const columnOffsets = wallLength > 20 ? [14.3, 12.6, 7, 5.4] : [wallLength / 2 - 0.7];
    for (const offset of columnOffsets) {
      for (const side of [1, -1]) {
        addColumnTiers(mesh, side * offset, 1.1, 0.56, columnTiers);
      }
    }
    addBalustrade(mesh, -wallLength / 2, wallLength / 2, 33.5, 0.4, marbleWhite, 1.3, 0.7);
    for (const offset of wallLength > 20 ? [13.4, 6.4] : [wallLength / 2 - 0.7]) {
      for (const side of [1, -1]) {
        mesh.box(side * offset, 33.5, 0.6, 1.3, 1.6, 1.3, 15, marbleWhite);
      }
    }
  }
  for (let i = 0; i < 4; i++) {
    const armDepth = i & 1 ? 30 : 28;
    mesh.at(4438.3, 1097.9, -1.7 + i * 90);
    if (i == 1) {
      for (const side of [1, -1]) {
        for (const offset of [14.3, 12.6, 7, 5.4]) {
          addColumnTiers(mesh, side * offset, armDepth + 1.1, 0.56, [
            [3, 12.6, 2.1],
            [19.4, 10.2, 2.5],
          ]);
        }
      }
    }
    const faceZ = armDepth + 0.4;
    if (i != 1) {
      for (const side of [1, -1]) {
        addWindow(mesh, side * 9.8, 4.6, 2.2, 7.6, faceZ, {
          r: 1.1,
          uv: [3, 6],
          sill: 1,
        });
        addWindow(mesh, side * 9.8, 21, 2, 6, faceZ, {
          r: 1,
          uv: [3, 6],
          sill: 1,
        });
        addWallSlab(mesh, side * 9.8, 12.6, 3.2, 0.3, faceZ, faceZ + 0.4, marbleWhite);
        addWallSlab(mesh, side * 9.8, 27.3, 3, 0.22, faceZ, faceZ + 0.32, marbleWhite);
        addPediment(mesh, side * 9.8, 27.5, 3.1, 0.7, faceZ, faceZ + 0.3, marbleWhite, 1);
      }
    }
    if (i == 3) {
      mesh.box(0, 0, faceZ + 1.2, 9, 1.6, 4, 2, porchGranite);
      addFlatPolygon(mesh, archOutline(0, 1.6, 4.6, 10, 2.3, 8), faceZ + 0.5, marbleWhite);
      addFlatPolygon(mesh, archOutline(0, 1.6, 3.6, 9.3, 1.8, 8), faceZ + 0.55, [92, 62, 34]);
      addWallSlab(mesh, 0, 1.6, 0.14, 7.5, faceZ, faceZ + 0.62, gildedOchre);
      addMedallion(mesh, 0, 12.6, faceZ + 0.5, 1.4, 0.9, marbleWhite, 0.4);
    } else {
      addWindow(mesh, 0, 4.4, 3.2, 8.8, faceZ, {
        r: 1.6,
        uv: [4, 7],
        frameColor: marbleWhite,
        sill: 1,
        segments: 7,
      });
    }
    addPediment(mesh, 0, 18.1, 12.6, 3.2, faceZ, faceZ + 2.5, marbleWhite, 1);
    addFlatPolygon(mesh, archOutline(0, 18.5, 9.6, 2.2, 2.2, 7), faceZ + 2.54, facadeBlue);
    addMedallion(mesh, 0, 19.4, faceZ + 2.55, 1.3, 0.8, marbleWhite, 0.3);
    addFlatPolygon(mesh, archOutline(0, 22.9, 5.4, 5.4, 2.7, 10).slice(2), faceZ + 0.1, marbleWhite);
    {
      const outerOval = [];
      const innerOval = [];
      for (let i = 0; i < 16; i++) {
        const angle = (i / 16) * 6.2832;
        outerOval.push([Math.cos(angle) * 2.7, 25.6 + Math.sin(angle) * 2.9]);
        innerOval.push([Math.cos(angle) * 2, 25.6 + Math.sin(angle) * 2.2]);
      }
      addFlatPolygon(mesh, outerOval, faceZ + 0.14, marbleWhite);
      addFlatPolygon(mesh, innerOval, faceZ + 0.18, cathedralWindow, 18, [5, 5]);
    }
    addPediment(mesh, 0, 33.5, 15.4, 4.6, faceZ - 3, faceZ + 2.4, marbleWhite, 1);
    addFlatPolygon(mesh, archOutline(0, 34, 12, 3.4, 3.4, 7), faceZ + 2.44, facadeBlue);
    addMedallion(mesh, 0, 35.4, faceZ + 2.45, 1.8, 1.1, marbleWhite, 0.3);
    addMedallion(mesh, 0, 36, faceZ + 2.6, 0.7, 0.6, gildedOchre, 0.2);
  }
  mesh.at(4438.3, 1097.9, -1.7);
  mesh.lathe(
    0,
    33,
    0,
    [
      [13, 0],
      [13, 1.6],
      [11.6, 1.8],
      [11.6, 14.4],
      [12.6, 14.8],
      [12.9, 15.8],
      [12, 16],
      [12, 17],
    ],
    15,
    marbleWhite,
    {
      segments: 32,
    },
  );
  mesh.lathe(
    0,
    36,
    0,
    [
      [11.68, 0],
      [11.68, 10],
    ],
    15,
    facadeBlue,
    {
      segments: 32,
    },
  );
  for (let i = 0; i < 8; i++) {
    mesh.at(4438.3, 1097.9, -1.7 + 22.5 + i * 45);
    addWindow(mesh, 0, 37, 2.6, 7.4, 11.6, {
      r: 1.3,
      uv: [3, 6],
      frameColor: marbleWhite,
      frameWidth: 0.45,
      depth: 0.2,
      segments: 6,
    });
    addPediment(mesh, 0, 45, 4.4, 1.3, 11.2, 12.6, marbleWhite, 1);
    for (const side of [1, -1]) {
      addColumn(mesh, side * 3, 36, 11.6, 0.5, 11, marbleWhite, marbleWhite);
    }
    addWindow(mesh, 0, 51.4, 2.2, 5, 11.4, {
      r: 1.1,
      uv: [3, 5],
      frameColor: marbleWhite,
      frameWidth: 0.4,
      depth: 0.5,
      segments: 6,
    });
    addPediment(mesh, 0, 56.8, 3.6, 1.4, 9.8, 12.3, marbleWhite, 1);
    const ribReach = (angle: number) => Math.cos(angle) * 12.05;
    for (let i2 = 0; i2 < 5; i2++) {
      const angle = i2 * 0.24;
      const nextAngle = angle + 0.24;
      mesh.at(4438.3, 1097.9, -1.7 + i * 45);
      mesh.bar(0, 50 + Math.sin(angle) * 20, ribReach(angle), 0, 50 + Math.sin(nextAngle) * 20, ribReach(nextAngle), 0.2, 15, marbleWhite);
    }
  }
  mesh.at(4438.3, 1097.9, -1.7);
  {
    const domeProfile = [];
    for (let i = 0; i <= 10; i++) {
      const angle = (i / 10) * 1.24;
      domeProfile.push([Math.cos(angle) * 12, Math.sin(angle) * 20]);
    }
    mesh.lathe(0, 50, 0, domeProfile, 15, domeSilver, {
      segments: 32,
    });
  }
  addLanternDrum(mesh, 0, 68.6, 0, 3);
  for (let i = 0; i < 8; i++) {
    mesh.col(Math.cos(i * 0.7854) * 3.3, 69.4, Math.sin(i * 0.7854) * 3.3, 0.28, 5.6, 15, marbleWhite);
  }
  mesh
    .lathe(
      0,
      75.6,
      0,
      [
        [3.4, 0],
        [3, 0.6],
        [2.4, 1],
      ],
      15,
      marbleWhite,
      {
        segments: 16,
      },
    )
    .onion(0, 76.4, 0, 3.3, 9.6, 15, domeSilver, {
      segments: 20,
      withoutCross: 1,
    })
    .lathe(
      0,
      82.6,
      0,
      [
        [0.6, 0],
        [0.75, 0.4],
        [0.5, 2.4],
      ],
      11,
      domeGold,
      {
        segments: 10,
      },
    )
    .ball(0, 86, 0, 1.15, 1.15, 1.15, 11, domeGold, 12)
    .cross(0, 87, 0, 2.8);
  for (let i = 0; i < 8; i++) {
    mesh.ball(Math.cos(i * 0.7854) * 3.35, 79, Math.sin(i * 0.7854) * 3.35, 0.3, 0.9, 0.3, 11, domeGold, 6);
  }
  for (const sideX of [1, -1]) {
    for (const sideZ of [1, -1]) {
      const [towerSpot] = toWorldPoints(4438.3, 1097.9, -1.7, [[sideX * 14, sideZ * 14]]);
      mesh.at(towerSpot[0], towerSpot[1], -1.7);
      mesh.box(0, 33, 0, 9.6, 15.4, 9.6, 15, marbleWhite).box(0, 48.6, 0, 8.2, 13, 8.2, 15, marbleWhite);
      for (let i = 0; i < 4; i++) {
        mesh.at(towerSpot[0], towerSpot[1], -1.7 + i * 90);
        for (const [baseY, columnHeight, faceDistance, halfSpan] of [
          [34.6, 11.4, 4.8, 3.7],
          [50, 9.4, 4.1, 3.2],
        ]) {
          addWindow(mesh, 0, baseY + 1.4, 2.2, columnHeight - 3.6, faceDistance, {
            r: 1.1,
            uv: [3, 5],
            frameColor: marbleWhite,
            frameWidth: 0.4,
            depth: 0.12,
            segments: 6,
          });
          for (const side of [1, -1]) {
            addColumn(mesh, side * halfSpan, baseY, faceDistance + 0.5, 0.46, columnHeight, marbleWhite, marbleWhite);
            addColumn(mesh, side * (halfSpan - 1.5), baseY, faceDistance + 0.4, 0.4, columnHeight, marbleWhite, marbleWhite);
            addFlatPolygon(
              mesh,
              [
                [side * (halfSpan - 0.72) - 0.3, baseY + 1],
                [side * (halfSpan - 0.72) + 0.3, baseY + 1],
                [side * (halfSpan - 0.72) + 0.3, baseY + columnHeight - 1],
                [side * (halfSpan - 0.72) - 0.3, baseY + columnHeight - 1],
              ],
              faceDistance + 0.06,
              facadeBlue,
            );
          }
          addWallSlab(mesh, 0, baseY + columnHeight, faceDistance * 2 + 1.2, 1, faceDistance - 0.5, faceDistance + 1, marbleWhite);
          addWallSlab(mesh, 0, baseY + columnHeight + 1, faceDistance * 2 + 2.2, 0.55, faceDistance - 0.5, faceDistance + 1.5, marbleWhite);
          addPediment(mesh, 0, baseY + columnHeight + 1.5, 4.6, 1.5, faceDistance - 0.6, faceDistance + 1.4, marbleWhite, 1);
        }
      }
      mesh.at(towerSpot[0], towerSpot[1], -1.7);
      mesh
        .lathe(
          0,
          61.9,
          0,
          [
            [5, 0],
            [3.6, 1.2],
            [2.2, 2.6],
            [1.5, 4.2],
            [1.7, 4.8],
          ],
          15,
          domeSilver,
          {
            segments: 16,
          },
        )
        .onion(0, 66.3, 0, 2.9, 8.6, 15, domeSilver, {
          segments: 18,
          withoutCross: 1,
        })
        .ball(0, 75.6, 0, 0.95, 0.95, 0.95, 11, domeGold, 10)
        .cross(0, 76.4, 0, 2.2);
      for (let i = 0; i < 8; i++) {
        mesh.ball(Math.cos(i * 0.7854) * 2.95, 68.6, Math.sin(i * 0.7854) * 2.95, 0.24, 0.75, 0.24, 11, domeGold, 6);
      }
    }
  }
  return mesh.at(4438.3, 1097.9, -1.7);
}

/** Троицкий собор: белый крест с синими звёздными куполами */
export function addTrinityCathedral(mesh: MeshBuilder) {
  const stuccoWhite = [226, 223, 212];
  const domeBlue = [52, 140, 178];
  const roofPale = [176, 196, 206];
  const shadedStone = [206, 203, 192];
  mesh.at(-554.9, -2516.1, 45.7);
  const addStarDome = (target: MeshBuilder, x: number, y: number, z: number, radius: number) => {
    const profile = [];
    for (let i = 0; i <= 10; i++) {
      const angle = (i / 10) * 1.42;
      profile.push([Math.cos(angle) * radius, Math.sin(angle) * radius * 1.02]);
    }
    target.lathe(x, y, z, profile, 20, domeBlue, {
      segments: 32,
      uv: 'turn',
      uRepeats: Math.round(radius * 0.95),
      vRepeats: radius > 9 ? 3 : 2,
    });
  };
  mesh
    .box(0, 0, 0, 70, 1.4, 24.4, 2, porchGranite)
    .box(0, 0, 0, 24.4, 1.4, 70, 2, porchGranite)
    .box(0, 1.4, 0, 68, 20.6, 23, 15, stuccoWhite)
    .box(0, 1.4, 0, 23, 20.6, 68, 15, stuccoWhite)
    .box(0, 22, 0, 34, 4, 34, 15, stuccoWhite)
    .solid(0, 0, 80, 23)
    .solid(0, 0, 23, 80);
  for (let i = 0; i < 4; i++) {
    mesh.at(-554.9, -2516.1, 45.7 + i * 90);
    for (const side of [1, -1]) {
      mesh.at(-554.9, -2516.1, 45.7 + i * 90 + (side > 0 ? 0 : 180));
      const wingSide = side;
      addWallSlab(mesh, wingSide * 22.8, 17.6, 22.4, 1.9, 11.5, 11.62, shadedStone);
      for (let i = 0; i < 13; i++) {
        addMedallion(mesh, wingSide * (12.6 + i * 1.7), 18.5, 11.62, 0.6, 0.72, stuccoWhite, 0.24, 7);
      }
      addWallSlab(mesh, wingSide * 22.8, 19.5, 22.4, 2.5, 11.5, 11.8, stuccoWhite, 15, 3);
      addWallSlab(mesh, wingSide * 22.8, 21.4, 22.6, 0.7, 11.5, 12.7, stuccoWhite);
      addWallSlab(mesh, wingSide * 22.8, 22.1, 22.6, 0.5, 11.5, 13.1, stuccoWhite);
      for (let i = 0; i < 22; i++) {
        addWallSlab(mesh, wingSide * (12.2 + i * 1.02), 21, 0.45, 0.45, 11.8, 12.4, stuccoWhite, 15, 5);
      }
      addWindow(mesh, wingSide * 20, 4.6, 2.7, 8.6, 11.5, {
        r: 1.35,
        uv: [3, 7],
        frameColor: stuccoWhite,
        frameWidth: 0.5,
        depth: 0.2,
        sill: 1,
        segments: 6,
      });
      addFlatPolygon(mesh, archOutline(wingSide * 28.4, 5, 2, 6.6, 1, 6), 11.56, shadedStone);
      for (const columnX of [31.6, 33.4]) {
        addWallSlab(mesh, wingSide * columnX, 1.4, 1.4, 16.2, 11.5, 11.9, stuccoWhite);
      }
    }
    mesh.at(-554.9, -2516.1, 45.7 + i * 90);
    mesh.box(0, 0, 37.6, 25, 1.4, 8, 2, porchGranite);
    for (let i = 0; i < 4; i++) {
      mesh.box(0, 0, 42 + i * 0.5, 24, 1.4 - (i + 1) * 0.28, 1, 2, porchGranite);
    }
    for (let i = 0; i < 6; i++) {
      const columnX = -10.4 + i * 4.16;
      mesh
        .lathe(
          columnX,
          1.4,
          39.6,
          [
            [1.15, 0],
            [1.15, 0.4],
            [0.95, 0.6],
            [0.93, 5],
            [0.8, 14],
          ],
          15,
          stuccoWhite,
          {
            segments: 14,
          },
        )
        .lathe(
          columnX,
          15.4,
          39.6,
          [
            [0.8, 0],
            [0.95, 0.8],
            [1.35, 2],
          ],
          15,
          stuccoWhite,
          {
            segments: 10,
          },
        );
      mesh.box(columnX, 17.2, 39.6, 2.5, 0.5, 2.5, 15, stuccoWhite);
    }
    for (const side of [1, -1]) {
      addColumn(mesh, side * 10.4, 1.4, 34.2, 0.85, 16.2, stuccoWhite, stuccoWhite);
    }
    addWallSlab(mesh, 0, 17.7, 23.4, 3.4, 34, 41, stuccoWhite);
    addWallSlab(mesh, 0, 21.1, 25, 1.1, 33, 42.2, stuccoWhite);
    addPediment(mesh, 0, 22.2, 25.4, 4.6, 12, 42.2, stuccoWhite);
    {
      const roofVertex = (x: number, y: number, z: number, slope: number) => mesh.addVertex(x, y, z, slope, 0.94, 0, 3, roofPale, z, x);
      for (const side of [1, -1]) {
        const corners: QuadCorners = [
          roofVertex(side * 13, 22.26, 42.4, side * 0.34),
          roofVertex(side * 13, 22.26, 11, side * 0.34),
          roofVertex(0, 26.95, 11, side * 0.34),
          roofVertex(0, 26.95, 42.4, side * 0.34),
        ];
        if (side > 0) {
          mesh.addQuad(...corners);
        } else {
          mesh.addQuad(corners[1], corners[0], corners[3], corners[2]);
        }
      }
    }
    addFlatPolygon(
      mesh,
      [
        [-10.8, 22.8],
        [10.8, 22.8],
        [0, 26.4],
      ],
      42.24,
      shadedStone,
    );
    for (let i = 0; i < 23; i++) {
      addWallSlab(mesh, (i - 11) * 1.05, 20.7, 0.45, 0.45, 41, 41.7, stuccoWhite, 15, 5);
    }
    addFlatPolygon(mesh, archOutline(0, 1.4, 3.4, 9, 1.7, 7), 34.06, [78, 58, 44]);
    for (const side of [1, -1]) {
      addFlatPolygon(mesh, archOutline(side * 6.2, 3, 2, 6, 1, 6), 34.06, shadedStone);
      addRoofStatue(mesh, side * 6.2, 3, 34.5, 2.2, [120, 118, 108], 1);
    }
    {
      mesh.box(0, 22, 25, 15, 3.4, 15, 15, stuccoWhite);
      mesh.lathe(
        0,
        25.4,
        25,
        [
          [6.5, 0],
          [6.5, 0.8],
          [6.1, 1],
          [6.1, 8.2],
          [6.9, 8.9],
          [6.7, 9.8],
          [6.4, 10],
        ],
        15,
        stuccoWhite,
        {
          segments: 28,
        },
      );
      for (let i = 0; i < 8; i++) {
        mesh
          .lathe(
            0,
            27.2,
            25,
            [
              [6.18, 0],
              [6.18, 5],
            ],
            18,
            cathedralWindow,
            {
              segments: 2,
              startAngle: (i * Math.PI) / 4 + 0.23,
              arc: 0.32,
            },
          )
          .lathe(
            0,
            32.2,
            25,
            [
              [6.18, 0],
              [6.05, 1],
            ],
            18,
            cathedralWindow,
            {
              segments: 2,
              startAngle: (i * Math.PI) / 4 + 0.29,
              arc: 0.2,
            },
          );
      }
      for (let i = 0; i < 16; i++) {
        mesh.lathe(
          0,
          26.6,
          25,
          [
            [6.4, 0],
            [6.4, 6.6],
          ],
          15,
          stuccoWhite,
          {
            segments: 1,
            startAngle: (i * Math.PI) / 8 - 0.045,
            arc: 0.09,
          },
        );
      }
      addStarDome(mesh, 0, 35.4, 25, 6.3);
      addLanternDrum(mesh, 0, 41.4, 25, 0.95, stuccoWhite, 6);
      mesh
        .dome(0, 43.6, 25, 1.15, 1.5, 11, domeGold, {
          segments: 14,
        })
        .lathe(
          0,
          45,
          25,
          [
            [0.35, 0],
            [0.12, 1],
          ],
          11,
          domeGold,
          {
            segments: 8,
          },
        )
        .cross(0, 46, 25, 1.7);
      for (const side of [1, -1]) {
        addUrn(mesh, side * 6.8, 25.4, 25 + 6.8, 1.2, [70, 72, 72]);
        addUrn(mesh, side * 2.4, 25.4, 32, 1.2, [70, 72, 72]);
      }
    }
  }
  mesh.at(-554.9, -2516.1, 45.7);
  mesh.lathe(
    0,
    26,
    0,
    [
      [14, 0],
      [14, 2.6],
      [11.4, 2.8],
      [11.4, 19],
      [13.4, 19.6],
      [13.8, 20.6],
      [12.9, 20.9],
      [12.9, 23.4],
      [13.5, 23.8],
      [13.2, 24.2],
    ],
    15,
    stuccoWhite,
    {
      segments: 40,
    },
  );
  for (let i = 0; i < 24; i++) {
    const angle = (i / 24) * Math.PI * 2;
    mesh.lathe(
      Math.cos(angle) * 12.6,
      28.7,
      Math.sin(angle) * 12.6,
      [
        [0.75, 0],
        [0.66, 0.6],
        [0.56, 13.2],
        [0.7, 14.2],
        [0.95, 15.9],
      ],
      15,
      stuccoWhite,
      {
        segments: 9,
      },
    );
    if (i % 2) {
      mesh.lathe(
        0,
        31.4,
        0,
        [
          [11.52, 0],
          [11.52, 9],
        ],
        18,
        cathedralWindow,
        {
          segments: 2,
          startAngle: angle + 0.05,
          arc: 0.16,
        },
      );
    }
  }
  addStarDome(mesh, 0, 50, 0, 12.9);
  addLanternDrum(mesh, 0, 62.5, 0, 2.1);
  mesh
    .dome(0, 67.2, 0, 2.5, 2.9, 11, domeGold, {
      segments: 18,
    })
    .lathe(
      0,
      70,
      0,
      [
        [0.8, 0],
        [0.3, 1.6],
      ],
      11,
      domeGold,
      {
        segments: 10,
      },
    )
    .cross(0, 71.6, 0, 3.6);
  return mesh;
}

/** Никольский морской собор: голубые стены, колонны, пять золотых глав */
export function addNavalCathedral(mesh: MeshBuilder) {
  const facadeBlue = [136, 180, 204];
  const roofGreen = [104, 138, 124];
  const ironBlack = [36, 38, 40];
  mesh.at(-875.5, -1843.2, 113.6);
  for (const [blockWidth, blockDepth, blockHeight] of [
    [48, 26, 19],
    [26, 48, 19],
    [38, 38, 18.2],
  ]) {
    mesh
      .box(0, 0, 0, blockWidth, blockHeight, blockDepth, 15, facadeBlue)
      .box(0, 0, 0, blockWidth + 0.6, 1, blockDepth + 0.6, 2, [164, 170, 172])
      .box(0, blockHeight, 0, blockWidth + 1.2, 0.35, blockDepth + 1.2, 3, roofGreen)
      .solid(0, 0, blockWidth, blockDepth);
  }
  const addColumn2 = (x: number, faceZ: number) => {
    addWallSlab(mesh, x, 0, 1.5, 4, faceZ - 0.6, faceZ + 0.95, marbleWhite);
    addFlatPolygon(
      mesh,
      [
        [x - 0.45, 1.4],
        [x + 0.45, 1.4],
        [x + 0.45, 3.1],
        [x - 0.45, 3.1],
      ],
      faceZ + 0.98,
      facadeBlue,
    );
    addColumn(mesh, x, 4, faceZ + 0.2, 0.5, 10.6, marbleWhite, marbleWhite, 8);
    addWallSlab(mesh, x, 14.6, 1.4, 2.1, faceZ - 0.6, faceZ + 0.95, marbleWhite, 15, 5);
  };
  const addEntablature = (width: number, faceZ: number, x = 0) => {
    addWallSlab(mesh, x, 14.6, width, 0.4, faceZ, faceZ + 0.2, marbleWhite);
    addWallSlab(mesh, x, 16.7, width + 0.6, 0.4, faceZ, faceZ + 0.7, marbleWhite);
    addWallSlab(mesh, x, 17.1, width + 1.4, 0.45, faceZ, faceZ + 1.25, marbleWhite);
    addWallSlab(mesh, x, 17.55, width, 1.3, faceZ, faceZ + 0.15, marbleWhite);
    addWallSlab(mesh, x, 18.7, width + 1.2, 0.4, faceZ, faceZ + 0.7, marbleWhite);
  };
  for (let i = 0; i < 4; i++) {
    mesh.at(-875.5, -1843.2, 113.6 + i * 90);
    const frontZ = 24;
    addEntablature(26, frontZ);
    for (const side of [1, -1]) {
      for (const offset of [12.2, 10.7, 5.7, 4.4, 3.1]) {
        addColumn2(side * offset, frontZ);
      }
    }
    for (const x of [-8.2, 0, 8.2]) {
      if (x || i % 2) {
        addWindow(mesh, x, 2.4, 1.9, 3.3, frontZ, {
          r: 0.4,
          uv: [3, 5],
          frameColor: marbleWhite,
          frameWidth: 0.4,
          depth: 0.16,
          sill: 1,
        });
      } else {
        addFlatPolygon(mesh, archOutline(0, 0, 3.4, 6.6, 1.4, 6), frontZ + 0.1, marbleWhite);
        addFlatPolygon(mesh, archOutline(0, 0.2, 2.4, 3.6), frontZ + 0.16, [150, 96, 42]);
        addFlatPolygon(mesh, archOutline(0, 4.1, 2.2, 1.9, 1, 5), frontZ + 0.16, cathedralWindow, 18, [3, 2]);
      }
      addWindow(mesh, x, 7.4, 1.9, 4.9, frontZ, {
        r: 0.9,
        uv: [4, 6],
        frameColor: marbleWhite,
        frameWidth: 0.42,
        depth: 0.18,
        segments: 6,
      });
      addMedallion(mesh, x, 12.9, frontZ + 0.2, 1.35, 0.6, marbleWhite, 0.35, 8);
      mesh.box(x, 6.9, frontZ + 0.75, 3.4, 0.2, 1.6, 17, ironBlack);
      for (let i = 0; i < 9; i++) {
        mesh.box(x - 1.6 + i * 0.4, 7.1, frontZ + 1.5, 0.05, 0.95, 0.05, 17, ironBlack);
      }
      mesh.box(x, 8.05, frontZ + 1.5, 3.4, 0.09, 0.09, 17, ironBlack);
      for (const side of [1, -1]) {
        mesh.box(x + side * 1.65, 7.1, frontZ + 0.75, 0.05, 0.95, 1.5, 17, ironBlack);
        mesh.bar(x + side * 1.4, 5.9, frontZ, x + side * 1.4, 6.9, frontZ + 1.4, 0.08, 17, ironBlack);
      }
      addMedallion(mesh, x, 15.7, frontZ + 0.1, 1.05, 1, marbleWhite, 0.16, 12);
      addMedallion(mesh, x, 15.7, frontZ + 0.27, 0.68, 0.68, cathedralWindow, 0.03, 12);
    }
    addPediment(mesh, 0, 19.1, 11.6, 3.4, frontZ - 3.5, frontZ + 1.7, marbleWhite, 1);
    addFlatPolygon(mesh, archOutline(0, 19.4, 9.2, 2.5, 2.5, 8), frontZ + 1.74, facadeBlue);
    addMedallion(mesh, 0, 20.2, frontZ + 1.75, 1.5, 1, marbleWhite, 0.4, 9);
    if (i % 2 == 0) {
      for (let i = 0; i < 13; i++) {
        const angle = ((i + 0.5) / 13) * Math.PI;
        const rayLength = 2.9 + (i & 1) * 0.9;
        mesh.bar(
          Math.cos(angle) * 1.6,
          20 + Math.sin(angle) * 1.2,
          frontZ + 1.95,
          Math.cos(angle) * rayLength,
          20 + Math.sin(angle) * rayLength * 0.95,
          frontZ + 1.95,
          0.09,
          11,
          domeGold,
        );
      }
    } else {
      for (const side of [1, -1]) {
        addMedallion(mesh, side * 2.6, 20, frontZ + 1.75, 0.7, 0.5, marbleWhite, 0.25, 8);
      }
    }
    for (const side of [1, -1]) {
      mesh.at(-875.5, -1843.2, 113.6 + i * 90);
      addEntablature(5, 13, side * 21.5);
      for (const offset of [23.2, 21.9]) {
        addColumn2(side * offset, 13);
      }
      addWindow(mesh, side * 20.3, 2.4, 1.5, 3.2, 13, {
        r: 0.35,
        uv: [2, 5],
        sill: 1,
      });
      addWindow(mesh, side * 20.3, 7.6, 1.5, 4.3, 13, {
        r: 0.7,
        uv: [3, 6],
        sill: 1,
      });
      addMedallion(mesh, side * 20.3, 12.6, 13.1, 1, 0.5, marbleWhite, 0.3, 8);
      addEntablature(6, 19, side * 16);
      addColumn2(side * 18.2, 19);
      addColumn2(side * 16.9, 19);
      addWindow(mesh, side * 14.8, 2.4, 1.4, 3.2, 19, {
        r: 0.35,
        uv: [2, 5],
        sill: 1,
      });
      addWindow(mesh, side * 14.8, 7.6, 1.4, 4.3, 19, {
        r: 0.7,
        uv: [3, 6],
        sill: 1,
      });
    }
  }
  const facetShare = Math.cos(Math.PI / 8);
  for (const [drumX, drumZ, radius, drumHeight] of [
    [0, 0, 6.2, 11.5],
    [13.2, 13.2, 4.5, 12.5],
    [-13.2, 13.2, 4.5, 12.5],
    [13.2, -13.2, 4.5, 12.5],
    [-13.2, -13.2, 4.5, 12.5],
  ]) {
    mesh.at(-875.5, -1843.2, 113.6);
    const drumSpot = toWorldPoints(-875.5, -1843.2, 113.6, [[drumX, -drumZ]])[0];
    const faceDistance = radius * facetShare;
    const octagon = {
      segments: 8,
      flat: 1,
      startAngle: Math.PI / 8,
    };
    mesh.at(drumSpot[0], drumSpot[1], 113.6);
    if (drumX) {
      mesh.box(0, 17, 0, 10.6, 3.2, 10.6, 15, facadeBlue).box(0, 20.2, 0, 11.4, 0.5, 11.4, 15, marbleWhite);
    }
    const baseY = drumX ? 20.7 : 19;
    mesh
      .lathe(
        0,
        baseY,
        0,
        [
          [radius * 1.12, 0],
          [radius * 1.12, 1],
          [radius, 1.1],
          [radius, drumHeight],
        ],
        15,
        facadeBlue,
        octagon,
      )
      .lathe(
        0,
        baseY + drumHeight - 0.2,
        0,
        [
          [radius, 0],
          [radius * 1.08, 0.1],
          [radius * 1.1, 0.8],
          [radius * 1.26, 1],
          [radius * 1.26, 1.5],
          [radius * 1.05, 1.9],
        ],
        15,
        marbleWhite,
        octagon,
      );
    for (let i = 0; i < 8; i++) {
      mesh.at(drumSpot[0], drumSpot[1], 113.6 + i * 45);
      addWindow(mesh, 0, baseY + 2.6, radius * 0.36, drumHeight - 5, faceDistance, {
        r: radius * 0.18,
        uv: [4, 7],
        frameColor: marbleWhite,
        frameWidth: 0.34,
        depth: 0.2,
        segments: 6,
      });
      addMedallion(mesh, 0, baseY + drumHeight - 1.6, faceDistance + 0.2, radius * 0.24, 0.5, marbleWhite, 0.3, 7);
      mesh.at(drumSpot[0], drumSpot[1], 113.6 + i * 45 + 22.5);
      addColumn(mesh, -0.42, baseY + 1.2, radius - 0.15, 0.3, drumHeight - 1.6, marbleWhite, marbleWhite, 5);
      addColumn(mesh, 0.42, baseY + 1.2, radius - 0.15, 0.3, drumHeight - 1.6, marbleWhite, marbleWhite, 5);
    }
    mesh.at(drumSpot[0], drumSpot[1], 113.6);
    const domeY = baseY + drumHeight + 1.6;
    const domeRadius = radius * 1.06;
    mesh
      .lathe(
        0,
        domeY,
        0,
        [
          [domeRadius, 0],
          [domeRadius * 0.97, radius * 0.25],
          [domeRadius * 0.84, radius * 0.52],
          [domeRadius * 0.6, radius * 0.78],
          [radius * 0.36, radius * 0.92],
        ],
        11,
        domeGold,
        {
          segments: 16,
        },
      )
      .lathe(
        0,
        domeY + radius * 0.88,
        0,
        [
          [radius * 0.34, 0],
          [radius * 0.3, 0.2],
          [radius * 0.3, radius * 0.62],
          [radius * 0.42, radius * 0.72],
          [radius * 0.38, radius * 0.8],
        ],
        15,
        facadeBlue,
        {
          segments: 8,
          flat: 1,
        },
      );
    for (let i = 0; i < 8; i++) {
      mesh.lathe(
        0,
        domeY + radius * 1.02,
        0,
        [
          [radius * 0.31, 0],
          [radius * 0.31, radius * 0.4],
        ],
        18,
        cathedralWindow,
        {
          segments: 1,
          startAngle: i * 0.7854 - 0.22,
          arc: 0.44,
        },
      );
    }
    mesh.onion(0, domeY + radius * 1.66, 0, radius * 0.46, radius * 1.05, 11, domeGold, {
      segments: 18,
    });
  }
  return mesh.at(-875.5, -1843.2, 113.6);
}

import { archOutline } from '../facade-kit/kit.js';
import { buildFacade } from '../facade-kit/build-facade.js';
import { addFlatPolygon, addMedallion, addWallSlab } from '../../../shared/geometry/relief-primitives.js';
import {
  addChurchWindow,
  addWindowedDrum,
  churchGold,
  darkGlass,
  gildingColor,
  greenRoof,
  plinthGranite,
  whiteStone,
  windowGlass,
} from './kit.js';
import { MeshBuilder } from '../../../shared/geometry/mesh-builder.js';
import { orthodoxChurches } from './orthodox-churches.js';
import { addChurch } from './add-church.js';
import { addDumaTower } from './add-duma-tower.js';
import { addRedCathedral } from './add-red-cathedral.js';
import { addTolstoySquareHouse } from './add-tolstoy-square-house.js';
import { addBuddhistDatsan } from './add-buddhist-datsan.js';
import { addChesmeChurch } from './add-chesme-church.js';
import { addMosqueMinarets } from './add-mosque-minarets.js';
import { addNewHollandArch } from './add-new-holland-arch.js';
import { addElaginPalace } from '../elagin-palace.js';
import { addNakhimovSchool } from '../nakhimov-school.js';
import { addIoannovskyConvent } from '../ioannovsky-convent.js';
import { addKonstantinovskyPalace } from '../konstantinovsky-palace.js';
import { addPetrogradMonument } from '../petrograd-monument.js';
import { addLakhtaPodiums } from '../lakhta-center.js';
import { addIslandLandmarks } from '../petrogradsky-islands.js';
import { addTallMasts } from '../tall-masts.js';
import { vectorLength } from '../../../shared/math/vector-length.js';

/** Летний дворец Петра: стены, окна и вальмовая крыша */
function addSummerPalace(mesh) {
  const yellowColor = [226, 196, 128];
  const creamColor = [232, 226, 208];
  const terracotta = [176, 96, 78];
  const corners = [
    [1117, 916.4],
    [1120.8, 900.8],
    [1145.8, 906.8],
    [1142, 922.6],
  ];
  const wallStyle = {
    wallHeight: 8.3,
    depth: 0.25,
    wallColor: yellowColor,
    w: creamColor,
    back: 6,
    uv: [3, 4],
    windowFrameWidth: 0.3,
    plinth: [0.6, [164, 150, 142]],
    floorRows: [
      [1.3, 1.35, 2],
      [5.2, 1.35, 2.1],
    ],
    belt: [
      [7.6, 0.25, 0.2],
      [7.9, 0.4, 0.55],
    ],
    bayWidth: 2.9,
  };
  for (let i = 0; i < 4; i++) {
    const wall = buildFacade(mesh, [corners[i], corners[(i + 1) % 4]], wallStyle);
    const bays = Math.round((wall.totalLength - 1) / 2.9);
    for (let i = 0; i < bays; i++) {
      wall.go(0.5 + ((i + 0.5) * (wall.totalLength - 1)) / bays);
      addWallSlab(mesh, 0, 3.95, 1.8, 0.75, 0.25, 0.38, terracotta, 15, 3);
      addMedallion(mesh, 0, 4.3, 0.38, 0.5, 0.22, creamColor, 0.06, 8);
    }
    for (const quoinX of [0.42, wall.totalLength - 0.42]) {
      wall.go(quoinX);
      for (let i = 0; i < 7; i++) {
        addWallSlab(mesh, 0, 0.6 + i, i % 2 ? 0.55 : 0.85, 0.9, 0.25, 0.36, i % 2 ? yellowColor : terracotta, 15, 3);
      }
    }
  }
  const center = [1131.4, 911.6];
  mesh.at(center[0], center[1], 13.5);
  const roofGrey = [96, 102, 108];
  const halfWidth = 13.5;
  const halfDepth = 8.7;
  const eaveY = 8.3;
  const ridgeY = 13.6;
  const ridgeHalf = 6;
  const roofVertex = (x, y, z, normal) => mesh.addVertex(x, y, z, ...normal, 3, roofGrey, x + z, y);
  const addRoofSlope = (corners, normal) => mesh.addQuad(...corners.map((point) => roofVertex(...point, normal)));
  addRoofSlope(
    [
      [-halfWidth, eaveY, halfDepth],
      [halfWidth, eaveY, halfDepth],
      [ridgeHalf, ridgeY, 0],
      [-ridgeHalf, ridgeY, 0],
    ],
    [0, 0.85, 0.5],
  );
  addRoofSlope(
    [
      [halfWidth, eaveY, -halfDepth],
      [-halfWidth, eaveY, -halfDepth],
      [-ridgeHalf, ridgeY, 0],
      [ridgeHalf, ridgeY, 0],
    ],
    [0, 0.85, -0.5],
  );
  addRoofSlope(
    [
      [halfWidth, eaveY, halfDepth],
      [halfWidth, eaveY, -halfDepth],
      [ridgeHalf, ridgeY, 0],
      [ridgeHalf, ridgeY, 0],
    ],
    [0.55, 0.8, 0],
  );
  addRoofSlope(
    [
      [-halfWidth, eaveY, -halfDepth],
      [-halfWidth, eaveY, halfDepth],
      [-ridgeHalf, ridgeY, 0],
      [-ridgeHalf, ridgeY, 0],
    ],
    [-0.55, 0.8, 0],
  );
  mesh.box(0, 8.1, 0, 2 * halfWidth, 0.2, 2 * halfDepth, 15, creamColor);
  for (const side of [1, -1]) {
    mesh.box(side * 3.4, 12.4, 0, 2.2, 2.4, 1, 15, creamColor).box(side * 3.4, 14.8, 0, 2.5, 0.25, 1.3, 15, creamColor);
  }
  mesh
    .box(0, 9.6, halfDepth - 2.6, 1.5, 1.5, 1.6, 15, creamColor)
    .box(0, 9.9, halfDepth - 1.78, 0.8, 0.9, 0.06, 18, darkGlass)
    .bar(0, 13.6, 0, 0, 17, 0, 0.06, 17, roofGrey)
    .box(0.5, 16, 0, 1, 0.5, 0.05, 11, gildingColor)
    .solid(0, 0, 25.6, 16);
  return mesh;
}

/** майоликовый портал мечети со стрельчатой аркой */
function addMosquePortal(mesh) {
  const turquoise = [72, 160, 176];
  const lightTurquoise = [118, 196, 200];
  const deepBlue = [34, 74, 86];
  const creamColor = [214, 214, 200];
  mesh.at(448.4, 1816.7, 195.7);
  const pointedArch = (x, y, width, height, archRise) => {
    const outline = [
      [x - width / 2, y],
      [x + width / 2, y],
      [x + width / 2, y + height - archRise],
    ];
    for (let i = 1; i <= 6; i++) {
      const t = i / 6;
      outline.push([x + (width / 2) * (1 - t ** 1.7), y + height - archRise + archRise * Math.sin(t * 1.5708)]);
    }
    for (let i = 5; i >= 0; i--) {
      const t = i / 6;
      outline.push([x - (width / 2) * (1 - t ** 1.7), y + height - archRise + archRise * Math.sin(t * 1.5708)]);
    }
    return outline;
  };
  addFlatPolygon(mesh, archOutline(0, 0, 11.8, 21.4), 4.2, turquoise);
  addFlatPolygon(mesh, pointedArch(0, 0, 9, 15.6, 6.6), 4.24, creamColor);
  addFlatPolygon(mesh, pointedArch(0, 0, 8.2, 15, 6.3), 4.28, deepBlue);
  for (let row = 0; row < 5; row++) {
    const rowY = 8.6 + row * 1.15;
    const rowWidth = 7.4 * (1 - (row / 5.6) ** 1.8);
    const count = Math.max(1, Math.round(rowWidth / 1.25));
    for (let i = 0; i < count; i++) {
      addMedallion(mesh, ((i - (count - 1) / 2) * rowWidth) / count, rowY, 4.3, 0.56, 0.62, row % 2 ? turquoise : lightTurquoise, 0.35, 6);
    }
  }
  addFlatPolygon(mesh, archOutline(0, 0, 3.4, 5.6), 4.34, turquoise);
  addFlatPolygon(mesh, archOutline(0, 0, 2.6, 5), 4.38, [74, 50, 36]);
  for (const side of [1, -1]) {
    addFlatPolygon(mesh, archOutline(side * 2.9, 1, 1.3, 5, 0.65), 4.34, lightTurquoise);
    addFlatPolygon(mesh, archOutline(side * 2.9, 1.3, 0.8, 4.3, 0.4), 4.38, turquoise);
  }
  for (const side of [1, -1]) {
    addWallSlab(mesh, side * 4.75, 0, 0.14, 18.2, 4.2, 4.32, creamColor);
    addWallSlab(mesh, side * 5.85, 0, 0.18, 21.4, 4.2, 4.34, creamColor);
    for (let i = 0; i < 11; i++) {
      addMedallion(mesh, side * 5.3, 1.2 + i * 1.72, 4.22, 0.36, 0.62, i % 2 ? creamColor : lightTurquoise, 0.1, 6);
    }
  }
  addWallSlab(mesh, 0, 18.1, 11.8, 0.16, 4.2, 4.32, creamColor);
  addWallSlab(mesh, 0, 21.2, 11.8, 0.2, 4.2, 4.34, creamColor);
  for (let i = 0; i < 9; i++) {
    addMedallion(mesh, (i - 4) * 1.28, 19.7, 4.22, 0.5, 0.85, i % 2 ? creamColor : lightTurquoise, 0.12, 6);
  }
  for (let i = 0; i < 12; i++) {
    const u = (i / 11) * 2 - 1;
    if (!(Math.abs(u) < 0.2)) {
      addMedallion(mesh, u * 4.1, 15.2 + Math.abs(u) * 1.4, 4.22, 0.3, 0.45, creamColor, 0.08, 6);
    }
  }
  return mesh;
}

const HISTORIC_RADIANS_PER_DEGREE = Math.PI / 180;

/** портик с колоннами, антаблементом и фронтоном */
const addPortico = (mesh, x, y, heading, options) => {
  const {
    columnCount,
    w: width,
    arcadeHeight = 0,
    columnHeight,
    depth = 3.6,
    r: columnRadius = 0.55,
    wallColor = [232, 206, 130],
    columnColor = whiteStone,
    pedimentHeight = 3.4,
  } = options;
  mesh.at(x, y, heading + 90);
  if (arcadeHeight) {
    const archCount = options.arc || Math.max(3, columnCount >> 1);
    const archWidth = width / archCount;
    for (let i = 0; i < archCount; i++) {
      mesh.arch(
        -width / 2 + archWidth * (i + 0.5),
        0,
        depth / 2,
        archWidth,
        arcadeHeight,
        depth,
        archWidth * 0.56,
        arcadeHeight * 0.8,
        15,
        wallColor,
      );
    }
  } else {
    mesh.box(0, 0, depth / 2, width + 1, 0.5, depth + 1, 2, plinthGranite);
  }
  const baseY = arcadeHeight || 0.5;
  mesh.cols(
    -width / 2 + columnRadius * 1.6,
    depth - columnRadius * 1.5,
    width / 2 - columnRadius * 1.6,
    depth - columnRadius * 1.5,
    columnCount,
    baseY,
    columnRadius,
    columnHeight,
    15,
    columnColor,
  );
  mesh
    .box(0, baseY + columnHeight, depth / 2 - 0.1, width, 1.5, depth + 0.2, 15, columnColor)
    .box(0, baseY + columnHeight + 1.5, depth / 2, width + 0.9, 0.4, depth + 0.9, 15, columnColor);
  if (pedimentHeight) {
    mesh.addPediment(0, baseY + columnHeight + 1.9, depth / 2 - 0.4, width + 0.9, pedimentHeight, depth + 1.6, 15, wallColor);
  }
  if (!arcadeHeight) {
    mesh.solid(0, depth / 2, width, depth);
  }
  return mesh;
};

/** продольный храм с одной или двумя башнями */
function addSteepleChurch(mesh, x, y, heading, bodyLength, width, church) {
  mesh.at(x, y, heading);
  const { wallColor, wallHeight, two: twinTowerWidth, towerHeight, top: towerTopKind } = church;
  mesh
    .box(0, 0, 0, bodyLength, wallHeight, width, 15, wallColor)
    .box(0, 0, 0, bodyLength + 0.3, 1.2, width + 0.4, 2, plinthGranite)
    .box(0, wallHeight, 0, bodyLength + 0.6, 0.8, width + 0.8, 15, whiteStone)
    .addPediment(
      twinTowerWidth ? 5 : 0,
      wallHeight + 0.8,
      0,
      width + 1,
      width * 0.3,
      twinTowerWidth ? bodyLength - 10 : bodyLength,
      3,
      [104, 108, 112],
      Math.PI / 2,
    );
  const bayCount = Math.round(bodyLength / 5.5);
  for (let i = 0; i < bayCount; i++) {
    for (const side of [1, -1]) {
      addChurchWindow(
        mesh,
        -bodyLength / 2 + ((i + 0.5) * bodyLength) / bayCount,
        wallHeight * 0.22,
        side * (width / 2 + 0.02),
        1.7,
        wallHeight * 0.55,
        0,
      );
    }
  }
  const addTower = (z, size) => {
    const x = -bodyLength / 2 + size / 2 - 0.4;
    mesh
      .box(x, 0, z, size, towerHeight, size, 15, wallColor)
      .box(x, wallHeight, z, size + 0.8, 0.7, size + 0.8, 15, whiteStone)
      .box(x, towerHeight - 0.8, z, size + 1, 0.8, size + 1, 15, whiteStone);
    for (const y of [wallHeight * 0.22, wallHeight * 0.62, wallHeight + 2.4]) {
      if (y < towerHeight - 4) {
        for (const side of [1, -1]) {
          addChurchWindow(mesh, x, y, z + side * (size / 2 + 0.02), size * 0.26, Math.min(5, towerHeight * 0.16), 0);
          addChurchWindow(mesh, x - size / 2 - 0.02, y, z, size * 0.26, Math.min(5, towerHeight * 0.16), 1);
        }
      }
    }
    if (towerTopKind == 'sp') {
      mesh
        .lathe(
          x,
          towerHeight,
          z,
          [
            [size * 0.6, 0],
            [0.08, size * 2.4],
          ],
          17,
          [92, 118, 108],
          {
            segments: 4,
            flat: 1,
            startAngle: Math.PI / 4,
          },
        )
        .cross(x, towerHeight + size * 2.4, z, 1.2);
    } else {
      mesh
        .lathe(
          x,
          towerHeight,
          z,
          [
            [size * 0.55, 0],
            [size * 0.5, size * 0.3],
            [size * 0.3, size * 0.55],
            [size * 0.2, size * 0.62],
            [size * 0.2, size * 1],
            [0.06, size * 1.4],
          ],
          17,
          [92, 118, 108],
          {
            segments: 4,
            flat: 1,
            startAngle: Math.PI / 4,
          },
        )
        .cross(x, towerHeight + size * 1.4, z, 1.1);
    }
  };
  if (twinTowerWidth) {
    for (const side of [1, -1]) {
      addTower(side * (width / 2 - twinTowerWidth / 2), twinTowerWidth);
    }
    const gap = width - twinTowerWidth * 2;
    mesh
      .box(-bodyLength / 2 - 0.2, 0, 0, 1.6, wallHeight + 1, gap, 15, wallColor)
      .box(-bodyLength / 2 - 1.05, 0.4, 0, 0.2, 5.4, 3, 18, [60, 46, 38])
      .addPediment(-bodyLength / 2 + 1, wallHeight + 1, 0, gap + 1, 4, 4, 15, whiteStone, Math.PI / 2);
    addChurchWindow(mesh, -bodyLength / 2 - 1.02, wallHeight * 0.55, 0, 3.4, wallHeight * 0.34, 1);
    for (const side of [1, -1]) {
      mesh.box(-bodyLength / 2 - 1.1, 1.2, side * (gap / 2 - 0.6), 0.6, wallHeight - 1.4, 0.9, 15, whiteStone);
    }
  } else if (towerHeight) {
    addTower(0, church.towerWidth || width * 0.42);
  }
  mesh.solid(0, 0, bodyLength, width);
  return mesh;
}

const steepleChurches = [
  [
    451.7,
    -245,
    77,
    57,
    30,
    {
      wallColor: [226, 214, 184],
      wallHeight: 19,
      two: 8.4,
      towerHeight: 33,
    },
  ],
  [
    532.8,
    -63.2,
    -13.4,
    43,
    24,
    {
      wallColor: [222, 206, 172],
      wallHeight: 16,
      towerHeight: 0,
    },
  ],
  [
    -1628.6,
    -1673.5,
    -65.7,
    34,
    17,
    {
      wallColor: [206, 186, 158],
      wallHeight: 13,
      towerHeight: 26,
      towerWidth: 6.6,
      top: 'sp',
    },
  ],
  [
    -1794.4,
    579.3,
    -59.7,
    35,
    16,
    {
      wallColor: [186, 176, 160],
      wallHeight: 15,
      towerHeight: 30,
      towerWidth: 6.4,
      top: 'sp',
    },
  ],
  [
    -1473.7,
    303.7,
    120.3,
    45,
    25,
    {
      wallColor: [232, 204, 140],
      wallHeight: 14,
      towerHeight: 0,
    },
  ],
];

/** строит меш всех храмов, дворцов и памятников */
export function buildHistoricLandmarks() {
  const mesh = new MeshBuilder();
  for (const [x, y, heading, bodyLength, width, church] of orthodoxChurches) {
    addChurch(mesh, x, y, heading, bodyLength, width, church);
    if (church.twin) {
      for (const side of [1, -1]) {
        const x = -bodyLength / 2 + 5.4;
        const z = side * (width / 2 - 9.6);
        let y = 0;
        for (const [size, height] of [
          [10, 25],
          [8, 10],
          [6.4, 9],
        ]) {
          mesh.box(x, y, z, size, height, size, 15, church.wallColor).box(x, y + height - 0.8, z, size + 1, 0.8, size + 1, 15, whiteStone);
          if (y) {
            for (const face of [1, -1]) {
              addChurchWindow(mesh, x, y + 2, z + face * (size / 2 + 0.02), 2, height - 4.4, 0);
              addChurchWindow(mesh, x + face * (size / 2 + 0.02), y + 2, z, 2, height - 4.4, 1);
            }
          }
          y += height;
        }
        mesh
          .dome(x, y, z, 3.2, 3.4, 3, [104, 112, 112], {
            segments: 18,
          })
          .lathe(
            x,
            y + 3.2,
            z,
            [
              [0.6, 0],
              [0.5, 1.4],
              [0.06, 6],
            ],
            11,
            churchGold,
            {
              segments: 8,
            },
          );
        if (side > 0) {
          mesh
            .box(-bodyLength / 2 - 1, 0, 0, 4, 0.5, 15, 2, plinthGranite)
            .cols(-bodyLength / 2 - 1.6, -6, -bodyLength / 2 - 1.6, 6, 6, 0.5, 0.8, 15, 15, whiteStone);
          mesh
            .box(-bodyLength / 2 - 1, 15.5, 0, 3.4, 2, 15, 15, whiteStone)
            .addPediment(-bodyLength / 2 - 1, 17.5, 0, 16, 3.6, 3.6, 15, whiteStone, Math.PI / 2);
        }
      }
    }
  }
  for (const [x, y, heading, bodyLength, width, church] of steepleChurches) {
    addSteepleChurch(mesh, x, y, heading, bodyLength, width, church);
  }
  addPortico(
    mesh,
    -1472.7 + 20.5 * Math.cos(-59.7 * HISTORIC_RADIANS_PER_DEGREE),
    302 + 20.5 * Math.sin(-59.7 * HISTORIC_RADIANS_PER_DEGREE),
    -59.7,
    {
      columnCount: 4,
      w: 15,
      columnHeight: 11.5,
      wallColor: [232, 204, 140],
    },
  );
  {
    const catherineYellow = [236, 214, 150];
    mesh.at(738.4, -381.1, 76);
    mesh
      .box(2, 0, 0, 56, 18, 24, 15, catherineYellow)
      .box(4, 0, 0, 16, 18, 39, 15, catherineYellow)
      .box(2, 18, 0, 57, 0.9, 25, 15, whiteStone)
      .box(4, 18, 0, 17, 0.9, 40, 15, whiteStone)
      .box(2, 18.9, 0, 54, 0.5, 22, 3, greenRoof);
    mesh.at(738.4, -381.1, -14);
    mesh
      .arch(0, 0, 29, 16, 21, 4, 8.6, 17, 15, catherineYellow)
      .box(0, 21, 29, 17.4, 1, 5, 15, whiteStone)
      .box(0, 22, 29, 14, 2.6, 3, 15, catherineYellow)
      .box(0, 0, 26.9, 8.6, 17, 0.2, 15, [214, 190, 130]);
    for (const side of [1, -1]) {
      mesh
        .box(side * 5.6, 0, 31.6, 2.2, 0.6, 2.2, 2, plinthGranite)
        .col(side * 5.6, 0.6, 31.6, 0.7, 15.6, 15, whiteStone)
        .box(side * 5.6, 16.2, 31.2, 2.4, 1.4, 2.6, 15, whiteStone);
      mesh.man(side * 4.6, 24.6, 29, 2.6, 15, whiteStone);
      addChurchWindow(mesh, side * 10, 3, 24.1, 1.8, 5, 0);
      addChurchWindow(mesh, side * 10, 11, 24.1, 1.8, 4, 0);
    }
    addChurchWindow(mesh, 0, 8, 27.1, 3.6, 6.4, 0);
    mesh.box(0, 0.4, 27.1, 3, 5, 0.3, 18, [70, 52, 40]);
    mesh.at(738.4, -381.1, 76);
    addWindowedDrum(mesh, 4, 19, 0, 7, 9, catherineYellow, 12);
    mesh
      .dome(4, 28, 0, 7.6, 7.4, 3, [92, 116, 108], {
        segments: 32,
      })
      .lathe(
        4,
        35.2,
        0,
        [
          [1.4, 0],
          [1.4, 2.6],
          [1.8, 2.8],
          [0.1, 4.4],
        ],
        15,
        whiteStone,
        {
          segments: 12,
        },
      )
      .cross(4, 39.4, 0, 1.8);
    mesh.solid(2, 0, 56, 24).solid(4, 0, 16, 39);
  }
  {
    const armenianBlue = [126, 178, 206];
    mesh.at(919.1, -408.8, -14);
    mesh
      .box(0, 0, 0, 30, 13.4, 16, 15, armenianBlue)
      .box(0, 0, 0, 30.4, 1, 16.4, 2, plinthGranite)
      .box(0, 13.4, 0, 31, 0.9, 17, 15, whiteStone);
    for (const side of [1, -1]) {
      for (const x of [8, 12.6]) {
        addChurchWindow(mesh, side * x, 2.4, 8.05, 1.5, 4, 0);
        addChurchWindow(mesh, side * x, 8.4, 8.05, 1.4, 2.6, 0);
      }
    }
    addChurchWindow(mesh, 0, 1, 8.05, 2.2, 5, 0);
    addPortico(
      mesh,
      919.1 + 8.05 * Math.cos(-104 * HISTORIC_RADIANS_PER_DEGREE),
      -408.8 + 8.05 * Math.sin(-104 * HISTORIC_RADIANS_PER_DEGREE),
      -104,
      {
        columnCount: 4,
        w: 12,
        columnHeight: 11,
        wallColor: armenianBlue,
        depth: 3.4,
        pedimentHeight: 3.2,
        r: 0.6,
      },
    );
    mesh.at(919.1, -408.8, -14);
    addWindowedDrum(mesh, 0, 14.3, 0, 3.6, 5, armenianBlue, 8);
    mesh
      .dome(0, 19.3, 0, 3.9, 3.6, 3, [96, 112, 112], {
        segments: 24,
      })
      .lathe(
        0,
        22.8,
        0,
        [
          [0.7, 0],
          [0.7, 1.6],
          [0.1, 2.6],
        ],
        11,
        churchGold,
        {
          segments: 8,
        },
      )
      .cross(0, 25.6, 0, 1.2)
      .solid(0, 0, 30, 16);
  }
  {
    const synagogueWall = [202, 152, 124];
    const synagogueTrim = [232, 214, 190];
    mesh.at(-1343.6, -1595.8, 22.7);
    mesh
      .box(0, 0, 0, 50, 14, 30, 15, synagogueWall)
      .box(4, 0, 0, 22, 15, 42, 15, synagogueWall)
      .box(0, 14, 0, 51, 0.8, 31, 15, synagogueTrim)
      .box(4, 15, 0, 23, 0.8, 43, 15, synagogueTrim);
    for (let bandY = 1.6; bandY < 13.6; bandY += 1.7) {
      for (const side of [1, -1]) {
        mesh
          .box(0, bandY, side * 15, 50.1, 0.5, 0.14, 15, synagogueTrim)
          .box(4, bandY, side * 21, 22.1, 0.5, 0.14, 15, synagogueTrim)
          .box(side * 25, bandY, 0, 0.14, 0.5, 30.1, 15, synagogueTrim);
      }
    }
    for (const side of [1, -1]) {
      for (let i = 0; i < 6; i++) {
        const x = [-22, -17, -12, 18.5, 22][i];
        if (x !== undefined) {
          addChurchWindow(mesh, x, 4, side * 15.1, 1.6, 6, 0, synagogueTrim);
        }
      }
      for (const x of [-3, 4, 11]) {
        addChurchWindow(mesh, x, 4, side * 21.1, 1.8, 7, 0, synagogueTrim);
      }
    }
    for (const side of [1, -1]) {
      mesh
        .box(-23, 0, side * 10, 6, 20, 6, 15, synagogueWall)
        .box(-23, 20, side * 10, 6.8, 0.8, 6.8, 15, synagogueTrim)
        .onion(-23, 20.8, side * 10, 2.6, 5.6, 17, [88, 112, 104], {
          withoutCross: 1,
        });
    }
    mesh.arch(-25.6, 0, 0, 2, 1, 1, 0.6, 0.8, 15, synagogueTrim).box(-25.1, 0.4, 0, 0.3, 8.4, 5, 18, [60, 46, 38]);
    addWindowedDrum(mesh, 3, 15.7, 0, 6.2, 11.3, synagogueWall, 12);
    mesh.onion(3, 27, 0, 7.4, 14, 17, [88, 112, 104], {
      segments: 32,
      withoutCross: 1,
    });
    mesh.solid(0, 0, 50, 30).solid(4, 0, 22, 42);
  }
  addDumaTower(mesh);
  addRedCathedral(mesh);
  addTolstoySquareHouse(mesh);
  addSummerPalace(mesh);
  addMosquePortal(mesh);
  addBuddhistDatsan(mesh);
  addChesmeChurch(mesh);
  addMosqueMinarets(mesh);
  addNewHollandArch(mesh);
  {
    mesh.at(66.4, 212, 37.2);
    const atlasGranite = [112, 116, 120];
    const porticoStone = [204, 196, 172];
    mesh.box(0, 0, 2.4, 19, 0.45, 5.6, 2, plinthGranite).box(0, 0.45, 2.2, 18, 0.4, 4.8, 2, plinthGranite);
    const atlasSpots = [
      [-7.4, 3.9],
      [-5.6, 3.9],
      [-2, 3.9],
      [2, 3.9],
      [5.6, 3.9],
      [7.4, 3.9],
      [-7.4, 1.6],
      [-5.6, 1.6],
      [5.6, 1.6],
      [7.4, 1.6],
    ];
    for (const [x, z] of atlasSpots) {
      mesh.box(x, 0.85, z, 1.25, 1.5, 1.25, 2, [120, 112, 108]);
      mesh.hero(x, 2.35, z, 2.78, Math.PI / 2, 16, atlasGranite, {
        isAtlant: 1,
        cloth: 1,
      });
      mesh.box(x, 7.3, z, 1.2, 0.45, 1.2, 15, porticoStone);
    }
    mesh
      .box(0, 7.75, 2.3, 17.6, 1.1, 5, 15, porticoStone)
      .box(0, 8.85, 2.3, 18.4, 0.35, 5.6, 15, whiteStone)
      .box(0, 9.2, 4.7, 17.4, 0.9, 0.25, 15, porticoStone);
    for (const side of [1, -1]) {
      mesh.box(side * 8.6, 9.2, 2.4, 0.25, 0.9, 4.8, 15, porticoStone);
    }
    for (const x of [-3.8, 0, 3.8]) {
      mesh.box(x, 0.85, 0.1, 2, 4.6, 0.2, 18, [70, 52, 38]);
    }
    mesh.solid(-6.5, 2.8, 3.2, 3.6).solid(6.5, 2.8, 3.2, 3.6).solid(-2, 3.9, 1.3, 1.3).solid(2, 3.9, 1.3, 1.3);
  }
  for (const [x, y, heading, width] of [
    [1614.9, -684.3, 75.2, 17],
    [1563, -698.1, 158.8, 17],
  ]) {
    mesh.at(x, y, heading + 90);
    const creamTrim = [232, 212, 184];
    const palacePink = [206, 128, 112];
    mesh
      .box(0, 0, 0.6, width, 15.2, 1.2, 15, palacePink)
      .box(0, 15.2, 0.8, width + 1, 0.9, 2.2, 15, creamTrim)
      .box(0, 5.9, 1.2, width + 0.4, 0.6, 2.6, 15, creamTrim);
    for (const side of [-1, 1]) {
      for (const share of [0.5, 0.2]) {
        const x = side * width * (share == 0.5 ? 0.44 : 0.17);
        mesh
          .box(x, 0, 1.7, 1.1, 1.9, 1.1, 2, plinthGranite)
          .hero(x, 1.9, 1.75, 2.6, Math.PI / 2, 15, creamTrim, {
            isAtlant: 1,
            cloth: 1,
            nude: 1,
          })
          .col(x, 6.5, 1.75, 0.5, 8.7, 15, creamTrim);
      }
    }
    for (const x of [-width * 0.305, 0, width * 0.305]) {
      addChurchWindow(mesh, x, 8, 1.25, 1.9, 4.6, 0, creamTrim);
      mesh.box(x, 0.4, 1.25, x ? 1.8 : 2.6, 4.4, 0.2, 18, x ? windowGlass : [70, 48, 36]);
    }
    mesh.addPediment(0, 16.1, 0.8, width * 0.55, 3, 2, 15, creamTrim);
    for (const side of [-1, 1]) {
      mesh.lathe(
        side * width * 0.42,
        16.1,
        1,
        [
          [0.6, 0],
          [0.75, 0.9],
          [0.4, 1.5],
          [0.1, 2.2],
        ],
        15,
        creamTrim,
        {
          segments: 10,
        },
      );
    }
  }
  {
    mesh.at(-1137, 1409, -8.8);
    const cathedralWhite = [236, 232, 220];
    const roofGreen = [74, 92, 84];
    mesh
      .box(9, 0, 0, 33, 1, 30, 2, plinthGranite)
      .box(-15, 0, 0, 17, 1, 13, 2, plinthGranite)
      .box(9, 1, 0, 31, 15, 20, 15, cathedralWhite)
      .box(9, 1, 0, 20, 15, 28, 15, cathedralWhite)
      .box(-13, 1, 0, 14, 11, 11, 15, cathedralWhite)
      .box(9, 16, 0, 32, 1, 21, 15, whiteStone)
      .box(9, 16, 0, 21, 1, 29.2, 15, whiteStone)
      .box(-13, 12, 0, 14.6, 0.7, 12, 15, whiteStone)
      .box(9, 17, 0, 29, 0.9, 18, 3, roofGreen)
      .box(-13, 12.7, 0, 13.4, 0.8, 10.6, 3, roofGreen)
      .lathe(
        24,
        1,
        0,
        [
          [6.4, 0],
          [6.4, 12],
          [6.9, 12.2],
          [6.9, 12.8],
          [0.1, 16],
        ],
        15,
        cathedralWhite,
        {
          segments: 28,
        },
      );
    for (const side of [1, -1]) {
      for (const x of [3, 9, 15]) {
        addChurchWindow(mesh, x, 3, side * 14.05, 2, 4.6, 0);
        addChurchWindow(mesh, x, 10.4, side * 14.05, 1.7, 2.6, 0, whiteStone, 0);
      }
      for (const x of [-3.5, 21.5]) {
        addChurchWindow(mesh, x, 3, side * 10.05, 1.8, 4.6, 0);
        addChurchWindow(mesh, x, 10.4, side * 10.05, 1.5, 2.6, 0, whiteStone, 0);
      }
      for (const x of [-0.6, 6, 12, 18.6]) {
        mesh.box(x, 1, side * 14.1, 1, 15, 0.5, 15, whiteStone);
      }
      for (const x of [-6, 24]) {
        mesh.box(x, 1, side * 10.1, 1, 15, 0.5, 15, whiteStone);
      }
      mesh.addPediment(9, 17, side * 13.7, 14, 3.4, 1.2, 15, cathedralWhite);
      for (const x of [-17, -11]) {
        addChurchWindow(mesh, x, 3, side * 5.55, 1.5, 4.4, 0);
      }
    }
    const addCathedralDome = (x, z, y, radius, drumHeight, crossSize) => {
      mesh
        .lathe(
          x,
          y,
          z,
          [
            [radius, 0],
            [radius, drumHeight],
            [radius * 1.12, drumHeight + 0.3],
            [radius * 1.12, drumHeight + 0.8],
            [radius, drumHeight + 0.9],
          ],
          15,
          cathedralWhite,
          {
            segments: 24,
          },
        )
        .dome(x, y + drumHeight + 0.9, z, radius * 1.02, radius * 0.92, 3, roofGreen, {
          segments: 24,
        })
        .lathe(
          x,
          y + drumHeight + 0.9 + radius * 0.88,
          z,
          [
            [radius * 0.26, 0],
            [radius * 0.26, radius * 0.36],
            [radius * 0.34, radius * 0.5],
            [radius * 0.12, radius * 0.85],
            [0.03, radius * 1.05],
          ],
          11,
          churchGold,
          {
            segments: 12,
          },
        )
        .cross(x, y + drumHeight + 0.9 + radius * 1.9, z, crossSize);
      for (let i = 0; i < 8; i++) {
        const angle = (i * Math.PI) / 4;
        mesh
          .lathe(
            x,
            y + drumHeight * 0.18,
            z,
            [
              [radius + 0.05, 0],
              [radius + 0.05, drumHeight * 0.64],
            ],
            18,
            windowGlass,
            {
              segments: 2,
              startAngle: angle - 0.17,
              arc: 0.34,
            },
          )
          .bar(
            x + Math.cos(angle + 0.39) * (radius + 0.05),
            y,
            z + Math.sin(angle + 0.39) * (radius + 0.05),
            x + Math.cos(angle + 0.39) * (radius + 0.05),
            y + drumHeight,
            z + Math.sin(angle + 0.39) * (radius + 0.05),
            radius * 0.07,
            15,
            whiteStone,
          );
      }
    };
    addCathedralDome(9.6, 0, 17.5, 5.8, 8, 1.3);
    for (const side of [1, -1]) {
      for (const side2 of [1, -1]) {
        addCathedralDome(9.6 + side * 9.4, side2 * 7.6, 17.3, 3.1, 6, 0.9);
      }
    }
    mesh
      .box(-19, 1, 0, 9.4, 20, 9.4, 15, cathedralWhite)
      .box(-19, 12, 0, 10.4, 0.7, 10.4, 15, whiteStone)
      .box(-19, 21, 0, 10.6, 0.9, 10.6, 15, whiteStone)
      .box(-19, 21.9, 0, 7.6, 11.6, 7.6, 15, cathedralWhite)
      .box(-19, 33.5, 0, 8.8, 0.9, 8.8, 15, whiteStone);
    for (const side of [1, -1]) {
      addChurchWindow(mesh, -19, 14, side * 4.75, 1.7, 4.8, 0);
      addChurchWindow(mesh, -19, 23.6, side * 3.85, 2.2, 7, 0);
      addChurchWindow(mesh, -19 + side * 3.85, 23.6, 0, 2.2, 7, 1);
      for (const side2 of [1, -1]) {
        mesh
          .box(-19 + side * 4.5, 1, side2 * 4.5, 1, 20, 1, 15, whiteStone)
          .box(-19 + side * 3.6, 21.9, side2 * 3.6, 0.9, 11.6, 0.9, 15, whiteStone);
      }
    }
    addChurchWindow(mesh, -23.75, 14, 0, 1.7, 4.8, 1);
    mesh.box(-23.8, 1, 0, 0.3, 6, 3.4, 15, whiteStone).box(-23.9, 1, 0, 0.25, 5, 2.3, 15, [92, 62, 42]);
    addCathedralDome(-19, 0, 34.4, 2.9, 4.6, 1.1);
    mesh.round(9, 0, 15).round(-17, 0, 6);
  }
  addElaginPalace(mesh);
  addNakhimovSchool(mesh);
  addIoannovskyConvent(mesh);
  addKonstantinovskyPalace(mesh);
  addPetrogradMonument(mesh);
  addLakhtaPodiums(mesh);
  addIslandLandmarks(mesh);
  addTallMasts(mesh);
  for (const [ax, ay, bx, by] of [
    [554, 692, 631, 735],
    [590, 630, 554, 692],
    [660, 663, 590, 630],
    [648, 691, 660, 663],
    [625, 679, 648, 691],
    [612, 703, 625, 679],
    [638, 717, 612, 703],
    [631, 735, 638, 717],
  ]) {
    const sideLength = vectorLength(bx - ax, by - ay);
    const bayCount = Math.max(2, Math.round(sideLength / 5.2));
    mesh.at((ax + bx) / 2, (ay + by) / 2, (Math.atan2(ay - by, ax - bx) * 180) / Math.PI);
    for (let i = 0; i <= bayCount; i++) {
      const x = (i / bayCount - 0.5) * (sideLength - 1.6);
      mesh
        .box(x, 5.7, 0.12, 1, 10, 0.36, 15, [206, 150, 140])
        .box(x, 15.4, 0.16, 1.3, 0.7, 0.5, 15, [222, 216, 206])
        .box(x, 5.3, 0.16, 1.3, 0.5, 0.5, 15, [222, 216, 206]);
    }
    mesh.box(0, 16.2, 0.2, sideLength + 0.6, 0.5, 0.8, 15, [214, 208, 198]).box(0, 18.4, 0.1, sideLength, 0.3, 0.4, 15, [214, 208, 198]);
    for (let i = 0; i <= bayCount * 2; i++) {
      mesh.box((i / bayCount / 2 - 0.5) * (sideLength - 1), 17.4, 0.1, 0.28, 1.1, 0.28, 15, [214, 208, 198]);
    }
  }
  const unusedYellow = [238, 206, 122];
  addPortico(mesh, 3354.4, 1016, 90, {
    columnCount: 6,
    w: 22,
    arcadeHeight: 0,
    columnHeight: 10.5,
    depth: 4.4,
    wallColor: [240, 208, 130],
    r: 0.8,
    pedimentHeight: 4,
  });
  mesh.at(3354.4, 1000, 0);
  mesh.box(0, 9, 0, 24, 4, 24, 15, [240, 208, 130]).box(0, 13, 0, 25, 0.8, 25, 15, whiteStone);
  mesh
    .lathe(
      0,
      13.8,
      0,
      [
        [10, 0],
        [10, 6],
        [10.7, 6.3],
        [10.7, 6.8],
        [10.2, 7],
      ],
      15,
      [240, 208, 130],
      {
        segments: 40,
      },
    )
    .dome(0, 20.8, 0, 10, 6.4, 3, [92, 128, 108], {
      segments: 40,
    });
  for (let i = 0; i < 12; i++) {
    mesh.lathe(
      0,
      15,
      0,
      [
        [10.06, 0],
        [10.06, 3.6],
      ],
      18,
      [52, 58, 68],
      {
        segments: 2,
        startAngle: (i * Math.PI) / 6 + 0.18,
        arc: 0.16,
      },
    );
  }
  addPortico(mesh, -714.05, 192.3, -55.8, {
    columnCount: 8,
    w: 30,
    arcadeHeight: 4.6,
    columnHeight: 9.6,
    depth: 4.4,
    wallColor: [232, 204, 132],
    r: 0.7,
    pedimentHeight: 4.2,
    arc: 7,
  });
  {
    mesh.at(2233.6, 1848.4, -16);
    const towerStone = [214, 210, 200];
    mesh
      .box(0, 0, 0, 8, 33, 8, 15, towerStone)
      .box(0, 10, 0, 6, 22, 8.2, 18, [90, 104, 112])
      .box(0, 10, 0, 8.2, 22, 6, 18, [90, 104, 112])
      .box(0, 33, 0, 9.4, 1, 9.4, 15, whiteStone)
      .box(0, 34, 0, 6.4, 4, 6.4, 15, towerStone)
      .lathe(
        0,
        38,
        0,
        [
          [3, 0],
          [0.6, 3],
          [0.12, 17],
        ],
        17,
        [170, 174, 176],
        {
          segments: 8,
        },
      );
    for (const side of [1, -1]) {
      mesh
        .lathe(
          0,
          0,
          0,
          [
            [0.01, 0],
            [0.01, 0.01],
          ],
          15,
          towerStone,
          {
            segments: 3,
          },
        )
        .box(0, 34.7, side * 3.3, 2.8, 2.8, 0.1, 19, [236, 232, 214])
        .box(side * 3.3, 34.7, 0, 0.1, 2.8, 2.8, 19, [236, 232, 214])
        .bar(0, 36.1, side * 3.4, 0, 37.2, side * 3.4, 0.13, 9, [24, 24, 26])
        .bar(0, 36.1, side * 3.4, 0.75, 36.5, side * 3.4, 0.17, 9, [24, 24, 26])
        .bar(side * 3.4, 36.1, 0, side * 3.4, 37.2, 0, 0.13, 9, [24, 24, 26])
        .bar(side * 3.4, 36.1, 0, side * 3.4, 36.5, 0.75, 0.17, 9, [24, 24, 26]);
    }
  }
  {
    mesh.at(2262.3, 1832.4, -15.8);
    const stationStone = [222, 216, 202];
    const canopyStone = [196, 188, 172];
    mesh
      .box(0, 0.6, 0.5, 86, 9.4, 0.3, 18, [86, 104, 114])
      .box(0, 0, 0.9, 88, 0.6, 2.2, 2, plinthGranite)
      .box(0, 10, 0.6, 90, 1.7, 2.2, 15, stationStone)
      .box(0, 11.7, 0.6, 91, 0.35, 2.8, 15, whiteStone);
    for (let i = 0; i <= 20; i++) {
      mesh.box(-43 + i * 4.3, 0.6, 1.1, 0.75, 9.4, 1.3, 15, stationStone);
    }
    for (let i = 0; i < 20; i++) {
      mesh
        .box(-40.85 + i * 4.3, 5.2, 0.72, 3.5, 0.16, 0.18, 17, [120, 122, 120])
        .box(-40.85 + i * 4.3, 0.6, 0.72, 0.1, 9.4, 0.18, 17, [120, 122, 120]);
    }
    mesh.box(0, 3.5, 3.2, 34, 0.4, 4.6, 15, canopyStone);
    for (const x of [-15, -5, 5, 15]) {
      mesh.box(x, 0, 5, 0.32, 3.5, 0.32, 17, [110, 112, 112]);
    }
    for (let i = 0; i < 6; i++) {
      mesh.box(-12.5 + i * 5, 0.05, 0.9, 2.6, 3.1, 0.4, 18, [50, 60, 66]);
    }
  }
  for (let vertex = 0; vertex < mesh.vertexCount; vertex++) {
    if (mesh.positions[vertex * 4 + 3] == 15) {
      const shade = mesh.colors[vertex * 4] > mesh.colors[vertex * 4 + 2] * 1.75 ? 0.78 : 0.88;
      for (let channel = 0; channel < 3; channel++) {
        mesh.colors[vertex * 4 + channel] *= shade;
      }
    }
  }
  return mesh;
}

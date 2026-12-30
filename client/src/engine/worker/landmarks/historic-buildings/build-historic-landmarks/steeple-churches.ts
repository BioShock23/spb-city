import { addChurchWindow, plinthGranite, whiteStone } from '../kit.ts';
import { HISTORIC_RADIANS_PER_DEGREE, addPortico } from './portico.ts';
import type { MeshBuilder, Color } from '../../../../shared/geometry/mesh-builder.ts';

interface SteepleChurchSpec {
  wallColor: Color;
  wallHeight: number;
  /** ширина каждой из двух башен */
  two?: number;
  towerHeight: number;
  towerWidth?: number;
  /** sp: шпиль, иначе главка */
  top?: string;
}

/** башня у западной стены: со шпилем или с главкой */
const addTower = (mesh: MeshBuilder, z: number, size: number, bodyLength: number, { wallColor, wallHeight, towerHeight, top: towerTopKind }: SteepleChurchSpec) => {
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

/** продольный храм с одной или двумя башнями */
const addSteepleChurch = (mesh: MeshBuilder, x: number, y: number, heading: number, bodyLength: number, width: number, church: SteepleChurchSpec) => {
  mesh.at(x, y, heading);
  const { wallColor, wallHeight, two: twinTowerWidth, towerHeight } = church;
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
  if (twinTowerWidth) {
    for (const side of [1, -1]) {
      addTower(mesh, side * (width / 2 - twinTowerWidth / 2), twinTowerWidth, bodyLength, church);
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
    addTower(mesh, 0, church.towerWidth || width * 0.42, bodyLength, church);
  }
  mesh.solid(0, 0, bodyLength, width);
};

const steepleChurches: [x: number, y: number, heading: number, bodyLength: number, width: number, church: SteepleChurchSpec][] = [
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

/** лютеранские и католические храмы, у последнего в списке портик */
export const addSteepleChurches = (mesh: MeshBuilder) => {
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
};

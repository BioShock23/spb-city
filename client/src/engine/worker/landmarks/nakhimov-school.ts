import { vectorLength } from '../../shared/math/vector-length.ts';
import { addWallSlab } from '../../shared/geometry/relief-primitives.ts';
import { PI, atan2, cos, sin } from '../../shared/landmarks/austrian-square.ts';
import type { MeshBuilder } from '../../shared/geometry/mesh-builder.ts';
import type { QuadCorners } from '../tiles/tile-geometry.ts';

const schoolFrontStart = [1165.8, 1806.7];

const schoolFrontEnd = [1122.9, 1897.9];

const schoolBlue = [142, 192, 222];

const schoolStone = [208, 206, 198];

const schoolWhite = [232, 232, 226];

const schoolRoof = [92, 74, 68];

const schoolGlass = [44, 50, 58];

const schoolDarkMetal = [52, 46, 44];

/** мансардная крыша над прямоугольником */
const addMansardRoof = (mesh: MeshBuilder, x0: number, x1: number, z0: number, z1: number, y: number, rise: number, insetX: number, insetZ = insetX, color = schoolRoof) => {
  const base = [
    [x0, z1],
    [x1, z1],
    [x1, z0],
    [x0, z0],
  ];
  const ridge = [
    [x0 + insetX, z1 - insetZ],
    [x1 - insetX, z1 - insetZ],
    [x1 - insetX, z0 + insetZ],
    [x0 + insetX, z0 + insetZ],
  ];
  const slopeNormals = [
    [0, 1],
    [1, 0],
    [0, -1],
    [-1, 0],
  ];
  for (let i = 0; i < 4; i++) {
    const next = (i + 1) % 4;
    mesh.face(
      [
        [base[i][0], y, base[i][1]],
        [base[next][0], y, base[next][1]],
        [ridge[next][0], y + rise, ridge[next][1]],
        [ridge[i][0], y + rise, ridge[i][1]],
      ],
      [slopeNormals[i][0], 0.4, slopeNormals[i][1]],
      3,
      color,
    );
  }
  mesh.face(
    [
      [ridge[0][0], y + rise, ridge[0][1]],
      [ridge[1][0], y + rise, ridge[1][1]],
      [ridge[2][0], y + rise, ridge[2][1]],
      [ridge[3][0], y + rise, ridge[3][1]],
    ],
    [0, 1, 0],
    3,
    color,
  );
};

const schoolWings = [
  [-50.4, -34.5, -42.7, 0],
  [-35, -19.6, -15.2, -4],
  [-19.6, 50.4, -15.8, 0],
  [25, 40, -41.5, -15.8],
  [39, 50.4, -20, -15],
  [39, 51.5, -41.5, -36.4],
];

/** Нахимовское училище с фронтоном, часами и башней */
export function addNakhimovSchool(mesh: MeshBuilder) {
  const heading = (atan2(schoolFrontEnd[1] - schoolFrontStart[1], schoolFrontEnd[0] - schoolFrontStart[0]) * 180) / PI;
  const placeSchool = () => mesh.at((schoolFrontStart[0] + schoolFrontEnd[0]) / 2, (schoolFrontStart[1] + schoolFrontEnd[1]) / 2, heading);
  const photoToX = (photoX: number) => (photoX - 70) / 14.29 - 50.4;
  placeSchool();
  for (const [x0, x1, z0, z1] of schoolWings) {
    const midX = (x0 + x1) / 2;
    const midZ = (z0 + z1) / 2;
    const width = x1 - x0;
    const depth = z1 - z0;
    mesh
      .box(midX, 0, midZ, width, 9.4, depth, 2, schoolStone)
      .box(midX, 9.4, midZ, width, 14, depth, 15, schoolBlue)
      .box(midX, 9.2, midZ, width + 0.5, 0.4, depth + 0.5, 15, schoolWhite)
      .box(midX, 18.7, midZ, width + 0.5, 0.35, depth + 0.5, 15, schoolWhite)
      .box(midX, 23.2, midZ, width + 1, 0.5, depth + 1, 15, schoolWhite)
      .solid(midX, midZ, width, depth);
    if (width > 9 && depth > 9) {
      addMansardRoof(mesh, x0 - 0.3, x1 + 0.3, z0 - 0.3, z1 + 0.3, 23.7, 2.8, 1.6);
    }
  }
  addMansardRoof(mesh, -48.8, -36, -41, -1.6, 26.5, 2, 5);
  addMansardRoof(mesh, -19.8, -9.8, -15.4, 0.35, 23.7, 4, 1.4);
  addMansardRoof(mesh, -18.4, -11.2, -14, -1, 27.7, 1.4, 3);
  const addWindow = (x: number, y: number, halfWidth: number, height: number, z: number, alpha = 191) =>
    mesh.addQuad(
      ...([
        [-1, 0],
        [1, 0],
        [1, 1],
        [-1, 1],
      ].map(([across, up]) =>
        mesh.addVertex(
          x + (across * halfWidth) / 2,
          y + up * height,
          z,
          0,
          0,
          1,
          18,
          schoolGlass,
          x + (across * halfWidth) / 2,
          y + up * height,
          alpha,
        ),
      ) as QuadCorners),
    );
  const addWindowColumn = (photoX: number, z: number, width: number, rows: number[][]) => {
    for (const [rowY, rowHeight] of rows) {
      addWallSlab(mesh, photoToX(photoX), rowY - 0.12, width + 0.4, rowHeight + 0.3, z - 0.1, z + 0.1, schoolWhite, 15, 7);
      addWindow(photoToX(photoX), rowY, width, rowHeight, z + 0.12);
    }
  };
  const threeRows = [
    [2.1, 2.4],
    [6.3, 2.1],
    [10.7, 2.6],
    [15, 2.7],
  ];
  const fourRows = [...threeRows, [19.9, 2.4]];
  for (const photoX of [120, 165, 211]) {
    addWindowColumn(photoX, 0, 1.7, fourRows);
  }
  for (const photoX of [310, 349, 388, 428, 466]) {
    addWindowColumn(photoX, -4, 1.4, threeRows);
    mesh.box(photoToX(photoX), 24, -3.6, 1.5, 1.7, 1.6, 15, schoolDarkMetal);
  }
  for (const photoX of [515, 545, 577, 607]) {
    addWindowColumn(photoX, 0, 1.3, threeRows);
  }
  for (const photoX of [517, 561, 605]) {
    addWindowColumn(photoX, 0, 1.1, [[19.9, 1.6]]);
  }
  for (const photoX of [665, 702, 740, 802, 841, 880, 942, 981, 1021]) {
    addWindowColumn(photoX, 0, 1.7, threeRows);
    const x = photoToX(photoX);
    for (const [radius, z, material, color, alpha] of [
      [1.18, 0.08, 15, schoolWhite, 255],
      [0.95, 0.12, 18, schoolGlass, 191],
    ] satisfies [radius: number, z: number, material: number, color: number[], alpha: number][]) {
      const centerVertex = mesh.addVertex(x, 20.9, z, 0, 0, 1, material, color, 0, 0, alpha);
      let previous = null;
      for (let i = 0; i <= 10; i++) {
        const angle = (i * PI) / 5;
        const point = mesh.addVertex(
          x + cos(angle) * radius * 0.62,
          20.9 + sin(angle) * radius,
          z,
          0,
          0,
          1,
          material,
          color,
          cos(angle),
          sin(angle),
          alpha,
        );
        if (previous !== null) {
          mesh.indices.push(centerVertex, previous, point);
        }
        previous = point;
      }
    }
  }
  for (const photoX of [1078, 1107, 1345, 1375, 1431, 1461]) {
    addWindowColumn(photoX, 0, 1.3, photoX == 1431 || photoX == 1461 ? threeRows : fourRows);
  }
  for (const photoX of [1168, 1282]) {
    addWindowColumn(photoX, 0, 2.1, fourRows);
  }
  addWindowColumn(
    1225,
    0,
    2.1,
    threeRows.filter((row) => row[0] != 10.7),
  );
  for (const photoX of [80, 250, 275, 490, 640, 770, 912, 1050, 1137, 1314, 1413, 1500]) {
    mesh.box(photoToX(photoX), 9.6, 0.12, 1, 13.6, 0.5, 15, schoolWhite).box(photoToX(photoX), 0, 0.1, 1.2, 9.3, 0.4, 2, schoolStone);
  }
  mesh.box(photoToX(561), 23.7, -0.5, 6.6, 2.6, 1.6, 15, schoolBlue).box(photoToX(561), 26.2, -0.5, 5, 0.6, 1.7, 15, schoolWhite);
  for (const photoX of [540, 561, 582]) {
    addWindowColumn(photoX, 0.3, 0.9, [[24.2, 1.5]]);
  }
  const centerX = photoToX(1228);
  {
    const gableCenter = mesh.addVertex(centerX, 23.6, 0.62, 0, 0, 1, 15, schoolWhite, 0, 0);
    let previous = null;
    for (let i = 0; i <= 16; i++) {
      const angle = (i * PI) / 16;
      const point = mesh.addVertex(
        centerX + cos(angle) * 6.7,
        23.6 + sin(angle) * 5,
        0.62,
        0,
        0,
        1,
        15,
        schoolWhite,
        cos(angle) * 6,
        sin(angle) * 6,
      );
      if (previous !== null) {
        mesh.indices.push(gableCenter, previous, point);
      }
      previous = point;
    }
    for (let i = 0; i < 14; i++) {
      const angle = (i * PI) / 14;
      const nextAngle = angle + PI / 14;
      for (const [scale, thickness] of [
        [1, 0.55],
        [0.9, 0.2],
      ]) {
        mesh.bar(
          centerX + cos(angle) * 6.8 * scale,
          23.6 + sin(angle) * 5.1 * scale,
          0.6,
          centerX + cos(nextAngle) * 6.8 * scale,
          23.6 + sin(nextAngle) * 5.1 * scale,
          0.6,
          thickness,
          15,
          schoolWhite,
        );
      }
    }
    for (let i = 0; i < 9; i++) {
      const angle = 0.25 + i * 0.33;
      mesh.tube(
        [
          [centerX + cos(angle) * 1.7, 24 + sin(angle) * 1.4, 0.8, 0.2],
          [centerX + cos(angle + 0.15) * 3.2, 24 + sin(angle + 0.15) * 2.6, 0.95, 0.28],
          [centerX + cos(angle - 0.12) * 4.6, 24 + sin(angle - 0.12) * 3.5, 0.85, 0.2],
          [centerX + cos(angle - 0.3) * 4.2, 24 + sin(angle - 0.3) * 3.2, 0.8, 0.09],
        ],
        15,
        schoolWhite,
        {
          segments: 5,
          sub: 2,
        },
      );
    }
  }
  const addDisc = (x: number, y: number, z: number, radius: number, color: number[], material: number, stretch = 1) => {
    const centerVertex = mesh.addVertex(x, y, z, 0, 0, 1, material, color, 0, 0);
    let previous = null;
    for (let i = 0; i <= 20; i++) {
      const angle = (i * PI) / 10;
      const point = mesh.addVertex(
        x + cos(angle) * radius * stretch,
        y + sin(angle) * radius,
        z,
        0,
        0,
        1,
        material,
        color,
        cos(angle),
        sin(angle),
      );
      if (previous !== null) {
        mesh.indices.push(centerVertex, previous, point);
      }
      previous = point;
    }
  };
  addDisc(centerX, 21.2, 0.66, 2.3, schoolWhite, 15);
  addDisc(centerX, 21.2, 0.72, 1.75, [214, 206, 184], 15);
  for (let i = 0; i < 12; i++) {
    const angle = (i * PI) / 6;
    mesh.box(centerX + sin(angle) * 1.45, 21.1 + cos(angle) * 1.45, 0.74, 0.16, 0.2, 0.06, 15, schoolDarkMetal);
  }
  mesh
    .bar(centerX, 21.2, 0.8, centerX + 0.55, 21.7, 0.8, 0.13, 15, schoolDarkMetal)
    .bar(centerX, 21.2, 0.8, centerX - 0.2, 22.5, 0.8, 0.1, 15, schoolDarkMetal);
  addDisc(centerX, 13.2, 0.5, 2.1, schoolWhite, 15, 0.9);
  addDisc(centerX, 13.2, 0.58, 1.6, [74, 88, 104], 15, 0.85);
  mesh.lathe(
    centerX,
    12.1,
    0.7,
    [
      [0.7, 0],
      [0.62, 0.5],
      [0.25, 0.75],
      [0.24, 0.95],
      [0.42, 1.15],
      [0.44, 1.6],
      [0.2, 1.95],
      [0, 2],
    ],
    23,
    [60, 66, 62],
    {
      segments: 10,
    },
  );
  for (const side of [1, -1]) {
    mesh.tube(
      [
        [centerX + side * 1.9, 11.4, 0.6, 0.2],
        [centerX + side * 2.3, 12.8, 0.7, 0.28],
        [centerX + side * 2, 14.6, 0.65, 0.2],
        [centerX + side * 0.8, 15.4, 0.6, 0.12],
      ],
      15,
      schoolWhite,
      {
        segments: 5,
        sub: 2,
      },
    );
  }
  const towerBase: [x0: number, x1: number, z0: number, z1: number] = [centerX - 9.6, centerX + 9.6, -16.2, 0.3];
  addMansardRoof(mesh, ...towerBase, 23.7, 3.4, 1.2);
  addMansardRoof(mesh, towerBase[0] + 1.2, towerBase[1] - 1.2, towerBase[2] + 1.2, towerBase[3] - 1.2, 27.1, 3.3, 2.6, 2);
  addMansardRoof(mesh, towerBase[0] + 3.8, towerBase[1] - 3.8, towerBase[2] + 3.2, towerBase[3] - 3.2, 30.4, 2.2, 2.8, 1.9);
  mesh
    .box(centerX, 32.4, -7.9, 6.2, 1.8, 6.2, 15, schoolBlue)
    .box(centerX, 34.1, -7.9, 6.6, 0.3, 6.6, 15, schoolWhite)
    .box(centerX, 34.4, -7.9, 3.6, 0.6, 3.6, 15, schoolBlue);
  for (const side of [1, -1]) {
    mesh
      .box(centerX + side * 3.1, 34.9, -7.9, 0.08, 0.08, 6.2, 17, schoolDarkMetal)
      .box(centerX, 34.9, -7.9 + side * 3.1, 6.2, 0.08, 0.08, 17, schoolDarkMetal);
  }
  mesh.lathe(
    centerX,
    35,
    -7.9,
    [
      [1.25, 0],
      [1.25, 3.3],
    ],
    18,
    [40, 46, 54],
    {
      segments: 8,
      flat: 1,
      startAngle: PI / 8,
    },
  );
  for (let i = 0; i < 8; i++) {
    const angle = (i * PI) / 4 + PI / 8;
    mesh.box(centerX + cos(angle) * 1.65, 35, -7.9 + sin(angle) * 1.65, 0.55, 3.3, 0.55, 15, i & 1 ? schoolWhite : schoolBlue);
  }
  mesh
    .lathe(
      centerX,
      38.2,
      -7.9,
      [
        [2, 0],
        [2.25, 0.25],
        [2.25, 0.5],
        [1.5, 1.1],
        [1.2, 1.8],
        [0.7, 2.5],
        [0.42, 3.1],
        [0.5, 3.4],
        [0.36, 3.7],
        [0.08, 20],
        [0, 20.1],
      ],
      3,
      schoolRoof,
      {
        segments: 12,
      },
    )
    .ball(centerX, 58.3, -7.9, 0.3, 0.3, 0.3, 11, [255, 190, 70], 8);
  for (const [photoX, y, z] of [
    [668, 25.5, -8],
    [1122, 27, -13],
    [1357, 27, -13],
    [268, 26.5, -6],
    [318, 26.5, -14],
  ]) {
    const x = photoToX(photoX);
    mesh
      .box(x, y, z, 2.2, 1.6, 2.2, 15, schoolBlue)
      .box(x, y + 1.6, z, 1.6, 3.4, 1.6, 15, schoolBlue)
      .box(x, y + 5, z, 2, 0.25, 2, 15, schoolWhite)
      .lathe(
        x,
        y + 5.25,
        z,
        [
          [0.6, 0],
          [0.6, 0.7],
          [1.05, 0.8],
          [0.5, 1.4],
          [0.12, 1.7],
          [0.35, 2.1],
          [0.05, 2.5],
          [0.03, 3.4],
        ],
        17,
        schoolDarkMetal,
        {
          segments: 8,
        },
      );
  }
  const addWingWindows = (ax: number, az: number, bx: number, bz: number, normalX: number, normalZ: number) => {
    const wallLength = vectorLength(bx - ax, bz - az);
    const count = Math.round(wallLength / 3.7);
    for (let i = 0; i < count; i++) {
      const t = (i + 0.5) / count;
      const x = ax + (bx - ax) * t + normalX * 0.06;
      const z = az + (bz - az) * t + normalZ * 0.06;
      const tangentX = normalZ;
      const tangentZ = -normalX;
      for (const [rowY, rowHeight] of fourRows) {
        mesh.addQuad(
          ...([
            [-1, 0],
            [1, 0],
            [1, 1],
            [-1, 1],
          ].map(([across, up]) =>
            mesh.addVertex(
              x + tangentX * across * 0.85,
              rowY + up * rowHeight,
              z + tangentZ * across * 0.85,
              normalX,
              0,
              normalZ,
              18,
              schoolGlass,
              across * 0.85 + i * 3,
              rowY + up * rowHeight,
              191,
            ),
          ) as QuadCorners),
        );
      }
    }
  };
  addWingWindows(-50.4, -42.7, -50.4, 0, -1, 0);
  addWingWindows(-50.4, -42.7, -34.5, -42.7, 0, -1);
  addWingWindows(-34.5, -42, -34.5, -15.8, 1, 0);
  addWingWindows(-19, -15.8, 25, -15.8, 0, -1);
  addWingWindows(25, -41.5, 25, -16.5, -1, 0);
  addWingWindows(25, -41.5, 51, -41.5, 0, -1);
  addWingWindows(50.4, -19.5, 50.4, 0, 1, 0);
  return mesh;
}

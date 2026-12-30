import { addFlatPolygon, addWallSlab } from '../../shared/geometry/relief-primitives.ts';
import { archOutline } from './facade-kit/kit.ts';
import type { MeshBuilder } from '../../shared/geometry/mesh-builder.ts';

const {
  PI: conventPI,
  cos: conventCos,
  sin: conventSin,
  atan2: conventAtan2,
  hypot: conventHypot,
  round: conventRound,
  max: conventMax,
} = Math;

const CONVENT_DEGREES_PER_RADIAN = 180 / conventPI;

const lightBrick = [204, 186, 160];

const darkBrick = [136, 100, 84];

const conventTrim = [196, 178, 152];

const conventPlinth = [150, 112, 100];

const conventRoof = [62, 64, 70];

const conventDome = [58, 60, 68];

const conventGlass = [38, 44, 52];

const conventGold = [255, 190, 70];

const conventOrigin = [-879.4, 3493.2];

const conventHeading = conventAtan2(8.6, 30.4) * CONVENT_DEGREES_PER_RADIAN;

const brickBandHeight = 0.78;

const addStripedWall = (mesh: MeshBuilder, x0: number, x1: number, y0: number, y1: number, z: number) => {
  for (let y = y0; y < y1 - 0.05;) {
    const band = conventRound(y / brickBandHeight);
    const nextY = y1 - (band + 1) * brickBandHeight < 0.2 ? y1 : (band + 1) * brickBandHeight;
    const color = band & 1 ? darkBrick : lightBrick;
    const wallVertex = (x: number, height: number) => mesh.addVertex(x, height, z, 0, 0, 1, 27, color, x, height);
    mesh.addQuad(wallVertex(x0, y), wallVertex(x1, y), wallVertex(x1, nextY), wallVertex(x0, nextY));
    y = nextY;
  }
};

const addStripedDrum = (mesh: MeshBuilder, x: number, z: number, radius: number, y0: number, y1: number, segments: number, options = {}) => {
  for (let y = y0; y < y1 - 0.05;) {
    const band = conventRound(y / brickBandHeight);
    const nextY = y1 - (band + 1) * brickBandHeight < 0.2 ? y1 : (band + 1) * brickBandHeight;
    mesh.lathe(
      x,
      0,
      z,
      [
        [radius, y],
        [radius, nextY],
      ],
      27,
      band & 1 ? darkBrick : lightBrick,
      {
        segments,
        ...options,
      },
    );
    y = nextY;
  }
};

const addConventWindow = (mesh: MeshBuilder, x: number, y: number, width: number, height: number, z: number) => {
  mesh.mute(() => {
    addFlatPolygon(mesh, archOutline(x, y - 0.15, width + 0.36, height + 0.33, width / 2 + 0.18, 5), z + 0.05, conventTrim);
    addWallSlab(mesh, x, y - 0.3, width + 0.7, 0.2, z, z + 0.16, conventTrim);
  });
  addFlatPolygon(mesh, archOutline(x, y, width, height, width / 2, 5), z + 0.09, conventGlass, 18, [2, 3], 191);
};

const addCornice = (mesh: MeshBuilder, x0: number, x1: number, y: number, z: number, height = 0.4, depth = 0.3) =>
  addWallSlab(mesh, (x0 + x1) / 2, y, x1 - x0, height, z - 0.1, z + depth, conventTrim, 15, 7);

/** участок стены с цоколем, карнизами и окнами */
const addConventWall = (mesh: MeshBuilder, from: number[], to: number[], height: number, windowRows: number[][], options = {}) => {
  const wallLength = conventHypot(to[0] - from[0], to[1] - from[1]);
  if (wallLength < 0.6) {
    return;
  }
  mesh.at(from[0], from[1], conventAtan2(to[1] - from[1], to[0] - from[0]) * CONVENT_DEGREES_PER_RADIAN);
  const faceZ = 0.16;
  const margin = 0.16;
  addWallSlab(mesh, wallLength / 2, 0, wallLength + 0.5, 1.1, 0, faceZ + 0.12, conventPlinth, 2, 3);
  addStripedWall(mesh, -margin, wallLength + margin, 1.1, height, faceZ);
  addCornice(mesh, -margin - 0.2, wallLength + margin + 0.2, height - 0.35, faceZ, 0.5);
  if (height > 10) {
    addCornice(mesh, -margin - 0.1, wallLength + margin + 0.1, 8.4, faceZ, 0.25, 0.14);
  }
  if (wallLength < 2.2) {
    return;
  }
  const bays = conventMax(1, conventRound(wallLength / 3.5));
  for (let i = 0; i < bays; i++) {
    for (const [rowY, rowHeight] of windowRows) {
      addConventWindow(mesh, ((i + 0.5) * wallLength) / bays, rowY, 1.15, rowHeight, faceZ);
    }
  }
};

const lowWindowRows = [
  [1.9, 2],
  [5.4, 2.2],
  [9.4, 2.2],
  [12.9, 1.7],
];

const highWindowRows = [
  [1.9, 2],
  [5.4, 2.2],
  [9.4, 2.2],
  [12.9, 2],
  [16, 1.6],
];

/** барабан с окнами, куполом, главкой и крестом */
const addDomedDrum = (mesh: MeshBuilder, x: number, z: number, radius: number, y: number, height: number, segments: number, windows: number, finialScale: number) => {
  const [worldX, worldZ] = mesh.w(x, z);
  const centerX = worldX;
  const centerY = -worldZ;
  const topY = y + height;
  addStripedDrum(mesh, x, z, radius, y, topY, segments);
  mesh
    .lathe(
      x,
      0,
      z,
      [
        [radius + 0.25, y - 0.1],
        [radius + 0.25, y + 0.35],
        [radius, y + 0.45],
      ],
      15,
      conventTrim,
      {
        segments,
      },
    )
    .lathe(
      x,
      0,
      z,
      [
        [radius, topY - 0.5],
        [radius + 0.35, topY - 0.2],
        [radius + 0.35, topY + 0.15],
        [radius * 0.96, topY + 0.3],
      ],
      15,
      conventTrim,
      {
        segments,
      },
    )
    .dome(x, topY + 0.2, z, radius + 0.12, radius * 0.88, 3, conventDome, {
      segments,
    });
  const domeTop = topY + 0.2 + radius * 0.88;
  mesh
    .lathe(
      x,
      domeTop - 0.12,
      z,
      [
        [radius * 0.24, 0],
        [radius * 0.2, 0.5 * finialScale],
        [radius * 0.26, 0.6 * finialScale],
        [0.05, 0.9 * finialScale],
      ],
      3,
      conventDome,
      {
        segments: 8,
      },
    )
    .ball(x, domeTop + 1.15 * finialScale, z, 0.42 * finialScale, 0.42 * finialScale, 0.42 * finialScale, 11, conventGold, 10)
    .cross(x, domeTop + 1.5 * finialScale, z, 1.25 * finialScale);
  for (let i = 0; i < windows; i++) {
    const turn = (i * 360) / windows + conventHeading;
    mesh.at(centerX + conventSin(turn / CONVENT_DEGREES_PER_RADIAN) * 0, centerY, turn);
    const windowWidth = radius * 0.3;
    addConventWindow(mesh, 0, y + 0.75, windowWidth, height - 1.9, radius - 0.02);
    const halfStep = conventPI / windows;
    mesh.lathe(
      conventSin(halfStep) * (radius + 0.02),
      y + 0.5,
      conventCos(halfStep) * (radius + 0.02),
      [
        [0.17, 0],
        [0.17, height - 1.1],
      ],
      15,
      conventTrim,
      {
        segments: 6,
      },
    );
  }
  mesh.at(conventOrigin[0], conventOrigin[1], conventHeading);
};

/** остроконечный полосатый фронтон с кровлей */
const addPointedGable = (mesh: MeshBuilder, width: number, baseY: number, rise: number, backZ: number, frontZ: number, centerX = 0) => {
  const bands = conventRound(rise / brickBandHeight);
  for (let i = 0; i < bands; i++) {
    const t0 = i / bands;
    const t1 = (i + 1) / bands;
    const color = i & 1 ? darkBrick : lightBrick;
    const gableVertex = (t: number, side: number) =>
      mesh.addVertex(
        centerX + ((side * width) / 2) * (1 - t),
        baseY + t * rise,
        frontZ,
        0,
        0,
        1,
        27,
        color,
        ((side * width) / 2) * (1 - t),
        baseY + t * rise,
      );
    if (i < bands - 1) {
      mesh.addQuad(gableVertex(t0, -1), gableVertex(t0, 1), gableVertex(t1, 1), gableVertex(t1, -1));
    } else {
      mesh.indices.push(gableVertex(t0, -1), gableVertex(t0, 1), gableVertex(1, 0));
    }
  }
  for (const side of [1, -1]) {
    mesh
      .face(
        [
          [centerX + side * (width / 2 + 0.4), baseY - 0.2, frontZ + 0.35],
          [centerX + side * (width / 2 + 0.4), baseY - 0.2, backZ],
          [centerX, baseY + rise + 0.3, backZ],
          [centerX, baseY + rise + 0.3, frontZ + 0.35],
        ],
        [side * rise, width / 2, 0],
        3,
        conventRoof,
      )
      .bar(
        centerX + side * (width / 2 + 0.2),
        baseY - 0.05,
        frontZ + 0.12,
        centerX,
        baseY + rise + 0.15,
        frontZ + 0.12,
        0.24,
        15,
        conventTrim,
      );
  }
};

/** вальмовая крыша над прямоугольником */
const addConventHipRoof = (mesh: MeshBuilder, x0: number, x1: number, z0: number, z1: number, y: number, rise: number, insetX: number, insetZ: number) => {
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
    const next = (i + 1) & 3;
    mesh.face(
      [
        [base[i][0], y, base[i][1]],
        [base[next][0], y, base[next][1]],
        [ridge[next][0], y + rise, ridge[next][1]],
        [ridge[i][0], y + rise, ridge[i][1]],
      ],
      [slopeNormals[i][0], 0.5, slopeNormals[i][1]],
      3,
      conventRoof,
    );
  }
  mesh.face(
    ridge.map((point) => [point[0], y + rise, point[1]]),
    [0, 1, 0],
    3,
    conventRoof,
  );
};

/** Иоанновский монастырь: корпуса, собор и пять куполов */
export function addIoannovskyConvent(mesh: MeshBuilder) {
  const addWallRun = (points: number[][], height: number, windowRows: number[][]) => {
    for (let i = 0; i < points.length - 1; i++) {
      addConventWall(mesh, points[i], points[i + 1], height, windowRows);
    }
  };
  addWallRun(
    [
      [-883.4, 3509.2],
      [-879.4, 3493.2],
      [-867.3, 3496.6],
    ],
    17.5,
    highWindowRows,
  );
  addWallRun(
    [
      [-849, 3501.8],
      [-845.4, 3508.4],
      [-846.4, 3512.8],
      [-853.6, 3517.4],
    ],
    15.3,
    lowWindowRows,
  );
  addWallRun(
    [
      [-859, 3520.4],
      [-845.2, 3524],
      [-842.2, 3525.4],
      [-841.2, 3528.4],
      [-839.4, 3538.2],
      [-839.4, 3541.8],
      [-841.6, 3544.6],
      [-844.4, 3546.2],
      [-865.4, 3546.6],
      [-867.2, 3548.6],
      [-866.6, 3579.6],
      [-875.8, 3580],
    ],
    15.3,
    lowWindowRows,
  );
  addWallRun(
    [
      [-876, 3560.6],
      [-882, 3560.6],
      [-888.6, 3553],
      [-889.2, 3536.4],
      [-890.4, 3536.2],
      [-883.4, 3509.2],
    ],
    15.3,
    lowWindowRows,
  );
  addWallRun(
    [
      [-869.4, 3513.2],
      [-872.8, 3527],
      [-861.6, 3529.8],
      [-859, 3520.4],
    ],
    15.3,
    lowWindowRows,
  );
  addWallRun(
    [
      [-875.8, 3580],
      [-908, 3580.4],
      [-908.2, 3561],
      [-876, 3560.6],
    ],
    18.8,
    highWindowRows,
  );
  mesh.at(conventOrigin[0], conventOrigin[1], conventHeading);
  mesh.box(6.3, 15.2, -8.3, 12.6, 2.2, 16.4, 27, darkBrick);
  addConventHipRoof(mesh, -0.5, 12.6, -17, 0.6, 17.5, 1.5, 1.6, 1.6);
  mesh.box(7, 18.6, -8.3, 10, 1.2, 11, 27, lightBrick);
  addConventHipRoof(mesh, 1.6, 12.6, -14.2, -2.4, 19.8, 1.7, 2, 3.6);
  const churchX = 22.1;
  const churchZ = -8.5;
  const churchWidth = 19.4;
  const churchDepth = 18.2;
  const frontZ = churchZ + churchDepth / 2;
  const churchTop = 20;
  const [worldX, worldZ] = mesh.w(churchX, churchZ);
  for (const [turn, faceWidth, faceDepth, faceIndex] of [
    [0, churchWidth, churchDepth, 0],
    [90, churchDepth, churchWidth, 1],
    [180, churchWidth, churchDepth, 2],
    [-90, churchDepth, churchWidth, 3],
  ]) {
    mesh.at(worldX, -worldZ, conventHeading + turn);
    const faceZ = faceDepth / 2;
    const wallBottom = faceIndex == 0 ? 1.1 : 15;
    addStripedWall(mesh, -faceWidth / 2, faceWidth / 2, wallBottom, churchTop, faceZ);
    addCornice(mesh, -faceWidth / 2 - 0.35, faceWidth / 2 + 0.35, churchTop - 0.5, faceZ, 0.6, 0.45);
    addCornice(mesh, -faceWidth / 2 - 0.1, faceWidth / 2 + 0.1, churchTop - 1.3, faceZ, 0.25, 0.2);
    addPointedGable(mesh, 10.4, churchTop, 4.6, 0, faceZ + 0.02);
    if (faceIndex) {
      for (const x of [-2.1, 0, 2.1]) {
        addConventWindow(mesh, x, 15.6, 1.1, 2.9, faceZ);
      }
    } else {
      addWallSlab(mesh, 0, 0, faceWidth + 0.3, 1.1, faceZ - 0.5, faceZ + 0.15, conventPlinth, 2, 3);
      addCornice(mesh, -faceWidth / 2 - 0.1, faceWidth / 2 + 0.1, 8.4, faceZ, 0.35, 0.2);
      for (const pilasterX of [-9.35, -5, 5, 9.35]) {
        addWallSlab(mesh, pilasterX, 1.1, 0.7, 18.4, faceZ, faceZ + 0.26, darkBrick, 27, 1);
        addStripedWall(mesh, pilasterX - 0.35, pilasterX + 0.35, 1.1, 19.5, faceZ + 0.29);
      }
      for (const [x, height] of [
        [-2.1, 5.6],
        [0, 6.6],
        [2.1, 5.6],
      ]) {
        addConventWindow(mesh, x, 9.7, 1.35, height, faceZ);
      }
      for (const [x, height] of [
        [-2, 1.1],
        [-1, 1.8],
        [0, 2.5],
        [1, 1.8],
        [2, 1.1],
      ]) {
        addConventWindow(mesh, x, 20.5, 0.5, height, faceZ + 0.02);
      }
      for (const side of [-1, 1]) {
        const archX = side * 7.2;
        addFlatPolygon(mesh, archOutline(archX, 9.3, 3.7, 8.4, 1.85, 8), faceZ + 0.03, conventTrim);
        addFlatPolygon(mesh, archOutline(archX, 9.3, 3.1, 8.1, 1.55, 8), faceZ + 0.06, darkBrick, 27);
        for (const offsetX of [-0.75, 0.75]) {
          addConventWindow(mesh, archX + offsetX, 9.8, 0.95, 4.4, faceZ + 0.06);
          addConventWindow(mesh, archX + offsetX, 5.2, 0.95, 2.2, faceZ);
          addConventWindow(mesh, archX + offsetX, 1.9, 0.95, 2.2, faceZ);
        }
        addConventWindow(mesh, archX, 15.1, 0.9, 1.2, faceZ + 0.06);
      }
      for (const x of [-3.2, -1.6, 1.6, 3.2]) {
        addConventWindow(mesh, x, 5.2, 0.95, 2.2, faceZ);
        addConventWindow(mesh, x, 1.9, 0.95, 2.2, faceZ);
      }
    }
  }
  mesh.at(conventOrigin[0], conventOrigin[1], conventHeading);
  mesh
    .face(
      [
        [churchX - churchWidth / 2, churchTop - 0.1, frontZ],
        [churchX + churchWidth / 2, churchTop - 0.1, frontZ],
        [churchX + churchWidth / 2, churchTop - 0.1, frontZ - churchDepth],
        [churchX - churchWidth / 2, churchTop - 0.1, frontZ - churchDepth],
      ],
      [0, 1, 0],
      3,
      conventRoof,
    )
    .solid(churchX, churchZ, churchWidth, churchDepth + 0.3);
  {
    const apseOptions = {
      startAngle: -conventPI / 2,
      arc: conventPI,
    };
    const apseX = churchX + churchWidth / 2 - 0.6;
    addStripedDrum(mesh, apseX, churchZ, 5.4, 15.2, 18.9, 18, apseOptions);
    mesh.lathe(
      apseX,
      0,
      churchZ,
      [
        [5.4, 18.6],
        [5.8, 18.8],
        [5.8, 19.2],
        [3, 20.6],
        [0.1, 21],
      ],
      3,
      conventRoof,
      {
        segments: 18,
        ...apseOptions,
      },
    );
    const [apseWorldX, apseWorldZ] = mesh.w(apseX, churchZ);
    for (let i = 0; i < 7; i++) {
      mesh.at(apseWorldX, -apseWorldZ, conventHeading + 90 + (i - 3) * 25);
      addConventWindow(mesh, 0, 15.9, 0.95, 2.1, 5.37);
    }
    mesh.at(conventOrigin[0], conventOrigin[1], conventHeading);
  }
  mesh.box(churchX, churchTop, churchZ, 10.6, 3.4, 10.6, 27, lightBrick).lathe(
    churchX,
    0,
    churchZ,
    [
      [6.2, 23.2],
      [5.2, 24.4],
      [4.6, 25],
    ],
    3,
    conventRoof,
    {
      segments: 16,
    },
  );
  for (const sideX of [-1, 1]) {
    for (const sideZ of [-1, 1]) {
      const x = churchX + sideX * 6.6;
      const z = churchZ + sideZ * 6.1;
      mesh.box(x, churchTop, z, 5.8, 1.1, 5.8, 27, darkBrick).box(x, churchTop + 1.1, z, 6.1, 0.25, 6.1, 15, conventTrim);
      addDomedDrum(mesh, x, z, 2.5, churchTop + 1.35, 5.2, 16, 8, 0.75);
    }
  }
  addDomedDrum(mesh, churchX, churchZ, 4.35, 24.8, 6.4, 24, 12, 1.15);
  addWallRun(
    [
      [-809.6, 3569.2],
      [-804.6, 3564.8],
      [-803.2, 3566.4],
      [-802.2, 3565.4],
      [-798.6, 3568.8],
      [-798.8, 3573.4],
      [-801.2, 3575.8],
      [-805.8, 3575.8],
      [-809.2, 3571.8],
      [-808, 3570.8],
      [-809.6, 3569.2],
    ],
    6.4,
    [[1.7, 2.9]],
  );
  mesh.at(-803.2, 3570.6, conventHeading).lathe(
    0,
    6.2,
    0,
    [
      [4.2, 0],
      [2.9, 1],
    ],
    3,
    conventRoof,
    {
      segments: 12,
    },
  );
  addDomedDrum(mesh, 0, 0, 2.7, 7.1, 4, 16, 8, 0.5);
  return mesh;
}

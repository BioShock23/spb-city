import { vectorLength } from '../math/vector-length.ts';
import type { DrawProp, PropShape } from './prop-shape.ts';

const STONE_TRIM_COLOR = [1, 1, 1, 0.23];

/** вытягивает профиль вдоль окна с изгибом по высоте */
const extrudeProfileAlongX = (mesh: PropShape, profile: number[][], x0: number, x1: number, liftAt: (x: number) => number = () => 0, segments = 1) => {
  const addQuad = (...corners: number[]) => {
    mesh.indices.push(corners[0], corners[1], corners[2], corners[0], corners[2], corners[3]);
  };
  for (let segment = 0; segment < segments; segment++) {
    const xa = x0 + ((x1 - x0) * segment) / segments;
    const xb = x0 + ((x1 - x0) * (segment + 1)) / segments;
    const liftA = liftAt(xa);
    const liftB = liftAt(xb);
    const slope = (liftB - liftA) / (xb - xa) / 1.9;
    for (let point = 0; point < profile.length - 1; point++) {
      const [y0, z0] = profile[point];
      const [y1, z1] = profile[point + 1];
      const edgeLength = vectorLength(y1 - y0, z1 - z0) || 1;
      const normalY = -(z1 - z0) / edgeLength;
      const normalZ = (y1 - y0) / edgeLength;
      const normal = [-slope * normalY, normalY, normalZ];
      addQuad(
        mesh.addVertex([xa, y0 + liftA, z0], normal, STONE_TRIM_COLOR),
        mesh.addVertex([xb, y0 + liftB, z0], normal, STONE_TRIM_COLOR),
        mesh.addVertex([xb, y1 + liftB, z1], normal, STONE_TRIM_COLOR),
        mesh.addVertex([xa, y1 + liftA, z1], normal, STONE_TRIM_COLOR),
      );
    }
  }
  for (const [capX, capDirection] of [
    [x0, -1],
    [x1, 1],
  ]) {
    const capVertices = profile.map(([y, z]) => mesh.addVertex([capX, y + liftAt(capX), z], [capDirection, 0, 0], STONE_TRIM_COLOR));
    for (let i = 1; i < capVertices.length - 1; i++) {
      mesh.indices.push(capVertices[0], capVertices[i], capVertices[i + 1]);
    }
  }
};

const cornicePlateProfile = [
  [0, 0],
  [0, 0.13],
  [0.035, 0.15],
  [0.06, 0.24],
  [0.1, 0.26],
  [0.1, 0.3],
  [0.13, 0.31],
  [0.16, 0],
];

const bracketProfile = [
  [0, 0],
  [0, 0.05],
  [0.05, 0.09],
  [0.13, 0.075],
  [0.2, 0.1],
  [0.27, 0.19],
  [0.3, 0.2],
  [0.3, 0],
];

const pedimentProfile = [
  [0, 0.02],
  [0, 0.2],
  [0.03, 0.22],
  [0.05, 0.29],
  [0.09, 0.31],
  [0.12, 0.02],
];

const buildStraightPediment = (mesh: PropShape) => {
  extrudeProfileAlongX(
    mesh,
    cornicePlateProfile.map(([y, z]) => [y + 0.32, z]),
    -0.5,
    0.5,
  );
  for (const side of [-1, 1]) {
    extrudeProfileAlongX(
      mesh,
      bracketProfile.map(([y2, z2]) => [y2 + 0.03, z2]),
      side * 0.42 - 0.04,
      side * 0.42 + 0.04,
    );
  }
};

/** эллипсоид из широт и долгот для лепнины */
const addEllipsoid = (mesh: PropShape, cx: number, cy: number, cz: number, radiusX: number, radiusY: number, radiusZ: number, columns: number, rows: number) => {
  const previousRing: number[] = [];
  for (let row = 0; row <= rows; row++) {
    const latitude = -Math.PI / 2 + (Math.PI * row) / rows;
    const ring = [];
    for (let column = 0; column <= columns; column++) {
      const longitude = -Math.PI / 2 + (Math.PI * column) / columns;
      const direction = [Math.cos(latitude) * Math.sin(longitude), Math.sin(latitude), Math.cos(latitude) * Math.cos(longitude)];
      ring.push(
        mesh.addVertex(
          [cx + direction[0] * radiusX, cy + direction[1] * radiusY, cz + direction[2] * radiusZ],
          direction,
          STONE_TRIM_COLOR,
        ),
      );
    }
    if (row) {
      for (let i = 0; i < columns; i++) {
        mesh.indices.push(previousRing[i], previousRing[i + 1], ring[i + 1], previousRing[i], ring[i + 1], ring[i]);
      }
    }
    previousRing.splice(0, 99, ...ring);
  }
};

/** замковый камень над окном */
const buildKeystone = (mesh: PropShape) => {
  const addQuad = (a: number[], b: number[], c: number[], d: number[], normal: number[]) => {
    const vertices = [a, b, c, d].map((corner) => mesh.addVertex(corner, normal, STONE_TRIM_COLOR));
    mesh.indices.push(vertices[0], vertices[1], vertices[2], vertices[0], vertices[2], vertices[3]);
  };
  addQuad([-0.12, -0.02, 0.17], [0.12, -0.02, 0.17], [0.19, 0.47, 0.22], [-0.19, 0.47, 0.22], [0, -0.1, 1]);
  addQuad([-0.12, -0.02, 0], [-0.12, -0.02, 0.17], [-0.19, 0.47, 0.22], [-0.19, 0.47, 0], [-1, -0.15, 0]);
  addQuad([0.12, -0.02, 0.17], [0.12, -0.02, 0], [0.19, 0.47, 0], [0.19, 0.47, 0.22], [1, -0.15, 0]);
  addQuad([-0.12, -0.02, 0], [0.12, -0.02, 0], [0.12, -0.02, 0.17], [-0.12, -0.02, 0.17], [0, -1, 0]);
  extrudeProfileAlongX(
    mesh,
    [
      [0.47, 0],
      [0.47, 0.25],
      [0.47 + 0.05, 0.27],
      [0.47 + 0.07, 0],
    ],
    -0.23,
    0.23,
  );
};

/** виды лепнины окон: сандрики, подоконник, замок, маскарон */
export const facadeTrimBuilders: Record<string, DrawProp> = {
  straightPediment: buildStraightPediment,
  triangularPediment: (mesh: PropShape) => {
    buildStraightPediment(mesh);
    const triangularRise = (x: number) => 0.42 * (1 - Math.abs(x) * 2);
    extrudeProfileAlongX(
      mesh,
      pedimentProfile.map(([y, z]) => [y + 0.46, z]),
      -0.52,
      0,
      triangularRise,
    );
    extrudeProfileAlongX(
      mesh,
      pedimentProfile.map(([y2, z2]) => [y2 + 0.46, z2]),
      0,
      0.52,
      triangularRise,
    );
    const front = [0, 0, 1];
    const gableVertices = [
      [-0.5, 0.48, 0.06],
      [0.5, 0.48, 0.06],
      [0, 0.92, 0.06],
    ].map((corner) => mesh.addVertex(corner, front, STONE_TRIM_COLOR));
    mesh.indices.push(...gableVertices);
    addEllipsoid(mesh, 0, 0.62, 0.06, 0.07, 0.1, 0.09, 6, 5);
  },
  curvedPediment: (mesh2: PropShape) => {
    buildStraightPediment(mesh2);
    const arcRise = (x2: number) => 0.4 * Math.sqrt(Math.max(0, 1 - x2 * x2 * 3.7));
    extrudeProfileAlongX(
      mesh2,
      pedimentProfile.map(([y3, z3]) => [y3 + 0.46, z3]),
      -0.52,
      0.52,
      arcRise,
      8,
    );
    const apex = mesh2.addVertex([0, 0.48, 0.06], [0, 0, 1], STONE_TRIM_COLOR);
    let previous;
    for (let step = 0; step <= 8; step++) {
      const x3 = -0.5 + step / 8;
      const vertex = mesh2.addVertex([x3, 0.48 + arcRise(x3), 0.06], [0, 0, 1], STONE_TRIM_COLOR);
      if (step) {
        mesh2.indices.push(apex, previous!, vertex);
      }
      previous = vertex;
    }
    addEllipsoid(mesh2, 0, 0.62, 0.06, 0.09, 0.11, 0.1, 6, 5);
    for (const side of [-1, 1]) {
      addEllipsoid(mesh2, side * 0.2, 0.56, 0.06, 0.09, 0.05, 0.06, 5, 4);
    }
  },
  windowSill: (mesh3: PropShape) => {
    extrudeProfileAlongX(
      mesh3,
      [
        [-0.13, 0],
        [-0.12, 0.1],
        [-0.09, 0.12],
        [-0.075, 0.18],
        [-0.02, 0.2],
        [0, 0.2],
        [0.03, 0],
      ],
      -0.5,
      0.5,
    );
    for (const side2 of [-1, 1]) {
      extrudeProfileAlongX(
        mesh3,
        [
          [-0.3, 0],
          [-0.28, 0.05],
          [-0.2, 0.09],
          [-0.13, 0.15],
          [-0.13, 0],
        ],
        side2 * 0.41 - 0.035,
        side2 * 0.41 + 0.035,
      );
    }
  },
  keystone: buildKeystone,
  mascaron: (mesh4: PropShape) => {
    buildKeystone(mesh4);
    const faceY = 0.24;
    addEllipsoid(mesh4, 0, faceY, 0.2, 0.115, 0.16, 0.1, 8, 8);
    addEllipsoid(mesh4, 0, faceY - 0.01, 0.29, 0.02, 0.05, 0.045, 4, 4);
    addEllipsoid(mesh4, 0, faceY + 0.045, 0.265, 0.085, 0.018, 0.035, 6, 3);
    addEllipsoid(mesh4, 0, faceY - 0.085, 0.27, 0.045, 0.016, 0.03, 5, 3);
    addEllipsoid(mesh4, 0, faceY - 0.17, 0.22, 0.075, 0.08, 0.07, 6, 4);
    for (const side3 of [-1, 1]) {
      addEllipsoid(mesh4, side3 * 0.045, faceY - 0.03, 0.265, 0.035, 0.035, 0.03, 4, 3);
      for (let curl = 0; curl < 4; curl++) {
        addEllipsoid(mesh4, side3 * (0.1 + 0.028 * Math.sin(curl * 1.4)), faceY + 0.13 - curl * 0.085, 0.18, 0.05, 0.055, 0.07, 5, 4);
      }
    }
    addEllipsoid(mesh4, 0, faceY + 0.17, 0.21, 0.09, 0.05, 0.07, 6, 4);
  },
};

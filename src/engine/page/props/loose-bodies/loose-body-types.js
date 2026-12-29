import { makeBoxBodyType, makeCylinderBodyType, prepareBodyType } from '../../math/rigid-body.js';
import { addEllipsoid, mirroredCorners } from './kit.js';

const coneOrange = [0.86, 0.2, 0.03, 0.08];

const ceramicWhite = [0.82, 0.82, 0.8, 0.08];

const blackPlastic = [0.03, 0.032, 0.036, 0.1];

const metalGrey = [0.42, 0.43, 0.44, 0.14];

const chairWood = [0.33, 0.17, 0.07, 0.04];

/** физика и сетки всех свободных предметов по видам */
export const looseBodyTypes = {
  urn: [
    makeCylinderBodyType(11, 0.18, 0.25, 0.77, {
      restitution: 0.22,
      friction: 0.55,
      impactSound: 'metal',
      buoyancy: 1.5,
    }),
    (builder, variant) => {
      const paint = variant & 1 ? [0.075, 0.085, 0.082, 0.12] : [0.26, 0.27, 0.27, 0.12];
      const bottom = -0.385;
      builder.cylinder(
        0,
        bottom,
        0,
        [
          [0.17, 0],
          [0.24, 0.7],
        ],
        paint,
        10,
      );
      builder.cylinder(
        0,
        bottom + 0.7,
        0,
        [
          [0.27, 0],
          [0.27, 0.07],
          [0.225, 0.07],
        ],
        paint.map((channel, c) => (c < 3 ? channel * 0.6 : channel)),
        10,
      );
      builder.cylinder(
        0,
        bottom + 0.1,
        0,
        [
          [0.222, 0.5],
          [0.03, 0.505],
        ],
        [0.02, 0.02, 0.02, 0],
        10,
      );
      for (const bandY of [0.2, 0.42]) {
        builder.cylinder(
          0,
          bottom + bandY,
          0,
          [
            [0.19 + bandY * 0.1, 0],
            [0.205 + bandY * 0.1, 0.012],
            [0.19 + bandY * 0.1, 0.024],
          ],
          paint.map((channel, c) => (c < 3 ? channel * 0.75 : channel)),
          10,
        );
      }
    },
  ],
  kick: [
    prepareBodyType({
      mass: 13,
      size: [0.45, 1, 1],
      restitution: 0.12,
      friction: 0.55,
      impactSound: 'metal',
      buoyancy: 0.7,
      box: [
        [-0.04, -0.27, -0.02, 0.08, 0.045, 0.48],
        [-0.04, 0.16, 0.47, 0.035, 0.44, 0.04],
        [-0.04, 0.63, 0.42, 0.25, 0.03, 0.03],
      ],
      contactPoints: [
        [-0.04, -0.32, 0.5, 0.1],
        [-0.04, -0.32, -0.5, 0.1],
        [0.15, -0.405, -0.12, 0.012],
        [0.04, -0.28, 0.3, 0.03],
        [-0.12, -0.28, 0.3, 0.03],
        [0.04, -0.28, -0.35, 0.03],
        [-0.12, -0.28, -0.35, 0.03],
        [0.2, 0.63, 0.42, 0.025],
        [-0.28, 0.63, 0.42, 0.025],
        [-0.04, 0.2, 0.47, 0.03],
        [-0.04, 0.45, 0.45, 0.03],
      ],
    }),
    (builder, variant) => {
      const paint = variant % 5 < 3 ? [0.86, 0.55, 0.02, 0.1] : [0.6, 0.62, 0.6, 0.1];
      const x = -0.04;
      const y = -0.42;
      builder.box(x, y + 0.12, -0.02, 0.17, 0.05, 0.82, blackPlastic);
      builder.box(x, y + 0.17, -0.02, 0.13, 0.008, 0.7, [0.09, 0.09, 0.1, 0]);
      builder.box(x, y + 0.14, 0.42, 0.06, 0.06, 0.16, paint);
      builder.cylinder(
        x,
        y + 0.18,
        0.47,
        [
          [0.032, 0],
          [0.026, 0.86],
        ],
        paint,
        7,
      );
      builder.cylinder(
        x,
        y + 0.2,
        0.47,
        [
          [0.045, 0],
          [0.045, 0.16],
        ],
        blackPlastic,
        7,
      );
      builder.box(x, y + 1.03, 0.44, 0.5, 0.035, 0.035, blackPlastic);
      for (const side of [-1, 1]) {
        builder.box(x + side * 0.21, y + 1.025, 0.435, 0.1, 0.045, 0.045, [0.015, 0.015, 0.015, 0]);
      }
      builder.box(x, y + 1.05, 0.46, 0.07, 0.05, 0.05, metalGrey);
      builder.box(x + 0.07, y, -0.12, 0.16, 0.015, 0.02, metalGrey);
      for (const wheelZ of [0.5, -0.5]) {
        const rim = [];
        for (let i = 0; i <= 10; i++) {
          const angle = (i / 10) * 2 * Math.PI;
          const cosA = Math.cos(angle);
          const sinA = Math.sin(angle);
          rim.push([
            builder.addVertex([x - 0.022, y + 0.1 + sinA * 0.1, wheelZ + cosA * 0.1], [-0.4, sinA, cosA], blackPlastic),
            builder.addVertex([x + 0.022, y + 0.1 + sinA * 0.1, wheelZ + cosA * 0.1], [0.4, sinA, cosA], blackPlastic),
          ]);
        }
        const hubLeft = builder.addVertex([x - 0.024, y + 0.1, wheelZ], [-1, 0, 0], metalGrey);
        const hubRight = builder.addVertex([x + 0.024, y + 0.1, wheelZ], [1, 0, 0], metalGrey);
        for (let i = 0; i < 10; i++) {
          const [a, b] = rim[i];
          const [c, u] = rim[i + 1];
          builder.indices.push(a, b, u, a, u, c, hubLeft, a, c, hubRight, b, u);
        }
      }
    },
  ],
  cone: [
    prepareBodyType({
      mass: 2.6,
      size: [0.36, 0.5, 0.36],
      restitution: 0.25,
      friction: 0.8,
      impactSound: 'plastic',
      buoyancy: 2.4,
      box: [
        [0, -0.18, 0, 0.17, 0.03, 0.17],
        [0, 0.06, 0, 0.09, 0.22, 0.09],
        [0, 0.36, 0, 0.04, 0.12, 0.04],
      ],
      contactPoints: [...mirroredCorners(0.16, -0.19, 0.16, 0.02), ...mirroredCorners(0.16, -0.16, 0.16, 0.02), [0, 0.47, 0, 0.03]],
      cylinderRings: [
        [0.1, 0.105],
        [0.45, 0.035],
      ],
    }),
    (builder, variant) => {
      builder.box(0, -0.21, 0, 0.36, 0.045, 0.36, blackPlastic);
      const radiusAt = (height) => 0.145 - (0.112 * height) / 0.66;
      for (const [fromY, toY, color] of [
        [0.045, 0.24, coneOrange],
        [0.24, 0.36, ceramicWhite],
        [0.36, 0.48, coneOrange],
        [0.48, 0.56, ceramicWhite],
        [0.56, 0.7, coneOrange],
      ]) {
        builder.cylinder(
          0,
          -0.21,
          0,
          [
            [radiusAt(fromY), fromY],
            [radiusAt(toY), toY],
          ],
          color,
          12,
        );
      }
      builder.cylinder(
        0,
        -0.21,
        0,
        [
          [radiusAt(0.7), 0.7],
          [0.001, 0.702],
        ],
        blackPlastic,
        12,
      );
    },
  ],
  chair: [
    prepareBodyType({
      mass: 4.2,
      size: [0.42, 0.8, 0.42],
      restitution: 0.18,
      friction: 0.5,
      impactSound: 'metal',
      buoyancy: 1.1,
      box: [
        [0, 0.02, 0, 0.2, 0.025, 0.2],
        [0, 0.27, -0.2, 0.2, 0.18, 0.02],
        [0, -0.22, 0, 0.17, 0.2, 0.17],
      ],
      contactPoints: [
        ...mirroredCorners(0.185, -0.43, 0.185, 0.012),
        [0.18, 0.44, -0.21, 0.02],
        [-0.18, 0.44, -0.21, 0.02],
        ...mirroredCorners(0.19, 0.02, 0.19, 0.02),
      ],
    }),
    (builder, variant) => {
      const paint = variant % 3 ? [0.028, 0.05, 0.04, 0.1] : [0.3, 0.03, 0.03, 0.1];
      for (const x of [-0.17, 0.17]) {
        builder.box(x, -0.442, 0.18, 0.022, 0.46, 0.022, paint);
        builder.box(x, -0.442, -0.18, 0.022, 0.89, 0.022, paint);
      }
      for (let i = 0; i < 5; i++) {
        builder.box(0, -0.442 + 0.45, -0.16 + i * 0.08, 0.4, 0.022, 0.062, chairWood);
      }
      for (const y of [0.6, 0.7, 0.8]) {
        builder.box(0, -0.442 + y, -0.185, 0.34, 0.06, 0.016, chairWood);
      }
      for (const z of [-0.18, 0.18]) {
        builder.box(0, -0.442 + 0.2, z, 0.34, 0.016, 0.016, paint);
      }
    },
  ],
  table: [
    prepareBodyType({
      mass: 19,
      size: [0.7, 1.1, 0.7],
      restitution: 0.12,
      friction: 0.55,
      impactSound: 'metal',
      buoyancy: 1.1,
      box: [
        [0, 0.36, 0, 0.33, 0.02, 0.33],
        [0, -0.02, 0, 0.04, 0.36, 0.04],
        [0, -0.34, 0, 0.2, 0.03, 0.2],
        [0, 1.15, 0, 0.03, 0.8, 0.03],
      ],
      contactPoints: [
        ...mirroredCorners(0.2, -0.355, 0.2, 0.012),
        ...mirroredCorners(0.24, 0.36, 0.24, 0.02),
        [1, 1.72, 0, 0.03],
        [-1, 1.72, 0, 0.03],
        [0, 1.72, 1, 0.03],
        [0, 1.72, -1, 0.03],
      ],
      cylinderRings: [[0.36, 0.35]],
    }),
    (builder, variant) => {
      const paint = [0.028, 0.05, 0.04, 0.1];
      builder.cylinder(
        0,
        -0.367,
        0,
        [
          [0.24, 0],
          [0.24, 0.03],
          [0.05, 0.07],
        ],
        paint,
        12,
      );
      builder.cylinder(
        0,
        -0.367 + 0.05,
        0,
        [
          [0.028, 0],
          [0.028, 0.66],
        ],
        paint,
        7,
      );
      builder.cylinder(
        0,
        -0.367 + 0.7,
        0,
        [
          [0.34, 0],
          [0.355, 0.012],
          [0.35, 0.03],
          [0.001, 0.031],
        ],
        [0.55, 0.53, 0.49, 0.12],
        16,
      );
      builder.cylinder(
        0,
        -0.367 + 0.72,
        0,
        [
          [0.019, 0],
          [0.019, 1.76],
        ],
        [0.5, 0.42, 0.3, 0.06],
        6,
      );
      builder.cylinder(
        0.14,
        -0.367 + 0.73,
        0.1,
        [
          [0.03, 0],
          [0.036, 0.07],
          [0.03, 0.07],
        ],
        ceramicWhite,
        7,
      );
      builder.cylinder(
        -0.15,
        -0.367 + 0.73,
        -0.05,
        [
          [0.07, 0],
          [0.075, 0.012],
          [0.001, 0.013],
        ],
        ceramicWhite,
        9,
      );
    },
  ],
  pin: [
    makeCylinderBodyType(0.7, 0.085, 0.05, 0.6, {
      restitution: 0.55,
      friction: 0.5,
      impactSound: 'plastic',
      buoyancy: 2,
      angularDamping: 0.9,
    }),
    (builder, variant) => {
      const white = [0.88, 0.87, 0.83, 0.13];
      builder.cylinder(
        0,
        -0.3,
        0,
        [
          [0.055, 0],
          [0.07, 0.03],
          [0.098, 0.16],
          [0.092, 0.24],
          [0.05, 0.38],
          [0.042, 0.43],
          [0.056, 0.51],
          [0.05, 0.57],
          [0.001, 0.6],
        ],
        white,
        12,
      );
      builder.cylinder(
        0,
        0.1,
        0,
        [
          [0.0475, 0],
          [0.0445, 0.03],
        ],
        [0.75, 0.05, 0.05, 0.13],
        12,
      );
      builder.cylinder(
        0,
        0.055,
        0,
        [
          [0.062, 0],
          [0.054, 0.025],
        ],
        [0.75, 0.05, 0.05, 0.13],
        12,
      );
    },
  ],
  bowl: [
    prepareBodyType({
      mass: 9,
      size: [0.4, 0.4, 0.4],
      ball: 1,
      restitution: 0.2,
      friction: 0.3,
      impactSound: 'plastic',
      buoyancy: 0.8,
      angularDamping: 0.1,
    }),
    (builder, variant) =>
      addEllipsoid(builder, 0.2, (nx, ny, nz, i, j) => (j == 4 || j == 5 ? [0.95, 0.82, 0.2, 0.14] : [0.09, 0.1, 0.4, 0.14]), 16, 10),
  ],
  ball: [
    prepareBodyType({
      mass: 0.43,
      size: [0.23, 0.23, 0.23],
      ball: 1,
      restitution: 0.74,
      friction: 0.55,
      impactSound: 'ball',
      buoyancy: 7,
      angularDamping: 0.35,
    }),
    (builder, variant) => {
      const palette = [
        [
          [0.8, 0.8, 0.78, 0.1],
          [0.02, 0.02, 0.022, 0.1],
        ],
        [
          [0.75, 0.03, 0.03, 0.1],
          [0.03, 0.08, 0.45, 0.1],
        ],
        [
          [0.85, 0.6, 0.03, 0.1],
          [0.04, 0.25, 0.1, 0.1],
        ],
      ][variant % 3];
      addEllipsoid(
        builder,
        0.115,
        (nx, ny, nz, i, j) =>
          variant % 3 ? (j > 2 && j < 7 ? palette[0] : palette[1]) : (i * 5 + j * 3) % 7 < 2 && j > 0 && j < 9 ? palette[1] : palette[0],
        14,
        9,
      );
    },
  ],
  box: [
    makeBoxBodyType(3.2, 0.52, 0.4, 0.4, {
      restitution: 0.12,
      friction: 0.65,
      impactSound: 'box',
      buoyancy: 3,
    }),
    (builder, variant) => {
      const cardboard = [
        [0.42, 0.27, 0.14, 0],
        [0.46, 0.31, 0.17, 0],
        [0.36, 0.23, 0.12, 0],
      ][variant % 3];
      builder.box(0, -0.2, 0, 0.52, 0.4, 0.4, cardboard);
      builder.box(0, -0.19, 0, 0.522, 0.392, 0.06, [0.5, 0.42, 0.26, 0.08]);
      if (variant & 1) {
        builder.box(0.12, -0.06, 0, 0.1, 0.12, 0.404, [0.7, 0.68, 0.62, 0]);
      }
    },
  ],
  bottle: [
    makeCylinderBodyType(0.45, 0.036, 0.03, 0.26, {
      restitution: 0.3,
      friction: 0.35,
      impactSound: 'glass',
      buoyancy: 2.4,
      angularDamping: 1.2,
    }),
    (builder, variant) => {
      const glassColor = [
        [0.03, 0.13, 0.05, 0.14],
        [0.16, 0.07, 0.02, 0.14],
        [0.4, 0.5, 0.48, 0.14],
      ][variant % 3];
      builder.cylinder(
        0,
        -0.13,
        0,
        [
          [0.03, 0],
          [0.036, 0.01],
          [0.036, 0.15],
          [0.014, 0.2],
          [0.014, 0.25],
          [0.001, 0.252],
        ],
        glassColor,
        9,
      );
      builder.cylinder(
        0,
        -0.09,
        0,
        [
          [0.0368, 0],
          [0.0368, 0.07],
        ],
        [0.7, 0.66, 0.5, 0],
        9,
      );
      builder.cylinder(
        0,
        0.115,
        0,
        [
          [0.0155, 0],
          [0.0155, 0.015],
          [0.001, 0.016],
        ],
        [0.5, 0.4, 0.1, 0.12],
        7,
      );
    },
  ],
  lit: [
    makeBoxBodyType(0.06, 0.11, 0.1, 0.11, {
      restitution: 0.15,
      friction: 0.7,
      impactSound: '',
      buoyancy: 3.5,
      angularDamping: 3,
      isWindblown: 1,
    }),
    (builder, variant) => {
      if (variant % 4 == 0) {
        builder.cylinder(
          0,
          -0.05,
          0,
          [
            [0.03, 0],
            [0.04, 0.1],
            [0.036, 0.1],
            [0.028, 0.02],
          ],
          [0.75, 0.74, 0.7, 0],
          8,
        );
      } else if (variant % 4 == 1) {
        builder.cylinder(
          0,
          -0.055,
          0,
          [
            [0.026, 0],
            [0.032, 0.006],
            [0.032, 0.1],
            [0.026, 0.11],
            [0.001, 0.108],
          ],
          [
            [0.6, 0.04, 0.04, 0.14],
            [0.05, 0.2, 0.5, 0.14],
          ][(variant >> 2) & 1],
          8,
        );
      } else {
        addEllipsoid(
          builder,
          0.055,
          (nx, ny, nz, i, j) => {
            const shade = 0.5 + (0.22 * ((i * 7 + j * 5) % 4)) / 3;
            return variant % 4 == 2 ? [shade, shade, shade * 0.96, 0] : [shade * 0.75, shade * 0.5, shade * 0.28, 0];
          },
          6,
          4,
        );
      }
    },
  ],
  melon: [
    prepareBodyType({
      mass: 3.6,
      size: [0.27, 0.27, 0.27],
      ball: 1,
      restitution: 0.16,
      friction: 0.6,
      impactSound: 'box',
      buoyancy: 1.5,
    }),
    (builder, variant) =>
      addEllipsoid(builder, 0.135, (nx, ny, nz, i, j) => (i & 1 ? [0.035, 0.13, 0.025, 0.13] : [0.13, 0.3, 0.05, 0.13]), 16, 9),
  ],
  half: [
    prepareBodyType({
      mass: 1.6,
      size: [0.26, 0.13, 0.26],
      restitution: 0.15,
      friction: 0.6,
      impactSound: '',
      buoyancy: 1.6,
      angularDamping: 1.4,
      box: [[0, -0.03, 0, 0.1, 0.05, 0.1]],
      contactPoints: [
        [0, -0.105, 0, 0.02],
        [0.085, -0.06, 0, 0.03],
        [-0.085, -0.06, 0, 0.03],
        [0, -0.06, 0.085, 0.03],
        [0, -0.06, -0.085, 0.03],
        [0.1, 0.03, 0.05, 0.02],
        [-0.1, 0.03, 0.05, 0.02],
        [0, 0.03, -0.11, 0.02],
      ],
    }),
    (builder, variant) => {
      const rindColor = [0.05, 0.17, 0.03, 0.12];
      const segments = 14;
      const rings = 5;
      const grid = [];
      for (let j = 0; j <= rings; j++) {
        for (let i = 0; i <= segments; i++) {
          const phi = (i / segments) * 2 * Math.PI;
          const theta = ((j / rings) * Math.PI) / 2;
          const radius = 0.13 + (j == 0 ? 0.008 * Math.sin(i * 2.7 + variant) : 0);
          const nx = Math.cos(phi) * Math.cos(theta);
          const ny = -Math.sin(theta);
          const nz = Math.sin(phi) * Math.cos(theta);
          grid.push(builder.addVertex([nx * radius, 0.05 + ny * 0.13, nz * radius], [nx, ny, nz], rindColor));
        }
      }
      for (let j = 0; j < rings; j++) {
        for (let i = 0; i < segments; i++) {
          const a = j * (segments + 1) + i;
          builder.indices.push(grid[a], grid[a + segments + 2], grid[a + 1], grid[a], grid[a + segments + 1], grid[a + segments + 2]);
        }
      }
      const center = builder.addVertex([0, 0.045, 0], [0, 1, 0], [0.72, 0.035, 0.03, 0.13]);
      let previousRing = [];
      for (let i = 0; i <= segments; i++) {
        const angle = (i / segments) * 2 * Math.PI;
        const ringVertex = (radius, y, color) =>
          builder.addVertex([Math.cos(angle) * radius, y, Math.sin(angle) * radius], [0, 1, 0], color);
        const flesh = ringVertex(0.108, 0.052 + 0.008 * Math.sin(i * 3 + variant), [0.7, 0.03, 0.03, 0.13]);
        const pith = ringVertex(0.118, 0.052, [0.72, 0.75, 0.5, 0.1]);
        const rindEdge = ringVertex(0.13, 0.05, rindColor);
        if (previousRing.length) {
          builder.indices.push(
            center,
            previousRing[0],
            flesh,
            previousRing[0],
            previousRing[1],
            pith,
            previousRing[0],
            pith,
            flesh,
            previousRing[1],
            previousRing[2],
            rindEdge,
            previousRing[1],
            rindEdge,
            pith,
          );
        }
        previousRing = [flesh, pith, rindEdge];
      }
      for (let i = 0; i < 7; i++) {
        const angle = i * 0.9 + variant;
        builder.box(Math.cos(angle) * 0.07, 0.05, Math.sin(angle) * 0.07, 0.008, 0.006, 0.014, [0.02, 0.015, 0.01, 0.1]);
      }
    },
  ],
  snow: [
    prepareBodyType({
      mass: 0.16,
      size: [0.1, 0.1, 0.1],
      ball: 1,
      restitution: 0.05,
      friction: 0.9,
      impactSound: 'snow',
      buoyancy: 1.1,
    }),
    (builder, variant) =>
      addEllipsoid(
        builder,
        0.052,
        (nx, ny, nz, i, j) => {
          const shade = 0.8 + 0.08 * ((i * 7 + j * 3) % 3);
          return [shade, shade, shade * 1.03, 0];
        },
        8,
        6,
      ),
  ],
  bag: [
    prepareBodyType({
      mass: 0.05,
      size: [0.32, 0.44, 0.2],
      ball: 1,
      restitution: 0.05,
      friction: 0.5,
      impactSound: '',
      buoyancy: 6,
      angularDamping: 0,
    }),
    (builder, variant) => {
      const bagColor = variant & 1 ? [0.72, 0.13, 0.11, 0.1] : [0.8, 0.82, 0.84, 0.1];
      const stripeColor = variant & 1 ? [0.8, 0.78, 0.74, 0.1] : [0.16, 0.32, 0.62, 0.1];
      const grid = [];
      const segments = 16;
      const rings = 7;
      for (let j = 0; j <= rings; j++) {
        for (let i = 0; i <= segments; i++) {
          const angle = (i / segments) * 2 * Math.PI;
          const t = j / rings;
          const crease = (i % segments) * 1.7 + j * 2.3 + variant;
          const bulge = (j == 0 ? 0.55 : 0.86 + 0.2 * Math.sin(t * 2.6)) * (1 + 0.1 * Math.sin(crease) + 0.07 * Math.sin(crease * 2.7));
          const cosA = Math.cos(angle);
          const sinA = Math.sin(angle);
          const squarish = (c) => Math.sign(c) * Math.pow(Math.abs(c), 0.6);
          grid.push(
            builder.addVertex(
              [
                squarish(cosA) * 0.145 * bulge,
                -0.23 + t * 0.35 + 0.012 * Math.sin(crease * 1.3),
                squarish(sinA) * 0.06 * bulge * (j == rings ? 0.3 : 1),
              ],
              [cosA + 0.5 * Math.sin(crease * 1.9), (t - 0.5) * -0.8 + 0.4 * Math.cos(crease), sinA + 0.5 * Math.cos(crease * 2.3)],
              j > 2 && j < 5 ? stripeColor : bagColor,
            ),
          );
        }
      }
      for (let j = 0; j < rings; j++) {
        for (let i = 0; i < segments; i++) {
          const a = j * (segments + 1) + i;
          builder.indices.push(grid[a], grid[a + segments + 2], grid[a + 1], grid[a], grid[a + segments + 1], grid[a + segments + 2]);
        }
      }
      for (const side of [-1, 1]) {
        for (const face of [1, -1]) {
          let previousPair = 0;
          for (let i = 0; i <= 8; i++) {
            const angle = (i / 8) * Math.PI;
            const cosA = Math.cos(angle);
            const sinA = Math.sin(angle);
            const y = 0.09 + sinA * 0.17;
            const z = 0.012 * face + side * 0.03 * sinA * sinA + 0.012 * Math.sin(i * 1.9 + side);
            const x = side * (0.088 + 0.02 * sinA);
            const pair = [0, 1].map((k) =>
              builder.addVertex([x + cosA * (k ? 0.05 : 0.024), y - (k ? 0 : 0.03 * sinA), z], [cosA * 0.4, 0.3 * sinA, face], bagColor),
            );
            if (i) {
              if (face > 0) {
                builder.indices.push(previousPair[0], previousPair[1], pair[1], previousPair[0], pair[1], pair[0]);
              } else {
                builder.indices.push(previousPair[0], pair[1], previousPair[1], previousPair[0], pair[0], pair[1]);
              }
            }
            previousPair = pair;
          }
        }
      }
    },
  ],
  goal: [
    prepareBodyType({
      mass: 46,
      size: [2.5, 1.3, 0.8],
      restitution: 0.12,
      friction: 0.9,
      impactSound: 'metal',
      buoyancy: 0.5,
      box: [
        [-1.2, 0, 0.35, 0.035, 0.62, 0.035],
        [1.2, 0, 0.35, 0.035, 0.62, 0.035],
        [0, 0.6, 0.35, 1.2, 0.035, 0.035],
        [0, 0, -0.38, 1.2, 0.6, 0.03],
        [-1.2, -0.1, 0, 0.02, 0.5, 0.36],
        [1.2, -0.1, 0, 0.02, 0.5, 0.36],
      ],
      contactPoints: [
        ...mirroredCorners(1.18, -0.6, 0.36, 0.02),
        [1.18, 0.6, 0.35, 0.03],
        [-1.18, 0.6, 0.35, 0.03],
        [1.18, 0.5, -0.36, 0.02],
        [-1.18, 0.5, -0.36, 0.02],
      ],
    }),
    (builder, variant) => {
      const postColor = [0.84, 0.84, 0.82, 0.12];
      const netColor = [0.62, 0.64, 0.66, 0];
      for (const side of [-1, 1]) {
        builder.box(side * 1.2, -0.62, 0.35, 0.07, 1.24, 0.07, postColor);
        builder.box(side * 1.2, -0.62, -0.02, 0.035, 0.035, 0.74, postColor);
        builder.box(side * 1.2, -0.62, -0.38, 0.035, 1.16, 0.035, postColor);
      }
      builder.box(0, 0.56, 0.35, 2.47, 0.07, 0.07, postColor);
      builder.box(0, -0.62, -0.38, 2.4, 0.035, 0.035, postColor);
      builder.box(0, 0.52, -0.38, 2.4, 0.03, 0.03, postColor);
      for (let i = -7; i <= 7; i++) {
        builder.box(i * 0.15, -0.6, -0.38, 0.008, 1.12, 0.008, netColor);
      }
      for (let i = 1; i < 8; i++) {
        builder.box(0, -0.6 + i * 0.14, -0.38, 2.36, 0.008, 0.008, netColor);
        for (const side of [-1, 1]) {
          builder.box(side * 1.2, -0.6 + i * 0.14, -0.02, 0.008, 0.008, 0.72, netColor);
        }
      }
      for (let i = 1; i < 5; i++) {
        for (const side of [-1, 1]) {
          builder.box(side * 1.2, -0.6, 0.35 - i * 0.145, 0.008, 1.12, 0.008, netColor);
        }
      }
    },
  ],
  clod: [
    prepareBodyType({
      mass: 0.9,
      size: [0.24, 0.24, 0.24],
      ball: 1,
      restitution: 0.05,
      friction: 0.9,
      impactSound: 'snow',
      buoyancy: 1.4,
      angularDamping: 1.6,
    }),
    (builder, variant) =>
      addEllipsoid(
        builder,
        0.12,
        (nx, ny, nz, i, j) => {
          const shade = 0.74 + (0.12 * ((i * 7 + j * 3 + variant) % 4)) / 3;
          return [shade, shade, shade * 1.04, 0];
        },
        9,
        6,
        0,
        0,
        0,
        0.86,
      ),
  ],
  snowmanBase: [
    prepareBodyType({
      mass: 38,
      size: [0.86, 0.86, 0.86],
      ball: 1,
      restitution: 0.02,
      friction: 0.9,
      impactSound: 'snow',
      buoyancy: 1.4,
      angularDamping: 2.6,
    }),
    (builder, variant) =>
      addEllipsoid(
        builder,
        0.43,
        (nx, ny, nz, i, j) => {
          const shade = 0.76 + (0.07 * ((i * 5 + j * 7) % 4)) / 3;
          return [shade, shade, shade * 1.04, 0];
        },
        16,
        11,
      ),
  ],
  snowmanTorso: [
    prepareBodyType({
      mass: 17,
      size: [0.62, 0.62, 0.62],
      ball: 1,
      restitution: 0.02,
      friction: 0.9,
      impactSound: 'snow',
      buoyancy: 1.4,
      angularDamping: 2.6,
    }),
    (builder, variant) => {
      addEllipsoid(
        builder,
        0.31,
        (nx, ny, nz, i, j) => {
          const shade = 0.77 + (0.07 * ((i * 5 + j * 7) % 4)) / 3;
          return [shade, shade, shade * 1.04, 0];
        },
        14,
        10,
      );
      for (const buttonY of [-0.1, 0.03, 0.15]) {
        addEllipsoid(builder, 0.026, () => [0.02, 0.02, 0.022, 0], 6, 4, 0, buttonY, Math.sqrt(0.096 - buttonY * buttonY) + 0.004);
      }
      for (const side of [-1, 1]) {
        builder.cylinder(0, 0, 0, [], [0, 0, 0, 0], 3);
        for (let i = 0; i < 5; i++) {
          builder.box(side * (0.29 + i * 0.09), 0.08 + i * 0.035, 0.02, 0.1, 0.022, 0.022, [0.09, 0.05, 0.025, 0]);
        }
        builder.box(side * 0.62, 0.25, 0.05, 0.02, 0.12, 0.02, [0.09, 0.05, 0.025, 0]);
        builder.box(side * 0.66, 0.22, -0.02, 0.12, 0.02, 0.02, [0.09, 0.05, 0.025, 0]);
      }
    },
  ],
  snowmanHead: [
    prepareBodyType({
      mass: 7,
      size: [0.44, 0.44, 0.44],
      ball: 1,
      restitution: 0.03,
      friction: 0.9,
      impactSound: 'snow',
      buoyancy: 1.4,
      angularDamping: 2.4,
    }),
    (builder, variant) => {
      addEllipsoid(
        builder,
        0.22,
        (nx, ny, nz, i, j) => {
          const shade = 0.78 + (0.07 * ((i * 5 + j * 7) % 4)) / 3;
          return [shade, shade, shade * 1.04, 0];
        },
        14,
        9,
      );
      for (const side of [-1, 1]) {
        addEllipsoid(builder, 0.022, () => [0.015, 0.015, 0.017, 0.1], 6, 4, side * 0.075, 0.05, 0.205);
      }
      for (let i = 0; i < 4; i++) {
        builder.box(0, -0.012 - i * 0.002, 0.2 + i * 0.05, 0.05 - i * 0.012, 0.05 - i * 0.012, 0.055, [0.85, 0.28, 0.03, 0]);
      }
      for (let i = -2; i < 3; i++) {
        addEllipsoid(
          builder,
          0.012,
          () => [0.015, 0.015, 0.017, 0.1],
          5,
          3,
          i * 0.032,
          -0.085 + Math.abs(i) * 0.012,
          0.2 - Math.abs(i) * 0.006,
        );
      }
      const hatColor = variant & 1 ? [0.55, 0.04, 0.04, 0.1] : [0.06, 0.14, 0.3, 0.1];
      builder.cylinder(
        0,
        0.12,
        -0.02,
        [
          [0.17, 0],
          [0.165, 0.02],
          [0.125, 0.25],
          [0.001, 0.252],
        ],
        hatColor,
        12,
      );
    },
  ],
};

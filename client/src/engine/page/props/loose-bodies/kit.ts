import { prepareBodyType } from '../../math/rigid-body.ts';
import type { DrawProp, PropShape } from '../../../shared/geometry/prop-shape.ts';
import type { BodySpec, BodyType } from '../../math/rigid-body.ts';

/** Тип тела и его модель; variant выбирает окраску. */
export type LooseBodyType = [type: BodyType, build: (builder: PropShape, variant: number) => void];

/** Вид предметов на улице: из каких тел собран и сколько штук завести для слабых и обычных устройств. */
export interface LooseGroup {
  kind: number;
  b: string[];
  unitCounts: number[];
  showRadius?: number;
  /** 1: только летом, 2: только зимой */
  season?: number;
}

/** добавить в сетку сферу или сплюснутый эллипсоид */
export const addEllipsoid = (
  builder: PropShape,
  radius: number,
  colorAt: (nx: number, ny: number, nz: number, i: number, j: number) => number[],
  segments = 14, rings = 9, cx = 0, cy = 0, cz = 0, squash = 1) => {
  const grid: number[] = [];
  for (let j = 0; j <= rings; j++) {
    for (let i = 0; i <= segments; i++) {
      const phi = (i / segments) * 2 * Math.PI;
      const theta = (j / rings) * Math.PI;
      const nx = Math.cos(phi) * Math.sin(theta);
      const ny = Math.cos(theta);
      const nz = Math.sin(phi) * Math.sin(theta);
      grid.push(
        builder.addVertex([cx + nx * radius, cy + ny * radius * squash, cz + nz * radius], [nx, ny, nz], colorAt(nx, ny, nz, i, j)),
      );
    }
  }
  for (let j = 0; j < rings; j++) {
    for (let i = 0; i < segments; i++) {
      const a = j * (segments + 1) + i;
      builder.indices.push(grid[a], grid[a + 1], grid[a + segments + 2], grid[a], grid[a + segments + 2], grid[a + segments + 1]);
    }
  }
};

export const mirroredCorners = (x: number, y: number, z: number, radius: number) => [
  [x, y, z, radius],
  [-x, y, z, radius],
  [x, y, -z, radius],
  [-x, y, -z, radius],
];

const limbBodyType = (mass: number, radius: number, partLength: number, overrides: Partial<BodySpec> = {}) =>
  prepareBodyType({
    mass,
    size: [radius * 2.2, partLength, radius * 2.2],
    restitution: 0.15,
    friction: 0.5,
    impactSound: 'plastic',
    buoyancy: 2.2,
    angularDamping: 1.6,
    box: [[0, 0, 0, radius * 0.85, partLength / 2, radius * 0.85]],
    contactPoints: [
      [0, partLength / 2 - radius, 0, radius],
      [0, -partLength / 2 + radius, 0, radius],
    ],
    ...overrides,
  });

const mannequinColor = [0.74, 0.68, 0.6, 0.12];

const limbMesh =
  (bottomRadius: number, topRadius: number, partLength: number, color = mannequinColor) =>
  (builder: PropShape) => {
    builder.cylinder(
      0,
      -partLength / 2,
      0,
      [
        [0.001, 0],
        [bottomRadius * 0.8, 0.01],
        [bottomRadius, bottomRadius * 0.6],
        [topRadius, partLength - topRadius * 0.6],
        [topRadius * 0.8, partLength - 0.01],
        [0.001, partLength],
      ],
      color,
      9,
    );
  };

/** части манекена: тип, физика, сетка, положение */
export const mannequinParts: [name: string, type: BodyType, build: DrawProp, origin: number[]][] = [
  [
    'pel',
    prepareBodyType({
      mass: 9,
      size: [0.32, 0.22, 0.22],
      restitution: 0.15,
      friction: 0.5,
      impactSound: 'plastic',
      buoyancy: 2.2,
      angularDamping: 1.4,
      box: [[0, 0, 0, 0.15, 0.1, 0.1]],
      contactPoints: mirroredCorners(0.09, -0.03, 0.04, 0.07).concat(mirroredCorners(0.09, 0.04, 0.04, 0.06)),
    }),
    (builder: PropShape) =>
      builder.cylinder(
        0,
        -0.12,
        0,
        [
          [0.001, 0],
          [0.09, 0.01],
          [0.15, 0.07],
          [0.145, 0.13],
          [0.12, 0.24],
        ],
        mannequinColor,
        12,
        1.08,
        0.75,
      ),
    [0, 0.95, 0],
  ],
  [
    'tor',
    prepareBodyType({
      mass: 16,
      size: [0.36, 0.5, 0.24],
      restitution: 0.15,
      friction: 0.5,
      impactSound: 'plastic',
      buoyancy: 2.2,
      angularDamping: 1.4,
      box: [[0, 0, 0, 0.17, 0.22, 0.1]],
      contactPoints: mirroredCorners(0.1, 0.15, 0.03, 0.07).concat(mirroredCorners(0.07, -0.18, 0.03, 0.06)),
    }),
    (builder: PropShape) => {
      builder.cylinder(
        0,
        -0.24,
        0,
        [
          [0.11, 0],
          [0.115, 0.06],
          [0.16, 0.26],
          [0.17, 0.38],
          [0.13, 0.45],
          [0.05, 0.48],
          [0.045, 0.55],
        ],
        mannequinColor,
        14,
        1.1,
        0.68,
      );
      builder.cylinder(
        0,
        -0.245,
        0,
        [
          [0.125, 0],
          [0.13, 0.06],
          [0.172, 0.26],
          [0.182, 0.38],
          [0.14, 0.445],
        ],
        [0.5, 0.04, 0.12, 0.05],
        14,
        1.1,
        0.7,
      );
    },
    [0, 1.29, 0],
  ],
  [
    'hd',
    prepareBodyType({
      mass: 4,
      size: [0.18, 0.24, 0.2],
      restitution: 0.25,
      friction: 0.5,
      impactSound: 'plastic',
      buoyancy: 2.4,
      angularDamping: 1.4,
      box: [[0, 0, 0, 0.08, 0.11, 0.09]],
      contactPoints: [
        [0, 0.03, 0, 0.095],
        [0, -0.06, 0.01, 0.075],
      ],
    }),
    (builder: PropShape) => addEllipsoid(builder, 0.1, () => mannequinColor, 12, 9, 0, 0.01, 0.005, 1.28),
    [0, 1.72, 0],
  ],
  ['ua', limbBodyType(2, 0.045, 0.3), limbMesh(0.038, 0.048, 0.3), [0.215, 1.33, 0]],
  ['fa', limbBodyType(1.4, 0.038, 0.32), limbMesh(0.024, 0.038, 0.32), [0.23, 1.02, 0.02]],
  ['ua', limbBodyType(2, 0.045, 0.3), limbMesh(0.038, 0.048, 0.3), [-0.215, 1.33, 0]],
  ['fa', limbBodyType(1.4, 0.038, 0.32), limbMesh(0.024, 0.038, 0.32), [-0.23, 1.02, 0.02]],
  ['th', limbBodyType(5, 0.07, 0.44), limbMesh(0.054, 0.078, 0.44), [0.09, 0.68, 0]],
  [
    'sn',
    limbBodyType(3.4, 0.05, 0.46, {
      contactPoints: [
        [0, 0.18, 0, 0.05],
        [0, -0.19, 0, 0.04],
        [0, -0.2, 0.12, 0.03],
      ],
    }),
    (builder: PropShape) => {
      limbMesh(0.034, 0.052, 0.44)(builder);
      builder.box(0, -0.235, 0.05, 0.08, 0.05, 0.23, mannequinColor);
    },
    [0.09, 0.235, 0],
  ],
  ['th', limbBodyType(5, 0.07, 0.44), limbMesh(0.054, 0.078, 0.44), [-0.09, 0.68, 0]],
  [
    'sn',
    limbBodyType(3.4, 0.05, 0.46, {
      contactPoints: [
        [0, 0.18, 0, 0.05],
        [0, -0.19, 0, 0.04],
        [0, -0.2, 0.12, 0.03],
      ],
    }),
    (builder: PropShape) => {
      limbMesh(0.034, 0.052, 0.44)(builder);
      builder.box(0, -0.235, 0.05, 0.08, 0.05, 0.23, mannequinColor);
    },
    [-0.09, 0.235, 0],
  ],
];

export const looseGroups: LooseGroup[] = [
  {
    kind: 0,
    b: ['urn'],
    unitCounts: [20, 40],
    showRadius: 80,
  },
  {
    kind: 1,
    b: ['kick'],
    unitCounts: [14, 34],
    showRadius: 80,
    season: 1,
  },
  {
    kind: 2,
    b: ['cone'],
    unitCounts: [12, 24],
    showRadius: 70,
  },
  {
    kind: 3,
    b: ['chair'],
    unitCounts: [12, 30],
    showRadius: 55,
    season: 1,
  },
  {
    kind: 4,
    b: ['table'],
    unitCounts: [4, 10],
    showRadius: 60,
    season: 1,
  },
  {
    kind: 5,
    b: ['ball'],
    unitCounts: [3, 7],
    showRadius: 70,
  },
  {
    kind: 6,
    b: ['box'],
    unitCounts: [8, 20],
    showRadius: 60,
  },
  {
    kind: 7,
    b: ['bottle'],
    unitCounts: [6, 12],
    showRadius: 28,
  },
  {
    kind: 8,
    b: mannequinParts.map((part, i) => 'm' + i),
    unitCounts: [1, 2],
    showRadius: 60,
  },
  {
    kind: 14,
    b: ['bag'],
    unitCounts: [1, 3],
  },
  {
    kind: 17,
    b: ['pin'],
    unitCounts: [10, 10],
    showRadius: 60,
  },
  {
    kind: 16,
    b: ['bowl'],
    unitCounts: [1, 1],
    showRadius: 70,
  },
  {
    kind: 15,
    b: ['goal'],
    unitCounts: [1, 1],
    showRadius: 80,
  },
  {
    kind: 13,
    b: ['clod'],
    unitCounts: [6, 14],
    showRadius: 45,
    season: 2,
  },
  {
    kind: 9,
    b: ['snowmanBase', 'snowmanTorso', 'snowmanHead'],
    unitCounts: [2, 5],
    showRadius: 80,
    season: 2,
  },
  {
    kind: -1,
    b: ['lit'],
    unitCounts: [8, 24],
  },
];

export const groupIndexByKind: number[] = [];

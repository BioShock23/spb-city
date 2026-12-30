import { vectorLength } from '../../shared/math/vector-length.ts';
import { addEllipsoid, darkTrimColor } from './car-models.ts';
import { addLoftSurface, chromeColor, linspace } from './car-models/kit.ts';
import { clamp, lerp } from '../../shared/math/scalar.ts';
import type { PropShape } from '../../shared/geometry/prop-shape.ts';
import type { Flag } from '../../shared/math/scalar.ts';
import type { BuildPropGeometry, PropGeometries } from '../props/prop-geometries.ts';

const { PI, sin, cos, max, min, abs, pow } = Math;

const shipWhite = [0.6, 0.61, 0.6, 0.451];

const deckWood = [0.2, 0.13, 0.075, 0.5];

const mastMetal = [0.55, 0.56, 0.57, 0.5];

const hullBottomRed = [0.3, 0.03, 0.022, 0.451];

const glowColor = (r: number, g: number, b: number) => [r, g, b, 0.7];

type BoxTail = [width: number, height: number, depth: number, color: number[], topDepthScale?: number, topWidthScale?: number];

type CylinderTail = [profile: number[][], color: number[], segmentCount?: number, scaleX?: number, scaleZ?: number];

type LoftTail = [color: number[], withCaps?: Flag];

interface HullStyle {
  bow?: number;
  bowRake?: number;
  sternWidth?: number;
  sheer?: number;
  sternSheer?: number;
  /** пояс под палубой: верх, низ, цвет */
  band?: [top: number, bottom: number, color: number[]];
  rim?: number[];
  rail?: number;
  railStart?: number;
  bottomColor?: number[];
  deckColor?: number[];
}

interface DeckhouseStyle {
  frontRake?: number;
  /** низ окон в долях высоты */
  a?: number;
  /** верх окон */
  b?: number;
  windowOffset?: number;
  paneCount?: number;
  top?: number[];
}

/** корпус судна с палубой, поясами и леерами */
function addHull(mesh: PropShape, hullLength: number, beam: number, freeboard: number, hullColor: number[], style: HullStyle, isLow: Flag) {
  const bowSharpness = style.bow || 2.4;
  const sternWidth = style.sternWidth ?? 0.8;
  const sheer = style.sheer ?? 0.8;
  const rake = style.bowRake ?? 0.12;
  const halfBeamAt = (u: number) => (beam / 2) * (u > 0 ? max(0.015, 1 - pow(u, bowSharpness)) : 1 - (1 - sternWidth) * pow(-u, 3));
  const deckHeightAt = (u: number) => freeboard + (u > 0 ? sheer * pow(u, 2.2) : (style.sternSheer ?? 0.2) * u * u);
  const zAt = (u: number, heightFraction: number) =>
    ((u * hullLength) / 2) * (1 - (u > 0 ? rake * pow(u, 3) * (1 - heightFraction) : -0.03 * (1 - heightFraction)));
  const stations = isLow ? [-1, -0.4, 0.3, 0.75, 1] : [...linspace(-1, 0.2, 6), 0.4, 0.56, 0.7, 0.8, 0.88, 0.94, 0.98, 1];
  const sideSurface = (side: number) => (u: number, y: number) => {
    const heightRatio = clamp((y + 0.7) / (deckHeightAt(u) + 0.7), 0, 1);
    return [
      side * halfBeamAt(u) * (0.72 + 0.28 * pow(heightRatio, 0.55)) * (u > 0.6 ? lerp(1, 0.55 + 0.45 * heightRatio, (u - 0.6) / 0.4) : 1),
      y,
      zAt(u, heightRatio),
    ];
  };
  for (const side of [1, -1]) {
    const surface = sideSurface(side);
    const addStrake = (yFrom: (u: number) => number, yTo: (u: number) => number, color: number[], inflate = 0) =>
      addLoftSurface(
        mesh,
        stations,
        isLow ? [0, 1] : [0, 0.5, 1],
        (u: number, v: number) => surface(u, lerp(yFrom(u), yTo(u), v)),
        color,
        [0, 0, 0],
        inflate,
      );
    addStrake(
      () => -0.7,
      () => 0.16,
      style.bottomColor || hullBottomRed,
    );
    addStrake(() => 0.16, deckHeightAt, hullColor);
    if (style.band && !isLow) {
      addStrake(
        (u: number) => deckHeightAt(u) - style.band![1],
        (u: number) => deckHeightAt(u) - style.band![0],
        style.band![2],
        0.012,
      );
    }
    if (!isLow) {
      addStrake(
        (u: number) => deckHeightAt(u) - 0.1,
        (u: number) => deckHeightAt(u) + 0.06,
        style.rim || darkTrimColor,
        0.03,
      );
    }
    if (!isLow && style.rail) {
      const posts = style.rail;
      for (let i = 0; i <= posts; i++) {
        const u = lerp(style.railStart ?? -0.96, 0.95, i / posts);
        const point = surface(u, deckHeightAt(u));
        mesh.box(point[0] * 0.96, point[1], point[2] * 0.99, 0.03, 0.85, 0.03, mastMetal);
      }
      for (const railHeight of [0.45, 0.84]) {
        addLoftSurface(
          mesh,
          linspace(style.railStart ?? -0.96, 0.95, posts),
          [0, 1],
          (u: number, v: number) => {
            const point = surface(u, deckHeightAt(u));
            return [point[0] * 0.96, point[1] + railHeight + v * 0.03, point[2] * 0.99];
          },
          mastMetal,
          [0, 0, 0],
        );
      }
    }
  }
  addLoftSurface(
    mesh,
    stations,
    [-1, 1],
    (u: number, v: number) => [v * halfBeamAt(u) * 0.985, deckHeightAt(u) - 0.04, zAt(u, 1)],
    style.deckColor || deckWood,
    [0, -5, 0],
  );
  addLoftSurface(
    mesh,
    [-1, 1],
    [-0.7, 0.16, deckHeightAt(-1)],
    (x: number, y: number) => {
      const point = sideSurface(1)(-1, y);
      return [point[0] * x, y, point[2]];
    },
    hullColor,
    [0, 0, 0],
  );
  return {
    w: halfBeamAt,
    deckHeightAt,
    z: zAt,
  };
}

const shipWindowUv = (u: number, v: number) => [u / 40, v / 4, 0.85, 0.3];

/** рубка с окнами и крышей */
function addDeckhouse(mesh: PropShape, z: number, y: number, width: number, height: number, houseLength: number, color: number[], style: DeckhouseStyle, isLow: Flag) {
  const halfLength = houseLength / 2;
  const rake = style.frontRake ?? 0.25;
  const windowBottom = style.a ?? 0.38;
  const windowTop = style.b ?? 0.86;
  const windowUv = shipWindowUv(halfLength, y - 0.95 + (style.windowOffset || 0));
  const sidePoint = (side: number, t: number) => [((side * width) / 2) * (1 - 0.05 * t), y + height * t, 0];
  for (const side of [1, -1]) {
    addLoftSurface(
      mesh,
      [-halfLength, halfLength],
      [0, 1],
      (offsetZ: number, t: number) => [sidePoint(side, t)[0], y + height * t, z + offsetZ - (offsetZ > 0 ? rake * height * t : -0.08 * height * t)],
      color,
      [0, y, z],
    );
    const panes = style.paneCount || max(1, Math.round(houseLength / 1.7));
    for (let i = 0; i < (isLow ? 1 : panes); i++) {
      const paneCount = isLow ? 1 : panes;
      const from = -halfLength + 0.18 + ((houseLength - 0.5 - rake * height * 0.6) * (i + 0.05)) / paneCount;
      const to = -halfLength + 0.18 + ((houseLength - 0.5 - rake * height * 0.6) * (i + 0.95)) / paneCount;
      addLoftSurface(
        mesh,
        [from, to],
        [windowBottom, windowTop],
        (offsetZ: number, t: number) => [sidePoint(side, t)[0], y + height * t, z + offsetZ],
        windowUv,
        [0, y, z],
        0.014,
      );
    }
  }
  for (const end of [1, -1]) {
    const wallPoint = (x: number, t: number) => [
      x * (1 - 0.05 * t),
      y + height * t,
      z + end * halfLength - (end > 0 ? rake * height * t : -0.08 * height * t),
    ];
    addLoftSurface(mesh, [-width / 2, width / 2], [0, 1], wallPoint, color, [0, y, z]);
    for (const [x0, x1] of isLow
      ? [[-0.92, 0.92]]
      : [
          [-0.93, -0.34],
          [-0.3, 0.3],
          [0.34, 0.93],
        ]) {
      addLoftSurface(mesh, [(x0 * width) / 2, (x1 * width) / 2], [windowBottom, windowTop], wallPoint, windowUv, [0, y, z], 0.014);
    }
  }
  mesh.box(0, y + height, z - rake * height * 0.35, width + 0.25, 0.09, houseLength + 0.2 - rake * height * 0.6, style.top || color);
}

const addPassenger = (mesh: PropShape, x: number, y: number, z: number, seed: number, isSeated?: Flag) => {
  const coatColor = [
    [0.05, 0.09, 0.2],
    [0.3, 0.06, 0.05],
    [0.4, 0.36, 0.28],
    [0.07, 0.2, 0.13],
    [0.2, 0.21, 0.23],
    [0.42, 0.28, 0.06],
  ][seed % 6];
  const bodyHeight = isSeated ? 0.55 : 0.95;
  mesh.cylinder(
    x,
    y,
    z,
    [
      [0.13, 0],
      [0.17, bodyHeight * 0.55],
      [0.2, bodyHeight],
      [0.07, bodyHeight + 0.12],
    ],
    [...coatColor, 0.5],
    6,
    1,
    0.7,
  );
  addEllipsoid(mesh, x, y + bodyHeight + 0.25, z, 0.1, 0.13, 0.11, [0.42, 0.27, 0.19, 0.5], 6, 4);
  addEllipsoid(
    mesh,
    x,
    y + bodyHeight + 0.31,
    z - 0.02,
    0.11,
    0.1,
    0.115,
    seed % 3 ? [0.05, 0.035, 0.025, 0.5] : [0.25, 0.16, 0.07, 0.5],
    6,
    3,
  );
};

const addFlagstaff = (mesh: PropShape, x: number, y: number, z: number, scale = 1) => mesh.box(x, y, z, 0.03, 1.25 * scale, 0.03, mastMetal);

const addNavigationLights = (mesh: PropShape, x: number, y: number, z: number, mastLight?: number[]) => {
  mesh.box(x, y, z, 0.1, 0.12, 0.2, glowColor(1, 0.03, 0.02));
  mesh.box(-x, y, z, 0.1, 0.12, 0.2, glowColor(0.03, 1, 0.25));
  if (mastLight) {
    mesh.box(0, mastLight[0], mastLight[1], 0.14, 0.14, 0.14, glowColor(1, 0.95, 0.8));
  }
};

const addTireFender = (mesh: PropShape, x: number, y: number, z: number) => {
  const side = Math.sign(x);
  for (let i = 0; i < 8; i++) {
    const angle = (i / 8) * 2 * PI;
    mesh.box(x, y + sin(angle) * 0.3 - 0.08, z + cos(angle) * 0.3, 0.16, 0.17, 0.2, [0.02, 0.02, 0.022, 0.5]);
  }
};

const addStringLights = (mesh: PropShape, x: number, y: number, zFrom: number, zTo: number, count: number) => {
  for (let i = 0; i < count; i++) {
    for (const side of [1, -1]) {
      mesh.box(side * x, y, lerp(zFrom, zTo, i / (count - 1)), 0.07, 0.07, 0.07, glowColor(1, 0.72, 0.38));
    }
  }
};

/** прогулочный катер с пассажирами на открытой палубе */
function buildExcursionBoat(mesh: PropShape, isLow: Flag) {
  addHull(
    mesh,
    16,
    4.1,
    0.95,
    [0.5, 0.51, 0.5, 0.451],
    {
      band: [0.14, 0.42, [0.02, 0.09, 0.24, 0.451]],
      sternWidth: 0.86,
      sheer: 0.45,
      bow: 2.6,
    },
    isLow,
  );
  addDeckhouse(
    mesh,
    1.2,
    0.9,
    3.3,
    1.25,
    7.4,
    shipWhite,
    {
      windowOffset: -0.62,
      a: 0.2,
      b: 0.88,
      frontRake: 0.7,
    },
    isLow,
  );
  if (!isLow) {
    for (let row = 0; row < 5; row++) {
      for (const side of [1, -1]) {
        const z = -3.2 - row * 0.95;
        mesh.box(side * 0.82, 0.92, z, 1.1, 0.42, 0.42, [0.24, 0.13, 0.06, 0.5]);
        mesh.box(side * 0.82, 1.3, z - 0.2, 1.1, 0.4, 0.06, [0.24, 0.13, 0.06, 0.5]);
        for (const x of [0.55, 1.08]) {
          if ((row * 7 + (side > 0 ? 3 : 0) + (x > 1 ? 1 : 0)) % 4) {
            addPassenger(mesh, side * x, 1.32, z, row * 3 + (side > 0 ? 1 : 4) + (x > 1 ? 2 : 0), 1);
          }
        }
      }
    }
    addPassenger(mesh, 0.75, 1, -7.3, 5);
    addFlagstaff(mesh, 0, 1, -7.8, 0.9);
    addStringLights(mesh, 1.62, 2.24, -2.2, 4, 9);
    mesh.box(0, 1, 7, 0.5, 0.12, 0.3, darkTrimColor);
  }
  addNavigationLights(mesh, 1.5, 2.26, 2.6, [2.3, 0.5]);
}

/** двухъярусный прогулочный теплоход */
function buildCruiseShip(mesh: PropShape, isLow: Flag) {
  addHull(
    mesh,
    36,
    6.6,
    1.5,
    shipWhite,
    {
      band: [0.3, 0.62, [0.02, 0.1, 0.3, 0.451]],
      sternWidth: 0.84,
      sheer: 1,
      bow: 2.8,
      rail: 22,
      railStart: 0.62,
    },
    isLow,
  );
  addDeckhouse(
    mesh,
    -2.2,
    1.5,
    5.7,
    2.35,
    25,
    shipWhite,
    {
      frontRake: 0.35,
      a: 0.26,
      b: 0.8,
    },
    isLow,
  );
  addDeckhouse(
    mesh,
    5.2,
    1.5 + 2.44,
    4.2,
    2.1,
    7,
    shipWhite,
    {
      frontRake: 0.45,
      a: 0.38,
      b: 0.85,
    },
    isLow,
  );
  mesh.box(0, 1.5 + 2.44, -2.6, 6.3, 0.1, 25.4, [0.42, 0.43, 0.43, 0.5]);
  mesh.box(0, 1.5 + 4.6, -7.6, 5.9, 0.1, 15.6, [0.5, 0.5, 0.48, 0.5]);
  if (!isLow) {
    for (let i = 0; i < 8; i++) {
      for (const side of [1, -1]) {
        mesh.box(side * 2.85, 1.5 + 2.5, -15 + i * 2.15, 0.07, 2.1, 0.07, mastMetal);
      }
    }
    for (const side of [1, -1]) {
      for (const y of [0.45, 0.95]) {
        mesh.box(side * 3.02, 1.5 + 2.5 + y, -6.7, 0.035, 0.035, 17.2, mastMetal);
      }
    }
    for (let i = 0; i < 15; i++) {
      const side = i % 2 ? 1 : -1;
      addPassenger(mesh, side * (1.1 + ((i * 37) % 10) / 8), 1.5 + 2.54, -14.6 + i * 0.98, i, i % 3);
    }
    mesh.box(0, 1.5 + 4.7, 3.6, 0.09, 2.6, 0.09, mastMetal);
    mesh.box(0, 1.5 + 6.4, 3.6, 1.5, 0.05, 0.05, mastMetal);
    mesh.box(0, 1.5 + 5.6, 3.8, 1, 0.1, 0.18, chromeColor);
    addFlagstaff(mesh, 0, 1.5 + 0.2, -17.6, 1.4);
    addStringLights(mesh, 2.9, 1.5 + 4.52, -15.2, 0, 14);
    addStringLights(mesh, 2.9, 1.5 + 2.36, -14, 9.6, 18);
    for (const side of [1, -1]) {
      for (let i = 0; i < 3; i++) {
        const z = -12 + i * 8.5;
        addTireFender(mesh, side * 3.36, 0.85, z);
      }
    }
    for (const side of [1, -1]) {
      mesh.cylinder(
        side * 2.2,
        1.5 + 0.05,
        11.5,
        [
          [0.3, 0],
          [0.32, 0.5],
          [0.05, 0.52],
        ],
        [0.6, 0.12, 0.02, 0.5],
        8,
      );
    }
  }
  addNavigationLights(mesh, 1.9, 1.5 + 4.66, 6.4, [1.5 + 7.3, 3.6]);
}

/** теплоход на подводных крыльях типа «Метеор» */
function buildHydrofoil(mesh: PropShape, isLow: Flag) {
  const lifted: PropShape = {
    ...mesh,
    indices: mesh.indices,
    addVertex: (point, normal, material) => mesh.addVertex([point[0], point[1] + 1.15, point[2]], normal, material),
  };
  lifted.box = (x, y: number, ...rest) => mesh.box(x, y + 1.15, ...rest);
  lifted.cylinder = (x, y: number, ...rest) => mesh.cylinder(x, y + 1.15, ...rest);
  addHull(
    lifted,
    34,
    4.9,
    1.45,
    shipWhite,
    {
      band: [0.55, 0.85, [0.02, 0.12, 0.4, 0.451]],
      sternWidth: 0.74,
      sheer: 0.75,
      bow: 1.9,
      bowRake: 0.3,
      rim: shipWhite,
      deckColor: shipWhite,
      bottomColor: [0.35, 0.36, 0.37, 0.451],
    },
    isLow,
  );
  const roofHeightAt = (u: number) =>
    1.5 + 1.45 * pow(max(0, 1 - pow(abs((u + 0.12) / 0.92), 4)), 0.6) + 0.95 * Math.exp(-pow((u - 0.36) / 0.13, 2));
  const cabinHalfWidthAt = (u: number) => 2.15 * pow(max(0, 1 - pow(abs((u + 0.08) / 0.98), 5)), 0.5);
  const cabinSurface = (side: number) => (u: number, v: number) => {
    const angle = (v * PI) / 2;
    return [side * cabinHalfWidthAt(u) * pow(cos(angle), 0.45), 1.4 + (roofHeightAt(u) - 1.4) * pow(sin(angle), 0.8), u * 16.6];
  };
  const stations = isLow ? [-0.98, -0.6, 0.1, 0.36, 0.6, 0.88] : linspace(-0.98, 0.88, 26);
  for (const side of [1, -1]) {
    addLoftSurface(lifted, stations, isLow ? [0, 0.5, 1] : linspace(0, 1, 6), cabinSurface(side), shipWhite, [0, 1, 0]);
    const windowUv = shipWindowUv(15, 1.55);
    for (const [from, to, count] of [
      [-0.86, -0.42, 6],
      [-0.36, 0.2, 8],
      [0.5, 0.74, 3],
    ]) {
      for (let i = 0; i < (isLow ? 1 : count); i++) {
        const panes = isLow ? 1 : count;
        const u0 = lerp(from, to, (i + 0.08) / panes);
        const u1 = lerp(from, to, (i + 0.92) / panes);
        addLoftSurface(lifted, [u0, u1], [0.26, 0.42, 0.52], cabinSurface(side), windowUv, [0, 1, 0], 0.02);
      }
    }
    addLoftSurface(lifted, linspace(0.4, 0.5, 3), [0.56, 0.7, 0.84], cabinSurface(side), [0.012, 0.013, 0.015, 0.451], [0, 1, 0], 0.02);
    if (!isLow) {
      addLoftSurface(lifted, linspace(-0.9, 0.8, 12), [0.1, 0.16], cabinSurface(side), [0.3, 0.03, 0.03, 0.451], [0, 1, 0], 0.012);
    }
  }
  for (const z of [10.5, -11.5]) {
    for (const side of [1, -1]) {
      mesh.box(side * 1.75, -0.5, z, 0.16, 1.9, 0.9, darkTrimColor);
      mesh.loft(
        [
          [
            [0, -0.52, z - 0.5],
            [0, -0.4, z - 0.5],
            [0, -0.4, z + 0.5],
            [0, -0.52, z + 0.5],
          ].map((point) => [point[0] + side * 0.1, point[1], point[2]]),
          [
            [0, -0.3, z - 0.4],
            [0, -0.2, z - 0.4],
            [0, -0.2, z + 0.4],
            [0, -0.3, z + 0.4],
          ].map((point) => [side * 3.5, point[1], point[2]]),
        ],
        darkTrimColor,
        1,
      );
    }
  }
  if (!isLow) {
    lifted.box(0, 3.95, 5, 0.07, 1.7, 0.07, mastMetal);
    lifted.box(0, 5.1, 5, 1.1, 0.05, 0.05, mastMetal);
    addFlagstaff(lifted, 0, 1.6, -16.2, 1.2);
  }
  addNavigationLights(lifted, 2, 3, 7, [5.7, 5]);
}

/** буксир с трубой и покрышками */
function buildTugboat(mesh: PropShape, isLow: Flag, offsetZ = 0) {
  const shifted: PropShape = offsetZ
    ? {
        indices: mesh.indices,
        addVertex: (point: number[], normal: number[], material: number[]) => mesh.addVertex([point[0], point[1], point[2] + offsetZ], normal, material),
        box: (x: number, y: number, z: number, ...rest: BoxTail) => mesh.box(x, y, z + offsetZ, ...rest),
        cylinder: (x: number, y: number, z: number, ...rest: CylinderTail) => mesh.cylinder(x, y, z + offsetZ, ...rest),
        loft: (sections: number[][][], ...rest: LoftTail) =>
          mesh.loft(
            sections.map((section: number[][]) => section.map((point: number[]) => [point[0], point[1], point[2] + offsetZ])),
            ...rest,
          ),
      }
    : mesh;
  const orange = [0.52, 0.17, 0.03, 0.451];
  addHull(
    shifted,
    19,
    6,
    1.25,
    [0.02, 0.022, 0.026, 0.451],
    {
      band: [0.02, 0.2, [0.5, 0.5, 0.48, 0.451]],
      sternWidth: 0.86,
      sheer: 1.3,
      bow: 2.6,
      rail: 10,
      railStart: -0.96,
      deckColor: [0.16, 0.05, 0.035, 0.5],
    },
    isLow,
  );
  addDeckhouse(
    shifted,
    1,
    1.2,
    4.2,
    2.2,
    8,
    orange,
    {
      frontRake: 0.06,
      a: 0.5,
      b: 0.84,
      top: shipWhite,
    },
    isLow,
  );
  addDeckhouse(
    shifted,
    2.4,
    3.5,
    3.3,
    2.15,
    3.6,
    shipWhite,
    {
      frontRake: -0.12,
      a: 0.42,
      b: 0.88,
      top: orange,
    },
    isLow,
  );
  shifted.cylinder(
    0,
    3.5,
    -1.3,
    [
      [0.62, 0],
      [0.55, 1.7],
      [0.55, 1.72],
    ],
    orange,
    isLow ? 6 : 14,
    1,
    1.3,
  );
  shifted.cylinder(
    0,
    4.55,
    -1.3,
    [
      [0.6, 0],
      [0.58, 0.4],
    ],
    [0.02, 0.02, 0.022, 0.5],
    isLow ? 6 : 14,
    1,
    1.3,
  );
  if (!isLow) {
    shifted.box(0, 5.7, 2, 0.1, 3, 0.1, orange);
    shifted.box(0, 7.6, 2, 1.7, 0.07, 0.07, orange);
    shifted.box(0, 6.4, 2.2, 1.1, 0.12, 0.2, shipWhite);
    for (let i = 0; i < 5; i++) {
      for (const side of [1, -1]) {
        addTireFender(shifted, side * (2.98 - (i > 3 ? 0.5 : 0)), 0.85, -7 + i * 3);
      }
    }
    for (let i = 0; i < 3; i++) {
      addTireFender(shifted, (i - 1) * 1.1, 1.6, 8.6);
    }
    shifted.box(0, 1.2, -5.2, 1.1, 0.9, 0.8, [0.05, 0.055, 0.06, 0.5]);
    addFlagstaff(shifted, 0, 1.4, -9, 1.1);
    addPassenger(shifted, 1.5, 1.2, -6.6, 1);
  }
  addNavigationLights(shifted, 1.6, 5.76, 3.2, [8.6, 2]);
}

/** баржа с песком и толкающий буксир */
function buildSandBarge(mesh: PropShape, isLow: Flag) {
  const sandColor = [0.3, 0.22, 0.12, 0.5];
  const hullColor = [0.05, 0.075, 0.1, 0.451];
  const offsetZ = 8;
  const shiftedVertex = (point: number[], normal: number[], material: number[]) => mesh.addVertex([point[0], point[1], point[2] + offsetZ], normal, material);
  const shifted: Pick<PropShape, 'indices' | 'addVertex' | 'box'> & Partial<PropShape> = {
    indices: mesh.indices,
    addVertex: shiftedVertex,
    box: (x: number, y: number, z: number, ...rest: BoxTail) => mesh.box(x, y, z + offsetZ, ...rest),
  };
  addHull(
    shifted as PropShape,
    46,
    9.4,
    1.5,
    hullColor,
    {
      sternWidth: 1,
      bow: 9,
      sheer: 0.3,
      bowRake: 0.07,
      deckColor: [0.1, 0.105, 0.11, 0.5],
    },
    isLow,
  );
  for (const side of [1, -1]) {
    shifted.box(side * 4, 1.45, -1, 0.14, 1.05, 39, [0.24, 0.05, 0.03, 0.5]);
  }
  for (const z of [-20.5, 18.5]) {
    shifted.box(0, 1.45, z, 8, 1.05, 0.14, [0.24, 0.05, 0.03, 0.5]);
  }
  for (let i = 0; i < 4; i++) {
    addLoftSurface(
      shifted as PropShape,
      linspace(0, 2 * PI, isLow ? 6 : 14),
      isLow ? [0, 1] : [0, 0.35, 0.7, 1],
      (angle: number, t: number) => [
        cos(angle) * 3.85 * (1 - t) * (1 + 0.06 * sin(angle * 3 + i)),
        1.5 + 2.5 * pow(t, 0.85) + 0.12 * sin(angle * 5 + i * 2) * (1 - t) * t * 3,
        -15.4 + i * 9.6 + sin(angle) * 4.7 * (1 - t),
      ],
      sandColor,
      [0, 0, -15.4 + i * 9.6],
    );
  }
  if (!isLow) {
    for (const side of [1, -1]) {
      for (const z of [-22, 21]) {
        if (!shifted.cylinder) {
          mesh.cylinder(
            side * 3.4,
            1.5,
            z + offsetZ,
            [
              [0.16, 0],
              [0.16, 0.5],
              [0.22, 0.52],
              [0.2, 0.62],
            ],
            darkTrimColor,
            8,
          );
        }
      }
    }
  }
  mesh.box(4.1, 2.5, 24, 0.12, 0.14, 0.14, glowColor(1, 0.03, 0.02));
  mesh.box(-4.1, 2.5, 24, 0.12, 0.14, 0.14, glowColor(0.03, 1, 0.25));
  buildTugboat(mesh, isLow, -25);
}

/** яхта с парусами или с убранными */
function buildSailboat(mesh: PropShape, isLow: Flag, isFurled?: Flag) {
  addHull(
    mesh,
    10.6,
    3.2,
    1.05,
    shipWhite,
    {
      band: [0.2, 0.3, [0.03, 0.08, 0.22, 0.451]],
      sternWidth: 0.62,
      sheer: 0.35,
      bow: 2,
      bowRake: 0.16,
      rail: 7,
      railStart: -0.8,
    },
    isLow,
  );
  addDeckhouse(
    mesh,
    0.9,
    1.05 - 0.1,
    1.7,
    0.55,
    3.6,
    shipWhite,
    {
      frontRake: 1.1,
      a: 0.35,
      b: 0.75,
      windowOffset: -1.3,
    },
    isLow,
  );
  mesh.cylinder(
    0,
    1.05,
    1,
    [
      [0.075, 0],
      [0.05, 12.2],
    ],
    mastMetal,
    isLow ? 4 : 8,
  );
  mesh.box(0, 1.05 + 1.05, -1.35, 0.09, 0.11, 4.5, mastMetal);
  mesh.box(0, 1.05 + 6.4, 1, 1.7, 0.04, 0.05, mastMetal);
  const addSail = (tack: number[], clew: number[], head: number[], color: number[], belly: number) => {
    for (const side of [1, -1]) {
      addLoftSurface(
        mesh,
        isLow ? [0, 1] : linspace(0, 1, 7),
        isLow ? [0, 1] : linspace(0, 0.985, 7),
        (u: number, v: number) => {
          const s = u * (1 - v);
          const point = [0, 1, 2].map((axis) => tack[axis] + (clew[axis] - tack[axis]) * s + (head[axis] - tack[axis]) * v);
          point[0] += belly * sin(min(1, u + 0.05) * PI * 0.8) * (1 - v) * sin(v * 2.4 + 0.6) + side * (isLow ? 0.09 : 0.012);
          return point;
        },
        color,
        [side > 0 ? -30 : 30, 5, 0],
      );
    }
  };
  const sailColor = [0.68, 0.67, 0.62, 0.5];
  if (isFurled) {
    mesh.box(0, 1.05 + 1.13, -1.35, 0.3, 0.26, 4.3, [0.03, 0.07, 0.2, 0.5]);
    mesh.loft(
      [
        [
          [-0.09, 1.05 + 0.6, 4.9],
          [0.09, 1.05 + 0.6, 4.9],
          [0.09, 1.05 + 0.6, 5.1],
          [-0.09, 1.05 + 0.6, 5.1],
        ],
        [
          [-0.05, 1.05 + 10.5, 1.1],
          [0.05, 1.05 + 10.5, 1.1],
          [0.05, 1.05 + 10.5, 1.2],
          [-0.05, 1.05 + 10.5, 1.2],
        ],
      ],
      sailColor,
    );
  } else {
    addSail([0, 1.05 + 1.2, 0.9], [0.85, 1.05 + 1.2, -3.5], [0.05, 1.05 + 12, 0.95], sailColor, 0.75);
    addSail([0, 1.05 + 0.5, 5], [0.75, 1.05 + 0.75, 0.1], [0, 1.05 + 10.6, 1.1], [0.64, 0.64, 0.61, 0.5], 0.8);
  }
  if (!isLow) {
    addPassenger(mesh, 0.5, 1.05 - 0.15, -2.4, 3, 1);
    addPassenger(mesh, -0.6, 1.05 - 0.15, -3, 0, 1);
    addFlagstaff(mesh, 0, 1.05, -5, 0.7);
    for (const side of [1, -1]) {
      mesh.loft(
        [
          [
            [side * 1.35, 1.05, 0.9],
            [side * 1.35 + 0.015, 1.05, 0.9],
            [side * 1.35, 1.05, 0.915],
          ],
          [
            [0, 1.05 + 12, 1],
            [0.015, 1.05 + 12, 1],
            [0, 1.05 + 12, 1.015],
          ],
        ],
        mastMetal,
      );
    }
  }
  addNavigationLights(mesh, 0.5, 1.05 + 0.75, 4.6);
}

/** вёсельная лодка с гребцами */
function buildRowboat(mesh: PropShape, isLow: Flag) {
  const wood = [0.34, 0.2, 0.09, 0.5];
  addHull(
    mesh,
    5.9,
    1.75,
    0.42,
    shipWhite,
    {
      band: [0.02, 0.12, [0.03, 0.16, 0.3, 0.451]],
      sternWidth: 0.62,
      sheer: 0.28,
      bow: 2.1,
      bowRake: 0.14,
      rim: wood,
      deckColor: [0.24, 0.15, 0.075, 0.5],
    },
    isLow,
  );
  for (const z of [1.25, 0.1, -1.15, -2.2]) {
    mesh.box(0, 0.42, z, z < -2 ? 0.95 : 1.5, 0.05, 0.26, wood);
  }
  if (isLow) {
    for (const z of [1.2, 0.05, -2.2]) {
      mesh.box(0, 0.45, z, 0.42, 0.85, 0.3, [0.2, 0.1, 0.07, 0.5]);
    }
    return;
  }
  addPassenger(mesh, 0, 0.45, 1.25, 1, 1);
  addPassenger(mesh, 0, 0.45, 0.1, 4, 1);
  addPassenger(mesh, 0, 0.45, -2.2, 3, 1);
  for (const [z, seed] of [
    [1.25, 1],
    [0.1, 4],
  ]) {
    for (const side of [1, -1]) {
      const color = seed == 1 ? [0.3, 0.06, 0.05, 0.5] : [0.2, 0.21, 0.23, 0.5];
      mesh.loft(
        [
          [
            [side * 0.13, 0.9, z - 0.05],
            [side * 0.21, 0.9, z - 0.05],
            [side * 0.21, 0.98, z],
            [side * 0.13, 0.98, z],
          ],
          [
            [side * 0.2, 0.76, z - 0.52],
            [side * 0.27, 0.76, z - 0.52],
            [side * 0.27, 0.82, z - 0.5],
            [side * 0.2, 0.82, z - 0.5],
          ],
        ],
        color,
        1,
      );
    }
  }
  for (const z of [0.72, -0.43]) {
    for (const side of [1, -1]) {
      mesh.box(side * 0.84, 0.5, z, 0.05, 0.14, 0.07, darkTrimColor);
    }
  }
}

const buildOar = (mesh: PropShape) => {
  const wood = [0.42, 0.27, 0.13, 0.5];
  mesh.box(0.62, -0.02, 0, 2.9, 0.04, 0.045, wood);
  mesh.box(2.25, -0.03, 0, 0.62, 0.035, 0.15, shipWhite);
};

export const FIRST_SHIP_KIND = 19;

/** размеры и ход судна: w полуширина, look на сколько метров смотрит вперёд */
export interface ShipSpec {
  hullLength: number;
  w: number;
  cruiseSpeed: number;
  turnRate: number;
  look: number;
}

/** судно на воде или у причала; у стоящего нет хода и цели */
export interface Ship {
  x: number;
  y: number;
  heading: number;
  /** номер в shipSpecs */
  kind: number;
  speed: number;
  colorSeed: number;
  targetHeading?: number;
  targetSpeed?: number;
  courseTimer?: number;
  roll?: number;
  oarPhase?: number;
  /** сколько секунд стоит, уткнувшись в берег */
  no?: number;
  /** пруд лодки: x, y, радиус, сколько лодок */
  z?: number[];
}

/** все суда на ходу и причаленные */
export interface Ships extends Array<Ship> {
  moor: Ship[];
  /** ставит судно к ближайшему берегу; 1: встало */
  berth: (x: number, y: number, kind: number) => number;
  step: (dt: number, player: { x: number; y: number }) => void;
  /** на воде лёд: ходят только буксиры и баржи */
  ice?: Flag;
  /** круг, где судов не заводить: x, y, радиус */
  no?: number[] | null;
  warm?: number;
  elapsed?: number;
}

export const shipSpecs: (ShipSpec | undefined)[] = [
  {
    hullLength: 16,
    w: 2,
    cruiseSpeed: 4.4,
    turnRate: 0.42,
    look: 30,
  },
  {
    hullLength: 36,
    w: 3.3,
    cruiseSpeed: 5,
    turnRate: 0.13,
    look: 90,
  },
  {
    hullLength: 34,
    w: 3.4,
    cruiseSpeed: 14.5,
    turnRate: 0.2,
    look: 210,
  },
  {
    hullLength: 19,
    w: 3,
    cruiseSpeed: 4.6,
    turnRate: 0.28,
    look: 50,
  },
  {
    hullLength: 66,
    w: 4.7,
    cruiseSpeed: 2.6,
    turnRate: 0.06,
    look: 130,
  },
  {
    hullLength: 10.6,
    w: 1.6,
    cruiseSpeed: 3.2,
    turnRate: 0.2,
    look: 70,
  },
  ,
  {
    hullLength: 5.9,
    w: 0.9,
    cruiseSpeed: 1.5,
    turnRate: 0.35,
    look: 26,
  },
];

const rowboatAreas = [
  [-370, 565, 140, 2],
  [-3990, 4400, 130, 3],
  [-2370, 4400, 90, 2],
];

const shipExclusionZones = [
  [620, -7880, 560],
  [3310, 810, 210],
  [360, -1730, 190],
];

export function registerShips(fleet: PropGeometries, makeMesh: BuildPropGeometry) {
  [
    buildExcursionBoat,
    buildCruiseShip,
    buildHydrofoil,
    buildTugboat,
    buildSandBarge,
    buildSailboat,
    (mesh: PropShape, isLow: Flag) => buildSailboat(mesh, isLow, 1),
  ].forEach((build, i) => {
    fleet.kinds[FIRST_SHIP_KIND + i] = makeMesh((mesh) => build(mesh, 0));
    fleet.kindsLo[FIRST_SHIP_KIND + i] = makeMesh((mesh) => build(mesh, 1));
  });
  rowboatKinds.firstKind = fleet.kinds.length;
  [buildRowboat, buildOar].forEach((build, i) => {
    fleet.kinds[rowboatKinds.firstKind + i] = makeMesh((mesh) => build(mesh, 0));
    fleet.kindsLo[rowboatKinds.firstKind + i] = makeMesh((mesh) => build(mesh, 1));
  });
}

export const rowboatKinds = {
  firstKind: 0,
};

/** появление, курс, причалы и движение судов */
export function createShipTraffic(isWater: (x: number, y: number) => boolean, isBridge: (x: number, y: number) => boolean) {
  const ships = [] as unknown as Ships;
  const { sin, cos } = Math;
  const random = Math.random;
  ships.moor = [];
  const clearDistance = (x: number, y: number, heading: number, spec: ShipSpec = shipSpecs[0]!) => {
    const step = spec === shipSpecs[0] ? 5 : 9;
    const margin = spec.w + 0.8;
    let distance = spec === shipSpecs[0] ? 4 : spec.hullLength * 0.4;
    for (; distance < spec.look; distance += step) {
      const px = x + sin(heading) * distance;
      const py = y + cos(heading) * distance;
      const sideX = cos(heading) * margin;
      const sideY = sin(heading) * margin;
      if (
        !isWater(px + sideX, py - sideY) ||
        !isWater(px - sideX, py + sideY) ||
        ((spec === shipSpecs[5] || spec === shipSpecs[7]) && isBridge(px, py))
      ) {
        break;
      }
    }
    return distance;
  };
  const leadsFarAway = (x: number, y: number, heading: number) => {
    for (const turn of [0, 3.1416]) {
      let px = x;
      let py = y;
      let course = heading + turn;
      for (let i = 0; i < 12; i++) {
        let best = 0;
        let bestCourse = course;
        for (const offset of [0, 0.35, -0.35, 0.8, -0.8, 1.3, -1.3]) {
          const score = clearDistance(px, py, course + offset) - Math.abs(offset) * 2;
          if (score > best) {
            best = score;
            bestCourse = course + offset;
          }
        }
        if (best < 9) {
          break;
        }
        course = bestCourse;
        px += sin(course) * Math.min(best - 4, 20);
        py += cos(course) * Math.min(best - 4, 20);
        if (vectorLength(px - x, py - y) > 180) {
          return true;
        }
      }
    }
    return false;
  };
  const waterDistance = (x: number, y: number, heading: number, maxDistance: number) => {
    let distance = 0;
    for (; distance < maxDistance && isWater(x + sin(heading) * distance, y + cos(heading) * distance); distance += 10) {}
    return distance;
  };
  const chooseKind = (x: number, y: number, heading: number) => {
    const left = waterDistance(x, y, heading + 1.571, 130);
    const right = waterDistance(x, y, heading - 1.571, 130);
    if (ships.ice) {
      return left + right > 60 ? 3 : -1;
    }
    if (left + right < 60 || Math.min(left, right) < 18) {
      return 0;
    }
    let hasBridgeNearby = 0;
    for (let i = 0; i < 8 && !hasBridgeNearby; i++) {
      for (let distance = 60; distance <= 420; distance += 20) {
        if (isBridge(x + sin(i * 0.785) * distance, y + cos(i * 0.785) * distance)) {
          hasBridgeNearby = 1;
          break;
        }
      }
    }
    const roll = random();
    return !hasBridgeNearby && left + right > 200
      ? roll < 0.6
        ? 5
        : roll < 0.75
          ? 2
          : roll < 0.88
            ? 4
            : 1
      : left + right > 110
        ? roll < 0.2
          ? 0
          : roll < 0.5
            ? 1
            : roll < 0.72
              ? 2
              : roll < 0.84
                ? 3
                : 4
        : roll < 0.6
          ? 0
          : 1;
  };
  ships.berth = (x: number, y: number, kind: number) => {
    const spec = shipSpecs[kind]!;
    for (let radius = 0; radius < 90; radius += 4) {
      for (let i = 0; i < 16; i++) {
        const px = x + sin(i * 0.3927) * radius;
        const py = y + cos(i * 0.3927) * radius;
        if (!isWater(px, py)) {
          continue;
        }
        let sumX = 0;
        let sumY = 0;
        for (let i = 0; i < 24; i++) {
          const angle = i * 0.2618;
          if (isWater(px + sin(angle) * 14, py + cos(angle) * 14)) {
            sumX += sin(angle);
            sumY += cos(angle);
          }
        }
        const sumLength = vectorLength(sumX, sumY);
        if (sumLength < 2 || ((sumX /= sumLength), (sumY /= sumLength), kind && waterDistance(px, py, Math.atan2(sumX, sumY), 70) < 50)) {
          continue;
        }
        const heading = Math.atan2(sumX, sumY) + 1.5708;
        for (let offset = 0; offset < 26; offset += 0.5) {
          const mx = px + sumX * offset;
          const my = py + sumY * offset;
          let doesFit = 1;
          for (let along = -1; along <= 1 && doesFit; along += 0.25) {
            if (
              !isWater(
                mx + ((sin(heading) * spec.hullLength) / 2) * along - sumX * (spec.w + 0.5),
                my + ((cos(heading) * spec.hullLength) / 2) * along - sumY * (spec.w + 0.5),
              )
            ) {
              doesFit = 0;
            }
          }
          if (doesFit) {
            ships.moor.push({
              x: mx,
              y: my,
              heading,
              kind,
              speed: 0,
              colorSeed: random(),
            });
            return 1;
          }
        }
      }
    }
    return 0;
  };
  let rowboatCount = 0;
  const spawnRowboats = (player: { x: number; y: number }) => {
    rowboatCount = 0;
    for (const ship of ships) {
      if (ship.kind == 7) {
        rowboatCount++;
      }
    }
    if (!ships.ice) {
      for (const area of rowboatAreas) {
        if (
          vectorLength(area[0] - player.x, area[1] - player.y) > 620 + area[2] ||
          (ships.no && vectorLength(area[0] - ships.no[0], area[1] - ships.no[1]) < ships.no[2] + area[2]) ||
          ships.filter((ship) => ship.z == area).length >= area[3]
        ) {
          continue;
        }
        const angle = random() * 6.283;
        const radius = random() * area[2];
        const x = area[0] + sin(angle) * radius;
        const y = area[1] + cos(angle) * radius;
        if (
          (ships.warm && vectorLength(x - player.x, y - player.y) < 90) ||
          isBridge(x, y) ||
          ships.some((ship) => vectorLength(ship.x - x, ship.y - y) < 20 + shipSpecs[ship.kind]!.hullLength)
        ) {
          continue;
        }
        let isOpen = 1;
        for (let i = 0; i < 8; i++) {
          if (!isWater(x + sin(i * 0.785) * 13, y + cos(i * 0.785) * 13)) {
            isOpen = 0;
          }
        }
        if (isOpen) {
          const heading = random() * 6.283;
          ships.push({
            x,
            y,
            heading,
            kind: 7,
            z: area,
            targetHeading: heading,
            speed: 1,
            courseTimer: 0,
            colorSeed: random(),
            roll: 0,
            oarPhase: random() * 9,
          });
          rowboatCount++;
        }
      }
    }
  };
  ships.step = (dt, player) => {
    let attempts = 0;
    if (ships.ice) {
      for (let i = ships.length; i--;) {
        if (ships[i].kind != 3 && ships[i].kind != 4) {
          ships.splice(i, 1);
        }
      }
    }
    for (spawnRowboats(player); ships.length - rowboatCount < (ships.ice ? 3 : 11) && attempts++ < 4;) {
      const angle = random() * 6.283;
      const distance = (ships.warm ? 200 : 40) + random() * 500;
      const x = player.x + sin(angle) * distance;
      const y = player.y + cos(angle) * distance;
      if ([0, 1, 2, 3, 4, 5].some((i) => !isWater(x + cos(i * 1.05) * 7, y + sin(i * 1.05) * 7))) {
        continue;
      }
      let longest = 0;
      let heading = 0;
      for (let i = 0; i < 12; i++) {
        const free = waterDistance(x, y, i * 0.5236, 90);
        if (free > longest) {
          longest = free;
          heading = i * 0.5236;
        }
      }
      if (
        longest < 18 ||
        vectorLength(x, y - 800) > 9000 ||
        shipExclusionZones.some((zone) => vectorLength(x - zone[0], y - zone[1]) < zone[2]) ||
        !leadsFarAway(x, y, heading) ||
        (ships.no && vectorLength(x - ships.no[0], y - ships.no[1]) < ships.no[2])
      ) {
        continue;
      }
      const kind = chooseKind(x, y, heading);
      if (kind < 0) {
        continue;
      }
      const spec = shipSpecs[kind]!;
      if (!(
        (kind && clearDistance(x, y, heading, spec) < spec.look * 0.6) ||
        ships.some((ship) => vectorLength(ship.x - x, ship.y - y) < 24 + (shipSpecs[ship.kind]!.hullLength + spec.hullLength) * 0.6) ||
        ships.filter((ship) => ship.kind == kind).length >= [7, 3, 2, 2, 1, 6][kind] ||
        ships.moor.some((ship) => vectorLength(ship.x - x, ship.y - y) < 30 + spec.hullLength * 0.5)
      )) {
        ships.push({
          x,
          y,
          heading,
          kind,
          targetHeading: heading,
          speed: spec.cruiseSpeed * 0.7,
          courseTimer: 0,
          colorSeed: random(),
          roll: 0,
        });
      }
    }
    ships.elapsed = (ships.elapsed || 0) + dt;
    if (ships.elapsed > 2) {
      ships.warm = 1;
    }
    for (let i = ships.length - 1; i >= 0; i--) {
      const ship = ships[i];
      const spec = shipSpecs[ship.kind]!;
      ship.courseTimer! -= dt;
      if (ship.courseTimer! < 0) {
        ship.courseTimer = ship.kind ? 0.7 : 0.45;
        let bestScore = -1;
        let bestCourse = ship.heading;
        for (const turn of [0, 0.22, -0.22, 0.5, -0.5, 0.9, -0.9, 1.5, -1.5, 2.3, -2.3]) {
          let score = clearDistance(ship.x, ship.y, ship.heading + turn, spec) - Math.abs(turn) * spec.look * 0.17;
          if (ship.z) {
            const sin2 = sin(ship.heading + turn);
            const cos2 = cos(ship.heading + turn);
            const fromCenter = vectorLength(ship.x - ship.z[0], ship.y - ship.z[1]);
            if (fromCenter > ship.z[2]) {
              score -= 8 + (8 * (sin2 * (ship.x - ship.z[0]) + cos2 * (ship.y - ship.z[1]))) / fromCenter;
            }
            for (const other of ships) {
              if (other !== ship) {
                const dx = other.x - ship.x;
                const dy = other.y - ship.y;
                const distance = vectorLength(dx, dy);
                if (distance < shipSpecs[other.kind]!.hullLength + 30) {
                  score -= 14 * Math.max(0, (sin2 * dx + cos2 * dy) / distance + 0.3);
                }
              }
            }
          }
          if (score > bestScore) {
            bestScore = score;
            bestCourse = ship.heading + turn;
          }
        }
        ship.targetHeading = bestCourse;
        const freeRatio = bestScore / spec.look;
        ship.targetSpeed =
          freeRatio > 0.73 ? spec.cruiseSpeed : freeRatio > 0.35 ? spec.cruiseSpeed * 0.55 : Math.max(0.8, spec.cruiseSpeed * 0.12);
        for (const other of [...ships, ...ships.moor]) {
          if (other !== ship) {
            const dx = other.x - ship.x;
            const dy = other.y - ship.y;
            const ahead = dx * sin(ship.heading) + dy * cos(ship.heading);
            const side = Math.abs(dx * cos(ship.heading) - dy * sin(ship.heading));
            const combinedLength = (shipSpecs[other.kind]!.hullLength + spec.hullLength) / 2;
            if (
              ahead > 0 &&
              ahead < combinedLength + 10 + spec.cruiseSpeed * 3 &&
              side < combinedLength * 0.35 + shipSpecs[other.kind]!.w + spec.w + 2
            ) {
              ship.targetSpeed = Math.min(ship.targetSpeed, ahead < combinedLength ? 0.2 : spec.cruiseSpeed * 0.3);
            }
          }
        }
      }
      const turn = clamp(ship.targetHeading! - ship.heading, -spec.turnRate * dt, spec.turnRate * dt);
      ship.heading += turn;
      ship.roll! +=
        ((ship.kind == 5
          ? 0.16 * (ship.colorSeed > 0.5 ? 1 : -1)
          : dt > 0
            ? (turn / dt) * ship.speed * (ship.kind == 2 ? 0.05 : 0.03)
            : 0) -
          ship.roll!) *
        Math.min(1, dt * 1.5);
      ship.speed += clamp((ship.targetSpeed || 3) - ship.speed, -1.5 * dt, 0.7 * dt);
      const nextX = ship.x + sin(ship.heading) * ship.speed * dt;
      const nextY = ship.y + cos(ship.heading) * ship.speed * dt;
      const halfLength = spec.hullLength / 2 - 1;
      if (isWater(nextX + sin(ship.heading) * halfLength, nextY + cos(ship.heading) * halfLength)) {
        ship.x = nextX;
        ship.y = nextY;
        ship.no = 0;
      } else {
        ship.speed = 0;
        ship.heading += dt * spec.turnRate;
        ship.no = (ship.no || 0) + dt;
      }
      if (vectorLength(ship.x - player.x, ship.y - player.y) > (ship.kind ? 1100 : 760) || ship.no > 25) {
        ships.splice(i, 1);
      }
    }
  };
  return ships;
}

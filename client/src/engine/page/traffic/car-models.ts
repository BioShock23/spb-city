import {
  PI,
  abs,
  addLoftSurface,
  addQuad as addQuadCarModels,
  addSuperEllipsoid,
  addWheel,
  chromeColor,
  claddingColor,
  cosCarModels,
  glassSealColor,
  linspace,
  min,
  monotoneSpline,
  resolveValue,
  seamColor,
  sinCarModels,
  underbodyColor,
} from './car-models/kit.ts';
import { vectorLength } from '../../shared/math/vector-length.ts';
import { addQuad } from '../props/structures.ts';
import { buildCarBody } from './car-models/build-car-body.ts';
import { lerp } from '../../shared/math/scalar.ts';
import type { PropShape } from '../../shared/geometry/prop-shape.ts';
import type { Flag } from '../../shared/math/scalar.ts';
import type { BuildPropGeometry, PropGeometries } from '../props/prop-geometries.ts';
import type { CarBodyModel, CarSpec } from './car-models/build-car-body.ts';
import type { SurfaceAt, Varying } from './car-models/kit.ts';

/** перед машины: полоса фар [x0, x1, y0, y1, линзы, отступ сверху], решётка и воздухозаборник [полуширина, y0, y1, ...] */
interface FrontFace {
  headlight: number[];
  g?: [halfWidth: number, y0: number, y1: number, shine: number, frame?: number[]];
  airIntake?: number[];
  fogLight?: number[];
  plateY: number;
  claddingTop?: number;
}

/** зад машины: фонари [x0, x1, y0, y1, яркость] */
interface RearFace {
  taillight: [x0: number, x1: number, y0: Varying, y1: Varying, amount: number];
  plateY: number;
  claddingTop?: number;
  b?: number;
  trunkSeamX?: number;
  trunkHandle?: number[];
  /** высота катафотов */
  r?: number;
  hasExhaust?: number;
}

type BuildVehicle = (mesh: PropShape, isLow: Flag, isMedium?: Flag) => void;

export const darkTrimColor = [0.055, 0.056, 0.06, 0.5];

export const reflectiveUv =
  (materialCode: number, amount = 0) =>
  (u: number, v: number) => [u, v, amount, materialCode];

export const addEllipsoid = (mesh: PropShape, x: number, y: number, z: number, rx: number, ry: number, rz: number, material: number[], lonSegments = 8, latSegments = 5) =>
  addLoftSurface(
    mesh,
    linspace(0, 2 * PI, lonSegments),
    linspace(-PI / 2 + 0.02, PI / 2 - 0.02, latSegments),
    (lon: number, lat: number) => [
      x + cosCarModels(lon) * cosCarModels(lat) * rx,
      y + sinCarModels(lat) * ry,
      z + sinCarModels(lon) * cosCarModels(lat) * rz,
    ],
    material,
    [x, y, z],
  );

const mirrorSides = (build: (side: number) => void) => {
  build(1);
  build(-1);
};

const makeUv = (materialCode: number, amount: number) => (u: number, v: number) => [u, v, amount, materialCode];

/** швы дверей, ручки и молдинги на боках */
const addSideDetails = (body: CarBodyModel, seamZs: Varying[], handleZs: number[], beltY = 0.83) => {
  if (!body.isLow) {
    mirrorSides((side: number) => {
      for (const seamZ of seamZs) {
        body.seam(side, seamZ);
      }
      for (const handleZ of handleZs) {
        body.strip(side, handleZ - 0.005, handleZ + 0.155, beltY - 0.028, beltY + 0.034, claddingColor, 0.003);
        if (body.isMedium) {
          body.strip(side, handleZ, handleZ + 0.165, beltY, beltY + 0.026, body.spec.hasChromeHandles ? chromeColor : body.paint, 0.022);
        } else {
          const point = body.side(handleZ + 0.08, beltY + 0.012);
          addSuperEllipsoid(
            body.mesh,
            side * (point[0] + 0.022),
            point[1],
            handleZ + 0.08,
            0.012,
            0.013,
            0.098,
            body.spec.hasChromeHandles ? chromeColor : body.paint,
            8,
            4,
            0.6,
          );
        }
      }
    });
  }
};

/** перед машины: фары, решётка, воздухозаборник, номер */
const addFrontFace = (body: CarBodyModel, spec: FrontFace) => {
  const { frontEnd: front, addEndPanel: addPanel, isLow } = body;
  const [lampX0, lampX1, lampY0, lampY1, lensAmount, topGap = 0.022] = spec.headlight;
  const topAt = (x: number) => front.top(x) - topGap;
  const bottomAt = (x: number) => lerp(lampY0, lampY1, (abs(x) - lampX0) / (lampX1 - lampX0));
  mirrorSides((side: number) => {
    if (!isLow) {
      addPanel(
        front,
        side * (lampX0 - 0.018),
        side * min(1, lampX1 + 0.012),
        (x: number) => bottomAt(x) - 0.012,
        (x: number) => topAt(x) + 0.004,
        glassSealColor,
        0.003,
        5,
      );
    }
    addPanel(front, side * lampX0, side * lampX1, bottomAt, topAt, makeUv(0.93, lensAmount), 0.007, 6, 3);
  });
  if (spec.g) {
    const [grilleHalfWidth, grilleY0, grilleY1, grilleShine, grilleFrame] = spec.g;
    if (grilleFrame && !isLow) {
      addPanel(front, -grilleHalfWidth - 0.02, grilleHalfWidth + 0.02, grilleY0 - 0.016, grilleY1 + 0.016, grilleFrame, 0.004, 6);
    }
    addPanel(front, -grilleHalfWidth, grilleHalfWidth, grilleY0, grilleY1, reflectiveUv(0.58, grilleShine), 0.012, 6, 5);
  }
  if (spec.airIntake) {
    const [intakeHalfWidth, intakeY0, intakeY1] = spec.airIntake;
    addPanel(front, -intakeHalfWidth, intakeHalfWidth, intakeY0, intakeY1, reflectiveUv(0.58, 0.1), 0.01, 6, 4);
    if (!isLow && spec.fogLight) {
      mirrorSides((side: number) => {
        const [fogX0, fogX1, fogY0, fogY1] = spec.fogLight!;
        addPanel(
          front,
          side * fogX0,
          side * fogX1,
          fogY0,
          (x: number) => lerp(fogY1 - 0.075, fogY1, (abs(x) - fogX0) / (fogX1 - fogX0)),
          glassSealColor,
          0.01,
          3,
          4,
        );
        const fogCenterX = front(lerp(fogX0, fogX1, 0.5), lerp(fogY0, fogY1, 0.4))[0];
        body.disc(front, side * fogCenterX, lerp(fogY0, fogY1, 0.38), 0.034, makeUv(0.93, 0.9), 0.016);
      });
    }
  }
  if (!isLow) {
    addPanel(
      front,
      -0.92,
      0.92,
      (x: number) => front.top(x) - 0.012,
      (x: number) => front.top(x) - 0.003,
      seamColor,
      0.004,
      9,
      1,
    );
    mirrorSides((side: number) =>
      addPanel(front, side * min(0.985, lampX1), side, spec.headlight[3] - 0.005, spec.headlight[3] + 0.003, seamColor, 0.004, 1, 1),
    );
    if (spec.claddingTop) {
      addPanel(front, -0.985, 0.985, body.floorHeight, spec.claddingTop, claddingColor, 0.006, 9, 4);
    }
    const hoodHalfWidth = 0.88 * body.halfWidthAt(body.zFront) * body.topWidthFactor;
    const hoodStartZ = body.spec.cab.hoodBase[0] - 0.16;
    mirrorSides((side: number) => {
      addLoftSurface(
        body.mesh,
        [-0.005, 0.005],
        linspace(hoodStartZ, body.zFront + 0.02, body.isMedium ? 4 : 8),
        (u: number, z: number) => body.top(z, side * (hoodHalfWidth * lerp(1.03, 1, (z - hoodStartZ) / (body.zFront - hoodStartZ)) + u)),
        seamColor,
        [0, 0.2, 1],
        0.003,
      );
    });
  }
  body.plate(front, spec.plateY);
};

/** зад машины: фонари, номер, бампер, катафоты */
const addRearFace = (body: CarBodyModel, spec: RearFace) => {
  const { rearEnd: rear, addEndPanel: addPanel, isLow } = body;
  const [lampX0, lampX1, lampY0, lampY1, lensAmount] = spec.taillight;
  mirrorSides((side: number) => {
    if (!isLow) {
      addPanel(
        rear,
        side * (lampX0 - 0.015),
        side * min(1, lampX1 + 0.01),
        (x: number) => resolveValue(lampY0, abs(x)) - 0.01,
        (x: number) => resolveValue(lampY1, abs(x)) + 0.01,
        glassSealColor,
        0.003,
        5,
      );
    }
    addPanel(
      rear,
      side * lampX0,
      side * lampX1,
      (x: number) => resolveValue(lampY0, abs(x)),
      (x: number) => resolveValue(lampY1, abs(x)),
      makeUv(0.96, lensAmount),
      0.007,
      5,
      3,
    );
  });
  body.plate(rear, spec.plateY);
  if (isLow) {
    if (spec.claddingTop) {
      addPanel(rear, -0.98, 0.98, body.floorHeight, spec.claddingTop, claddingColor, 0.004, 6);
    }
    return;
  }
  if (spec.claddingTop) {
    addPanel(rear, -0.985, 0.985, body.floorHeight, spec.claddingTop, claddingColor, 0.01, 9, 5);
  }
  if (spec.b) {
    addPanel(rear, -1, 1, spec.b, spec.b + 0.008, seamColor, 0.004, 10, 1);
    mirrorSides((side: number) =>
      addLoftSurface(
        body.mesh,
        [-0.004, 0.004],
        linspace(spec.b!, resolveValue(lampY0, spec.trunkSeamX!) - 0.01, 3),
        (u: number, t: number) => rear(side * spec.trunkSeamX! + u * 0.8, t),
        seamColor,
        [0, 0.6, 0],
        0.007,
      ),
    );
  }
  if (spec.trunkHandle) {
    addPanel(rear, -spec.trunkHandle[0], spec.trunkHandle[0], spec.trunkHandle[1], spec.trunkHandle[2], glassSealColor, 0.003, 5);
  }
  mirrorSides((side: number) =>
    addPanel(rear, side * 0.6, side * 0.86, spec.r || 0.36, (spec.r || 0.36) + 0.035, [0.4, 0.016, 0.012, 0.5], 0.009, 2),
  );
  if (spec.hasExhaust !== 0) {
    mirrorSides((side: number) =>
      body.mesh.cylinder(
        side * 0.5,
        body.floorHeight - 0.02,
        body.zRear - 0.28,
        [
          [0.03, 0],
          [0.03, 0.02],
        ],
        underbodyColor,
        6,
      ),
    );
  }
};

const addRoofAntenna = (mesh: PropShape, body: CarBodyModel, z: number) => {
  if (!body.isLow) {
    const roofY = body.roofY(z);
    addSuperEllipsoid(mesh, 0, roofY + 0.02, z, 0.022, 0.035, 0.085, body.paint, 8, 4, 0.8, -0.05);
  }
};

const addRoofRails = (mesh: PropShape, body: CarBodyModel, zFrom: number, zTo: number, x: number, material: number[]) => {
  if (!body.isLow) {
    mirrorSides((side: number) => {
      const roofAt = (z: number) => body.roofY(z) - 0.004;
      addLoftSurface(
        mesh,
        linspace(zFrom, zTo, 6),
        [0, PI / 2, PI],
        (z: number, angle: number) => [
          side * (x + cosCarModels(angle) * 0.018),
          roofAt(z) + 0.012 + sinCarModels(angle) * 0.026 + 0.012 * sinCarModels(((z - zFrom) / (zTo - zFrom)) * PI),
          z,
        ],
        material,
        [side * x, 1, (zFrom + zTo) / 2],
      );
      for (const z of [zFrom + 0.05, (zFrom + zTo) / 2, zTo - 0.05]) {
        mesh.box(side * x, roofAt(z) - 0.02, z, 0.03, 0.05, 0.1, material);
      }
    });
  }
};

const addBodyCladding = (body: CarBodyModel, height: number, material = claddingColor) => {
  mirrorSides((side: number) => {
    body.strip(
      side,
      body.spec.axles[0] + body.archRadius,
      body.spec.axles[1] - body.archRadius,
      0,
      height,
      material,
      0.008,
      body.byDetail(6, 3, 1),
    );
    for (const axleZ of body.spec.axles) {
      body.archB(side, axleZ, -0.002, 0.06, material, 0.009);
    }
  });
};

const doorSeamCurve = (zBottom: number, zTop: number) =>
  monotoneSpline([
    [0, zBottom],
    [0.3, zBottom - 0.005],
    [0.55, lerp(zBottom, zTop, 0.55)],
    [0.8, lerp(zBottom, zTop, 0.93)],
    [1, zTop],
  ]);

const sedanSpec = {
  w: 0.872,
  rearZ: -2.21,
  frontZ: 2.21,
  rearOverhang: 0.36,
  frontOverhang: 0.47,
  axles: [-1.25, 1.37],
  r: 0.318,
  floorHeight: 0.2,
  shoulderProfile: [
    [-2.2, 0.985],
    [-1.75, 1.01],
    [-1, 0.985],
    [0, 0.955],
    [0.9, 0.93],
    [1.4, 0.9],
    [1.75, 0.862],
    [2.2, 0.77],
  ],
  deckCrown: 0.045,
  squareness: 2.6,
  frontTopHeight: 0.745,
  rearTopHeight: 1,
  widthProfile: [
    [-2.21, 0.94],
    [-1.6, 0.985],
    [-0.6, 1],
    [0.8, 1],
    [1.5, 0.98],
    [2.2, 0.93],
  ],
  frontBulge: [
    [0.2, -0.1],
    [0.26, -0.015],
    [0.38, 0],
    [0.5, -0.005],
    [0.62, -0.03],
    [0.7, -0.07],
    [0.76, -0.13],
  ],
  rearBulge: [
    [0.2, -0.11],
    [0.27, -0.015],
    [0.4, 0],
    [0.57, -0.012],
    [0.6, -0.04],
    [0.8, -0.05],
    [0.95, -0.035],
    [1, -0.06],
  ],
  cab: {
    hoodBase: [1.02, 0.935],
    roofFront: [0.2, 1.43],
    roofRear: [-0.92, 1.405],
    trunkBase: [-1.62, 1.045],
    beltHalfWidth: 0.8,
    roofHalfWidth: 0.625,
    seatZ: -0.08,
    top: 1.475,
    arc: 0.03,
    windows: [
      [0.66, 0.06, -0.1, -0.1],
      [-0.17, -0.17, -1.21, -0.86],
    ],
    mergedWindows: [[0.66, 0.06, -1.21, -0.86]],
  },
  more(mesh: PropShape, body: CarBodyModel) {
    addFrontFace(body, {
      headlight: [0.36, 0.99, 0.645, 0.655, 0.25, 0.014],
      g: [0.33, 0.6, 0.7, 0.5, chromeColor],
      airIntake: [0.6, 0.24, 0.4],
      fogLight: [0.68, 0.86, 0.28, 0.42],
      plateY: 0.45,
      claddingTop: 0.235,
    });
    addRearFace(body, {
      taillight: [0.48, 0.99, (x: number) => 0.79 - 0.04 * (x - 0.5), (x: number) => 0.955 + 0.01 * x, 0],
      plateY: 0.66,
      b: 0.585,
      trunkSeamX: 0.42,
      claddingTop: 0.31,
      trunkHandle: [0.3, 0.79, 0.815],
      r: 0.42,
    });
    addSideDetails(body, [0.84, -0.13, doorSeamCurve(-0.86, -1.07)], [-0.36, -1.03 + 0.03]);
    addRoofAntenna(mesh, body, -0.78);
  },
};

const largeSedanSpec = {
  ...sedanSpec,
  w: 0.92,
  rearZ: -2.44,
  frontZ: 2.44,
  rearOverhang: 0.4,
  frontOverhang: 0.52,
  axles: [-1.38, 1.46],
  r: 0.338,
  shoulderProfile: [
    [-2.4, 0.99],
    [-1.9, 1.015],
    [-1, 0.985],
    [0, 0.955],
    [1, 0.93],
    [1.5, 0.9],
    [1.95, 0.86],
    [2.44, 0.76],
  ],
  frontTopHeight: 0.735,
  rearTopHeight: 1.005,
  widthProfile: [
    [-2.44, 0.93],
    [-1.7, 0.985],
    [-0.6, 1],
    [0.9, 1],
    [1.6, 0.98],
    [2.44, 0.92],
  ],
  tireWidth: 0.23,
  cab: {
    hoodBase: [1.1, 0.94],
    roofFront: [0.2, 1.415],
    roofRear: [-1.04, 1.385],
    trunkBase: [-1.86, 1.035],
    beltHalfWidth: 0.845,
    roofHalfWidth: 0.63,
    seatZ: -0.08,
    top: 1.46,
    arc: 0.035,
    chrome: 1,
    windows: [
      [0.72, 0.05, -0.12, -0.12],
      [-0.19, -0.19, -1.4, -0.94],
    ],
    mergedWindows: [[0.72, 0.05, -1.4, -0.94]],
  },
  more(mesh: PropShape, body: CarBodyModel) {
    addFrontFace(body, {
      headlight: [0.42, 0.99, 0.63, 0.645, 0.35, 0.014],
      g: [0.36, 0.45, 0.7, 0.3, chromeColor],
      airIntake: [0.5, 0.22, 0.31],
      fogLight: [0.62, 0.9, 0.24, 0.36],
      plateY: 0.335,
      claddingTop: 0.215,
    });
    addRearFace(body, {
      taillight: [0.3, 0.99, (x: number) => 0.83 - 0.05 * (x - 0.5), (x: number) => 0.955 + 0.008 * x, 0.1],
      plateY: 0.64,
      b: 0.56,
      trunkSeamX: 0.5,
      claddingTop: 0.29,
      trunkHandle: [0.28, 0.77, 0.79],
      r: 0.4,
    });
    addSideDetails(body, [0.9, -0.15, doorSeamCurve(-0.96, -1.18)], [-0.4, -1.1]);
    addRoofAntenna(mesh, body, -0.86);
    if (!body.isLow) {
      mirrorSides((side: number) => body.strip(side, -0.95, 0.95, 0.06, 0.085, chromeColor, 0.006, 6));
    }
  },
};

const crossoverSpec = {
  w: 0.93,
  rearZ: -2.24,
  frontZ: 2.25,
  rearOverhang: 0.34,
  frontOverhang: 0.46,
  axles: [-1.3, 1.37],
  r: 0.36,
  archGap: 0.055,
  floorHeight: 0.27,
  tireWidth: 0.235,
  clad: 1,
  shoulderProfile: [
    [-2.2, 1.1],
    [-1.6, 1.125],
    [-0.6, 1.095],
    [0.5, 1.06],
    [1.1, 1.03],
    [1.6, 0.98],
    [2.2, 0.89],
  ],
  deckCrown: 0.055,
  frontTopHeight: 0.875,
  rearTopHeight: 1.1,
  squareness: 2.9,
  widthProfile: [
    [-2.24, 0.93],
    [-1.6, 0.985],
    [-0.6, 1],
    [0.8, 1],
    [1.5, 0.985],
    [2.25, 0.925],
  ],
  frontBulge: [
    [0.27, -0.12],
    [0.34, -0.03],
    [0.46, 0],
    [0.6, -0.005],
    [0.74, -0.02],
    [0.84, -0.06],
    [0.89, -0.12],
  ],
  rearBulge: [
    [0.27, -0.13],
    [0.34, -0.02],
    [0.48, 0],
    [0.64, -0.01],
    [0.67, -0.045],
    [0.9, -0.06],
    [1.1, -0.07],
  ],
  cab: {
    hoodBase: [1.02, 1.055],
    roofFront: [0.26, 1.645],
    roofRear: [-1.5, 1.625],
    trunkBase: [-1.98, 1.13],
    beltHalfWidth: 0.86,
    roofHalfWidth: 0.69,
    frontPillar: [0.2, 0.12],
    rearPillar: [0.12, 0.1],
    seatZ: -0.1,
    top: 1.68,
    arc: 0.045,
    rearGlassRange: [0.06, 0.9],
    rearScreenWidth: 0.86,
    windows: [
      [0.64, 0.1, -0.1, -0.1],
      [-0.18, -0.18, -1.05, -1],
      [-1.13, -1.08, -1.66, -1.4],
    ],
    mergedWindows: [[0.64, 0.1, -1.66, -1.4]],
  },
  more(mesh: PropShape, body: CarBodyModel) {
    addBodyCladding(body, 0.17);
    addFrontFace(body, {
      headlight: [0.44, 0.99, 0.76, 0.775, 0.35, 0.016],
      g: [0.41, 0.64, 0.8, 0.1, chromeColor],
      airIntake: [0.6, 0.35, 0.47],
      fogLight: [0.7, 0.9, 0.38, 0.54],
      plateY: 0.51,
      claddingTop: 0.345,
    });
    addRearFace(body, {
      taillight: [0.52, 0.99, (x: number) => 0.88 - 0.05 * (x - 0.5), (x: number) => 1.04 + 0.02 * x, 0],
      plateY: 0.76,
      b: 0.655,
      trunkSeamX: 0.46,
      claddingTop: 0.44,
      trunkHandle: [0.3, 0.89, 0.915],
      r: 0.5,
    });
    addSideDetails(body, [0.86, -0.13, doorSeamCurve(-0.88, -1.12)], [-0.37, -1.08], 0.84);
    addRoofRails(mesh, body, -1.35, 0.08, 0.63, chromeColor);
    if (!body.isLow) {
      addRoofSpoiler(mesh, body, 0.03);
      addRearWiper(mesh, body);
    }
  },
};

/** спойлер над задним стеклом со стоп-сигналом */
const addRoofSpoiler = (mesh: PropShape, body: CarBodyModel, extent = 0.05) => {
  const cab = body.spec.cab;
  const roofY = cab.roofRear[1];
  const roofZ = cab.roofRear[0];
  addLoftSurface(
    mesh,
    linspace(-0.93, 0.93, body.isMedium ? 4 : 8),
    [0, 0.5, 1],
    (x: number, t: number) => {
      const point = body.rearScreen(x, 1);
      return [point[0], point[1] + 0.006 - 0.03 * t * t, point[2] + 0.05 - 0.13 * t - extent * t * (1 - x * x)];
    },
    body.paint,
    [0, 1, 0],
  );
  addLoftSurface(
    mesh,
    linspace(-0.93, 0.93, body.isMedium ? 4 : 8),
    [0, 1],
    (x: number, t: number) => {
      const point = body.rearScreen(x, 1);
      return [point[0], point[1] - 0.026 - 0.03 * t, point[2] - 0.08 - extent * (1 - x * x) + (0.09 + extent * (1 - x * x)) * t];
    },
    body.paint,
    [0, 2, 0],
  );
  mesh.box(0, roofY - 0.035, roofZ - 0.075 - extent, 0.3, 0.014, 0.012, [0.4, 0.012, 0.01, 0.5]);
};

const addRearWiper = (mesh: PropShape, body: CarBodyModel) => {
  addLoftSurface(
    mesh,
    [0, 1],
    [0, 1],
    (u: number, t: number) => body.rearScreen(lerp(0, 0.55, u), 0.1 + 0.03 * u + 0.022 * t),
    underbodyColor,
    [0, 1, 0],
    0.018,
  );
  mesh.box(0, body.rearScreen(0, 0.09)[1] - 0.02, body.rearScreen(0, 0.09)[2] - 0.02, 0.07, 0.05, 0.05, underbodyColor);
};

const boxyCrossoverSpec = {
  ...crossoverSpec,
  w: 0.91,
  rearZ: -2.16,
  frontZ: 2.17,
  rearOverhang: 0.32,
  frontOverhang: 0.42,
  axles: [-1.27, 1.4],
  r: 0.35,
  floorHeight: 0.28,
  squareness: 4,
  shoulderProfile: [
    [-2.16, 1.09],
    [-1.5, 1.1],
    [0, 1.06],
    [1, 1.05],
    [1.6, 1.02],
    [2.17, 0.95],
  ],
  frontTopHeight: 0.95,
  rearTopHeight: 1.07,
  widthProfile: [
    [-2.16, 0.95],
    [-1.5, 0.99],
    [-0.5, 1],
    [0.9, 1],
    [1.6, 0.99],
    [2.17, 0.95],
  ],
  flareWidth: 0.028,
  frontBulge: [
    [0.28, -0.1],
    [0.35, -0.02],
    [0.48, 0],
    [0.62, -0.005],
    [0.8, -0.012],
    [0.9, -0.035],
    [0.96, -0.08],
  ],
  rearBulge: [
    [0.28, -0.1],
    [0.35, -0.02],
    [0.5, 0],
    [0.64, -0.008],
    [0.67, -0.04],
    [0.9, -0.05],
    [1.07, -0.05],
  ],
  cab: {
    hoodBase: [0.98, 1.08],
    roofFront: [0.32, 1.6],
    roofRear: [-1.62, 1.6],
    trunkBase: [-1.98, 1.12],
    beltHalfWidth: 0.84,
    roofHalfWidth: 0.7,
    frontPillar: [0.18, 0.11],
    rearPillar: [0.1, 0.08],
    seatZ: -0.08,
    top: 1.67,
    arc: 0.04,
    rearGlassRange: [0.06, 0.92],
    rearScreenWidth: 0.86,
    windows: [
      [0.66, 0.18, -0.1, -0.1],
      [-0.18, -0.18, -1.02, -1],
      [-1.12, -1.1, -1.7, -1.5],
    ],
    mergedWindows: [[0.66, 0.18, -1.7, -1.5]],
  },
  more(mesh: PropShape, body: CarBodyModel) {
    addBodyCladding(body, 0.2);
    addFrontFace(body, {
      headlight: [0.52, 0.985, 0.76, 0.78, 0.25],
      g: [0.49, 0.74, 0.89, 0.5, chromeColor],
      airIntake: [0.7, 0.34, 0.5],
      fogLight: [0.76, 0.92, 0.4, 0.56],
      plateY: 0.57,
      claddingTop: 0.35,
    });
    addRearFace(body, {
      taillight: [0.72, 0.99, (x) => 0.78, (x) => 1.03, 0.3],
      plateY: 0.79,
      b: 0.655,
      trunkSeamX: 0.62,
      claddingTop: 0.44,
      trunkHandle: [0.32, 0.92, 0.945],
      r: 0.5,
    });
    addSideDetails(body, [0.86, -0.13, doorSeamCurve(-0.86, -1.08)], [-0.37, -1.04], 0.84);
    addRoofRails(mesh, body, -1.4, 0.1, 0.64, claddingColor);
    if (!body.isLow) {
      addRoofSpoiler(mesh, body, 0.02);
      addRearWiper(mesh, body);
    }
  },
};

const hatchbackSpec = {
  w: 0.852,
  rearZ: -1.98,
  frontZ: 2.04,
  rearOverhang: 0.32,
  frontOverhang: 0.45,
  axles: [-1.22, 1.26],
  r: 0.31,
  floorHeight: 0.2,
  shoulderProfile: [
    [-1.95, 0.99],
    [-1.4, 1],
    [-0.4, 0.975],
    [0.6, 0.945],
    [1.2, 0.905],
    [1.6, 0.862],
    [2.04, 0.765],
  ],
  deckCrown: 0.05,
  squareness: 2.6,
  frontTopHeight: 0.745,
  rearTopHeight: 0.99,
  widthProfile: [
    [-1.98, 0.93],
    [-1.4, 0.985],
    [-0.5, 1],
    [0.7, 1],
    [1.35, 0.98],
    [2.04, 0.92],
  ],
  frontBulge: [
    [0.2, -0.1],
    [0.26, -0.015],
    [0.38, 0],
    [0.5, -0.005],
    [0.62, -0.03],
    [0.7, -0.07],
    [0.76, -0.13],
  ],
  rearBulge: [
    [0.2, -0.1],
    [0.27, -0.015],
    [0.4, 0],
    [0.56, -0.01],
    [0.59, -0.04],
    [0.8, -0.05],
    [0.99, -0.06],
  ],
  cab: {
    hoodBase: [1.04, 0.94],
    roofFront: [0.24, 1.45],
    roofRear: [-1.3, 1.43],
    trunkBase: [-1.78, 1.015],
    beltHalfWidth: 0.785,
    roofHalfWidth: 0.62,
    rearPillar: [0.14, 0.1],
    seatZ: -0.05,
    top: 1.5,
    arc: 0.04,
    rearGlassRange: [0.05, 0.92],
    rearScreenWidth: 0.85,
    windows: [
      [0.68, 0.1, -0.13, -0.13],
      [-0.2, -0.2, -1.24, -1.12],
    ],
    mergedWindows: [[0.68, 0.1, -1.24, -1.12]],
  },
  more(mesh: PropShape, body: CarBodyModel) {
    addFrontFace(body, {
      headlight: [0.38, 0.99, 0.64, 0.65, 0.25, 0.014],
      g: [0.35, 0.655, 0.705, 0.5, glassSealColor],
      airIntake: [0.6, 0.24, 0.43],
      fogLight: [0.69, 0.88, 0.28, 0.44],
      plateY: 0.47,
      claddingTop: 0.235,
    });
    addRearFace(body, {
      taillight: [0.66, 0.99, (x) => 0.72, (x: number) => 0.93 + 0.02 * x, 0.3],
      plateY: 0.68,
      b: 0.575,
      trunkSeamX: 0.6,
      claddingTop: 0.32,
      trunkHandle: [0.3, 0.8, 0.822],
      r: 0.41,
    });
    addSideDetails(body, [0.86, -0.165, doorSeamCurve(-0.83, -1.06)], [-0.39, -1.02]);
    addRoofAntenna(mesh, body, -1.05);
    if (!body.isLow) {
      addRoofSpoiler(mesh, body, 0.05);
      addRearWiper(mesh, body);
    }
  },
};

const wagonSpec = {
  ...hatchbackSpec,
  w: 0.88,
  rearZ: -2.36,
  frontZ: 2.2,
  rearOverhang: 0.36,
  axles: [-1.3, 1.38],
  r: 0.32,
  shoulderProfile: [
    [-2.3, 0.985],
    [-1.7, 1],
    [-0.8, 0.98],
    [0.3, 0.955],
    [1, 0.92],
    [1.5, 0.885],
    [2.2, 0.77],
  ],
  squareness: 2.7,
  widthProfile: [
    [-2.36, 0.93],
    [-1.7, 0.985],
    [-0.5, 1],
    [0.8, 1],
    [1.5, 0.98],
    [2.2, 0.92],
  ],
  cab: {
    hoodBase: [1.04, 0.935],
    roofFront: [0.2, 1.435],
    roofRear: [-1.72, 1.42],
    trunkBase: [-2.16, 1.015],
    beltHalfWidth: 0.81,
    roofHalfWidth: 0.635,
    rearPillar: [0.14, 0.1],
    seatZ: -0.08,
    top: 1.49,
    arc: 0.045,
    rearGlassRange: [0.05, 0.93],
    rearScreenWidth: 0.86,
    windows: [
      [0.68, 0.06, -0.12, -0.12],
      [-0.19, -0.19, -1.06, -1.04],
      [-1.14, -1.12, -1.82, -1.56],
    ],
    mergedWindows: [[0.68, 0.06, -1.82, -1.56]],
  },
  more(mesh: PropShape, body: CarBodyModel) {
    addFrontFace(body, {
      headlight: [0.4, 0.99, 0.64, 0.655, 0.35, 0.014],
      g: [0.37, 0.57, 0.7, 0.1, chromeColor],
      airIntake: [0.62, 0.24, 0.38],
      fogLight: [0.7, 0.88, 0.27, 0.41],
      plateY: 0.42,
      claddingTop: 0.235,
    });
    addRearFace(body, {
      taillight: [0.58, 0.99, (x) => 0.78, (x: number) => 0.94 + 0.01 * x, 0.1],
      plateY: 0.66,
      b: 0.57,
      trunkSeamX: 0.54,
      claddingTop: 0.31,
      trunkHandle: [0.3, 0.78, 0.8],
      r: 0.4,
    });
    addSideDetails(body, [0.86, -0.155, doorSeamCurve(-0.9, -1.12)], [-0.38, -1.08]);
    addRoofRails(mesh, body, -1.55, 0.02, 0.575, chromeColor);
    if (!body.isLow) {
      addRoofSpoiler(mesh, body, 0.04);
      addRearWiper(mesh, body);
    }
  },
};

const cargoVanSpec = {
  w: 1,
  rearZ: -2.78,
  frontZ: 2.74,
  rearOverhang: 0.16,
  frontOverhang: 0.56,
  axles: [-1.72, 1.78],
  r: 0.352,
  floorHeight: 0.32,
  tireWidth: 0.215,
  steel: 1,
  squareness: 4,
  deckCrown: 0.05,
  frontTopHeight: 1,
  rearTopHeight: 1.24,
  flareWidth: 0.02,
  shoulderProfile: [
    [-2.7, 1.24],
    [0.8, 1.24],
    [1.4, 1.21],
    [1.9, 1.15],
    [2.7, 1],
  ],
  widthProfile: [
    [-2.78, 0.985],
    [-1.8, 1],
    [1.2, 1],
    [2, 0.98],
    [2.74, 0.93],
  ],
  lowerProfile: [
    [0, 0.95],
    [0.06, 0.972],
    [0.12, 0.98],
    [0.22, 0.976],
    [0.45, 0.99],
    [0.6, 1],
  ],
  upperProfile: [
    [0.6, 1],
    [0.8, 0.994],
    [0.92, 0.985],
    [1, 0.972],
  ],
  frontBulge: [
    [0.32, -0.12],
    [0.4, -0.02],
    [0.55, 0],
    [0.68, -0.01],
    [0.8, -0.05],
    [0.92, -0.1],
    [1.02, -0.16],
  ],
  rearBulge: [
    [0.3, -0.05],
    [0.4, 0],
    [0.6, 0],
    [0.66, -0.035],
    [1.24, -0.04],
  ],
  cab: {
    hoodBase: [1.86, 1.24],
    roofFront: [1.1, 2.16],
    roofRear: [-2.62, 2.2],
    trunkBase: [-2.74, 1.2],
    beltHalfWidth: 0.965,
    roofHalfWidth: 0.865,
    frontPillar: [0.26, 0.17],
    rearPillar: [0.03, 0.03],
    arc: 0.04,
    crown: 0.07,
    sideRounding: 0.06,
    bow: 0.035,
    seatZ: 0.6,
    in: 1,
    blind: 1,
    windshieldWidth: 0.9,
    glassBottom: 0.07,
    glassTop: 0.7,
    windows: [[1.42, 0.98, 0.56, 0.56]],
    windowFrames: [[1.46, 1.02, 0.54, 0.54]],
    top: 2.32,
    mirrorX: 1.14,
    mirrorY: 1.5,
    mirrorScale: 2.1,
    mirrorZ: 1.52,
    mirrorPaint: claddingColor,
    wipers: [
      [-0.7, 0],
      [-0.05, 0.75],
    ],
  },
  more(mesh: PropShape, body: CarBodyModel) {
    addFrontFace(body, {
      headlight: [0.56, 0.985, 0.8, 0.88, 0.25],
      g: [0.52, 0.68, 0.92, 0.5, claddingColor],
      airIntake: [0.62, 0.42, 0.58],
      fogLight: [0.74, 0.9, 0.44, 0.56],
      plateY: 0.5,
      claddingTop: 0.58,
    });
    mirrorSides((side: number) => {
      if (!body.isLow) {
        body.addEndPanel(body.rearEnd, side * 0.9, side * 0.998, 0.72, 1.2, glassSealColor, 0.003, 2);
      }
      body.addEndPanel(body.rearEnd, side * 0.905, side * 0.996, 0.74, 1.18, (u: number, v: number) => [v, u, 0.6, 0.96], 0.008);
    });
    addVanRearAndSides(mesh, body, body.spec.cab.blind);
  },
};

/** двери фургона, швы, молдинги, стойки зеркал */
const addVanRearAndSides = (mesh: PropShape, body: CarBodyModel, isBlind: Flag | undefined = 1) => {
  body.plate(body.rearEnd, 0.425, 0.26, 0.05);
  body.addEndPanel(body.rearEnd, -0.98, 0.98, body.floorHeight, 0.58, claddingColor, 0.03, 8, 2);
  if (body.isLow) {
    return;
  }
  const seamZs = [1.3, 0.52, -0.92];
  mirrorSides((side: number) => {
    for (const seamZ of seamZs) {
      body.seam(side, seamZ);
      addLoftSurface(
        mesh,
        [seamZ - 0.004, seamZ + 0.004],
        linspace(0, 0.92, 4),
        (u: number, t: number) => {
          const point = body.cabinSidePoint(body.alongForZ(u, t), t);
          return [side * point[0], point[1], u];
        },
        seamColor,
        [0, 1.4, 0],
        0.008,
      );
    }
    body.strip(side, 0.6, 0.78, 0.8, 0.86, underbodyColor, 0.02);
    body.strip(side, -0.82, -0.64, 0.8, 0.86, underbodyColor, 0.02);
    body.strip(
      side,
      body.spec.axles[0] + body.archRadius + 0.02,
      body.spec.axles[1] - body.archRadius - 0.02,
      0.3,
      0.4,
      claddingColor,
      0.012,
      8,
    );
    body.strip(side, -2.6, 0.4, 0.965, 0.99, underbodyColor, 0.006, 8);
    body.strip(side, body.zRear, body.spec.axles[0] - body.archRadius - 0.02, 0.3, 0.4, claddingColor, 0.012, 2);
  });
  const zRearEnd = body.spec.rearZ;
  body.addEndPanel(body.rearEnd, -body.toEndU(0.005), body.toEndU(0.005), 0.6, body.spec.rearTopHeight - 0.005, seamColor, 0.007, 1, 4);
  addLoftSurface(mesh, [-0.006, 0.006], [0, 0.5, 0.97], (u: number, t: number) => body.rearScreen(u, t), seamColor, [0, 1.4, 0], 0.007);
  mirrorSides((side: number) => {
    if (isBlind) {
      addLoftSurface(
        mesh,
        [side * 0.1, side * 0.74],
        [0.32, 0.86],
        (x: number, t: number) => {
          const point = body.rearScreen(x / body.cabinSidePoint(1, t)[0], t);
          return [point[0], point[1], point[2]];
        },
        glassSealColor,
        [0, 1.4, 0],
        0.008,
      );
    }
    mesh.cylinder(
      side * 0.97,
      0.9,
      zRearEnd + 0.02,
      [
        [0.018, 0],
        [0.018, 0.09],
      ],
      underbodyColor,
      5,
    );
    mesh.cylinder(
      side * 0.955,
      1.7,
      zRearEnd + 0.06,
      [
        [0.018, 0],
        [0.018, 0.09],
      ],
      underbodyColor,
      5,
    );
  });
  mesh.box(0.1, 1, zRearEnd + 0.01, 0.05, 0.2, 0.05, underbodyColor);
  mesh.box(0, 2.13, zRearEnd + 0.02, 0.34, 0.03, 0.04, [0.4, 0.012, 0.01, 0.5]);
};

const classicSedanSpec = {
  w: 0.81,
  rearZ: -2,
  frontZ: 2,
  rearOverhang: 0.14,
  frontOverhang: 0.14,
  squareness: 9,
  axles: [-1.2, 1.22],
  r: 0.298,
  archGap: 0.04,
  archFlatten: 0.86,
  floorHeight: 0.25,
  tireWidth: 0.17,
  flareWidth: 0.004,
  steel: 1,
  old: 1,
  hasChromeHandles: 1,
  hoodBulge: 0.01,
  shoulderProfile: [
    [-2, 0.905],
    [-1, 0.925],
    [0.6, 0.93],
    [1.4, 0.905],
    [2, 0.875],
  ],
  deckCrown: 0.022,
  frontTopHeight: 0.865,
  rearTopHeight: 0.9,
  widthProfile: [
    [-2, 0.955],
    [-1.2, 1],
    [1.2, 1],
    [2, 0.96],
  ],
  lowerProfile: [
    [0, 0.93],
    [0.08, 0.965],
    [0.2, 0.985],
    [0.45, 0.998],
    [0.74, 1],
  ],
  upperProfile: [
    [0.74, 1],
    [0.78, 0.985],
    [0.9, 0.975],
    [0.97, 0.965],
    [1, 0.945],
  ],
  frontBulge: [
    [0.25, -0.06],
    [0.4, -0.01],
    [0.6, 0],
    [0.875, -0.02],
  ],
  rearBulge: [
    [0.25, -0.06],
    [0.4, -0.01],
    [0.6, 0],
    [0.9, -0.03],
  ],
  cab: {
    hoodBase: [0.86, 0.925],
    roofFront: [0.3, 1.405],
    roofRear: [-0.92, 1.4],
    trunkBase: [-1.36, 0.935],
    beltHalfWidth: 0.745,
    roofHalfWidth: 0.635,
    frontPillar: [0.08, 0.06],
    rearPillar: [0.06, 0.05],
    seatZ: -0.12,
    chrome: 1,
    top: 1.44,
    crown: 0.03,
    arc: 0.012,
    windshieldWidth: 0.93,
    rearScreenWidth: 0.9,
    sideRounding: 0.02,
    bow: 0.008,
    glassBottom: 0.1,
    glassTop: 0.9,
    windows: [
      [0.68, 0.22, -0.16, -0.16],
      [-0.22, -0.22, -1.12, -0.88],
    ],
    mergedWindows: [[0.68, 0.22, -1.12, -0.88]],
    mirrorPaint: underbodyColor,
    mirrorScale: 0.8,
    wipers: [
      [-0.5, 0.02],
      [0.05, 0.55],
    ],
  },
  more(mesh: PropShape, body: CarBodyModel) {
    const grilleHalfWidth = body.toEndU(0.95);
    body.addEndPanel(body.frontEnd, -grilleHalfWidth, grilleHalfWidth, 0.56, 0.81, reflectiveUv(0.58, 0.3), 0.006, 7, 2);
    if (!body.isLow) {
      for (const y of [0.55, 0.81]) {
        body.addEndPanel(body.frontEnd, -grilleHalfWidth, grilleHalfWidth, y - 0.008, y + 0.008, chromeColor, 0.014, 7, 1);
      }
      mirrorSides((side: number) =>
        body.addEndPanel(body.frontEnd, side * body.toEndU(0.9), side * body.toEndU(0.975), 0.46, 0.52, [0.55, 0.24, 0.03, 0.5], 0.012),
      );
    }
    mirrorSides((side: number) => {
      for (const lampX of [0.8, 0.53]) {
        if (!body.isLow) {
          body.disc(body.frontEnd, side * lampX, 0.685, 0.108, chromeColor, 0.022);
        }
        body.disc(body.frontEnd, side * lampX, 0.685, 0.096, (u: number, v: number) => [u, v, 1, 0.93], 0.026);
      }
      body.addEndPanel(body.rearEnd, side * body.toEndU(0.6), side * body.toEndU(0.97), 0.61, 0.8, (u: number, v: number) => [u, v, 0, 0.96], 0.012);
    });
    addChromeBumpers(mesh, body);
    body.plate(body.frontEnd, 0.27);
    body.plate(body.rearEnd, 0.64);
    addSideDetails(body, [0.76, -0.19, doorSeamCurve(-0.84, -1)], [-0.38, -0.92], 0.86);
    if (!body.isLow) {
      mirrorSides((side: number) => body.strip(side, -1.85, 1.85, 0.6, 0.625, chromeColor, 0.008, 12));
      addChromeTrim(body);
    }
  },
};

/** передний и задний металлические бамперы */
const addChromeBumpers = (mesh: PropShape, body: CarBodyModel, material = chromeColor) => {
  for (const [direction, z] of [
    [1, body.spec.frontZ + 0.05],
    [-1, body.spec.rearZ - 0.05],
  ]) {
    const halfWidth = body.spec.w - 0.01;
    addLoftSurface(
      mesh,
      body.isLow ? [-1, 1] : [-1, -0.97, -0.9, 0, 0.9, 0.97, 1],
      body.isLow ? [0, 1] : [0, 0.25, 0.75, 1],
      (u: number, t: number) => [
        u * halfWidth,
        lerp(0.37, 0.48, t),
        z - direction * (abs(u) > 0.96 ? (0.16 * (abs(u) - 0.96)) / 0.04 : 0) - direction * 0.025 * (2 * t - 1) ** 2,
      ],
      material,
      [0, 0.42, z - direction],
    );
    if (!body.isLow) {
      mirrorSides((side: number) => {
        mesh.box(side * 0.4, 0.35, z + direction * 0.015, 0.05, 0.17, 0.05, underbodyColor);
        mesh.box(side * (halfWidth - 0.01), 0.375, z - direction * 0.2, 0.03, 0.1, 0.3, material);
      });
    }
  }
};

const addChromeTrim = (body: CarBodyModel) => {
  const hoodHalfWidth = 0.9 * body.halfWidthAt(body.zFront) * body.topWidthFactor;
  for (const [zFrom, zTo] of [
    [body.spec.cab.hoodBase[0] - 0.05, body.zFront + 0.02],
    [body.zRear - 0.02, body.spec.cab.trunkBase[0] - 0.02],
  ]) {
    mirrorSides((side: number) =>
      addLoftSurface(
        body.mesh,
        [-0.004, 0.004],
        [zFrom, (zFrom + zTo) / 2, zTo],
        (u: number, z: number) => body.top(z, side * hoodHalfWidth + u),
        seamColor,
        [0, 0.2, (zFrom + zTo) / 2],
        0.003,
      ),
    );
  }
  body.addEndPanel(body.frontEnd, -0.97, 0.97, 0.845, 0.852, seamColor, 0.004, 4, 1);
  body.addEndPanel(body.rearEnd, -0.8, 0.8, 0.875, 0.882, seamColor, 0.004, 4, 1);
};

const oldLargeSedanSpec = {
  ...classicSedanSpec,
  w: 0.9,
  rearZ: -2.33,
  frontZ: 2.33,
  rearOverhang: 0.2,
  frontOverhang: 0.22,
  squareness: 6,
  axles: [-1.36, 1.44],
  r: 0.33,
  archGap: 0.05,
  archFlatten: 0.95,
  floorHeight: 0.26,
  tireWidth: 0.19,
  flareWidth: 0.006,
  deckCrown: 0.045,
  shoulderProfile: [
    [-2.3, 0.93],
    [-1.5, 0.97],
    [0, 0.965],
    [1, 0.955],
    [1.8, 0.93],
    [2.33, 0.87],
  ],
  frontTopHeight: 0.86,
  rearTopHeight: 0.9,
  widthProfile: [
    [-2.33, 0.94],
    [-1.5, 0.99],
    [0, 1],
    [1.3, 1],
    [2.33, 0.95],
  ],
  frontBulge: [
    [0.26, -0.08],
    [0.42, -0.02],
    [0.62, 0],
    [0.8, -0.015],
    [0.87, -0.05],
  ],
  rearBulge: [
    [0.26, -0.08],
    [0.42, -0.02],
    [0.62, 0],
    [0.9, -0.05],
  ],
  cab: {
    ...classicSedanSpec.cab,
    hoodBase: [0.98, 0.96],
    roofFront: [0.34, 1.445],
    roofRear: [-1.06, 1.44],
    trunkBase: [-1.62, 0.965],
    beltHalfWidth: 0.815,
    roofHalfWidth: 0.67,
    frontPillar: [0.14, 0.1],
    rearPillar: [0.12, 0.09],
    top: 1.5,
    crown: 0.05,
    arc: 0.025,
    sideRounding: 0.03,
    windows: [
      [0.72, 0.2, -0.17, -0.17],
      [-0.23, -0.23, -1.2, -0.94],
    ],
    mergedWindows: [[0.72, 0.2, -1.2, -0.94]],
  },
  more(mesh: PropShape, body: CarBodyModel) {
    const grilleHalfWidth = body.toEndU(0.72);
    if (!body.isLow) {
      body.addEndPanel(body.frontEnd, -grilleHalfWidth - 0.015, grilleHalfWidth + 0.015, 0.5, 0.78, chromeColor, 0.008, 6);
    }
    body.addEndPanel(body.frontEnd, -grilleHalfWidth, grilleHalfWidth, 0.515, 0.765, reflectiveUv(0.58, 0.3), 0.013, 6, 2);
    mirrorSides((side: number) => {
      if (!body.isLow) {
        body.disc(body.frontEnd, side * 0.84, 0.69, 0.125, chromeColor, 0.02);
      }
      body.disc(body.frontEnd, side * 0.84, 0.69, 0.105, (u: number, v: number) => [u, v, 1, 0.93], 0.026);
      body.addEndPanel(body.rearEnd, side * body.toEndU(0.78), side * body.toEndU(0.95), 0.58, 0.84, (u: number, v: number) => [u, v, 0.3, 0.96], 0.012);
    });
    addChromeBumpers(mesh, body);
    body.plate(body.frontEnd, 0.26);
    body.plate(body.rearEnd, 0.64);
    addSideDetails(body, [0.86, -0.2, doorSeamCurve(-0.96, -1.12)], [-0.4, -1.04], 0.86);
    if (!body.isLow) {
      mirrorSides((side: number) => {
        body.strip(side, -2.1, 2.1, 0.72, 0.742, chromeColor, 0.008, 14);
        body.strip(side, -0.95, 1, 0.02, 0.05, chromeColor, 0.008, 4);
      });
      addChromeTrim(body);
    }
  },
};

const oldOffroaderSpec = {
  ...classicSedanSpec,
  w: 0.84,
  rearZ: -1.84,
  frontZ: 1.86,
  rearOverhang: 0.14,
  frontOverhang: 0.2,
  squareness: 7,
  axles: [-1.06, 1.14],
  r: 0.345,
  archGap: 0.065,
  archFlatten: 1,
  floorHeight: 0.36,
  tireWidth: 0.18,
  flareWidth: 0.02,
  hasChromeHandles: 0,
  deckCrown: 0.03,
  shoulderProfile: [
    [-1.84, 1.03],
    [-1, 1.05],
    [0.6, 1.045],
    [1.3, 1.02],
    [1.86, 0.98],
  ],
  frontTopHeight: 0.97,
  rearTopHeight: 1.02,
  widthProfile: [
    [-1.84, 0.96],
    [-1, 1],
    [1, 1],
    [1.86, 0.96],
  ],
  frontBulge: [
    [0.36, -0.05],
    [0.5, 0],
    [0.7, 0],
    [0.9, -0.02],
    [0.98, -0.05],
  ],
  rearBulge: [
    [0.36, -0.04],
    [0.5, 0],
    [0.8, -0.005],
    [1.02, -0.03],
  ],
  cab: {
    hoodBase: [0.8, 1.05],
    roofFront: [0.32, 1.57],
    roofRear: [-1.4, 1.57],
    trunkBase: [-1.68, 1.05],
    beltHalfWidth: 0.775,
    roofHalfWidth: 0.665,
    frontPillar: [0.08, 0.06],
    rearPillar: [0.05, 0.04],
    seatZ: -0.14,
    top: 1.61,
    crown: 0.035,
    arc: 0.02,
    windshieldWidth: 0.92,
    rearScreenWidth: 0.86,
    rearGlassRange: [0.08, 0.9],
    sideRounding: 0.025,
    bow: 0.01,
    glassBottom: 0.1,
    glassTop: 0.86,
    windows: [
      [0.62, 0.22, -0.42, -0.42],
      [-0.52, -0.52, -1.44, -1.3],
    ],
    mergedWindows: [[0.62, 0.22, -1.44, -1.3]],
    mirrorPaint: underbodyColor,
    mirrorScale: 1,
    wipers: [
      [-0.5, 0.02],
      [0.05, 0.55],
    ],
  },
  more(mesh: PropShape, body: CarBodyModel) {
    const grilleHalfWidth = body.toEndU(0.93);
    body.addEndPanel(body.frontEnd, -grilleHalfWidth, grilleHalfWidth, 0.66, 0.88, reflectiveUv(0.58, 0.1), 0.008, 6, 3);
    mirrorSides((side: number) => {
      if (!body.isLow) {
        body.disc(body.frontEnd, side * 0.74, 0.77, 0.115, claddingColor, 0.018);
      }
      body.disc(body.frontEnd, side * 0.74, 0.77, 0.1, (u: number, v: number) => [u, v, 1, 0.93], 0.024);
      if (!body.isLow) {
        body.addEndPanel(body.frontEnd, side * body.toEndU(0.72), side * body.toEndU(0.95), 0.905, 0.95, [0.55, 0.24, 0.03, 0.5], 0.01);
      }
      body.addEndPanel(body.rearEnd, side * body.toEndU(0.76), side * body.toEndU(0.94), 0.66, 0.86, (u: number, v: number) => [u, v, 0.3, 0.96], 0.012);
    });
    addChromeBumpers(mesh, body, claddingColor);
    body.plate(body.frontEnd, 0.5);
    body.plate(body.rearEnd, 0.7);
    addSideDetails(body, [0.74, -0.47], [-0.36], 0.86);
    if (!body.isLow) {
      mirrorSides((side: number) => body.strip(side, -1.7, 1.7, 0.42, 0.48, claddingColor, 0.008, 10));
      addRearWiper(mesh, body);
      const unusedX = 0.8;
      body.addEndPanel(body.rearEnd, -0.8, 0.8, 0.62, 0.627, seamColor, 0.004, 4, 1);
    }
  },
};

const taxiYellow = [0.86, 0.52, 0.02, 0.451];

const lightGrayPaint = [0.62, 0.63, 0.63, 0.451];

const orangePaint = [0.78, 0.24, 0.02, 0.451];

const taxiSpec = {
  ...sedanSpec,
  paint: taxiYellow,
  more(mesh: PropShape, body: CarBodyModel) {
    sedanSpec.more(mesh, body);
    const roofY = body.roofY(-0.3);
    if (body.isLow) {
      mesh.box(0, roofY, -0.3, 0.46, 0.14, 0.14, [1, 0.82, 0.3, 0.7]);
    } else {
      addSuperEllipsoid(mesh, 0, roofY + 0.075, -0.3, 0.24, 0.07, 0.075, [1, 0.82, 0.3, 0.7], 10, 5, 0.45);
      mesh.box(0, roofY - 0.005, -0.3, 0.52, 0.02, 0.18, underbodyColor);
    }
    mirrorSides((side: number) => body.strip(side, -0.98, 0.9, 0.45, 0.57, (u: number, v: number) => [u, v, 0, 0.59], 0.005, body.byDetail(8, 5, 1)));
  },
};

const carSharingSpec = {
  ...hatchbackSpec,
  paint: lightGrayPaint,
  more(mesh: PropShape, body: CarBodyModel) {
    hatchbackSpec.more(mesh, body);
    const liveryColor = [0.02, 0.42, 0.3, 0.451];
    mirrorSides((side: number) => {
      body.strip(side, -0.78, 0.84, 0.1, 0.4, liveryColor, 0.004, body.byDetail(8, 4, 1));
      if (!body.isLow) {
        body.strip(side, -0.78, -0.2, 0.4, 0.64, liveryColor, 0.004, 3);
      }
    });
  },
};

const redStripeColor = [0.55, 0.012, 0.015, 0.451];

const ambulanceSpec = {
  ...cargoVanSpec,
  paint: lightGrayPaint,
  cab: {
    ...cargoVanSpec.cab,
    roofRear: [-2.62, 2.42],
    roofFront: [1.02, 2.3],
    top: 2.5,
    windows: [
      [1.42, 0.98, 0.56, 0.56],
      [0.36, 0.36, -0.76, -0.76],
    ],
    windowFrames: [
      [1.46, 1.02, 0.54, 0.54],
      [0.4, 0.4, -0.8, -0.8],
    ],
    glassTop: 0.62,
  },
  more(mesh: PropShape, body: CarBodyModel) {
    cargoVanSpec.more(mesh, body);
    mirrorSides((side: number) => {
      body.strip(side, body.zRear + 0.02, 1.7, 0.42, 0.6, redStripeColor, 0.006, body.byDetail(12, 8, 2));
      body.strip(side, -2.6, 0.44, 0.86, 0.95, redStripeColor, 0.006, body.byDetail(8, 5, 1));
    });
  },
};

/** кабина грузовика с заданным цветом и надстройкой */
const makeTruckSpec = (paint: number[], addCargo: (mesh: PropShape, body: CarBodyModel) => void) => ({
  w: 1.06,
  rearZ: 0.92,
  frontZ: 3,
  rearOverhang: 0.1,
  frontOverhang: 0.34,
  squareness: 5,
  axles: [1.95],
  r: 0.45,
  archGap: 0.08,
  steel: 1,
  floorHeight: 0.52,
  wheelX: 1.05,
  tireWidth: 0.26,
  shoulderProfile: [
    [0.9, 1.42],
    [2.4, 1.41],
    [3, 1.36],
  ],
  deckCrown: 0.02,
  hoodBulge: 0,
  frontTopHeight: 1.33,
  rearTopHeight: 1.42,
  widthProfile: [
    [0.9, 1],
    [2.4, 1],
    [3, 0.97],
  ],
  paint,
  flareWidth: 0.02,
  lowerProfile: [
    [0, 0.96],
    [0.1, 0.985],
    [0.4, 1],
    [0.6, 1],
  ],
  upperProfile: [
    [0.6, 1],
    [0.85, 0.992],
    [0.95, 0.985],
    [1, 0.965],
  ],
  frontBulge: [
    [0.52, -0.05],
    [0.6, -0.01],
    [0.75, 0],
    [0.95, -0.005],
    [1, -0.03],
    [1.36, -0.06],
  ],
  rearBulge: [
    [0.5, 0],
    [1.42, 0],
  ],
  cab: {
    hoodBase: [2.9, 1.4],
    roofFront: [2.56, 2.32],
    roofRear: [1.1, 2.36],
    trunkBase: [1, 1.42],
    beltHalfWidth: 1.02,
    roofHalfWidth: 0.95,
    frontPillar: [0.18, 0.13],
    rearPillar: [0.02, 0.02],
    seatZ: 1.7,
    in: 1,
    blind: 1,
    windshieldWidth: 0.92,
    glassBottom: 0.06,
    glassTop: 0.76,
    windows: [[2.5, 2.4, 1.5, 1.5]],
    windowFrames: [[2.55, 2.44, 1.46, 1.46]],
    top: 2.46,
    crown: 0.06,
    sideRounding: 0.06,
    bow: 0.03,
    mirrorX: 1.2,
    mirrorY: 1.85,
    mirrorScale: 2.8,
    mirrorZ: 2.68,
    mirrorPaint: underbodyColor,
    wipers: [
      [-0.65, 0],
      [0, 0.65],
    ],
  },
  more(mesh: PropShape, body: CarBodyModel) {
    mirrorSides((side: number) => {
      if (!body.isLow) {
        body.addEndPanel(body.frontEnd, side * body.toEndU(0.56), side * body.toEndU(0.975), 0.7, 0.92, glassSealColor, 0.006, 4, 3);
      }
      body.addEndPanel(body.frontEnd, side * body.toEndU(0.58), side * body.toEndU(0.965), 0.715, 0.905, makeUv(0.93, 0.25), 0.012, 5, 3);
    });
    body.addEndPanel(body.frontEnd, -body.toEndU(0.8), body.toEndU(0.8), 1.05, 1.25, reflectiveUv(0.58, 0.5), 0.012, 6, 4);
    body.plate(body.frontEnd, 0.6);
    body.addEndPanel(body.frontEnd, -0.95, 0.95, 0.52, 0.67, claddingColor, 0.012, 8);
    if (!body.isLow) {
      body.addEndPanel(body.frontEnd, -0.96, 0.96, 0.985, 0.995, seamColor, 0.004, 8, 1);
      body.addEndPanel(
        body.frontEnd,
        -0.96,
        0.96,
        (x: number) => body.frontEnd.top(x) - 0.02,
        (y: number) => body.frontEnd.top(y) - 0.008,
        seamColor,
        0.004,
        8,
        1,
      );
    }
    mesh.box(0, 0.52, -0.75, 0.9, 0.2, 5.2, underbodyColor);
    const rearAxleZ = -2.05;
    addWheel(mesh, 1.05, 0.45, rearAxleZ, body.isLow, 0.5, body.isMedium, 1);
    mirrorSides((side: number) => {
      if (!body.isLow) {
        addLoftSurface(
          mesh,
          linspace(-0.2, PI + 0.2, 8),
          [0.62, 1.08],
          (angle: number, x: number) => [side * x, 0.45 + sinCarModels(angle) * 0.54, rearAxleZ + cosCarModels(angle) * 0.56],
          underbodyColor,
          [0, 0.45, rearAxleZ],
        );
        for (const seamZ of [2.5, 1.44]) {
          body.seam(side, seamZ);
          addLoftSurface(
            mesh,
            [seamZ - 0.004, seamZ + 0.004],
            linspace(0, 0.86, 4),
            (u: number, t: number) => {
              const point = body.cabinSidePoint(body.alongForZ(u, t), t);
              return [side * point[0], point[1], u];
            },
            seamColor,
            [0, 1.6, 0],
            0.004,
          );
        }
        body.strip(side, 1.5, 1.68, 0.82, 0.87, underbodyColor, 0.02);
        mesh.box(side * 0.98, 0.56, 1.36, 0.16, 0.07, 0.34, claddingColor);
      }
      addQuadCarModels(
        mesh,
        [
          [0.62, 0.62],
          [1, 0.62],
          [1, 0.78],
          [0.62, 0.78],
        ].map(([x, y]) => [side * x, y, -3.4]),
        [0, 0, -1],
        makeUv(0.96, 0),
      );
    });
    addCargo(mesh, body);
  },
});

/** грузовик с будкой */
const boxTruckSpec = makeTruckSpec(lightGrayPaint, (mesh, body) => {
  const boxColor = [0.66, 0.67, 0.67, 0.451];
  const frameColor = [0.4, 0.41, 0.42, 0.5];
  mesh.box(0, 0.86, -1.25, 2.2, 2.05, 4.1, boxColor);
  if (!body.isLow) {
    for (const y of [0.86, 2.86]) {
      mesh.box(0, y, -1.25, 2.23, 0.05, 4.13, frameColor);
    }
    for (const x of [1.105, -1.105]) {
      for (const z of [-3.28, 0.78]) {
        mesh.box(x, 0.86, z, 0.03, 2.05, 0.05, frameColor);
      }
    }
    mesh.box(0, 0.9, -3.31, 0.02, 1.95, 0.02, underbodyColor);
    mirrorSides((side: number) => {
      mesh.box(side * 0.2, 1.1, -3.32, 0.03, 1.5, 0.03, chromeColor);
      mesh.box(side * 1, 0.55, -0.9, 0.05, 0.26, 1.6, claddingColor);
      mesh.box(side * 0.95, 0.5, -3.38, 0.24, 0.08, 0.05, claddingColor);
    });
  }
  mesh.box(0, 2.52, 1.7, 1.7, 0.36, 0.05, boxColor, 0.9);
  mirrorSides((side: number) =>
    addQuadCarModels(
      mesh,
      [
        [-2.6, 1.3],
        [-0.4, 1.3],
        [-0.1, 2.5],
        [-2.3, 2.5],
      ].map(([z, y]) => [side * 1.106, y, z]),
      [side, 0, 0],
      [0.02, 0.2, 0.42, 0.451],
    ),
  );
});

/** оранжевая уборочная машина с цистерной и отвалом */
const utilityTruckSpec = makeTruckSpec(orangePaint, (mesh, body) => {
  const segments = body.byDetail(20, 14, 8);
  const tankColor = [0.72, 0.3, 0.03, 0.451];
  addLoftSurface(
    mesh,
    linspace(0, 2 * PI, segments),
    [-3.1, 0.6],
    (angle: number, z: number) => [cosCarModels(angle) * 0.98, 1.72 + sinCarModels(angle) * 0.72, z],
    tankColor,
    [0, 1.72, -1.2],
  );
  for (const side of [1, -1]) {
    addLoftSurface(
      mesh,
      linspace(0, 2 * PI, segments),
      body.isLow ? [0, 1] : [0, 0.4, 0.75, 0.95, 1],
      (angle: number, t: number) => {
        const shrink = cosCarModels((t * PI) / 2);
        return [
          cosCarModels(angle) * 0.98 * shrink,
          1.72 + sinCarModels(angle) * 0.72 * shrink,
          (side > 0 ? 0.6 : -3.1) + side * 0.22 * sinCarModels((t * PI) / 2),
        ];
      },
      tankColor,
      [0, 1.72, -1.2],
    );
  }
  mesh.box(0, 0.62, -1.3, 1.5, 0.42, 4.2, underbodyColor);
  mesh.box(0, 0.56, -3.36, 2.05, 0.3, 0.08, darkTrimColor);
  for (const side of [1, -1]) {
    mesh.box(side * 0.98, 0.72, -0.35, 0.16, 0.5, 1.3, darkTrimColor);
    if (!body.isLow) {
      mesh.box(side * 0.42, 1.05, -3.42, 0.03, 1.35, 0.03, chromeColor);
    }
  }
  if (!body.isLow) {
    for (let i = 0; i < 5; i++) {
      mesh.box(0, 1.1 + i * 0.28, -3.42, 0.84, 0.03, 0.03, chromeColor);
    }
  }
  mesh.box(0, 2.4, -1.2, 0.7, 0.08, 1.6, darkTrimColor);
  mesh.box(0, 2.46, 1.7, 0.9, 0.05, 0.2, underbodyColor);
  for (const side of [1, -1]) {
    mesh.box(side * 0.32, 2.5, 1.7, 0.24, 0.13, 0.18, [1, 0.42, 0.02, 0.8], 0.8, 0.9);
  }
  if (!body.isLow) {
    for (const z of [-2.6, -1.2, 0.1]) {
      addLoftSurface(
        mesh,
        linspace(0, 2 * PI, segments),
        [z, z + 0.05],
        (angle: number, z: number) => [cosCarModels(angle) * 0.995, 1.72 + sinCarModels(angle) * 0.735, z],
        darkTrimColor,
        [0, 1.72, -1.2],
      );
    }
  }
  addLoftSurface(
    mesh,
    [-1.35, 1.35],
    body.isLow ? [0, 1] : linspace(0, 1, 5),
    (x: number, t: number) => [x, 0.06 + t * 0.85, 3.45 + 0.22 * (2 * t - 1) ** 2 + x * 0.18],
    [0.8, 0.3, 0.02, 0.57],
    [0, 0.5, 2],
    0.02,
  );
  addLoftSurface(
    mesh,
    [-1.35, 1.35],
    [0, 0.12],
    (x: number, t: number) => [x, 0.03 + t * 0.85, 3.64 + x * 0.18],
    [0.05, 0.05, 0.055, 0.57],
    [0, 0.5, 2],
    0.05,
  );
  for (const side of [1, -1]) {
    mesh.box(side * 0.4, 0.42, 3.14, 0.09, 0.1, 0.5, [0.06, 0.06, 0.065, 0.57]);
  }
  mesh.cylinder(
    0,
    0,
    0,
    [
      [0.001, 0],
      [0.001, 0.001],
    ],
    underbodyColor,
    3,
  );
  mesh.box(0, 0.42, 3.12, 1.9, 0.09, 0.09, [0.06, 0.06, 0.065, 0.575]);
  for (const side of [1, -1]) {
    mesh.box(side * 0.88, 0.36, 3.15, 0.1, 0.07, 0.13, [0.05, 0.05, 0.055, 0.575]);
    mesh.box(side * 0.4, 0.42, 3.02, 0.07, 0.08, 0.2, [0.05, 0.05, 0.055, 0.575]);
  }
});

export const carSpecsByKind: (CarSpec | undefined)[] = [
  sedanSpec,
  crossoverSpec,
  hatchbackSpec,
  cargoVanSpec,
  ,
  ,
  ,
  ,
  wagonSpec,
  classicSedanSpec,
  taxiSpec,
  carSharingSpec,
  utilityTruckSpec,
  boxTruckSpec,
];

export const extraCarSpecsByKind: Record<number, CarSpec> = {
  26: largeSedanSpec,
  28: boxyCrossoverSpec,
  29: oldLargeSedanSpec,
  30: oldOffroaderSpec,
};

const policePaint = [0.6, 0.61, 0.62, 0.451];

const policeBlue = [0.012, 0.075, 0.36, 0.451];

const blackTrimColor = [0.02, 0.02, 0.022, 0.5];

const lightHousingColor = [0.3, 0.31, 0.32, 0.5];

const beaconBlue = [0.03, 0.16, 1, 0.8];

const beaconRed = [1, 0.03, 0.02, 0.8];

const strokeFont: Record<string, number[][]> = {
  П: [
    [0, 0, 0, 1],
    [1, 0, 1, 1],
    [0, 1, 1, 1],
  ],
  О: [
    [0, 0, 0, 1],
    [1, 0, 1, 1],
    [0, 1, 1, 1],
    [0, 0, 1, 0],
  ],
  Л: [
    [0.1, 0, 0.35, 1],
    [1, 0, 1, 1],
    [0.3, 1, 1, 1],
  ],
  И: [
    [0, 0, 0, 1],
    [1, 0, 1, 1],
    [0, 0.1, 1, 0.9],
  ],
  Ц: [
    [0, 0.15, 0, 1],
    [0.85, 0.15, 0.85, 1],
    [0, 0.15, 1.05, 0.15],
    [1.05, 0.15, 1.05, -0.1],
  ],
  ' ': [],
  С: [
    [0, 0, 0, 1],
    [0, 1, 1, 1],
    [0, 0, 1, 0],
  ],
  К: [
    [0, 0, 0, 1],
    [0.05, 0.5, 1, 1],
    [0.05, 0.5, 1, 0],
  ],
  Р: [
    [0, 0, 0, 1],
    [0, 1, 1, 1],
    [1, 0.5, 1, 1],
    [0, 0.5, 1, 0.5],
  ],
  А: [
    [0, 0, 0.45, 1],
    [1, 0, 0.55, 1],
    [0.2, 0.35, 0.8, 0.35],
  ],
  М: [
    [0, 0, 0, 1],
    [1, 0, 1, 1],
    [0, 1, 0.5, 0.45],
    [1, 1, 0.5, 0.45],
  ],
  Щ: [
    [0, 0.12, 0, 1],
    [0.45, 0.12, 0.45, 1],
    [0.9, 0.12, 0.9, 1],
    [0, 0.12, 1.05, 0.12],
    [1.05, 0.12, 1.05, -0.12],
  ],
  Ь: [
    [0, 0, 0, 1],
    [0, 0, 1, 0],
    [0, 0.5, 1, 0.5],
    [1, 0, 1, 0.5],
  ],
  Я: [
    [1, 0, 1, 1],
    [0.1, 1, 1, 1],
    [0.1, 0.5, 1, 0.5],
    [0.1, 0.5, 0.1, 1],
    [0.5, 0.5, 0, 0],
  ],
};

const ambulanceTextColor = [0.55, 0.012, 0.015, 0.451];

/** надпись на кузове полосками по штрихам букв */
const addStrokeText = (mesh: PropShape, text: string, startX: number, startY: number, letterWidth: number, letterHeight: number, toSurface: SurfaceAt, normal: number[], material: number[], subdivisions = 1) => {
  const halfThickness = letterHeight * 0.11;
  [...text].forEach((letter, index) => {
    for (const [ax, ay, bx, by] of strokeFont[letter]) {
      const x0 = startX + index * letterWidth * 1.42 + ax * letterWidth;
      const y0 = startY + ay * letterHeight;
      const x1 = startX + index * letterWidth * 1.42 + bx * letterWidth;
      const y1 = startY + by * letterHeight;
      const span = vectorLength(x1 - x0, y1 - y0);
      const ex = ((x1 - x0) / span) * halfThickness;
      const ey = ((y1 - y0) / span) * halfThickness;
      const sx = x0 - ex;
      const sy = y0 - ey;
      const tx = x1 + ex;
      const ty = y1 + ey;
      const pieces = Math.abs(ty - sy) > letterHeight * 0.4 ? subdivisions : 1;
      for (let i = 0; i < pieces; i++) {
        const pointAt = (t: number) => [sx + (tx - sx) * t, sy + (ty - sy) * t];
        const [px, py] = pointAt(i / pieces);
        const [qx, qy] = pointAt((i + 1) / pieces);
        addQuad(
          mesh,
          [
            [px + ey, py - ex],
            [qx + ey, qy - ex],
            [qx - ey, qy + ex],
            [px - ey, py + ex],
          ].map((point) => toSurface(...(point as [number, number]))),
          normal,
          material,
        );
      }
    }
  });
};

const addLightBar = (mesh: PropShape, y: number, z: number, width: number, secondColor = beaconRed) => {
  const rightColor = secondColor;
  mesh.box(0, y, z, width + 0.06, 0.045, 0.26, blackTrimColor);
  mesh.box(width * 0.27, y + 0.045, z, width * 0.44, 0.11, 0.21, beaconBlue, 0.8, 0.96);
  mesh.box(-width * 0.27, y + 0.045, z, width * 0.44, 0.11, 0.21, rightColor, 0.8, 0.96);
  mesh.box(0, y + 0.045, z, width * 0.09, 0.08, 0.16, lightHousingColor);
};

/** полицейский фургон с надписью ПОЛИЦИЯ */
const policeVanSpec = {
  w: 0.97,
  rearZ: -2.18,
  frontZ: 2.14,
  rearOverhang: 0.12,
  frontOverhang: 0.2,
  squareness: 5,
  axles: [-1.12, 1.18],
  r: 0.375,
  archGap: 0.06,
  archFlatten: 0.92,
  floorHeight: 0.4,
  wheelX: 0.9,
  tireWidth: 0.2,
  flareWidth: 0.012,
  steel: 1,
  old: 1,
  deckCrown: 0.02,
  hoodBulge: 0,
  frontTopHeight: 1.17,
  rearTopHeight: 1.2,
  shoulderProfile: [
    [-2.18, 1.2],
    [1.5, 1.2],
    [2.14, 1.19],
  ],
  widthProfile: [
    [-2.18, 0.97],
    [-1.9, 1],
    [1.5, 1],
    [2.14, 0.95],
  ],
  paint: policePaint,
  lowerProfile: [
    [0, 0.93],
    [0.1, 0.97],
    [0.25, 0.985],
    [0.6, 1],
  ],
  upperProfile: [
    [0.6, 1],
    [0.9, 1],
    [1, 0.985],
  ],
  frontBulge: [
    [0.4, -0.05],
    [0.5, 0],
    [0.85, -0.005],
    [1.17, -0.05],
  ],
  rearBulge: [
    [0.4, -0.04],
    [0.5, 0],
    [1.2, -0.02],
  ],
  cab: {
    hoodBase: [2.02, 1.2],
    roofFront: [1.8, 1.9],
    roofRear: [-2.02, 1.93],
    trunkBase: [-2.1, 1.2],
    beltHalfWidth: 0.955,
    roofHalfWidth: 0.8,
    frontPillar: [0.12, 0.1],
    rearPillar: [0.04, 0.04],
    seatZ: 0.95,
    in: 0.5,
    top: 2.1,
    crown: 0.075,
    arc: 0.02,
    sideRounding: 0.07,
    bow: 0.03,
    windshieldWidth: 0.84,
    rearScreenWidth: 0.7,
    rearGlassRange: [0.12, 0.72],
    glassBottom: 0.12,
    glassTop: 0.72,
    windows: [
      [1.62, 1.5, 1.02, 1.02],
      [0.6, 0.6, 0.04, 0.04],
      [-0.12, -0.12, -0.76, -0.76],
      [-1.05, -1.05, -1.9, -1.9],
    ],
    windowFrames: [],
    mergedWindows: [
      [1.62, 1.5, 1.02, 1.02],
      [0.6, 0.6, -0.76, -0.76],
      [-1.05, -1.05, -1.9, -1.9],
    ],
    mirrorPaint: blackTrimColor,
    mirrorX: 1.1,
    mirrorY: 1.42,
    mirrorScale: 1.5,
    mirrorZ: 1.72,
    wipers: [
      [-0.6, -0.12],
      [0.1, 0.6],
    ],
  },
  more(mesh: PropShape, body: CarBodyModel) {
    const { frontEnd: front, rearEnd: rear } = body;
    for (const side of [1, -1]) {
      body.strip(side, -2.02, 1.9, 0.6, 0.86, policeBlue, 0.008, body.byDetail(12, 8, 2));
      if (!body.isLow) {
        body.disc(front, side * 0.62, 0.84, 0.135, lightHousingColor, 0.014);
      }
      body.disc(front, side * 0.62, 0.84, 0.115, (u: number, v: number) => [u, v, 1, 0.93], 0.022);
      if (!body.isLow) {
        body.disc(front, side * 0.62, 0.63, 0.045, [0.55, 0.24, 0.03, 0.5], 0.014);
      }
      body.addEndPanel(rear, side * body.toEndU(0.78), side * body.toEndU(0.92), 0.7, 0.96, (u: number, v: number) => [u, v, 0.3, 0.96], 0.012);
    }
    body.plate(rear, 0.6);
    body.plate(front, 0.52);
    addLightBar(mesh, body.roofY(0.95) - 0.02, 0.95, 1.15);
    for (const [bumperZ, direction] of [
      [2.2, 1],
      [-2.24, -1],
    ]) {
      mesh.box(0, 0.38, bumperZ, 1.8, 0.12, 0.07, blackTrimColor);
      if (!body.isLow) {
        for (const side of [1, -1]) {
          mesh.box(side * 0.9, 0.385, bumperZ - direction * 0.12, 0.06, 0.11, 0.26, blackTrimColor);
        }
      }
    }
    if (!body.isLow) {
      addLoftSurface(mesh, [-0.022, 0.022], [0, 0.5, 1], (u: number, t: number) => body.windshield(u, t), policePaint, body.cabinCenter, 0.012);
      body.addEndPanel(front, -0.5, 0.5, 0.72, 0.94, [...blackTrimColor.slice(0, 3), 0.5], 0.008, 5, 4);
      body.addEndPanel(rear, -body.toEndU(0.005), body.toEndU(0.005), 0.44, 1.19, blackTrimColor, 0.006, 1, 4);
      for (const side of [1, -1]) {
        for (const seamZ of [1.68, 0.94, 0.7, -0.02]) {
          body.seam(side, seamZ);
          addLoftSurface(
            mesh,
            [seamZ - 0.005, seamZ + 0.005],
            linspace(0, 0.8, 4),
            (u: number, t: number) => {
              const point = body.cabinSidePoint(body.alongForZ(u, t), t);
              return [side * point[0], point[1], u];
            },
            blackTrimColor,
            body.cabinCenter,
            0.008,
          );
        }
        const textBottom = body.side(0, 0.6)[1];
        const textHeight = body.side(0, 0.86)[1] - textBottom;
        addStrokeText(
          mesh,
          'ПОЛИЦИЯ',
          -0.74,
          textBottom + textHeight * 0.17,
          0.15,
          textHeight * 0.66,
          (u: number, y: number) => [side * (body.side(-side * u + 0.03, 0.6 + ((y - textBottom) / textHeight) * 0.26)[0] + 0.014), y, -side * u + 0.03],
          [side, 0, 0],
          policePaint,
        );
      }
      addStrokeText(
        mesh,
        'ПОЛИЦИЯ',
        -0.3,
        1.02,
        0.064,
        0.08,
        (x: number, y: number) => [x, y, front(body.toEndU(Math.abs(x) + 0.001), y)[2] + 0.012],
        [0, 0, 1],
        policeBlue,
      );
    }
  },
};

const minibusSpec = {
  ...cargoVanSpec,
  cab: {
    ...cargoVanSpec.cab,
    in: 0.5,
    blind: 0,
    rearGlassRange: [0.3, 0.9],
    rearScreenWidth: 0.8,
    windows: [
      [1.42, 0.98, 0.56, 0.56],
      [0.44, 0.44, -0.5, -0.5],
      [-0.58, -0.58, -1.5, -1.5],
      [-1.58, -1.58, -2.5, -2.5],
    ],
    windowFrames: [
      [1.46, 1.02, 0.54, 0.54],
      [0.48, 0.48, -2.54, -2.54],
    ],
    mergedWindows: [
      [1.42, 0.98, 0.56, 0.56],
      [0.48, 0.48, -2.54, -2.54],
    ],
  },
};

/** регистрация такси-служб: полиция, скорая, маршрутка */
export function registerServiceCars(fleet: PropGeometries, makeMesh: BuildPropGeometry) {
  const policeBaseSpecs = [sedanSpec, crossoverSpec];
  const policeCar = (specIndex: number, isLow: Flag, isMedium: Flag | undefined) => (mesh: PropShape) => {
    const spec = policeBaseSpecs[specIndex];
    const body = buildCarBody(
      mesh,
      {
        ...spec,
        paint: policePaint,
      },
      isLow,
      isMedium,
    );
    const stripeBottom = specIndex ? 0.38 : 0.3;
    const stripeTop = 0.72;
    for (const side of [1, -1]) {
      body.strip(side, -1.75, 1.5, stripeBottom, stripeTop, policeBlue, 0.012, 8);
    }
    const barZ = specIndex ? -0.35 : -0.3;
    addLightBar(mesh, body.roofY(barZ) - 0.015, barZ, 1.08);
    if (!isLow) {
      const low = body.side(0, stripeBottom);
      const high = body.side(0, stripeTop);
      for (const side of [1, -1]) {
        addStrokeText(
          mesh,
          'ПОЛИЦИЯ',
          -0.72,
          low[1] + 0.05,
          0.145,
          high[1] - low[1] - 0.1,
          (u: number, y: number) => [
            side * (body.side(-side * u + 0.02, ((y - low[1]) / (high[1] - low[1])) * (stripeTop - stripeBottom) + stripeBottom)[0] + 0.02),
            y,
            -side * u + 0.02,
          ],
          [side, 0, 0],
          policePaint,
          isMedium ? 3 : 5,
        );
      }
      const hoodZ = specIndex ? 1.35 : 1.4;
      addStrokeText(
        mesh,
        'ПОЛИЦИЯ',
        -0.5,
        0,
        0.105,
        0.2,
        (x: number, z: number) => {
          const point = body.top(hoodZ + z, x);
          return [x, point[1] + 0.02, hoodZ + z];
        },
        [0, 1, 0.1],
        policeBlue,
      );
    }
  };
  const register = (kind: number, build: BuildVehicle) => {
    fleet.kinds[kind] = makeMesh((mesh) => build(mesh, 0, 1));
    fleet.kindsLo[kind] = makeMesh((mesh) => build(mesh, 1));
    fleet.hero[kind] = () => makeMesh((mesh) => build(mesh, 0));
  };
  register(4, (mesh, isLow, isMedium) => buildCarBody(mesh, minibusSpec, isLow, isMedium));
  register(5, (mesh, isLow, isMedium) => policeCar(0, isLow, isMedium)(mesh));
  register(6, (mesh, isLow, isMedium) => buildCarBody(mesh, policeVanSpec, isLow, isMedium));
  register(7, (mesh, isLow, isMedium) => policeCar(1, isLow, isMedium)(mesh));
  register(27, (mesh, isLow, isMedium) => {
    const body = buildCarBody(mesh, ambulanceSpec, isLow, isMedium);
    addLightBar(mesh, body.roofY(0.7) - 0.02, 0.7, 1.3, beaconBlue);
    if (!isLow) {
      for (const side of [1, -1]) {
        addStrokeText(
          mesh,
          'СКОРАЯ ПОМОЩЬ',
          -0.8,
          2.08,
          0.086,
          0.14,
          (u: number, y: number) => {
            const z = -side * u - 1.72;
            const bottomY = body.cabinSidePoint(body.alongForZ(z, 0.5), 0)[1];
            const topY = body.cabinSidePoint(body.alongForZ(z, 0.5), 1)[1];
            const point = body.cabinSidePoint(body.alongForZ(z, 0.5), (y - bottomY) / (topY - bottomY));
            return [side * (point[0] + 0.012), y, z];
          },
          [side, 0.1, 0],
          ambulanceTextColor,
        );
      }
    }
  });
}

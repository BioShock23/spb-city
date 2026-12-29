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
} from './car-models/kit.js';
import { vectorLength } from '../../shared/math/vector-length.js';
import { addQuad } from '../props/structures.js';
import { buildCarBody } from './car-models/build-car-body.js';
import { lerp } from '../../shared/math/scalar.js';

export const darkTrimColor = [0.055, 0.056, 0.06, 0.5];

export const reflectiveUv =
  (materialCode, amount = 0) =>
  (u, v) => [u, v, amount, materialCode];

export const addEllipsoid = (mesh, x, y, z, rx, ry, rz, material, lonSegments = 8, latSegments = 5) =>
  addLoftSurface(
    mesh,
    linspace(0, 2 * PI, lonSegments),
    linspace(-PI / 2 + 0.02, PI / 2 - 0.02, latSegments),
    (lon, lat) => [
      x + cosCarModels(lon) * cosCarModels(lat) * rx,
      y + sinCarModels(lat) * ry,
      z + sinCarModels(lon) * cosCarModels(lat) * rz,
    ],
    material,
    [x, y, z],
  );

const mirrorSides = (build) => {
  build(1);
  build(-1);
};

const makeUv = (materialCode, amount) => (u, v) => [u, v, amount, materialCode];

/** швы дверей, ручки и молдинги на боках */
const addSideDetails = (body, seamZs, handleZs, beltY = 0.83) => {
  if (!body.lo) {
    mirrorSides((side) => {
      for (const seamZ of seamZs) {
        body.seam(side, seamZ);
      }
      for (const handleZ of handleZs) {
        body.strip(side, handleZ - 0.005, handleZ + 0.155, beltY - 0.028, beltY + 0.034, claddingColor, 0.003);
        if (body.md) {
          body.strip(side, handleZ, handleZ + 0.165, beltY, beltY + 0.026, body.D.hc ? chromeColor : body.PT, 0.022);
        } else {
          const point = body.side(handleZ + 0.08, beltY + 0.012);
          addSuperEllipsoid(
            body.o,
            side * (point[0] + 0.022),
            point[1],
            handleZ + 0.08,
            0.012,
            0.013,
            0.098,
            body.D.hc ? chromeColor : body.PT,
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
const addFrontFace = (body, spec) => {
  const { F: front, ov: addPanel, lo: isLow } = body;
  const [lampX0, lampX1, lampY0, lampY1, lensAmount, topGap = 0.022] = spec.l;
  const topAt = (x) => front.top(x) - topGap;
  const bottomAt = (x) => lerp(lampY0, lampY1, (abs(x) - lampX0) / (lampX1 - lampX0));
  mirrorSides((side) => {
    if (!isLow) {
      addPanel(
        front,
        side * (lampX0 - 0.018),
        side * min(1, lampX1 + 0.012),
        (x) => bottomAt(x) - 0.012,
        (x) => topAt(x) + 0.004,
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
  if (spec.i) {
    const [intakeHalfWidth, intakeY0, intakeY1] = spec.i;
    addPanel(front, -intakeHalfWidth, intakeHalfWidth, intakeY0, intakeY1, reflectiveUv(0.58, 0.1), 0.01, 6, 4);
    if (!isLow && spec.f) {
      mirrorSides((side) => {
        const [fogX0, fogX1, fogY0, fogY1] = spec.f;
        addPanel(
          front,
          side * fogX0,
          side * fogX1,
          fogY0,
          (x) => lerp(fogY1 - 0.075, fogY1, (abs(x) - fogX0) / (fogX1 - fogX0)),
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
      (x) => front.top(x) - 0.012,
      (x) => front.top(x) - 0.003,
      seamColor,
      0.004,
      9,
      1,
    );
    mirrorSides((side) => addPanel(front, side * min(0.985, lampX1), side, spec.l[3] - 0.005, spec.l[3] + 0.003, seamColor, 0.004, 1, 1));
    if (spec.k) {
      addPanel(front, -0.985, 0.985, body.L, spec.k, claddingColor, 0.006, 9, 4);
    }
    const hoodHalfWidth = 0.88 * body.W(body.zb) * body.et;
    const hoodStartZ = body.D.cab.A[0] - 0.16;
    mirrorSides((side) => {
      addLoftSurface(
        body.o,
        [-0.005, 0.005],
        linspace(hoodStartZ, body.zb + 0.02, body.md ? 4 : 8),
        (u, z) => body.top(z, side * (hoodHalfWidth * lerp(1.03, 1, (z - hoodStartZ) / (body.zb - hoodStartZ)) + u)),
        seamColor,
        [0, 0.2, 1],
        0.003,
      );
    });
  }
  body.plate(front, spec.p);
};

/** зад машины: фонари, номер, бампер, катафоты */
const addRearFace = (body, spec) => {
  const { B: rear, ov: addPanel, lo: isLow } = body;
  const [lampX0, lampX1, lampY0, lampY1, lensAmount] = spec.l;
  mirrorSides((side) => {
    if (!isLow) {
      addPanel(
        rear,
        side * (lampX0 - 0.015),
        side * min(1, lampX1 + 0.01),
        (x) => resolveValue(lampY0, abs(x)) - 0.01,
        (x) => resolveValue(lampY1, abs(x)) + 0.01,
        glassSealColor,
        0.003,
        5,
      );
    }
    addPanel(
      rear,
      side * lampX0,
      side * lampX1,
      (x) => resolveValue(lampY0, abs(x)),
      (x) => resolveValue(lampY1, abs(x)),
      makeUv(0.96, lensAmount),
      0.007,
      5,
      3,
    );
  });
  body.plate(rear, spec.p);
  if (isLow) {
    if (spec.k) {
      addPanel(rear, -0.98, 0.98, body.L, spec.k, claddingColor, 0.004, 6);
    }
    return;
  }
  if (spec.k) {
    addPanel(rear, -0.985, 0.985, body.L, spec.k, claddingColor, 0.01, 9, 5);
  }
  if (spec.b) {
    addPanel(rear, -1, 1, spec.b, spec.b + 0.008, seamColor, 0.004, 10, 1);
    mirrorSides((side) =>
      addLoftSurface(
        body.o,
        [-0.004, 0.004],
        linspace(spec.b, resolveValue(lampY0, spec.d) - 0.01, 3),
        (u, t) => rear(side * spec.d + u * 0.8, t),
        seamColor,
        [0, 0.6, 0],
        0.007,
      ),
    );
  }
  if (spec.n) {
    addPanel(rear, -spec.n[0], spec.n[0], spec.n[1], spec.n[2], glassSealColor, 0.003, 5);
  }
  mirrorSides((side) =>
    addPanel(rear, side * 0.6, side * 0.86, spec.r || 0.36, (spec.r || 0.36) + 0.035, [0.4, 0.016, 0.012, 0.5], 0.009, 2),
  );
  if (spec.s !== 0) {
    mirrorSides((side) =>
      body.o.cyl(
        side * 0.5,
        body.L - 0.02,
        body.za - 0.28,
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

const addRoofAntenna = (mesh, body, z) => {
  if (!body.lo) {
    const roofY = body.roofY(z);
    addSuperEllipsoid(mesh, 0, roofY + 0.02, z, 0.022, 0.035, 0.085, body.PT, 8, 4, 0.8, -0.05);
  }
};

const addRoofRails = (mesh, body, zFrom, zTo, x, material) => {
  if (!body.lo) {
    mirrorSides((side) => {
      const roofAt = (z) => body.roofY(z) - 0.004;
      addLoftSurface(
        mesh,
        linspace(zFrom, zTo, 6),
        [0, PI / 2, PI],
        (z, angle) => [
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

const addBodyCladding = (body, height, material = claddingColor) => {
  mirrorSides((side) => {
    body.strip(side, body.D.ax[0] + body.ra, body.D.ax[1] - body.ra, 0, height, material, 0.008, body.n3(6, 3, 1));
    for (const axleZ of body.D.ax) {
      body.archB(side, axleZ, -0.002, 0.06, material, 0.009);
    }
  });
};

const doorSeamCurve = (zBottom, zTop) =>
  monotoneSpline([
    [0, zBottom],
    [0.3, zBottom - 0.005],
    [0.55, lerp(zBottom, zTop, 0.55)],
    [0.8, lerp(zBottom, zTop, 0.93)],
    [1, zTop],
  ]);

const sedanSpec = {
  w: 0.872,
  z0: -2.21,
  z1: 2.21,
  e0: 0.36,
  e1: 0.47,
  ax: [-1.25, 1.37],
  r: 0.318,
  lo: 0.2,
  sh: [
    [-2.2, 0.985],
    [-1.75, 1.01],
    [-1, 0.985],
    [0, 0.955],
    [0.9, 0.93],
    [1.4, 0.9],
    [1.75, 0.862],
    [2.2, 0.77],
  ],
  cr: 0.045,
  sq: 2.6,
  ft: 0.745,
  rt: 1,
  wd: [
    [-2.21, 0.94],
    [-1.6, 0.985],
    [-0.6, 1],
    [0.8, 1],
    [1.5, 0.98],
    [2.2, 0.93],
  ],
  pf: [
    [0.2, -0.1],
    [0.26, -0.015],
    [0.38, 0],
    [0.5, -0.005],
    [0.62, -0.03],
    [0.7, -0.07],
    [0.76, -0.13],
  ],
  pr: [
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
    A: [1.02, 0.935],
    B: [0.2, 1.43],
    C: [-0.92, 1.405],
    D: [-1.62, 1.045],
    wb: 0.8,
    wt: 0.625,
    sz: -0.08,
    top: 1.475,
    arc: 0.03,
    gl: [
      [0.66, 0.06, -0.1, -0.1],
      [-0.17, -0.17, -1.21, -0.86],
    ],
    gm: [[0.66, 0.06, -1.21, -0.86]],
  },
  more(mesh, body) {
    addFrontFace(body, {
      l: [0.36, 0.99, 0.645, 0.655, 0.25, 0.014],
      g: [0.33, 0.6, 0.7, 0.5, chromeColor],
      i: [0.6, 0.24, 0.4],
      f: [0.68, 0.86, 0.28, 0.42],
      p: 0.45,
      k: 0.235,
    });
    addRearFace(body, {
      l: [0.48, 0.99, (x) => 0.79 - 0.04 * (x - 0.5), (x) => 0.955 + 0.01 * x, 0],
      p: 0.66,
      b: 0.585,
      d: 0.42,
      k: 0.31,
      n: [0.3, 0.79, 0.815],
      r: 0.42,
    });
    addSideDetails(body, [0.84, -0.13, doorSeamCurve(-0.86, -1.07)], [-0.36, -1.03 + 0.03]);
    addRoofAntenna(mesh, body, -0.78);
  },
};

const largeSedanSpec = {
  ...sedanSpec,
  w: 0.92,
  z0: -2.44,
  z1: 2.44,
  e0: 0.4,
  e1: 0.52,
  ax: [-1.38, 1.46],
  r: 0.338,
  sh: [
    [-2.4, 0.99],
    [-1.9, 1.015],
    [-1, 0.985],
    [0, 0.955],
    [1, 0.93],
    [1.5, 0.9],
    [1.95, 0.86],
    [2.44, 0.76],
  ],
  ft: 0.735,
  rt: 1.005,
  wd: [
    [-2.44, 0.93],
    [-1.7, 0.985],
    [-0.6, 1],
    [0.9, 1],
    [1.6, 0.98],
    [2.44, 0.92],
  ],
  tw: 0.23,
  cab: {
    A: [1.1, 0.94],
    B: [0.2, 1.415],
    C: [-1.04, 1.385],
    D: [-1.86, 1.035],
    wb: 0.845,
    wt: 0.63,
    sz: -0.08,
    top: 1.46,
    arc: 0.035,
    chrome: 1,
    gl: [
      [0.72, 0.05, -0.12, -0.12],
      [-0.19, -0.19, -1.4, -0.94],
    ],
    gm: [[0.72, 0.05, -1.4, -0.94]],
  },
  more(mesh, body) {
    addFrontFace(body, {
      l: [0.42, 0.99, 0.63, 0.645, 0.35, 0.014],
      g: [0.36, 0.45, 0.7, 0.3, chromeColor],
      i: [0.5, 0.22, 0.31],
      f: [0.62, 0.9, 0.24, 0.36],
      p: 0.335,
      k: 0.215,
    });
    addRearFace(body, {
      l: [0.3, 0.99, (x) => 0.83 - 0.05 * (x - 0.5), (x) => 0.955 + 0.008 * x, 0.1],
      p: 0.64,
      b: 0.56,
      d: 0.5,
      k: 0.29,
      n: [0.28, 0.77, 0.79],
      r: 0.4,
    });
    addSideDetails(body, [0.9, -0.15, doorSeamCurve(-0.96, -1.18)], [-0.4, -1.1]);
    addRoofAntenna(mesh, body, -0.86);
    if (!body.lo) {
      mirrorSides((side) => body.strip(side, -0.95, 0.95, 0.06, 0.085, chromeColor, 0.006, 6));
    }
  },
};

const crossoverSpec = {
  w: 0.93,
  z0: -2.24,
  z1: 2.25,
  e0: 0.34,
  e1: 0.46,
  ax: [-1.3, 1.37],
  r: 0.36,
  ag: 0.055,
  lo: 0.27,
  tw: 0.235,
  clad: 1,
  sh: [
    [-2.2, 1.1],
    [-1.6, 1.125],
    [-0.6, 1.095],
    [0.5, 1.06],
    [1.1, 1.03],
    [1.6, 0.98],
    [2.2, 0.89],
  ],
  cr: 0.055,
  ft: 0.875,
  rt: 1.1,
  sq: 2.9,
  wd: [
    [-2.24, 0.93],
    [-1.6, 0.985],
    [-0.6, 1],
    [0.8, 1],
    [1.5, 0.985],
    [2.25, 0.925],
  ],
  pf: [
    [0.27, -0.12],
    [0.34, -0.03],
    [0.46, 0],
    [0.6, -0.005],
    [0.74, -0.02],
    [0.84, -0.06],
    [0.89, -0.12],
  ],
  pr: [
    [0.27, -0.13],
    [0.34, -0.02],
    [0.48, 0],
    [0.64, -0.01],
    [0.67, -0.045],
    [0.9, -0.06],
    [1.1, -0.07],
  ],
  cab: {
    A: [1.02, 1.055],
    B: [0.26, 1.645],
    C: [-1.5, 1.625],
    D: [-1.98, 1.13],
    wb: 0.86,
    wt: 0.69,
    cu: [0.2, 0.12],
    cd: [0.12, 0.1],
    sz: -0.1,
    top: 1.68,
    arc: 0.045,
    rv: [0.06, 0.9],
    rp: 0.86,
    gl: [
      [0.64, 0.1, -0.1, -0.1],
      [-0.18, -0.18, -1.05, -1],
      [-1.13, -1.08, -1.66, -1.4],
    ],
    gm: [[0.64, 0.1, -1.66, -1.4]],
  },
  more(mesh, body) {
    addBodyCladding(body, 0.17);
    addFrontFace(body, {
      l: [0.44, 0.99, 0.76, 0.775, 0.35, 0.016],
      g: [0.41, 0.64, 0.8, 0.1, chromeColor],
      i: [0.6, 0.35, 0.47],
      f: [0.7, 0.9, 0.38, 0.54],
      p: 0.51,
      k: 0.345,
    });
    addRearFace(body, {
      l: [0.52, 0.99, (x) => 0.88 - 0.05 * (x - 0.5), (x) => 1.04 + 0.02 * x, 0],
      p: 0.76,
      b: 0.655,
      d: 0.46,
      k: 0.44,
      n: [0.3, 0.89, 0.915],
      r: 0.5,
    });
    addSideDetails(body, [0.86, -0.13, doorSeamCurve(-0.88, -1.12)], [-0.37, -1.08], 0.84);
    addRoofRails(mesh, body, -1.35, 0.08, 0.63, chromeColor);
    if (!body.lo) {
      addRoofSpoiler(mesh, body, 0.03);
      addRearWiper(mesh, body);
    }
  },
};

/** спойлер над задним стеклом со стоп-сигналом */
const addRoofSpoiler = (mesh, body, extent = 0.05) => {
  const cab = body.D.cab;
  const roofY = cab.C[1];
  const roofZ = cab.C[0];
  addLoftSurface(
    mesh,
    linspace(-0.93, 0.93, body.md ? 4 : 8),
    [0, 0.5, 1],
    (x, t) => {
      const point = body.rw(x, 1);
      return [point[0], point[1] + 0.006 - 0.03 * t * t, point[2] + 0.05 - 0.13 * t - extent * t * (1 - x * x)];
    },
    body.PT,
    [0, 1, 0],
  );
  addLoftSurface(
    mesh,
    linspace(-0.93, 0.93, body.md ? 4 : 8),
    [0, 1],
    (x, t) => {
      const point = body.rw(x, 1);
      return [point[0], point[1] - 0.026 - 0.03 * t, point[2] - 0.08 - extent * (1 - x * x) + (0.09 + extent * (1 - x * x)) * t];
    },
    body.PT,
    [0, 2, 0],
  );
  mesh.box(0, roofY - 0.035, roofZ - 0.075 - extent, 0.3, 0.014, 0.012, [0.4, 0.012, 0.01, 0.5]);
};

const addRearWiper = (mesh, body) => {
  addLoftSurface(mesh, [0, 1], [0, 1], (u, t) => body.rw(lerp(0, 0.55, u), 0.1 + 0.03 * u + 0.022 * t), underbodyColor, [0, 1, 0], 0.018);
  mesh.box(0, body.rw(0, 0.09)[1] - 0.02, body.rw(0, 0.09)[2] - 0.02, 0.07, 0.05, 0.05, underbodyColor);
};

const boxyCrossoverSpec = {
  ...crossoverSpec,
  w: 0.91,
  z0: -2.16,
  z1: 2.17,
  e0: 0.32,
  e1: 0.42,
  ax: [-1.27, 1.4],
  r: 0.35,
  lo: 0.28,
  sq: 4,
  sh: [
    [-2.16, 1.09],
    [-1.5, 1.1],
    [0, 1.06],
    [1, 1.05],
    [1.6, 1.02],
    [2.17, 0.95],
  ],
  ft: 0.95,
  rt: 1.07,
  wd: [
    [-2.16, 0.95],
    [-1.5, 0.99],
    [-0.5, 1],
    [0.9, 1],
    [1.6, 0.99],
    [2.17, 0.95],
  ],
  fl: 0.028,
  pf: [
    [0.28, -0.1],
    [0.35, -0.02],
    [0.48, 0],
    [0.62, -0.005],
    [0.8, -0.012],
    [0.9, -0.035],
    [0.96, -0.08],
  ],
  pr: [
    [0.28, -0.1],
    [0.35, -0.02],
    [0.5, 0],
    [0.64, -0.008],
    [0.67, -0.04],
    [0.9, -0.05],
    [1.07, -0.05],
  ],
  cab: {
    A: [0.98, 1.08],
    B: [0.32, 1.6],
    C: [-1.62, 1.6],
    D: [-1.98, 1.12],
    wb: 0.84,
    wt: 0.7,
    cu: [0.18, 0.11],
    cd: [0.1, 0.08],
    sz: -0.08,
    top: 1.67,
    arc: 0.04,
    rv: [0.06, 0.92],
    rp: 0.86,
    gl: [
      [0.66, 0.18, -0.1, -0.1],
      [-0.18, -0.18, -1.02, -1],
      [-1.12, -1.1, -1.7, -1.5],
    ],
    gm: [[0.66, 0.18, -1.7, -1.5]],
  },
  more(mesh, body) {
    addBodyCladding(body, 0.2);
    addFrontFace(body, {
      l: [0.52, 0.985, 0.76, 0.78, 0.25],
      g: [0.49, 0.74, 0.89, 0.5, chromeColor],
      i: [0.7, 0.34, 0.5],
      f: [0.76, 0.92, 0.4, 0.56],
      p: 0.57,
      k: 0.35,
    });
    addRearFace(body, {
      l: [0.72, 0.99, (x) => 0.78, (x) => 1.03, 0.3],
      p: 0.79,
      b: 0.655,
      d: 0.62,
      k: 0.44,
      n: [0.32, 0.92, 0.945],
      r: 0.5,
    });
    addSideDetails(body, [0.86, -0.13, doorSeamCurve(-0.86, -1.08)], [-0.37, -1.04], 0.84);
    addRoofRails(mesh, body, -1.4, 0.1, 0.64, claddingColor);
    if (!body.lo) {
      addRoofSpoiler(mesh, body, 0.02);
      addRearWiper(mesh, body);
    }
  },
};

const hatchbackSpec = {
  w: 0.852,
  z0: -1.98,
  z1: 2.04,
  e0: 0.32,
  e1: 0.45,
  ax: [-1.22, 1.26],
  r: 0.31,
  lo: 0.2,
  sh: [
    [-1.95, 0.99],
    [-1.4, 1],
    [-0.4, 0.975],
    [0.6, 0.945],
    [1.2, 0.905],
    [1.6, 0.862],
    [2.04, 0.765],
  ],
  cr: 0.05,
  sq: 2.6,
  ft: 0.745,
  rt: 0.99,
  wd: [
    [-1.98, 0.93],
    [-1.4, 0.985],
    [-0.5, 1],
    [0.7, 1],
    [1.35, 0.98],
    [2.04, 0.92],
  ],
  pf: [
    [0.2, -0.1],
    [0.26, -0.015],
    [0.38, 0],
    [0.5, -0.005],
    [0.62, -0.03],
    [0.7, -0.07],
    [0.76, -0.13],
  ],
  pr: [
    [0.2, -0.1],
    [0.27, -0.015],
    [0.4, 0],
    [0.56, -0.01],
    [0.59, -0.04],
    [0.8, -0.05],
    [0.99, -0.06],
  ],
  cab: {
    A: [1.04, 0.94],
    B: [0.24, 1.45],
    C: [-1.3, 1.43],
    D: [-1.78, 1.015],
    wb: 0.785,
    wt: 0.62,
    cd: [0.14, 0.1],
    sz: -0.05,
    top: 1.5,
    arc: 0.04,
    rv: [0.05, 0.92],
    rp: 0.85,
    gl: [
      [0.68, 0.1, -0.13, -0.13],
      [-0.2, -0.2, -1.24, -1.12],
    ],
    gm: [[0.68, 0.1, -1.24, -1.12]],
  },
  more(mesh, body) {
    addFrontFace(body, {
      l: [0.38, 0.99, 0.64, 0.65, 0.25, 0.014],
      g: [0.35, 0.655, 0.705, 0.5, glassSealColor],
      i: [0.6, 0.24, 0.43],
      f: [0.69, 0.88, 0.28, 0.44],
      p: 0.47,
      k: 0.235,
    });
    addRearFace(body, {
      l: [0.66, 0.99, (x) => 0.72, (x) => 0.93 + 0.02 * x, 0.3],
      p: 0.68,
      b: 0.575,
      d: 0.6,
      k: 0.32,
      n: [0.3, 0.8, 0.822],
      r: 0.41,
    });
    addSideDetails(body, [0.86, -0.165, doorSeamCurve(-0.83, -1.06)], [-0.39, -1.02]);
    addRoofAntenna(mesh, body, -1.05);
    if (!body.lo) {
      addRoofSpoiler(mesh, body, 0.05);
      addRearWiper(mesh, body);
    }
  },
};

const wagonSpec = {
  ...hatchbackSpec,
  w: 0.88,
  z0: -2.36,
  z1: 2.2,
  e0: 0.36,
  ax: [-1.3, 1.38],
  r: 0.32,
  sh: [
    [-2.3, 0.985],
    [-1.7, 1],
    [-0.8, 0.98],
    [0.3, 0.955],
    [1, 0.92],
    [1.5, 0.885],
    [2.2, 0.77],
  ],
  sq: 2.7,
  wd: [
    [-2.36, 0.93],
    [-1.7, 0.985],
    [-0.5, 1],
    [0.8, 1],
    [1.5, 0.98],
    [2.2, 0.92],
  ],
  cab: {
    A: [1.04, 0.935],
    B: [0.2, 1.435],
    C: [-1.72, 1.42],
    D: [-2.16, 1.015],
    wb: 0.81,
    wt: 0.635,
    cd: [0.14, 0.1],
    sz: -0.08,
    top: 1.49,
    arc: 0.045,
    rv: [0.05, 0.93],
    rp: 0.86,
    gl: [
      [0.68, 0.06, -0.12, -0.12],
      [-0.19, -0.19, -1.06, -1.04],
      [-1.14, -1.12, -1.82, -1.56],
    ],
    gm: [[0.68, 0.06, -1.82, -1.56]],
  },
  more(mesh, body) {
    addFrontFace(body, {
      l: [0.4, 0.99, 0.64, 0.655, 0.35, 0.014],
      g: [0.37, 0.57, 0.7, 0.1, chromeColor],
      i: [0.62, 0.24, 0.38],
      f: [0.7, 0.88, 0.27, 0.41],
      p: 0.42,
      k: 0.235,
    });
    addRearFace(body, {
      l: [0.58, 0.99, (x) => 0.78, (x) => 0.94 + 0.01 * x, 0.1],
      p: 0.66,
      b: 0.57,
      d: 0.54,
      k: 0.31,
      n: [0.3, 0.78, 0.8],
      r: 0.4,
    });
    addSideDetails(body, [0.86, -0.155, doorSeamCurve(-0.9, -1.12)], [-0.38, -1.08]);
    addRoofRails(mesh, body, -1.55, 0.02, 0.575, chromeColor);
    if (!body.lo) {
      addRoofSpoiler(mesh, body, 0.04);
      addRearWiper(mesh, body);
    }
  },
};

const cargoVanSpec = {
  w: 1,
  z0: -2.78,
  z1: 2.74,
  e0: 0.16,
  e1: 0.56,
  ax: [-1.72, 1.78],
  r: 0.352,
  lo: 0.32,
  tw: 0.215,
  steel: 1,
  sq: 4,
  cr: 0.05,
  ft: 1,
  rt: 1.24,
  fl: 0.02,
  sh: [
    [-2.7, 1.24],
    [0.8, 1.24],
    [1.4, 1.21],
    [1.9, 1.15],
    [2.7, 1],
  ],
  wd: [
    [-2.78, 0.985],
    [-1.8, 1],
    [1.2, 1],
    [2, 0.98],
    [2.74, 0.93],
  ],
  rl: [
    [0, 0.95],
    [0.06, 0.972],
    [0.12, 0.98],
    [0.22, 0.976],
    [0.45, 0.99],
    [0.6, 1],
  ],
  ru: [
    [0.6, 1],
    [0.8, 0.994],
    [0.92, 0.985],
    [1, 0.972],
  ],
  pf: [
    [0.32, -0.12],
    [0.4, -0.02],
    [0.55, 0],
    [0.68, -0.01],
    [0.8, -0.05],
    [0.92, -0.1],
    [1.02, -0.16],
  ],
  pr: [
    [0.3, -0.05],
    [0.4, 0],
    [0.6, 0],
    [0.66, -0.035],
    [1.24, -0.04],
  ],
  cab: {
    A: [1.86, 1.24],
    B: [1.1, 2.16],
    C: [-2.62, 2.2],
    D: [-2.74, 1.2],
    wb: 0.965,
    wt: 0.865,
    cu: [0.26, 0.17],
    cd: [0.03, 0.03],
    arc: 0.04,
    crown: 0.07,
    rr: 0.06,
    bow: 0.035,
    sz: 0.6,
    in: 1,
    blind: 1,
    wp: 0.9,
    v0: 0.07,
    v1: 0.7,
    gl: [[1.42, 0.98, 0.56, 0.56]],
    so: [[1.46, 1.02, 0.54, 0.54]],
    top: 2.32,
    mx: 1.14,
    my: 1.5,
    ms: 2.1,
    mz: 1.52,
    mk: claddingColor,
    wip: [
      [-0.7, 0],
      [-0.05, 0.75],
    ],
  },
  more(mesh, body) {
    addFrontFace(body, {
      l: [0.56, 0.985, 0.8, 0.88, 0.25],
      g: [0.52, 0.68, 0.92, 0.5, claddingColor],
      i: [0.62, 0.42, 0.58],
      f: [0.74, 0.9, 0.44, 0.56],
      p: 0.5,
      k: 0.58,
    });
    mirrorSides((side) => {
      if (!body.lo) {
        body.ov(body.B, side * 0.9, side * 0.998, 0.72, 1.2, glassSealColor, 0.003, 2);
      }
      body.ov(body.B, side * 0.905, side * 0.996, 0.74, 1.18, (u, v) => [v, u, 0.6, 0.96], 0.008);
    });
    addVanRearAndSides(mesh, body, body.D.cab.blind);
  },
};

/** двери фургона, швы, молдинги, стойки зеркал */
const addVanRearAndSides = (mesh, body, isBlind = 1) => {
  body.plate(body.B, 0.425, 0.26, 0.05);
  body.ov(body.B, -0.98, 0.98, body.L, 0.58, claddingColor, 0.03, 8, 2);
  if (body.lo) {
    return;
  }
  const seamZs = [1.3, 0.52, -0.92];
  mirrorSides((side) => {
    for (const seamZ of seamZs) {
      body.seam(side, seamZ);
      addLoftSurface(
        mesh,
        [seamZ - 0.004, seamZ + 0.004],
        linspace(0, 0.92, 4),
        (u, t) => {
          const point = body.sd(body.tz(u, t), t);
          return [side * point[0], point[1], u];
        },
        seamColor,
        [0, 1.4, 0],
        0.008,
      );
    }
    body.strip(side, 0.6, 0.78, 0.8, 0.86, underbodyColor, 0.02);
    body.strip(side, -0.82, -0.64, 0.8, 0.86, underbodyColor, 0.02);
    body.strip(side, body.D.ax[0] + body.ra + 0.02, body.D.ax[1] - body.ra - 0.02, 0.3, 0.4, claddingColor, 0.012, 8);
    body.strip(side, -2.6, 0.4, 0.965, 0.99, underbodyColor, 0.006, 8);
    body.strip(side, body.za, body.D.ax[0] - body.ra - 0.02, 0.3, 0.4, claddingColor, 0.012, 2);
  });
  const zRearEnd = body.D.z0;
  body.ov(body.B, -body.tx(0.005), body.tx(0.005), 0.6, body.D.rt - 0.005, seamColor, 0.007, 1, 4);
  addLoftSurface(mesh, [-0.006, 0.006], [0, 0.5, 0.97], (u, t) => body.rw(u, t), seamColor, [0, 1.4, 0], 0.007);
  mirrorSides((side) => {
    if (isBlind) {
      addLoftSurface(
        mesh,
        [side * 0.1, side * 0.74],
        [0.32, 0.86],
        (x, t) => {
          const point = body.rw(x / body.sd(1, t)[0], t);
          return [point[0], point[1], point[2]];
        },
        glassSealColor,
        [0, 1.4, 0],
        0.008,
      );
    }
    mesh.cyl(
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
    mesh.cyl(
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
  z0: -2,
  z1: 2,
  e0: 0.14,
  e1: 0.14,
  sq: 9,
  ax: [-1.2, 1.22],
  r: 0.298,
  ag: 0.04,
  af: 0.86,
  lo: 0.25,
  tw: 0.17,
  fl: 0.004,
  steel: 1,
  old: 1,
  hc: 1,
  hb: 0.01,
  sh: [
    [-2, 0.905],
    [-1, 0.925],
    [0.6, 0.93],
    [1.4, 0.905],
    [2, 0.875],
  ],
  cr: 0.022,
  ft: 0.865,
  rt: 0.9,
  wd: [
    [-2, 0.955],
    [-1.2, 1],
    [1.2, 1],
    [2, 0.96],
  ],
  rl: [
    [0, 0.93],
    [0.08, 0.965],
    [0.2, 0.985],
    [0.45, 0.998],
    [0.74, 1],
  ],
  ru: [
    [0.74, 1],
    [0.78, 0.985],
    [0.9, 0.975],
    [0.97, 0.965],
    [1, 0.945],
  ],
  pf: [
    [0.25, -0.06],
    [0.4, -0.01],
    [0.6, 0],
    [0.875, -0.02],
  ],
  pr: [
    [0.25, -0.06],
    [0.4, -0.01],
    [0.6, 0],
    [0.9, -0.03],
  ],
  cab: {
    A: [0.86, 0.925],
    B: [0.3, 1.405],
    C: [-0.92, 1.4],
    D: [-1.36, 0.935],
    wb: 0.745,
    wt: 0.635,
    cu: [0.08, 0.06],
    cd: [0.06, 0.05],
    sz: -0.12,
    chrome: 1,
    top: 1.44,
    crown: 0.03,
    arc: 0.012,
    wp: 0.93,
    rp: 0.9,
    rr: 0.02,
    bow: 0.008,
    v0: 0.1,
    v1: 0.9,
    gl: [
      [0.68, 0.22, -0.16, -0.16],
      [-0.22, -0.22, -1.12, -0.88],
    ],
    gm: [[0.68, 0.22, -1.12, -0.88]],
    mk: underbodyColor,
    ms: 0.8,
    wip: [
      [-0.5, 0.02],
      [0.05, 0.55],
    ],
  },
  more(mesh, body) {
    const grilleHalfWidth = body.tx(0.95);
    body.ov(body.F, -grilleHalfWidth, grilleHalfWidth, 0.56, 0.81, reflectiveUv(0.58, 0.3), 0.006, 7, 2);
    if (!body.lo) {
      for (const y of [0.55, 0.81]) {
        body.ov(body.F, -grilleHalfWidth, grilleHalfWidth, y - 0.008, y + 0.008, chromeColor, 0.014, 7, 1);
      }
      mirrorSides((side) => body.ov(body.F, side * body.tx(0.9), side * body.tx(0.975), 0.46, 0.52, [0.55, 0.24, 0.03, 0.5], 0.012));
    }
    mirrorSides((side) => {
      for (const lampX of [0.8, 0.53]) {
        if (!body.lo) {
          body.disc(body.F, side * lampX, 0.685, 0.108, chromeColor, 0.022);
        }
        body.disc(body.F, side * lampX, 0.685, 0.096, (u, v) => [u, v, 1, 0.93], 0.026);
      }
      body.ov(body.B, side * body.tx(0.6), side * body.tx(0.97), 0.61, 0.8, (u, v) => [u, v, 0, 0.96], 0.012);
    });
    addChromeBumpers(mesh, body);
    body.plate(body.F, 0.27);
    body.plate(body.B, 0.64);
    addSideDetails(body, [0.76, -0.19, doorSeamCurve(-0.84, -1)], [-0.38, -0.92], 0.86);
    if (!body.lo) {
      mirrorSides((side) => body.strip(side, -1.85, 1.85, 0.6, 0.625, chromeColor, 0.008, 12));
      addChromeTrim(body);
    }
  },
};

/** передний и задний металлические бамперы */
const addChromeBumpers = (mesh, body, material = chromeColor) => {
  for (const [direction, z] of [
    [1, body.D.z1 + 0.05],
    [-1, body.D.z0 - 0.05],
  ]) {
    const halfWidth = body.D.w - 0.01;
    addLoftSurface(
      mesh,
      body.lo ? [-1, 1] : [-1, -0.97, -0.9, 0, 0.9, 0.97, 1],
      body.lo ? [0, 1] : [0, 0.25, 0.75, 1],
      (u, t) => [
        u * halfWidth,
        lerp(0.37, 0.48, t),
        z - direction * (abs(u) > 0.96 ? (0.16 * (abs(u) - 0.96)) / 0.04 : 0) - direction * 0.025 * (2 * t - 1) ** 2,
      ],
      material,
      [0, 0.42, z - direction],
    );
    if (!body.lo) {
      mirrorSides((side) => {
        mesh.box(side * 0.4, 0.35, z + direction * 0.015, 0.05, 0.17, 0.05, underbodyColor);
        mesh.box(side * (halfWidth - 0.01), 0.375, z - direction * 0.2, 0.03, 0.1, 0.3, material);
      });
    }
  }
};

const addChromeTrim = (body) => {
  const hoodHalfWidth = 0.9 * body.W(body.zb) * body.et;
  for (const [zFrom, zTo] of [
    [body.D.cab.A[0] - 0.05, body.zb + 0.02],
    [body.za - 0.02, body.D.cab.D[0] - 0.02],
  ]) {
    mirrorSides((side) =>
      addLoftSurface(
        body.o,
        [-0.004, 0.004],
        [zFrom, (zFrom + zTo) / 2, zTo],
        (u, z) => body.top(z, side * hoodHalfWidth + u),
        seamColor,
        [0, 0.2, (zFrom + zTo) / 2],
        0.003,
      ),
    );
  }
  body.ov(body.F, -0.97, 0.97, 0.845, 0.852, seamColor, 0.004, 4, 1);
  body.ov(body.B, -0.8, 0.8, 0.875, 0.882, seamColor, 0.004, 4, 1);
};

const oldLargeSedanSpec = {
  ...classicSedanSpec,
  w: 0.9,
  z0: -2.33,
  z1: 2.33,
  e0: 0.2,
  e1: 0.22,
  sq: 6,
  ax: [-1.36, 1.44],
  r: 0.33,
  ag: 0.05,
  af: 0.95,
  lo: 0.26,
  tw: 0.19,
  fl: 0.006,
  cr: 0.045,
  sh: [
    [-2.3, 0.93],
    [-1.5, 0.97],
    [0, 0.965],
    [1, 0.955],
    [1.8, 0.93],
    [2.33, 0.87],
  ],
  ft: 0.86,
  rt: 0.9,
  wd: [
    [-2.33, 0.94],
    [-1.5, 0.99],
    [0, 1],
    [1.3, 1],
    [2.33, 0.95],
  ],
  pf: [
    [0.26, -0.08],
    [0.42, -0.02],
    [0.62, 0],
    [0.8, -0.015],
    [0.87, -0.05],
  ],
  pr: [
    [0.26, -0.08],
    [0.42, -0.02],
    [0.62, 0],
    [0.9, -0.05],
  ],
  cab: {
    ...classicSedanSpec.cab,
    A: [0.98, 0.96],
    B: [0.34, 1.445],
    C: [-1.06, 1.44],
    D: [-1.62, 0.965],
    wb: 0.815,
    wt: 0.67,
    cu: [0.14, 0.1],
    cd: [0.12, 0.09],
    top: 1.5,
    crown: 0.05,
    arc: 0.025,
    rr: 0.03,
    gl: [
      [0.72, 0.2, -0.17, -0.17],
      [-0.23, -0.23, -1.2, -0.94],
    ],
    gm: [[0.72, 0.2, -1.2, -0.94]],
  },
  more(mesh, body) {
    const grilleHalfWidth = body.tx(0.72);
    if (!body.lo) {
      body.ov(body.F, -grilleHalfWidth - 0.015, grilleHalfWidth + 0.015, 0.5, 0.78, chromeColor, 0.008, 6);
    }
    body.ov(body.F, -grilleHalfWidth, grilleHalfWidth, 0.515, 0.765, reflectiveUv(0.58, 0.3), 0.013, 6, 2);
    mirrorSides((side) => {
      if (!body.lo) {
        body.disc(body.F, side * 0.84, 0.69, 0.125, chromeColor, 0.02);
      }
      body.disc(body.F, side * 0.84, 0.69, 0.105, (u, v) => [u, v, 1, 0.93], 0.026);
      body.ov(body.B, side * body.tx(0.78), side * body.tx(0.95), 0.58, 0.84, (u, v) => [u, v, 0.3, 0.96], 0.012);
    });
    addChromeBumpers(mesh, body);
    body.plate(body.F, 0.26);
    body.plate(body.B, 0.64);
    addSideDetails(body, [0.86, -0.2, doorSeamCurve(-0.96, -1.12)], [-0.4, -1.04], 0.86);
    if (!body.lo) {
      mirrorSides((side) => {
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
  z0: -1.84,
  z1: 1.86,
  e0: 0.14,
  e1: 0.2,
  sq: 7,
  ax: [-1.06, 1.14],
  r: 0.345,
  ag: 0.065,
  af: 1,
  lo: 0.36,
  tw: 0.18,
  fl: 0.02,
  hc: 0,
  cr: 0.03,
  sh: [
    [-1.84, 1.03],
    [-1, 1.05],
    [0.6, 1.045],
    [1.3, 1.02],
    [1.86, 0.98],
  ],
  ft: 0.97,
  rt: 1.02,
  wd: [
    [-1.84, 0.96],
    [-1, 1],
    [1, 1],
    [1.86, 0.96],
  ],
  pf: [
    [0.36, -0.05],
    [0.5, 0],
    [0.7, 0],
    [0.9, -0.02],
    [0.98, -0.05],
  ],
  pr: [
    [0.36, -0.04],
    [0.5, 0],
    [0.8, -0.005],
    [1.02, -0.03],
  ],
  cab: {
    A: [0.8, 1.05],
    B: [0.32, 1.57],
    C: [-1.4, 1.57],
    D: [-1.68, 1.05],
    wb: 0.775,
    wt: 0.665,
    cu: [0.08, 0.06],
    cd: [0.05, 0.04],
    sz: -0.14,
    top: 1.61,
    crown: 0.035,
    arc: 0.02,
    wp: 0.92,
    rp: 0.86,
    rv: [0.08, 0.9],
    rr: 0.025,
    bow: 0.01,
    v0: 0.1,
    v1: 0.86,
    gl: [
      [0.62, 0.22, -0.42, -0.42],
      [-0.52, -0.52, -1.44, -1.3],
    ],
    gm: [[0.62, 0.22, -1.44, -1.3]],
    mk: underbodyColor,
    ms: 1,
    wip: [
      [-0.5, 0.02],
      [0.05, 0.55],
    ],
  },
  more(mesh, body) {
    const grilleHalfWidth = body.tx(0.93);
    body.ov(body.F, -grilleHalfWidth, grilleHalfWidth, 0.66, 0.88, reflectiveUv(0.58, 0.1), 0.008, 6, 3);
    mirrorSides((side) => {
      if (!body.lo) {
        body.disc(body.F, side * 0.74, 0.77, 0.115, claddingColor, 0.018);
      }
      body.disc(body.F, side * 0.74, 0.77, 0.1, (u, v) => [u, v, 1, 0.93], 0.024);
      if (!body.lo) {
        body.ov(body.F, side * body.tx(0.72), side * body.tx(0.95), 0.905, 0.95, [0.55, 0.24, 0.03, 0.5], 0.01);
      }
      body.ov(body.B, side * body.tx(0.76), side * body.tx(0.94), 0.66, 0.86, (u, v) => [u, v, 0.3, 0.96], 0.012);
    });
    addChromeBumpers(mesh, body, claddingColor);
    body.plate(body.F, 0.5);
    body.plate(body.B, 0.7);
    addSideDetails(body, [0.74, -0.47], [-0.36], 0.86);
    if (!body.lo) {
      mirrorSides((side) => body.strip(side, -1.7, 1.7, 0.42, 0.48, claddingColor, 0.008, 10));
      addRearWiper(mesh, body);
      const unusedX = 0.8;
      body.ov(body.B, -0.8, 0.8, 0.62, 0.627, seamColor, 0.004, 4, 1);
    }
  },
};

const taxiYellow = [0.86, 0.52, 0.02, 0.451];

const lightGrayPaint = [0.62, 0.63, 0.63, 0.451];

const orangePaint = [0.78, 0.24, 0.02, 0.451];

const taxiSpec = {
  ...sedanSpec,
  pt: taxiYellow,
  more(mesh, body) {
    sedanSpec.more(mesh, body);
    const roofY = body.roofY(-0.3);
    if (body.lo) {
      mesh.box(0, roofY, -0.3, 0.46, 0.14, 0.14, [1, 0.82, 0.3, 0.7]);
    } else {
      addSuperEllipsoid(mesh, 0, roofY + 0.075, -0.3, 0.24, 0.07, 0.075, [1, 0.82, 0.3, 0.7], 10, 5, 0.45);
      mesh.box(0, roofY - 0.005, -0.3, 0.52, 0.02, 0.18, underbodyColor);
    }
    mirrorSides((side) => body.strip(side, -0.98, 0.9, 0.45, 0.57, (u, v) => [u, v, 0, 0.59], 0.005, body.n3(8, 5, 1)));
  },
};

const carSharingSpec = {
  ...hatchbackSpec,
  pt: lightGrayPaint,
  more(mesh, body) {
    hatchbackSpec.more(mesh, body);
    const liveryColor = [0.02, 0.42, 0.3, 0.451];
    mirrorSides((side) => {
      body.strip(side, -0.78, 0.84, 0.1, 0.4, liveryColor, 0.004, body.n3(8, 4, 1));
      if (!body.lo) {
        body.strip(side, -0.78, -0.2, 0.4, 0.64, liveryColor, 0.004, 3);
      }
    });
  },
};

const redStripeColor = [0.55, 0.012, 0.015, 0.451];

const ambulanceSpec = {
  ...cargoVanSpec,
  pt: lightGrayPaint,
  cab: {
    ...cargoVanSpec.cab,
    C: [-2.62, 2.42],
    B: [1.02, 2.3],
    top: 2.5,
    gl: [
      [1.42, 0.98, 0.56, 0.56],
      [0.36, 0.36, -0.76, -0.76],
    ],
    so: [
      [1.46, 1.02, 0.54, 0.54],
      [0.4, 0.4, -0.8, -0.8],
    ],
    v1: 0.62,
  },
  more(mesh, body) {
    cargoVanSpec.more(mesh, body);
    mirrorSides((side) => {
      body.strip(side, body.za + 0.02, 1.7, 0.42, 0.6, redStripeColor, 0.006, body.n3(12, 8, 2));
      body.strip(side, -2.6, 0.44, 0.86, 0.95, redStripeColor, 0.006, body.n3(8, 5, 1));
    });
  },
};

/** кабина грузовика с заданным цветом и надстройкой */
const makeTruckSpec = (paint, addCargo) => ({
  w: 1.06,
  z0: 0.92,
  z1: 3,
  e0: 0.1,
  e1: 0.34,
  sq: 5,
  ax: [1.95],
  r: 0.45,
  ag: 0.08,
  steel: 1,
  lo: 0.52,
  tx: 1.05,
  tw: 0.26,
  sh: [
    [0.9, 1.42],
    [2.4, 1.41],
    [3, 1.36],
  ],
  cr: 0.02,
  hb: 0,
  ft: 1.33,
  rt: 1.42,
  wd: [
    [0.9, 1],
    [2.4, 1],
    [3, 0.97],
  ],
  pt: paint,
  fl: 0.02,
  rl: [
    [0, 0.96],
    [0.1, 0.985],
    [0.4, 1],
    [0.6, 1],
  ],
  ru: [
    [0.6, 1],
    [0.85, 0.992],
    [0.95, 0.985],
    [1, 0.965],
  ],
  pf: [
    [0.52, -0.05],
    [0.6, -0.01],
    [0.75, 0],
    [0.95, -0.005],
    [1, -0.03],
    [1.36, -0.06],
  ],
  pr: [
    [0.5, 0],
    [1.42, 0],
  ],
  cab: {
    A: [2.9, 1.4],
    B: [2.56, 2.32],
    C: [1.1, 2.36],
    D: [1, 1.42],
    wb: 1.02,
    wt: 0.95,
    cu: [0.18, 0.13],
    cd: [0.02, 0.02],
    sz: 1.7,
    in: 1,
    blind: 1,
    wp: 0.92,
    v0: 0.06,
    v1: 0.76,
    gl: [[2.5, 2.4, 1.5, 1.5]],
    so: [[2.55, 2.44, 1.46, 1.46]],
    top: 2.46,
    crown: 0.06,
    rr: 0.06,
    bow: 0.03,
    mx: 1.2,
    my: 1.85,
    ms: 2.8,
    mz: 2.68,
    mk: underbodyColor,
    wip: [
      [-0.65, 0],
      [0, 0.65],
    ],
  },
  more(mesh, body) {
    mirrorSides((side) => {
      if (!body.lo) {
        body.ov(body.F, side * body.tx(0.56), side * body.tx(0.975), 0.7, 0.92, glassSealColor, 0.006, 4, 3);
      }
      body.ov(body.F, side * body.tx(0.58), side * body.tx(0.965), 0.715, 0.905, makeUv(0.93, 0.25), 0.012, 5, 3);
    });
    body.ov(body.F, -body.tx(0.8), body.tx(0.8), 1.05, 1.25, reflectiveUv(0.58, 0.5), 0.012, 6, 4);
    body.plate(body.F, 0.6);
    body.ov(body.F, -0.95, 0.95, 0.52, 0.67, claddingColor, 0.012, 8);
    if (!body.lo) {
      body.ov(body.F, -0.96, 0.96, 0.985, 0.995, seamColor, 0.004, 8, 1);
      body.ov(
        body.F,
        -0.96,
        0.96,
        (x) => body.F.top(x) - 0.02,
        (y) => body.F.top(y) - 0.008,
        seamColor,
        0.004,
        8,
        1,
      );
    }
    mesh.box(0, 0.52, -0.75, 0.9, 0.2, 5.2, underbodyColor);
    const rearAxleZ = -2.05;
    addWheel(mesh, 1.05, 0.45, rearAxleZ, body.lo, 0.5, body.md, 1);
    mirrorSides((side) => {
      if (!body.lo) {
        addLoftSurface(
          mesh,
          linspace(-0.2, PI + 0.2, 8),
          [0.62, 1.08],
          (angle, x) => [side * x, 0.45 + sinCarModels(angle) * 0.54, rearAxleZ + cosCarModels(angle) * 0.56],
          underbodyColor,
          [0, 0.45, rearAxleZ],
        );
        for (const seamZ of [2.5, 1.44]) {
          body.seam(side, seamZ);
          addLoftSurface(
            mesh,
            [seamZ - 0.004, seamZ + 0.004],
            linspace(0, 0.86, 4),
            (u, t) => {
              const point = body.sd(body.tz(u, t), t);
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
  if (!body.lo) {
    for (const y of [0.86, 2.86]) {
      mesh.box(0, y, -1.25, 2.23, 0.05, 4.13, frameColor);
    }
    for (const x of [1.105, -1.105]) {
      for (const z of [-3.28, 0.78]) {
        mesh.box(x, 0.86, z, 0.03, 2.05, 0.05, frameColor);
      }
    }
    mesh.box(0, 0.9, -3.31, 0.02, 1.95, 0.02, underbodyColor);
    mirrorSides((side) => {
      mesh.box(side * 0.2, 1.1, -3.32, 0.03, 1.5, 0.03, chromeColor);
      mesh.box(side * 1, 0.55, -0.9, 0.05, 0.26, 1.6, claddingColor);
      mesh.box(side * 0.95, 0.5, -3.38, 0.24, 0.08, 0.05, claddingColor);
    });
  }
  mesh.box(0, 2.52, 1.7, 1.7, 0.36, 0.05, boxColor, 0.9);
  mirrorSides((side) =>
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
  const segments = body.n3(20, 14, 8);
  const tankColor = [0.72, 0.3, 0.03, 0.451];
  addLoftSurface(
    mesh,
    linspace(0, 2 * PI, segments),
    [-3.1, 0.6],
    (angle, z) => [cosCarModels(angle) * 0.98, 1.72 + sinCarModels(angle) * 0.72, z],
    tankColor,
    [0, 1.72, -1.2],
  );
  for (const side of [1, -1]) {
    addLoftSurface(
      mesh,
      linspace(0, 2 * PI, segments),
      body.lo ? [0, 1] : [0, 0.4, 0.75, 0.95, 1],
      (angle, t) => {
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
    if (!body.lo) {
      mesh.box(side * 0.42, 1.05, -3.42, 0.03, 1.35, 0.03, chromeColor);
    }
  }
  if (!body.lo) {
    for (let i = 0; i < 5; i++) {
      mesh.box(0, 1.1 + i * 0.28, -3.42, 0.84, 0.03, 0.03, chromeColor);
    }
  }
  mesh.box(0, 2.4, -1.2, 0.7, 0.08, 1.6, darkTrimColor);
  mesh.box(0, 2.46, 1.7, 0.9, 0.05, 0.2, underbodyColor);
  for (const side of [1, -1]) {
    mesh.box(side * 0.32, 2.5, 1.7, 0.24, 0.13, 0.18, [1, 0.42, 0.02, 0.8], 0.8, 0.9);
  }
  if (!body.lo) {
    for (const z of [-2.6, -1.2, 0.1]) {
      addLoftSurface(
        mesh,
        linspace(0, 2 * PI, segments),
        [z, z + 0.05],
        (angle, z) => [cosCarModels(angle) * 0.995, 1.72 + sinCarModels(angle) * 0.735, z],
        darkTrimColor,
        [0, 1.72, -1.2],
      );
    }
  }
  addLoftSurface(
    mesh,
    [-1.35, 1.35],
    body.lo ? [0, 1] : linspace(0, 1, 5),
    (x, t) => [x, 0.06 + t * 0.85, 3.45 + 0.22 * (2 * t - 1) ** 2 + x * 0.18],
    [0.8, 0.3, 0.02, 0.57],
    [0, 0.5, 2],
    0.02,
  );
  addLoftSurface(
    mesh,
    [-1.35, 1.35],
    [0, 0.12],
    (x, t) => [x, 0.03 + t * 0.85, 3.64 + x * 0.18],
    [0.05, 0.05, 0.055, 0.57],
    [0, 0.5, 2],
    0.05,
  );
  for (const side of [1, -1]) {
    mesh.box(side * 0.4, 0.42, 3.14, 0.09, 0.1, 0.5, [0.06, 0.06, 0.065, 0.57]);
  }
  mesh.cyl(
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

export const carSpecsByKind = [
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

export const extraCarSpecsByKind = {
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

const strokeFont = {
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
const addStrokeText = (mesh, text, startX, startY, letterWidth, letterHeight, toSurface, normal, material, subdivisions = 1) => {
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
        const pointAt = (t) => [sx + (tx - sx) * t, sy + (ty - sy) * t];
        const [px, py] = pointAt(i / pieces);
        const [qx, qy] = pointAt((i + 1) / pieces);
        addQuad(
          mesh,
          [
            [px + ey, py - ex],
            [qx + ey, qy - ex],
            [qx - ey, qy + ex],
            [px - ey, py + ex],
          ].map((point) => toSurface(...point)),
          normal,
          material,
        );
      }
    }
  });
};

const addLightBar = (mesh, y, z, width, secondColor = beaconRed) => {
  const rightColor = secondColor;
  mesh.box(0, y, z, width + 0.06, 0.045, 0.26, blackTrimColor);
  mesh.box(width * 0.27, y + 0.045, z, width * 0.44, 0.11, 0.21, beaconBlue, 0.8, 0.96);
  mesh.box(-width * 0.27, y + 0.045, z, width * 0.44, 0.11, 0.21, rightColor, 0.8, 0.96);
  mesh.box(0, y + 0.045, z, width * 0.09, 0.08, 0.16, lightHousingColor);
};

/** полицейский фургон с надписью ПОЛИЦИЯ */
const policeVanSpec = {
  w: 0.97,
  z0: -2.18,
  z1: 2.14,
  e0: 0.12,
  e1: 0.2,
  sq: 5,
  ax: [-1.12, 1.18],
  r: 0.375,
  ag: 0.06,
  af: 0.92,
  lo: 0.4,
  tx: 0.9,
  tw: 0.2,
  fl: 0.012,
  steel: 1,
  old: 1,
  cr: 0.02,
  hb: 0,
  ft: 1.17,
  rt: 1.2,
  sh: [
    [-2.18, 1.2],
    [1.5, 1.2],
    [2.14, 1.19],
  ],
  wd: [
    [-2.18, 0.97],
    [-1.9, 1],
    [1.5, 1],
    [2.14, 0.95],
  ],
  pt: policePaint,
  rl: [
    [0, 0.93],
    [0.1, 0.97],
    [0.25, 0.985],
    [0.6, 1],
  ],
  ru: [
    [0.6, 1],
    [0.9, 1],
    [1, 0.985],
  ],
  pf: [
    [0.4, -0.05],
    [0.5, 0],
    [0.85, -0.005],
    [1.17, -0.05],
  ],
  pr: [
    [0.4, -0.04],
    [0.5, 0],
    [1.2, -0.02],
  ],
  cab: {
    A: [2.02, 1.2],
    B: [1.8, 1.9],
    C: [-2.02, 1.93],
    D: [-2.1, 1.2],
    wb: 0.955,
    wt: 0.8,
    cu: [0.12, 0.1],
    cd: [0.04, 0.04],
    sz: 0.95,
    in: 0.5,
    top: 2.1,
    crown: 0.075,
    arc: 0.02,
    rr: 0.07,
    bow: 0.03,
    wp: 0.84,
    rp: 0.7,
    rv: [0.12, 0.72],
    v0: 0.12,
    v1: 0.72,
    gl: [
      [1.62, 1.5, 1.02, 1.02],
      [0.6, 0.6, 0.04, 0.04],
      [-0.12, -0.12, -0.76, -0.76],
      [-1.05, -1.05, -1.9, -1.9],
    ],
    so: [],
    gm: [
      [1.62, 1.5, 1.02, 1.02],
      [0.6, 0.6, -0.76, -0.76],
      [-1.05, -1.05, -1.9, -1.9],
    ],
    mk: blackTrimColor,
    mx: 1.1,
    my: 1.42,
    ms: 1.5,
    mz: 1.72,
    wip: [
      [-0.6, -0.12],
      [0.1, 0.6],
    ],
  },
  more(mesh, body) {
    const { F: front, B: rear } = body;
    for (const side of [1, -1]) {
      body.strip(side, -2.02, 1.9, 0.6, 0.86, policeBlue, 0.008, body.n3(12, 8, 2));
      if (!body.lo) {
        body.disc(front, side * 0.62, 0.84, 0.135, lightHousingColor, 0.014);
      }
      body.disc(front, side * 0.62, 0.84, 0.115, (u, v) => [u, v, 1, 0.93], 0.022);
      if (!body.lo) {
        body.disc(front, side * 0.62, 0.63, 0.045, [0.55, 0.24, 0.03, 0.5], 0.014);
      }
      body.ov(rear, side * body.tx(0.78), side * body.tx(0.92), 0.7, 0.96, (u, v) => [u, v, 0.3, 0.96], 0.012);
    }
    body.plate(rear, 0.6);
    body.plate(front, 0.52);
    addLightBar(mesh, body.roofY(0.95) - 0.02, 0.95, 1.15);
    for (const [bumperZ, direction] of [
      [2.2, 1],
      [-2.24, -1],
    ]) {
      mesh.box(0, 0.38, bumperZ, 1.8, 0.12, 0.07, blackTrimColor);
      if (!body.lo) {
        for (const side of [1, -1]) {
          mesh.box(side * 0.9, 0.385, bumperZ - direction * 0.12, 0.06, 0.11, 0.26, blackTrimColor);
        }
      }
    }
    if (!body.lo) {
      addLoftSurface(mesh, [-0.022, 0.022], [0, 0.5, 1], (u, t) => body.ws(u, t), policePaint, body.ctr, 0.012);
      body.ov(front, -0.5, 0.5, 0.72, 0.94, [...blackTrimColor.slice(0, 3), 0.5], 0.008, 5, 4);
      body.ov(rear, -body.tx(0.005), body.tx(0.005), 0.44, 1.19, blackTrimColor, 0.006, 1, 4);
      for (const side of [1, -1]) {
        for (const seamZ of [1.68, 0.94, 0.7, -0.02]) {
          body.seam(side, seamZ);
          addLoftSurface(
            mesh,
            [seamZ - 0.005, seamZ + 0.005],
            linspace(0, 0.8, 4),
            (u, t) => {
              const point = body.sd(body.tz(u, t), t);
              return [side * point[0], point[1], u];
            },
            blackTrimColor,
            body.ctr,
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
          (u, y) => [side * (body.side(-side * u + 0.03, 0.6 + ((y - textBottom) / textHeight) * 0.26)[0] + 0.014), y, -side * u + 0.03],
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
        (x, y) => [x, y, front(body.tx(Math.abs(x) + 0.001), y)[2] + 0.012],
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
    rv: [0.3, 0.9],
    rp: 0.8,
    gl: [
      [1.42, 0.98, 0.56, 0.56],
      [0.44, 0.44, -0.5, -0.5],
      [-0.58, -0.58, -1.5, -1.5],
      [-1.58, -1.58, -2.5, -2.5],
    ],
    so: [
      [1.46, 1.02, 0.54, 0.54],
      [0.48, 0.48, -2.54, -2.54],
    ],
    gm: [
      [1.42, 0.98, 0.56, 0.56],
      [0.48, 0.48, -2.54, -2.54],
    ],
  },
};

/** регистрация такси-служб: полиция, скорая, маршрутка */
export function registerServiceCars(fleet, makeMesh) {
  const policeBaseSpecs = [sedanSpec, crossoverSpec];
  const policeCar = (specIndex, isLow, isMedium) => (mesh) => {
    const spec = policeBaseSpecs[specIndex];
    const body = buildCarBody(
      mesh,
      {
        ...spec,
        pt: policePaint,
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
          (u, y) => [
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
        (x, z) => {
          const point = body.top(hoodZ + z, x);
          return [x, point[1] + 0.02, hoodZ + z];
        },
        [0, 1, 0.1],
        policeBlue,
      );
    }
  };
  const register = (kind, build) => {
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
          (u, y) => {
            const z = -side * u - 1.72;
            const bottomY = body.sd(body.tz(z, 0.5), 0)[1];
            const topY = body.sd(body.tz(z, 0.5), 1)[1];
            const point = body.sd(body.tz(z, 0.5), (y - bottomY) / (topY - bottomY));
            return [side * (point[0] + 0.012), y, z];
          },
          [side, 0.1, 0],
          ambulanceTextColor,
        );
      }
    }
  });
}

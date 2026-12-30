import { vectorLength } from '../../shared/math/vector-length.ts';
import { addLoftSurface, addWheel, chromeColor, linspace, underbodyColor } from './car-models/kit.ts';
import { darkTrimColor, reflectiveUv } from './car-models.ts';
import { TRAM_DOOR_WIDTH, TRAM_DOOR_Z, makeTramDoorLeaf } from '../people/tram-passengers.ts';
import { clamp, lerp } from '../../shared/math/scalar.ts';
import type { Road } from '../../shared/city/decode/roads-and-water.ts';
import type { PropShape } from '../../shared/geometry/prop-shape.ts';
import type { Flag } from '../../shared/math/scalar.ts';
import type { BuildPropGeometry, PropGeometries } from '../props/prop-geometries.ts';
import type { SurfaceMaterial } from './car-models/kit.ts';

const { PI, sin, cos, min, max, abs, sign } = Math;

const HALF_PI = PI / 2;

/** размеры коробки: полуширина w, радиусы скруглений, высоты юбки, начала ската и крыши */
interface BoxShellSize {
  w: number;
  halfLength: number;
  frontRadius: number;
  rearRadius: number;
  skirtY: number;
  roofCurveY: number;
  roofY: number;
  frontRake: number;
  rakeStartY: number;
  frontBulge: number;
  rearRake?: number;
  sideSegments?: number;
}

/** скруглённый кузов-коробка и накладки на него */
function createBoxVehicleShell(mesh: PropShape, dims: BoxShellSize, isLow: Flag) {
  const { w: halfWidth, halfLength, frontRadius, rearRadius, skirtY, roofCurveY, roofY } = dims;
  const frontFlatEnd = halfWidth - frontRadius;
  const frontCornerEnd = frontFlatEnd + frontRadius * HALF_PI;
  const sideEnd = frontCornerEnd + 2 * halfLength - frontRadius - rearRadius;
  const rearCornerEnd = sideEnd + rearRadius * HALF_PI;
  const outlineLength = rearCornerEnd + halfWidth - rearRadius;
  const outlineAt = (s: number) =>
    s < frontFlatEnd
      ? [s, halfLength, 0, 1]
      : s < frontCornerEnd
        ? [
            frontFlatEnd + sin((s - frontFlatEnd) / frontRadius) * frontRadius,
            halfLength - frontRadius + cos((s - frontFlatEnd) / frontRadius) * frontRadius,
            sin((s - frontFlatEnd) / frontRadius),
            cos((s - frontFlatEnd) / frontRadius),
          ]
        : s < sideEnd
          ? [halfWidth, halfLength - frontRadius - (s - frontCornerEnd), 1, 0]
          : s < rearCornerEnd
            ? [
                halfWidth - rearRadius + cos((s - sideEnd) / rearRadius) * rearRadius,
                -halfLength + rearRadius - sin((s - sideEnd) / rearRadius) * rearRadius,
                cos((s - sideEnd) / rearRadius),
                -sin((s - sideEnd) / rearRadius),
              ]
            : [halfWidth - rearRadius - (s - rearCornerEnd), -halfLength, 0, -1];
  const insetAt = (y: number) =>
    y > roofCurveY
      ? (1 - Math.sqrt(max(0, 1 - ((y - roofCurveY) / (roofY - roofCurveY)) ** 2))) * (roofY - roofCurveY) * 0.9
      : y < skirtY + 0.25
        ? (skirtY + 0.25 - y) * 0.18
        : 0;
  const rakeAt = (y: number) => dims.frontRake * max(0, y - dims.rakeStartY) ** 1.35;
  const pointAt = (s: number, y: number) => {
    const side = sign(s) || 1;
    const outline = outlineAt(min(abs(s), outlineLength));
    const inset = insetAt(y);
    const frontness = max(0, outline[3]);
    const rearness = max(0, -outline[3]);
    return [
      side * (outline[0] - outline[2] * inset),
      y,
      outline[1] -
        outline[3] * inset -
        frontness * (rakeAt(y) + dims.frontBulge * (outline[0] / halfWidth) ** 2) +
        rearness * (dims.rearRake || 0) * max(0, y - dims.rakeStartY),
    ];
  };
  const sideS = (z: number) => frontCornerEnd + halfLength - frontRadius - z;
  const sSamples = isLow
    ? [0, frontFlatEnd, (frontFlatEnd + frontCornerEnd) / 2, frontCornerEnd, sideEnd, rearCornerEnd, outlineLength]
    : [
        ...linspace(0, frontFlatEnd, 3),
        ...linspace(frontFlatEnd, frontCornerEnd, 5).slice(1),
        ...linspace(frontCornerEnd, sideEnd, dims.sideSegments || 10).slice(1),
        ...linspace(sideEnd, rearCornerEnd, 4).slice(1),
        ...linspace(rearCornerEnd, outlineLength, 2).slice(1),
      ];
  return {
    pointAt,
    sideDistanceAt: sideS,
    on: (sFrom: number, sTo: number, y0: number, y1: number, material: SurfaceMaterial, inflate = 0.006, onlySide = 0) => {
      for (const side of onlySide ? [onlySide] : [1, -1]) {
        const samples = [sFrom];
        if (!isLow || sFrom < frontCornerEnd) {
          for (const s of sSamples) {
            if (s > sFrom + 0.01 && s < sTo - 0.01) {
              samples.push(s);
            }
          }
        }
        samples.push(sTo);
        addLoftSurface(
          mesh,
          samples,
          y1 > roofCurveY && !isLow ? [y0, min(roofCurveY, (y0 + y1) / 2), y1] : [y0, y1],
          (s: number, y: number) => pointAt(side * s, y),
          material,
          [0, 1.4, clamp(outlineAt((sFrom + sTo) / 2)[1], -halfLength + 1, halfLength - 1)],
          inflate,
        );
      }
    },
    front: (x0: number, x1: number, y0: number, y1: number, material: SurfaceMaterial, inflate = 0.008) =>
      addLoftSurface(
        mesh,
        linspace(x0, x1, isLow ? 1 : 8),
        isLow ? [y0, y1] : linspace(y0, y1, 3),
        (x: number, y: number) => pointAt(x, y),
        material,
        [0, 1.4, 0],
        inflate,
      ),
    rear: (x0: number, x1: number, y0: number, y1: number, material: SurfaceMaterial, inflate = 0.008) =>
      addLoftSurface(
        mesh,
        linspace(x0, x1, 2),
        [y0, y1],
        (x: number, y: number) => pointAt((sign(x) || 1) * (outlineLength - abs(x)), y),
        material,
        [0, 1.4, 0],
        inflate,
      ),
    body: (y0: number, y1: number, material: SurfaceMaterial, rows = 1) => {
      for (const side of [1, -1]) {
        addLoftSurface(mesh, sSamples, linspace(y0, y1, rows), (s: number, y: number) => pointAt(side * s, y), material, [0, 1.4, 0]);
      }
    },
    roof: (material: SurfaceMaterial) => {
      const unusedSegments = isLow ? 2 : 6;
      for (const side of [1, -1]) {
        addLoftSurface(
          mesh,
          sSamples,
          [0, 0.5, 1],
          (s: number, t: number) => {
            const point = pointAt(side * s, roofY);
            return [
              point[0] * (1 - t),
              roofY + 0.05 * t * (2 - t),
              lerp(point[2], clamp(point[2], -halfLength + 1.2, halfLength - 1.2), t),
            ];
          },
          material,
          [0, 1, 0],
        );
      }
    },
    arch: (axleZ: number, radius: number) => {
      for (const side of [1, -1]) {
        addLoftSurface(
          mesh,
          linspace(0, PI, isLow ? 4 : 12),
          isLow ? [0, 1] : linspace(0, 1, 4),
          (angle: number, t: number) =>
            pointAt(side * sideS(axleZ - cos(angle) * radius * max(t, 0.02)), skirtY + max(0, sin(angle) * radius * max(t, 0.02)) + 0.002),
          underbodyColor,
          [0, 1, axleZ],
          0.007,
        );
      }
    },
    a: frontFlatEnd,
    b: frontCornerEnd,
    sideEnd,
    rearCornerEnd,
    outlineLength,
  };
}

const busGlassUv = (u: number, v: number) => [u / 8, v / 3, 0.75, 0.3];

const routeSignUv = (u: number, v: number) => [u, v, 0, 0.55];

/** автобус, вариант с оборудованием на крыше (троллейбус?) */
function buildBus(mesh: PropShape, isLow: Flag, isTrolleybus: number) {
  const upperColor = isTrolleybus ? [0.56, 0.57, 0.57, 0.451] : [0.016, 0.2, 0.28, 0.451];
  const lowerColor = isTrolleybus ? [0.02, 0.06, 0.2, 0.451] : [0.016, 0.2, 0.28, 0.451];
  const glass = busGlassUv(4.75, 3);
  const shell = createBoxVehicleShell(
    mesh,
    {
      w: 1.265,
      halfLength: 5.8,
      frontRadius: 0.42,
      rearRadius: 0.2,
      skirtY: 0.3,
      roofCurveY: 2.72,
      roofY: 3.02,
      frontRake: 0.16,
      rakeStartY: 1.05,
      frontBulge: 0.1,
      rearRake: 0.03,
      sideSegments: 12,
    },
    isLow,
  );
  const { sideDistanceAt: sideS } = shell;
  shell.body(0.3, isTrolleybus ? 1.02 : 2.72, lowerColor, isLow ? 1 : 3);
  if (isTrolleybus) {
    shell.body(1.02, 2.72, upperColor, isLow ? 1 : 2);
  }
  shell.body(2.72, 3.02, upperColor, isLow ? 2 : 4);
  shell.roof(upperColor);
  mesh.box(0, 0.2, 0, 2.1, 0.16, 10.9, underbodyColor);
  shell.on(sideS(5.38), sideS(-5.45), 1.12, 2.62, [0.012, 0.013, 0.015, 0.451], 0.005);
  const windows = [
    [5.3, 4.1],
    [4.02, 2.62],
    [2.54, 1.14],
    [1.06, -0.34],
    [-0.42, -1.82],
    [-1.9, -3.3],
    [-3.38, -4.78],
  ];
  for (const [zFront, zRear] of windows) {
    shell.on(sideS(zFront), sideS(zRear), 1.2, 2.5, glass, 0.009);
  }
  if (!isLow) {
    for (const [zFront, zRear] of windows.slice(1, 6)) {
      shell.on(sideS(zFront), sideS(zRear), 2.12, 2.14, underbodyColor, 0.014);
    }
    shell.on(sideS(5.3), sideS(-5.4), 0.98, 1, underbodyColor, 0.008);
    shell.on(sideS(5.2), sideS(-5.5), 0.42, 0.5, darkTrimColor, 0.012);
  }
  shell.front(-1.24, 1.24, 1.08, 2.92, [0.012, 0.013, 0.015, 0.451], 0.006);
  shell.front(-1.2, 1.2, 1.16, 2.44, glass, 0.011);
  shell.front(-0.82, 0.82, 2.52, 2.8, routeSignUv, 0.014);
  shell.front(-1, 1, 0.32, 0.52, darkTrimColor, 0.012);
  if (!isLow) {
    shell.front(-0.26, 0.26, 0.56, 0.67, (u: number, v: number) => [u, v, 0, 0.56], 0.02);
    for (const side of [1, -1]) {
      shell.front(side * 0.1, side * 0.95, 1.17, 1.185, underbodyColor, 0.03);
    }
  }
  for (const side of [1, -1]) {
    addLoftSurface(
      mesh,
      side > 0 ? linspace(0.72, 1.3, 3) : linspace(-0.72, -1.3, 3),
      [0.62, 0.9],
      (x: number, y: number) => shell.pointAt(x, y + 0.1 * (abs(x) - 0.72)),
      (u: number, v: number) => [u, v, 0.3, 0.93],
      [0, 1, 0],
      0.012,
    );
  }
  shell.rear(-1.1, 1.1, 1.5, 2.5, glass, 0.01);
  shell.rear(-0.95, 0.95, 0.62, 1.18, reflectiveUv(0.58, 0.3), 0.012);
  shell.rear(-0.4, 0.4, 2.58, 2.8, routeSignUv, 0.012);
  shell.rear(-0.26, 0.26, 0.42, 0.53, (u: number, v) => [1 - u, v, 0, 0.56], 0.02);
  for (const side of [1, -1]) {
    addLoftSurface(
      mesh,
      side > 0 ? [shell.outlineLength - 1.22, shell.outlineLength - 1] : [-shell.outlineLength + 1.22, -shell.outlineLength + 1],
      [0.75, 1.35],
      (s: number, y: number) => shell.pointAt(s, y),
      (u: number, v: number) => [v, u, 0.6, 0.96],
      [0, 1, 0],
      0.014,
    );
  }
  for (const doorZ of [4.62, -0.1, -4.05]) {
    const doorHalf = doorZ > 4 ? 0.52 : 0.64;
    shell.on(sideS(doorZ + doorHalf), sideS(doorZ - doorHalf), 0.36, 2.56, [0.012, 0.013, 0.015, 0.451], 0.013, -1);
    for (const side of [1, -1]) {
      shell.on(
        sideS(doorZ + (side > 0 ? doorHalf - 0.05 : -0.03)),
        sideS(doorZ + (side > 0 ? 0.03 : -doorHalf + 0.05)),
        0.46,
        2.48,
        glass,
        0.018,
        -1,
      );
    }
    if (!isLow) {
      for (const edgeOffset of [0.07, -0.07]) {
        mesh.box(-1.295, 1.1, doorZ + edgeOffset, 0.025, 0.7, 0.03, [0.75, 0.42, 0.03, 0.5]);
      }
    }
  }
  for (const z of [3.05, -2.75]) {
    shell.arch(z, 0.6);
    addWheel(mesh, 1.285, 0.49, z, isLow, 0.28, isLow ? 10 : 20);
  }
  if (!isLow) {
    for (const side of [1, -1]) {
      mesh.box(side * 1.42, 1.75, 5.86, 0.16, 0.42, 0.1, underbodyColor);
      mesh.box(side * 1.33, 2.2, 5.72, 0.22, 0.05, 0.3, underbodyColor);
      mesh.box(side * 1.42, 1.79, 5.805, 0.12, 0.34, 0.01, chromeColor);
    }
  }
  if (isTrolleybus) {
    mesh.box(0, 3.02, 1.5, 1.7, 0.26, 2.8, upperColor, 0.94, 0.96);
    mesh.box(0, 3.05, -1.2, 1, 0.3, 1.6, darkTrimColor);
    for (const side of [1, -1]) {
      mesh.box(side * 0.3, 3.3, -0.6, 0.1, 0.14, 0.5, underbodyColor);
    }
    mesh.box(0, 3.04, -5.1, 1.5, 0.05, 0.08, chromeColor);
  } else {
    mesh.box(0, 3.02, -1.4, 1.75, 0.24, 3.2, upperColor, 0.93, 0.95);
    mesh.box(0, 3.02, 3.2, 1.3, 0.14, 1.2, upperColor, 0.9, 0.9);
  }
}

/** вагон трамвая: окна, двери, тележки, пантограф */
function buildTramCar(mesh: PropShape, isLow: Flag, isLead: number) {
  const red = [0.25, 0.018, 0.016, 0.451];
  const cream = [0.58, 0.52, 0.39, 0.451];
  const glass = busGlassUv(5.3, 3.1);
  const shell = createBoxVehicleShell(
    mesh,
    {
      w: 1.25,
      halfLength: 6.5,
      frontRadius: 0.55,
      rearRadius: 0.55,
      skirtY: 0.34,
      roofCurveY: 2.78,
      roofY: 3.16,
      frontRake: isLead ? 0.17 : 0.1,
      rakeStartY: 1.25,
      frontBulge: 0.12,
      rearRake: 0.06,
      sideSegments: 12,
    },
    isLow,
  );
  const { sideDistanceAt: sideS } = shell;
  shell.body(0.34, 1.22, red, isLow ? 1 : 3);
  shell.body(1.22, 2.78, [0.6, 0.52, 0.39, 0.451], isLow ? 1 : 2);
  shell.body(2.78, 3.16, cream, isLow ? 2 : 4);
  shell.roof([0.3, 0.29, 0.27, 0.5]);
  mesh.box(0, 0.2, 0, 2.1, 0.16, 11.6, underbodyColor);
  shell.on(0, shell.outlineLength, 1.2, 1.25, [0.5, 0.4, 0.12, 0.451], 0.008);
  shell.on(0, shell.outlineLength, 0.5, 0.54, cream, 0.008);
  const isAtDoor = (z: number) => TRAM_DOOR_Z.some((doorZ) => abs(z - doorZ) < TRAM_DOOR_WIDTH / 2 + 0.35);
  const windowStarts: number[] = [];
  for (let i = 0; i < 8; i++) {
    windowStarts.push(5.62 - i * 1.5);
  }
  for (const side of [1, -1]) {
    for (const windowStart of windowStarts) {
      let zFront = windowStart;
      let zRear = windowStart - 1.36;
      if (side < 0) {
        for (const doorZ of TRAM_DOOR_Z) {
          const doorRear = doorZ - TRAM_DOOR_WIDTH / 2 - 0.06;
          const doorFront = doorZ + TRAM_DOOR_WIDTH / 2 + 0.06;
          if (zFront > doorRear && zRear < doorFront) {
            if (zFront > doorFront) {
              zRear = max(zRear, doorFront);
            } else if (zRear < doorRear) {
              zFront = min(zFront, doorRear);
            } else {
              zFront = zRear;
            }
          }
        }
      }
      if (!(zFront - zRear < 0.25)) {
        shell.on(sideS(zFront), sideS(zRear), 1.33, 2.5, [0.015, 0.015, 0.017, 0.451], 0.007, side);
        shell.on(sideS(zFront - 0.05), sideS(zRear + 0.05), 1.38, 2.45, glass, 0.011, side);
        if (!isLow) {
          shell.on(sideS(zFront - 0.05), sideS(zRear + 0.05), 2.05, 2.075, underbodyColor, 0.016, side);
        }
      }
    }
  }
  for (const doorZ of TRAM_DOOR_Z) {
    const addDoorBox = (y: number, height: number, offsetZ: number, depth: number, material: number[], x = -1.27) => mesh.box(x, y, doorZ + offsetZ, 0.02, height, depth, material);
    addDoorBox(0.36, 2.14, 0, TRAM_DOOR_WIDTH, [0.16, 0.155, 0.14, 0.5], -1.268);
    addDoorBox(0.48, 0.3, 0, TRAM_DOOR_WIDTH, [0.07, 0.07, 0.075, 0.5]);
    if (!isLow) {
      addDoorBox(1.22, 0.86, 0, TRAM_DOOR_WIDTH - 0.12, [0.3, 0.4, 0.5, 0.5]);
      addDoorBox(1.22, 0.86, 0.14, 0.05, [0.16, 0.155, 0.14, 0.5], -1.272);
      addDoorBox(0.72, 0.62, 0.3, 0.42, [0.03, 0.09, 0.24, 0.5], -1.272);
      addDoorBox(1.33, 0.03, 0.3, 0.42, [0.75, 0.42, 0.03, 0.5], -1.274);
      addDoorBox(0.36, 0.12, 0, TRAM_DOOR_WIDTH, [0.3, 0.29, 0.26, 0.5], -1.272);
      addDoorBox(0.9, 1.1, -0.42, 0.04, [0.75, 0.42, 0.03, 0.5], -1.275);
    }
    addDoorBox(2.3, 0.08, 0, TRAM_DOOR_WIDTH - 0.3, [1, 0.86, 0.62, 0.7], -1.272);
    mesh.box(-1.3, 2.5, doorZ, 0.09, 0.07, TRAM_DOOR_WIDTH * 2 + 0.1, underbodyColor);
  }
  ((addFace: ReturnType<typeof createBoxVehicleShell>['front'], isFrontCab: Flag) => {
    addFace(-1.08, 1.08, 1.36, 2.42, [0.015, 0.015, 0.017, 0.451], 0.008);
    if (isFrontCab) {
      addFace(-1.02, -0.03, 1.42, 2.36, glass, 0.012);
      addFace(0.03, 1.02, 1.42, 2.36, glass, 0.012);
      addFace(-0.72, 0.72, 2.5, 2.78, routeSignUv, 0.014);
    } else {
      addFace(-0.95, 0.95, 1.45, 2.32, glass, 0.012);
    }
    addFace(-1.1, 1.1, 0.36, 0.5, darkTrimColor, 0.02);
  })(isLead ? shell.front : shell.rear, isLead);
  (isLead ? shell.rear : shell.front)(-0.95, 0.95, 1.42, 2.36, glass, 0.012);
  if (isLead) {
    for (const side of [1, -1]) {
      const lamp = shell.pointAt(side * 0.78, 0.88);
      const segments = isLow ? 6 : 16;
      for (const [radius, material, inflate] of [
        [0.17, chromeColor, 0.02],
        [0.14, (u: number, v: number) => [u, v, 0.97, 0.93], 0.03],
      ] as [radius: number, material: SurfaceMaterial, inflate: number][]) {
        const rim: number[] = [];
        for (let i = 0; i < segments; i++) {
          const angle = (i / segments) * 2 * PI;
          rim.push(
            mesh.addVertex(
              [lamp[0] + cos(angle) * radius, 0.88 + sin(angle) * radius, lamp[2] + inflate + 0.02],
              [0, 0, 1],
              typeof material == 'function' ? material(0.5 + 0.5 * cos(angle), 0.5 + 0.5 * sin(angle)) : material,
            ),
          );
        }
        for (let i = 2; i < segments; i++) {
          mesh.indices.push(rim[0], rim[i - 1], rim[i]);
        }
      }
      if (!isLow) {
        mesh.box(side * 1.38, 1.8, 6.35, 0.07, 0.46, 0.13, underbodyColor);
        mesh.box(side * 1.3, 2.1, 6.25, 0.18, 0.04, 0.08, underbodyColor);
      }
    }
    mesh.box(0, 3.2, 0.1, 1.3, 0.14, 2.1, darkTrimColor);
    if (!isLow) {
      mesh.box(0, 3.2, 3.2, 1.5, 0.22, 1.6, [0.3, 0.29, 0.27, 0.5]);
      mesh.box(0, 3.2, -3.6, 1.5, 0.2, 2.2, [0.3, 0.29, 0.27, 0.5]);
    }
    const addRod = (from: number[], to: number[]) =>
      mesh.loft(
        [from, to].map(([x, y, z]) => [
          [x - 0.028, y, z - 0.028],
          [x + 0.028, y, z - 0.028],
          [x + 0.028, y, z + 0.028],
          [x - 0.028, y, z + 0.028],
        ]),
        underbodyColor,
      );
    for (const x of [0.55, -0.55]) {
      addRod([x, 3.34, -0.8], [x * 0.92, 4.5, 0.75]);
      addRod([x * 0.92, 4.5, 0.75], [x * 0.8, 5.6, -0.2]);
    }
    if (!isLow) {
      for (const [y, z, width] of [
        [4.5, 0.75, 1.05],
        [3.4, -0.8, 1.2],
        [5.05, 0.28, 0.95],
      ]) {
        mesh.box(0, y, z, width, 0.05, 0.05, underbodyColor);
      }
    }
    mesh.box(0, 5.6, -0.28, 1.7, 0.05, 0.06, darkTrimColor);
    mesh.box(0, 5.6, -0.12, 1.7, 0.05, 0.06, darkTrimColor);
  } else {
    mesh.box(0, 0.45, 6.95, 1.8, 2.5, 1, underbodyColor);
    if (!isLow) {
      for (let i = 0; i < 7; i++) {
        mesh.box(0, 0.4, 6.53 + i * 0.14, 2, 2.6, 0.06, [0.085, 0.085, 0.09, 0.5]);
      }
    }
    for (const side of [1, -1]) {
      addLoftSurface(
        mesh,
        side > 0 ? [shell.outlineLength - 1.05, shell.outlineLength - 0.82] : [-shell.outlineLength + 1.05, -shell.outlineLength + 0.82],
        [0.72, 1.1],
        (z: number, y: number) => shell.pointAt(z, y),
        (u: number, v: number) => [v, u, 0.6, 0.96],
        [0, 1, 0],
        0.014,
      );
    }
    mesh.box(0, 3.2, -1, 1.5, 0.2, 3, [0.3, 0.29, 0.27, 0.5]);
  }
  for (const bogieZ of [4, -4]) {
    mesh.box(0, 0.1, bogieZ, 2.2, 0.3, 2.5, underbodyColor);
    if (!isLow) {
      for (const offsetZ of [0.95, -0.95]) {
        for (const side of [1, -1]) {
          const rim: number[] = [];
          for (let i = 0; i < 14; i++) {
            const angle = (i / 14) * 2 * PI;
            rim.push(
              mesh.addVertex(
                [side * 1.12, 0.34 + sin(angle) * 0.33, bogieZ + offsetZ + cos(angle) * 0.33],
                [side, 0, 0],
                [0.16, 0.155, 0.15, 0.5],
              ),
            );
          }
          for (let i = 2; i < 14; i++) {
            mesh.indices.push(rim[0], rim[i - 1], rim[i]);
          }
        }
      }
    }
  }
  if (!isLow) {
    for (const side of [1, -1]) {
      for (const z of [1.2, -1.4]) {
        mesh.box(side * 1.1, 0.16, z, 0.2, 0.26, 1.3, darkTrimColor);
      }
    }
  }
}

/** регистрация автобусов, трамваев и стержня пантографа */
export function registerTransit(fleet: PropGeometries, makeMesh: BuildPropGeometry) {
  const register = (kind: number, build: (mesh: PropShape, isLow: Flag) => void) => {
    fleet.kinds[kind] = makeMesh((mesh) => build(mesh, 0));
    fleet.kindsLo[kind] = makeMesh((mesh) => build(mesh, 1));
  };
  register(14, (mesh, isLow) => buildBus(mesh, isLow, 0));
  register(15, (mesh, isLow) => buildBus(mesh, isLow, 1));
  register(16, (mesh, isLow) => buildTramCar(mesh, isLow, 1));
  register(17, (mesh, isLow) => buildTramCar(mesh, isLow, 0));
  register(18, (mesh, isLow) => {
    const halfWidth = isLow ? 0.045 : 0.026;
    mesh.loft(
      [
        [
          [-halfWidth, -0.006, 0],
          [halfWidth, -0.006, 0],
          [halfWidth, 0.006, 0],
          [-halfWidth, 0.006, 0],
        ],
        [
          [-halfWidth * 0.7, 0.996, 1],
          [halfWidth * 0.7, 0.996, 1],
          [halfWidth * 0.7, 1.004, 1],
          [-halfWidth * 0.7, 1.004, 1],
        ],
      ],
      underbodyColor,
    );
    if (!isLow) {
      mesh.box(0, 0.99, 0.99, 0.07, 0.02, 0.03, chromeColor);
    }
  });
}

export const isWideRoad = (road: Road | null | undefined) => road && road.roadClass > 0 && road.roadClass < 3 && road.w >= 10 && !road.isShortNetwork;

/** точка на высоте 5,6 м над полосой, смысл не ясен */
export function overheadWireAnchor(road: Road | null | undefined, x: number, y: number, yaw: number, out: number[]) {
  if (!isWideRoad(road)) {
    return null;
  }
  const pts = road!.points;
  let bestDistance = 1000000000;
  let nearest: number[] | null = null;
  for (let i = 0; i < pts.length - 2; i += 2) {
    const dx = pts[i + 2] - pts[i];
    const dy = pts[i + 3] - pts[i + 1];
    const lengthSq = dx * dx + dy * dy;
    if (lengthSq < 0.04) {
      continue;
    }
    const t = clamp(((x - pts[i]) * dx + (y - pts[i + 1]) * dy) / lengthSq, 0, 1);
    const px = pts[i] + dx * t;
    const py = pts[i + 1] + dy * t;
    const distance = vectorLength(px - x, py - y);
    if (distance < bestDistance) {
      bestDistance = distance;
      const span = Math.sqrt(lengthSq);
      nearest = [px, py, dx / span, dy / span, road!.z ? lerp(road!.z[i / 2], road!.z[i / 2 + 1], t) : 0];
    }
  }
  if (!nearest || bestDistance > 18) {
    return null;
  }
  const [cx, cy, hx, hy, z] = nearest;
  const side = -(x - cx) * hy + (y - cy) * hx;
  const laneOffset = road!.w / 2 - 3.4;
  const signedOffset = road!.isOneWay ? laneOffset : side < 0 ? -laneOffset : laneOffset;
  if (abs(side - signedOffset) > 3.4) {
    return null;
  }
  const unusedFlag = 0;
  out[0] = cx - hy * signedOffset;
  out[1] = cy + hx * signedOffset;
  out[2] = z + 5.58;
  out[3] = -hy * 0.3;
  out[4] = hx * 0.3;
  return out;
}

/** сетки двери, салона трамвая с пассажирами и чайки */
export function addTramModels(models: PropGeometries, buildModel: BuildPropGeometry) {
  models.door = makeTramDoorLeaf(buildModel);
  models.salon = buildModel((shape) => {
    const panelColor = [0.6, 0.57, 0.47, 0.55];
    const lowerPanelColor = [0.36, 0.035, 0.03, 0.55];
    const floorColor = [0.1, 0.095, 0.09, 0.55];
    const ceilingColor = [0.36, 0.355, 0.33, 0.55];
    const seatColor = [0.05, 0.13, 0.26, 0.55];
    const handrailColor = [0.75, 0.42, 0.03, 0.55];
    const darkTrim = [0.05, 0.05, 0.055, 0.55];
    const carLength = 13;
    const floorY = 0.42;
    const sillY = 1.28;
    const windowTopY = 2.46;
    shape.box(0, 0.34, 0, 2.44, 0.08, carLength - 0.1, floorColor);
    shape.box(0, 2.92, 0, 2.4, 0.06, carLength - 0.1, ceilingColor);
    const addSidePanel = (side: number, offsetX: number, baseY: number, width: number, height: number, panelLength: number, color: number[]) => {
      if (side > 0) {
        return shape.box(side * offsetX, baseY, 0, width, height, panelLength, color);
      }
      let segmentStart = -panelLength / 2;
      for (const doorZ of [...TRAM_DOOR_Z, 99]) {
        const segmentEnd = Math.min(panelLength / 2, doorZ - TRAM_DOOR_WIDTH / 2);
        shape.box(side * offsetX, baseY, (segmentStart + segmentEnd) / 2, width, height, segmentEnd - segmentStart, color);
        segmentStart = doorZ + TRAM_DOOR_WIDTH / 2;
      }
    };
    const isInDoorway = (side: number, z: number) => side < 0 && TRAM_DOOR_Z.some((doorZ) => Math.abs(z - doorZ) < TRAM_DOOR_WIDTH / 2 + 0.02);
    for (const doorZ of TRAM_DOOR_Z) {
      for (const edge of [-1, 1]) {
        shape.box(-1.2, floorY, doorZ + edge * (TRAM_DOOR_WIDTH / 2 + 0.03), 0.1, windowTopY - floorY, 0.06, panelColor);
      }
    }
    for (const side of [1, -1]) {
      addSidePanel(side, 1.21, 0.32, 0.06, sillY - 0.32, carLength, lowerPanelColor);
      addSidePanel(side, 1.17, floorY, 0.03, sillY - floorY, carLength - 0.1, panelColor);
      shape.box(side * 1.21, windowTopY, 0, 0.07, 0.5, carLength, panelColor);
      shape.box(side * 1.13, 2.62, 0, 0.14, 0.3, carLength - 0.4, ceilingColor);
      addSidePanel(side, 1.17, sillY, 0.1, 0.045, carLength - 0.1, darkTrim);
      for (let pillarIndex = 0; pillarIndex <= 8; pillarIndex++) {
        if (!isInDoorway(side, -carLength / 2 + 0.06 + ((carLength - 0.12) * pillarIndex) / 8)) {
          shape.box(
            side * 1.2,
            sillY,
            -carLength / 2 + 0.06 + ((carLength - 0.12) * pillarIndex) / 8,
            0.08,
            windowTopY - sillY,
            pillarIndex == 0 || pillarIndex == 8 ? 0.14 : 0.1,
            panelColor,
          );
        }
      }
      addSidePanel(side, 1.21, 2.16, 0.03, 0.03, carLength - 0.12, darkTrim);
      shape.box(side * 0.42, 2.88, -0.6, 0.12, 0.05, 9.6, [1, 0.9, 0.72, 0.7]);
      shape.box(side * 0.66, 2.52, -1.1, 0.032, 0.032, 9.2, handrailColor);
      for (let poleIndex = 0; poleIndex < 5; poleIndex++) {
        if (!isInDoorway(side, -5.4 + poleIndex * 2.1)) {
          shape.box(side * 0.62, floorY, -5.4 + poleIndex * 2.1, 0.032, 2.48, 0.032, handrailColor);
        }
      }
      for (let seatIndex = 0; seatIndex < 9; seatIndex++) {
        const seatZ = -5.4 + seatIndex * 1.04;
        if (!(side < 0 && (seatIndex == 2 || seatIndex == 7))) {
          shape.box(side * 0.86, floorY + 0.4, seatZ, 0.5, 0.08, 0.46, seatColor);
          shape.box(side * 0.86, floorY + 0.44, seatZ - 0.24, 0.48, 0.56, 0.07, seatColor, 1, 0.9);
          shape.box(side * 0.98, floorY, seatZ, 0.1, 0.4, 0.3, darkTrim);
          shape.box(side * 0.86, floorY + 0.98, seatZ - 0.24, 0.42, 0.035, 0.05, handrailColor);
        }
      }
    }
    for (const end of [1, -1]) {
      const endZ = end * (carLength / 2 - 0.03);
      shape.box(0, 0.32, endZ, 2.44, sillY - 0.42, 0.07, lowerPanelColor);
      shape.box(0, windowTopY, endZ, 2.44, 0.5, 0.07, panelColor);
      for (const side of [1, -1]) {
        shape.box(side * 1.14, sillY - 0.12, endZ, 0.16, windowTopY - sillY + 0.14, 0.08, panelColor);
      }
    }
    shape.box(0, floorY, 6.02, 2.2, 0.62, 0.62, darkTrim);
    shape.box(0, floorY + 0.62, 6.08, 2.1, 0.05, 0.5, [0.09, 0.095, 0.1, 0.55]);
    shape.box(-0.35, floorY + 0.66, 6.02, 0.5, 0.03, 0.24, [0.02, 0.03, 0.035, 0.6]);
    for (const [lineX, lineWidth, lineColor] of [
      [-0.45, 0.2, [0.1, 0.5, 0.32, 0.7]],
      [-0.24, 0.1, [0.85, 0.8, 0.6, 0.7]],
    ] as [x: number, width: number, color: number[]][]) {
      for (let lineIndex = 0; lineIndex < 3; lineIndex++) {
        shape.box(lineX, floorY + 0.69, 5.95 + lineIndex * 0.06, lineWidth - lineIndex * 0.03, 0.006, 0.02, lineColor);
      }
    }
    for (let buttonIndex = 0; buttonIndex < 5; buttonIndex++) {
      shape.box(
        0.02 + buttonIndex * 0.09,
        floorY + 0.665,
        5.93,
        0.045,
        0.03,
        0.045,
        buttonIndex == 1 ? [0.7, 0.08, 0.05, 0.6] : buttonIndex == 3 ? [0.9, 0.5, 0.15, 0.7] : [0.3, 0.32, 0.34, 0.6],
      );
    }
    shape.cylinder(
      0.2,
      floorY + 0.665,
      6.12,
      [
        [0.075, 0],
        [0.075, 0.02],
        [0.06, 0.025],
      ],
      [0.7, 0.7, 0.66, 0.6],
      12,
    );
    shape.cylinder(
      0.55,
      floorY + 0.64,
      5.95,
      [
        [0.03, 0],
        [0.03, 0.16],
        [0.055, 0.17],
        [0.05, 0.24],
        [0.01, 0.25],
      ],
      darkTrim,
      8,
    );
    shape.box(-0.62, 0.9, 6.44, 0.03, 0.5, 0.02, darkTrim);
    for (const [passengerSide, passengerZ, clothesColor] of [
      [1, -4.36, [0.12, 0.1, 0.2, 0.55]],
      [1, -3.32, [0.3, 0.06, 0.06, 0.55]],
      [-1, -0.2, [0.08, 0.12, 0.1, 0.55]],
      [1, -1.24, [0.35, 0.3, 0.2, 0.55]],
      [-1, 0.84, [0.05, 0.06, 0.08, 0.55]],
    ] as [side: number, z: number, color: number[]][]) {
      const passengerX = passengerSide * 0.86;
      shape.cylinder(
        passengerX,
        floorY + 0.48,
        passengerZ - 0.03,
        [
          [0.17, 0],
          [0.2, 0.2],
          [0.22, 0.42],
          [0.13, 0.56],
          [0.05, 0.6],
          [0.05, 0.66],
        ],
        clothesColor,
        9,
        1,
        0.72,
      );
      shape.cylinder(
        passengerX,
        floorY + 1.12,
        passengerZ - 0.01,
        [
          [0.02, 0],
          [0.085, 0.05],
          [0.105, 0.14],
          [0.09, 0.23],
          [0.02, 0.28],
        ],
        passengerZ % 2 ? [0.16, 0.09, 0.04, 0.55] : [0.05, 0.04, 0.035, 0.55],
        9,
      );
      shape.cylinder(
        passengerX,
        floorY + 1.13,
        passengerZ + 0.035,
        [
          [0.01, 0],
          [0.07, 0.04],
          [0.085, 0.12],
          [0.05, 0.2],
        ],
        [0.5, 0.31, 0.22, 0.55],
        8,
      );
      for (const legOffset of [-0.09, 0.09]) {
        shape.box(passengerX + legOffset, floorY + 0.42, passengerZ + 0.2, 0.14, 0.13, 0.46, darkTrim);
      }
    }
  });
  models.gull = buildModel((shape) => {
    const bodyColor = [0.78, 0.78, 0.76, 0];
    const wingColor = [0.42, 0.44, 0.46, 0];
    shape.cylinder(
      0,
      -0.06,
      0,
      [
        [0.02, 0],
        [0.075, 0.05],
        [0.05, 0.12],
      ],
      bodyColor,
      6,
      1,
      3.2,
    );
    for (const side of [1, -1]) {
      const wingVertices = [
        [0, 0.03, 0.12],
        [0, 0.03, -0.14],
        [side * 0.42, 0.14, -0.1],
        [side * 0.42, 0.14, 0.14],
        [side * 0.82, 0.02, -0.16],
      ].map((position, i) => shape.addVertex(position, [0, 1, 0], i < 4 ? wingColor : [0.05, 0.05, 0.06, 0]));
      shape.indices.push(
        wingVertices[0],
        wingVertices[1],
        wingVertices[2],
        wingVertices[0],
        wingVertices[2],
        wingVertices[3],
        wingVertices[3],
        wingVertices[2],
        wingVertices[4],
      );
    }
  });
}

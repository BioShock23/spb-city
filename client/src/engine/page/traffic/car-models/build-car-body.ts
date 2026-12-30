// @ts-nocheck
import {
  PI,
  abs,
  addLoftSurface,
  addQuad,
  addWheel,
  claddingColor,
  cosCarModels,
  defaultFrontPillar,
  defaultRearPillar,
  hypot,
  linspace,
  max,
  memoizeLastTwo,
  min,
  monotoneSpline,
  resolveValue,
  seamColor,
  sign,
  sinCarModels,
  sqrt,
  underbodyColor,
} from './kit.ts';
import { buildCabin } from './build-cabin.ts';
import { clamp, lerp } from '../../../shared/math/scalar.ts';

const defaultPaintTint = [1, 1, 1, 0];

const lowerSectionProfile = [
  [0, 0.925],
  [0.05, 0.955],
  [0.11, 0.972],
  [0.2, 0.963],
  [0.4, 0.977],
  [0.64, 1],
];

const upperSectionProfile = [
  [0.64, 1],
  [0.71, 0.99],
  [0.82, 0.983],
  [0.92, 0.975],
  [0.97, 0.96],
  [1, 0.93],
];

/** кузов легковой по параметрам: борта, арки, торцы, колёса */
export function buildCarBody(mesh, spec, isLow: number, isMedium?) {
  const paint = spec.paint || defaultPaintTint;
  const shoulderHeight = monotoneSpline(spec.shoulderProfile);
  const widthFactor = monotoneSpline(
    spec.widthProfile || [
      [spec.rearZ, 0.94],
      [spec.rearZ + 0.9, 1],
      [spec.frontZ - 1.1, 1],
      [spec.frontZ, 0.93],
    ],
  );
  const crown = spec.deckCrown ?? 0.05;
  const hoodBulge = spec.hoodBulge ?? 0.012;
  const { axles, r: wheelRadius } = spec;
  const archRadius = wheelRadius + (spec.archGap ?? 0.05);
  const zRear = spec.rearZ + spec.rearOverhang;
  const zFront = spec.frontZ - spec.frontOverhang;
  const floorHeight = spec.floorHeight ?? 0.22;
  const archFlatten = spec.archFlatten ?? 1;
  const flareWidth = spec.flareWidth ?? 0.016;
  const byDetail = (full: number, medium: number, low?) => (isLow ? low : isMedium ? medium : full);
  const halfWidthAt = (z: number) => spec.w * widthFactor(z);
  const sillHeight = memoizeLastTwo((z: number) => {
    let height = floorHeight;
    for (const axle of axles) {
      const distance = abs(z - axle);
      if (distance <= archRadius) {
        height = max(height, wheelRadius + sqrt(archRadius * archRadius - distance * distance) * archFlatten);
      }
    }
    return height;
  });
  const lowerProfile = spec.lowerProfile || lowerSectionProfile;
  const upperProfile = spec.upperProfile || upperSectionProfile;
  const splitT = upperProfile[0][0];
  const lowerSpline = monotoneSpline(lowerProfile);
  const upperSpline = monotoneSpline(upperProfile);
  const widthProfile = (t: number) => (t <= splitT ? lowerSpline(t) : upperSpline(t));
  const topWidthFactor = upperProfile[upperProfile.length - 1][1];
  const sidePointRaw = (z: number, t: number) => {
    const height = lerp(floorHeight, shoulderHeight(z), t);
    let flare = 0;
    if (flareWidth && t < 0.96) {
      for (const axle of axles) {
        const radial = hypot(z - axle, max(0, height - wheelRadius) / archFlatten);
        const k = clamp(1 - (radial - archRadius) / 0.13, 0, 1);
        flare = max(flare, k * k * (3 - 2 * k));
      }
    }
    return [widthProfile(t) * halfWidthAt(z) + flare * flareWidth * clamp((0.96 - t) / 0.25, 0, 1), height, z];
  };
  const clampAboveArch = (z: number, t: number) => max(t, (sillHeight(z) - floorHeight) / (shoulderHeight(z) - floorHeight));
  const sidePoint = (z: number, t: number) => sidePointRaw(z, clampAboveArch(z, t));
  const zSamples = (() => {
    const baseSamples = isLow ? [zRear, zFront] : linspace(zRear, zFront, Math.ceil((zFront - zRear) / byDetail(0.17, 0.3)));
    for (const axle of axles) {
      for (const offset of byDetail(
        [-1.35, -1.15, -1.0006, -0.9994, -0.97, -0.88, -0.74, -0.55, -0.3, 0, 0.3, 0.55, 0.74, 0.88, 0.97, 0.9994, 1.0006, 1.15, 1.35],
        [-1.2, -1.0006, -0.9994, -0.94, -0.78, -0.5, 0, 0.5, 0.78, 0.94, 0.9994, 1.0006, 1.2],
        [-1.0006, -0.9994, -0.8, -0.35, 0.35, 0.8, 0.9994, 1.0006],
      )) {
        baseSamples.push(axle + offset * archRadius);
      }
    }
    return baseSamples
      .filter((z) => z >= zRear - 0.000001 && z <= zFront + 0.000001)
      .sort((a, b) => a - b)
      .filter((z, i, sorted) => !i || z - sorted[i - 1] > 0.0002);
  })();
  const profileSamples = (profile, parity: number) =>
    isLow
      ? [profile[0][0], profile[profile.length - 1][0]]
      : isMedium
        ? profile.filter((knot, i: number) => !i || i == profile.length - 1 || i % 2 == parity).map((knot) => knot[0])
        : profile.map((knot) => knot[0]);
  const lowerSamples = profileSamples(lowerProfile, 0);
  const upperSamples = profileSamples(upperProfile, 1);
  const allSamples = [...lowerSamples, ...upperSamples.slice(1)];
  const addSidePanel = (side: number, tSamples: number[], material = paint) =>
    addLoftSurface(
      mesh,
      zSamples,
      tSamples,
      (z: number, t: number) => {
        const point = sidePoint(z, t);
        return [point[0] * side, point[1], point[2]];
      },
      material,
      [0, 0.6, 0],
      0,
      (z: number, t: number) => {
        const point = sidePointRaw(z, clamp(t, tSamples[0] ? tSamples[0] + 0.00001 : 0, 1));
        return [point[0] * side, point[1], point[2]];
      },
      (t: number, z: number) => clampAboveArch(z, t),
    );
  for (const side of [1, -1]) {
    addSidePanel(side, lowerSamples);
    addSidePanel(side, upperSamples);
  }
  if (!isLow) {
    for (const side of [1, -1]) {
      for (const axle of axles) {
        const archSamples = linspace(-1, 1, byDetail(18, 10));
        const archPoint = (u: number, inset: number) => {
          const z = axle + u * archRadius * 0.9995;
          const point = sidePoint(z, 0);
          return [side * (point[0] - inset), point[1], z];
        };
        for (const [inner, outer, material] of [
          [0, 0.028, spec.clad ? claddingColor : paint],
          [0.028, 0.34, underbodyColor],
        ]) {
          let previousPair;
          for (const u of archSamples) {
            const pair = [inner, outer].map((inset) => {
              const point = archPoint(u, inset);
              const dy = wheelRadius - point[1];
              const dz = axle - point[2];
              const span = hypot(dy, dz) || 1;
              return mesh.addVertex(point, [0, dy / span, dz / span], material);
            });
            if (previousPair) {
              mesh.indices.push(previousPair[0], previousPair[1], pair[1], previousPair[0], pair[1], pair[0]);
            }
            previousPair = pair;
          }
        }
        addLoftSurface(
          mesh,
          archSamples,
          [0, 1],
          (u: number, t: number) => {
            const z = axle + u * archRadius * 0.9995;
            return [side * (halfWidthAt(axle) - 0.33), lerp(floorHeight - 0.06, sidePoint(z, 0)[1], t), z];
          },
          [0.012, 0.012, 0.013, 0.5],
          [0, 0.3, axle],
        );
      }
    }
  }
  const deckPoint = (z: number, x: number) => {
    const halfWidth = halfWidthAt(z) * topWidthFactor;
    const ratio = min(1, abs(x) / halfWidth);
    return [
      x,
      shoulderHeight(z) +
        crown * (1 - Math.pow(ratio, 2.6)) +
        (z > 0 ? hoodBulge * clamp((0.74 - ratio) / 0.1, 0, 1) * clamp((zFront + 0.1 - z) / 0.4, 0, 1) : 0),
      z,
    ];
  };
  const addDeck = (zFrom: number, zTo: number, segments: number, xSamples: number[]) =>
    addLoftSurface(mesh, xSamples, linspace(zFrom, zTo, segments), (u: number, z: number) => deckPoint(z, u * halfWidthAt(z) * topWidthFactor), paint, [
      0,
      0.2,
      (zFrom + zTo) / 2,
    ]);
  const deckSamples = byDetail(
    [-1, -0.92, -0.76, -0.68, -0.62, -0.35, 0, 0.35, 0.62, 0.68, 0.76, 0.92, 1],
    [-1, -0.85, -0.7, -0.35, 0, 0.35, 0.7, 0.85, 1],
    [-1, 0, 1],
  );
  if (spec.bed) {
    addDeck(spec.bed[0], zFront, byDetail(6, 4, 1), deckSamples);
  } else if (spec.cab) {
    const cab = spec.cab;
    const rearDeckEnd = cab.trunkBase[0] + (cab.rearPillar || defaultRearPillar)[0] + 0.03;
    const hoodStart = cab.hoodBase[0] - (cab.frontPillar || defaultFrontPillar)[0] - 0.05;
    if (rearDeckEnd > zRear) {
      addDeck(zRear, rearDeckEnd, byDetail(5, 3, 1), deckSamples);
    }
    addDeck(hoodStart, zFront, byDetail(9, 5, 2), deckSamples);
    for (const side of [1, -1]) {
      addDeck(max(rearDeckEnd, zRear), hoodStart, byDetail(8, 5, 2), [side, side * 0.84]);
    }
  }
  mesh.box(
    0,
    floorHeight - 0.05,
    (spec.rearZ + spec.frontZ) / 2,
    spec.w * 1.6,
    0.16,
    spec.frontZ - spec.rearZ - spec.rearOverhang - spec.frontOverhang - 0.15,
    underbodyColor,
  );
  const squareness = spec.squareness || 3;
  const makeEnd = (direction: number) => {
    const overhang = direction > 0 ? spec.frontOverhang : spec.rearOverhang;
    const baseZ = direction > 0 ? zFront : zRear;
    const bulgeSpline = monotoneSpline(direction > 0 ? spec.frontBulge : spec.rearBulge);
    const shoulder = shoulderHeight(baseZ);
    const endPoint = (x: number, y: number) => {
      const angle = ((1 - abs(x)) * PI) / 2;
      const t = clamp((y - floorHeight) / (shoulder - floorHeight), 0, 1);
      return [
        sign(x) * widthProfile(t) * halfWidthAt(baseZ) * Math.pow(cosCarModels(angle), 2 / squareness),
        y,
        baseZ + direction * max(0.02, overhang + bulgeSpline(y)) * Math.pow(sinCarModels(angle), 2 / squareness),
      ];
    };
    endPoint.top = (x: number) => lerp(shoulder, direction > 0 ? spec.frontTopHeight : spec.rearTopHeight, Math.pow(1 - Math.pow(abs(x), 3), 0.8));
    endPoint.direction = direction;
    return endPoint;
  };
  const frontEnd = makeEnd(1);
  const rearEnd = makeEnd(-1);
  const endSamples = byDetail(
    [-1, -0.985, -0.95, -0.89, -0.81, -0.7, -0.55, -0.36, -0.18, 0, 0.18, 0.36, 0.55, 0.7, 0.81, 0.89, 0.95, 0.985, 1],
    [-1, -0.96, -0.86, -0.7, -0.45, 0, 0.45, 0.7, 0.86, 0.96, 1],
    [-1, -0.86, -0.5, 0.5, 0.86, 1],
  );
  for (const end of [frontEnd, rearEnd]) {
    const z = end.direction > 0 ? zFront : zRear;
    const bulgeKnots = end.direction > 0 ? spec.frontBulge : spec.rearBulge;
    const topHeight = end.direction > 0 ? spec.frontTopHeight : spec.rearTopHeight;
    const tSamples = isLow
      ? [0, 0.35, 1]
      : bulgeKnots
          .map((knot: number[]) => clamp((knot[0] - floorHeight) / (topHeight - floorHeight), 0, 1))
          .concat([0, 1], isMedium ? [] : linspace(0, 1, 7))
          .sort((a: number, b: number) => a - b)
          .filter((t: number, i: number, sorted: number[]) => !i || t - sorted[i - 1] > byDetail(0.02, 0.06) || t == 1);
    addLoftSurface(mesh, endSamples, tSamples, (x: number, t: number) => end(x, lerp(floorHeight, end.top(x), t)), paint, [0, 0.4, 0]);
    if (!isLow) {
      addLoftSurface(
        mesh,
        endSamples,
        [0, 1],
        (x: number, t: number) => {
          const point = end(x, floorHeight);
          const chinFactor = 1 - Math.pow(abs(x), 6);
          return [point[0] * (1 - 0.05 * t), floorHeight - 0.045 * t * chinFactor, point[2] - end.direction * 0.03 * t];
        },
        claddingColor,
        [0, 0.5, 0],
      );
    }
    addLoftSurface(
      mesh,
      endSamples,
      byDetail([0, 0.12, 0.3, 0.55, 0.8, 1], [0, 0.25, 0.6, 1], [0, 1]),
      (x: number, t: number) => {
        const point = end(x, end.top(x));
        const deck = deckPoint(z, point[0]);
        const ease = 1 - Math.pow(1 - t, 1.8);
        return [point[0], lerp(point[1], deck[1], ease), lerp(point[2], deck[2], t)];
      },
      paint,
      [0, 0.1, z * 0.8],
    );
  }
  const addEndPanel = (end, x0: number, x1: number, yBottom, yTop, material, inflate = 0.005, unusedCount = 3, rows = 2) =>
    addLoftSurface(
      mesh,
      ((a, b, middle) => (x0 < x1 ? [a, ...middle, b] : [b, ...middle.reverse(), a]))(
        min(x0, x1),
        max(x0, x1),
        endSamples.filter((x: number) => x > min(x0, x1) + 0.01 && x < max(x0, x1) - 0.01),
      ),
      linspace(0, 1, isLow ? 1 : rows),
      (x: number, t: number) => end(x, lerp(resolveValue(yBottom, x), resolveValue(yTop, x), t)),
      material,
      [0, 0.6, 0],
      inflate,
    );
  const toEndU = (x: number) => sign(x) * (1 - Math.acos(Math.pow(abs(x), squareness / 2)) / (PI / 2));
  const body = {
    mesh,
    toEndU,
    frontEnd,
    rearEnd,
    addEndPanel,
    disc: (end, x: number, y: number, radius: number, material, inflate = 0.012) => {
      const segments = byDetail(20, 12, 7);
      const rim = [];
      const center = end(toEndU(x), y);
      for (let i = 0; i < segments; i++) {
        const angle = (i / segments) * 2 * PI;
        const point = [center[0] + cosCarModels(angle) * radius, y + sinCarModels(angle) * radius, center[2] + end.direction * inflate];
        rim.push(
          mesh.addVertex(
            point,
            [0, 0, end.direction],
            typeof material == 'function' ? material(0.5 + 0.5 * cosCarModels(angle), 0.5 + 0.5 * sinCarModels(angle)) : material,
          ),
        );
      }
      for (let i = 2; i < segments; i++) {
        mesh.indices.push(rim[0], rim[i - 1], rim[i]);
      }
    },
    plate: (end, y: number, halfWidth = 0.26, inflate = 0.014) => {
      const z =
        max(end(0, y)[2] * end.direction, end(0, y + 0.112)[2] * end.direction, end(0.25, y + 0.05)[2] * end.direction) * end.direction +
        end.direction * inflate;
      if (!isLow) {
        addQuad(
          mesh,
          [
            [-1, 0],
            [1, 0],
            [1, 1],
            [-1, 1],
          ].map(([sx, sy]) => [sx * (halfWidth + 0.012) * end.direction, y - 0.012 + sy * 0.136, z - end.direction * 0.004]),
          [0, 0, end.direction],
          underbodyColor,
        );
      }
      addQuad(
        mesh,
        [
          [-1, 0],
          [1, 0],
          [1, 1],
          [-1, 1],
        ].map(([sx, sy]) => [sx * halfWidth * end.direction, y + sy * 0.112, z]),
        [0, 0, end.direction],
        (u, v) => [u, v, 0, 0.56],
      );
    },
    strip: (side: number, zFrom: number, zTo: number, tFrom: number, tTo: number, material, inflate = 0.004, segments = 1, slant = 0) =>
      addLoftSurface(
        mesh,
        linspace(zFrom, zTo, segments),
        isLow ? [tFrom, tTo] : [tFrom, ...allSamples.filter((t) => t > tFrom + 0.01 && t < tTo - 0.01), tTo],
        (z: number, t: number) => {
          const point = sidePoint(clamp(z + slant * (t - tFrom), zRear, zFront), t);
          return [side * point[0], point[1], z + slant * (t - tFrom)];
        },
        material,
        [0, 0.6, 0],
        isLow ? inflate + 0.02 : inflate,
      ),
    seam: (side: number, seamZ, tFrom = 0.03, tTo = 0.995, width = 0.009, material = seamColor) =>
      addLoftSurface(
        mesh,
        [0, 1],
        [tFrom, ...allSamples.filter((t) => t > tFrom + 0.01 && t < tTo - 0.01), tTo],
        (u: number, t: number) => {
          const z = clamp(resolveValue(seamZ, t) + (u - 0.5) * width, zRear, zFront);
          const point = sidePoint(z, t);
          return [side * point[0], point[1], z];
        },
        material,
        [0, 0.6, 0],
        0.006,
      ),
    archB: (side: number, axleZ: number, innerGap: number, outerGap: number, material, inflate = 0.006, segments = byDetail(18, 12, 6), overshoot = -0.06) =>
      addLoftSurface(
        mesh,
        linspace(overshoot, PI - overshoot, segments),
        [0, 1],
        (angle: number, u: number) => {
          const radius = archRadius + lerp(innerGap, outerGap, u);
          const z = clamp(axleZ + cosCarModels(angle) * radius, zRear, zFront);
          const y = wheelRadius + sinCarModels(angle) * radius * archFlatten;
          return [side * sidePointRaw(z, clamp((y - floorHeight) / (shoulderHeight(z) - floorHeight), 0, 1))[0], max(floorHeight, y), z];
        },
        material,
        [0, 0.6, 0],
        isLow ? inflate + 0.02 : inflate,
      ),
    side: sidePoint,
    flat: sidePointRaw,
    top: deckPoint,
    shoulderHeight,
    halfWidthAt,
    zRear,
    zFront,
    isLow,
    isMedium,
    paint,
    spec,
    floorHeight,
    archRadius,
    topWidthFactor,
    byDetail,
    addSidePanel,
    arch: sillHeight,
  };
  for (const axle of axles) {
    addWheel(mesh, spec.wheelX ?? spec.w - 0.02, wheelRadius, axle, isLow, spec.tireWidth || 0.2, isMedium, spec.steel);
  }
  if (spec.cab) {
    buildCabin(mesh, spec, spec.cab, body);
  }
  if (spec.more) {
    spec.more(mesh, body);
  }
  return body;
}

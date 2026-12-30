import type { PropShape } from '../../../shared/geometry/prop-shape.ts';
import type { Flag } from '../../../shared/math/scalar.ts';

/** точка поверхности по двум долям */
export type SurfaceAt = (u: number, v: number) => number[];

/** цвет вершин: постоянный либо по долям поверхности */
export type SurfaceMaterial = number[] | ((u: number, v: number) => number[]);

/** число либо функция от координаты */
export type Varying = number | ((x: number) => number);

export const underbodyColor = [0.02, 0.02, 0.022, 0.5];

export const claddingColor = [0.034, 0.035, 0.038, 0.5];

export const glassSealColor = [0.009, 0.009, 0.011, 0.451];

export const chromeColor = [0.75, 0.76, 0.78, 0.64];

export const { abs, max, min, sqrt, PI, sign, hypot, cos: cosCarModels, sin: sinCarModels } = Math;

const encodeBodyZ = (x: number) => (x + 4) / 8;

export const resolveValue = (source: Varying, x: number) => (typeof source == 'function' ? source(x) : source);

/** монотонный кубический сплайн по опорным точкам */
export const monotoneSpline = (knots: number[][]) => {
  const knotCount = knots.length;
  const slopes = knots.slice(1).map((knot: number[], i: number) => (knot[1] - knots[i][1]) / (knot[0] - knots[i][0]));
  const tangents = knots.map((knot: number[], i: number) =>
    i
      ? i == knotCount - 1
        ? slopes[knotCount - 2]
        : slopes[i - 1] * slopes[i] > 0
          ? (2 * slopes[i - 1] * slopes[i]) / (slopes[i - 1] + slopes[i])
          : 0
      : slopes[0],
  );
  return memoizeLastTwo((x: number) => {
    if (x <= knots[0][0]) {
      return knots[0][1];
    }
    if (x >= knots[knotCount - 1][0]) {
      return knots[knotCount - 1][1];
    }
    let i = 0;
    for (; x > knots[i + 1][0];) {
      i++;
    }
    const left = knots[i];
    const right = knots[i + 1];
    const span = right[0] - left[0];
    const t = (x - left[0]) / span;
    const t2 = t * t;
    const t3 = t2 * t;
    return (
      (2 * t3 - 3 * t2 + 1) * left[1] +
      (t3 - 2 * t2 + t) * span * tangents[i] +
      (3 * t2 - 2 * t3) * right[1] +
      (t3 - t2) * span * tangents[i + 1]
    );
  });
};

export const memoizeLastTwo = (compute: (x: number) => number) => {
  let lastX = NaN;
  let lastResult = 0;
  let olderX = NaN;
  let olderResult = 0;
  return (x: number) => {
    if (x === lastX) {
      return lastResult;
    }
    if (x === olderX) {
      return olderResult;
    }
    olderX = lastX;
    olderResult = lastResult;
    lastX = x;
    return (lastResult = compute(x));
  };
};

/** сетка параметрической поверхности с нормалями наружу */
export const addLoftSurface = (
  mesh: PropShape,
  uSamples: number[],
  vSamples: number[],
  surfaceAt: SurfaceAt,
  material: SurfaceMaterial,
  center = [0, 0.7, 0],
  inflate = 0,
  normalSurfaceAt = surfaceAt,
  remapV?: (v: number, u: number) => number,
) => {
  const vertices: number[] = [];
  const uCount = uSamples.length;
  const uFirst = uSamples[0];
  const uLast = uSamples[uCount - 1];
  const vFirst = vSamples[0];
  const vLast = vSamples[vSamples.length - 1];
  const uMin = min(uFirst, uLast);
  const uMax = max(uFirst, uLast);
  const vMin = min(vFirst, vLast);
  const vMax = max(vFirst, vLast);
  const isSameSurface = normalSurfaceAt === surfaceAt;
  const isMaterialFn = typeof material == 'function';
  for (const v of vSamples) {
    for (const u of uSamples) {
      const point = surfaceAt(u, v);
      const vNormal = remapV ? remapV(v, u) : v;
      const uPlus = normalSurfaceAt(min(u + 0.001, uMax), vNormal);
      const uMinus = normalSurfaceAt(max(u - 0.001, uMin), vNormal);
      const vPlus = normalSurfaceAt(u, isSameSurface ? min(vNormal + 0.001, vMax) : vNormal + 0.001);
      const vMinus = normalSurfaceAt(u, isSameSurface ? max(vNormal - 0.001, vMin) : vNormal - 0.001);
      const ux = uPlus[0] - uMinus[0];
      const uy = uPlus[1] - uMinus[1];
      const uz = uPlus[2] - uMinus[2];
      const vx = vPlus[0] - vMinus[0];
      const vy = vPlus[1] - vMinus[1];
      const vz = vPlus[2] - vMinus[2];
      const outX = point[0] - center[0];
      const outY = point[1] - center[1];
      const outZ = point[2] - center[2];
      let nx = uy * vz - uz * vy;
      let ny = uz * vx - ux * vz;
      let nz = ux * vy - uy * vx;
      let normalLength = sqrt(nx * nx + ny * ny + nz * nz);
      if (normalLength < 1e-10) {
        nx = outX;
        ny = outY * 0.3;
        nz = outZ * 0.1;
        normalLength = sqrt(nx * nx + ny * ny + nz * nz) || 1;
      }
      if (nx * outX + ny * outY + nz * outZ < 0) {
        normalLength = -normalLength;
      }
      nx /= normalLength;
      ny /= normalLength;
      nz /= normalLength;
      vertices.push(
        mesh.addVertex(
          [point[0] + nx * inflate, point[1] + ny * inflate, point[2] + nz * inflate],
          [nx, ny, nz],
          isMaterialFn ? material((u - uFirst) / (uLast - uFirst), (v - vFirst) / (vLast - vFirst)) : material,
        ),
      );
    }
  }
  for (let j = 0; j < vSamples.length - 1; j++) {
    for (let i = 0; i < uCount - 1; i++) {
      const base = j * uCount + i;
      mesh.indices.push(
        vertices[base],
        vertices[base + 1],
        vertices[base + uCount + 1],
        vertices[base],
        vertices[base + uCount + 1],
        vertices[base + uCount],
      );
    }
  }
};

export const linspace = (from: number, to: number, segments: number) =>
  Array.from(
    {
      length: segments + 1,
    },
    (unused, i) => from + ((to - from) * i) / segments,
  );

export const addQuad = (mesh: PropShape, corners: number[][], normal: number[], material: SurfaceMaterial) => {
  const indices = corners.map((corner, i: number) =>
    mesh.addVertex(corner, normal, typeof material == 'function' ? material(i == 1 || i == 2 ? 1 : 0, i > 1 ? 1 : 0) : material),
  );
  mesh.indices.push(indices[0], indices[1], indices[2], indices[0], indices[2], indices[3]);
};

/** пара колёс на оси: шина, протектор, диск */
export const addWheel = (mesh: PropShape, x: number, radius: number, z: number, isLow: Flag, tireWidth = 0.2, isMedium?: Flag, isSteel?: Flag) => {
  const treadUv = (v: number) => [encodeBodyZ(z), v, 0, 0.52];
  const segments = isLow ? 9 : isMedium ? 15 : 26;
  for (const side of [1, -1]) {
    if (isLow) {
      const flatRing: number[] = [];
      for (let i = 0; i < segments; i++) {
        const angle = ((i + 0.5) / segments) * 2 * PI;
        flatRing.push(
          mesh.addVertex(
            [side * (x + 0.004), radius + sinCarModels(angle) * radius, z + cosCarModels(angle) * radius],
            [side, 0, 0],
            treadUv(0.9),
          ),
        );
      }
      for (let i = 2; i < segments; i++) {
        mesh.indices.push(flatRing[0], flatRing[i - 1], flatRing[i]);
      }
    } else {
      const tireProfile = isMedium
        ? [
            [x - tireWidth, radius * 0.93, -0.3, 1],
            [x - tireWidth * 0.88, radius, 0, 1],
            [x - 0.026, radius * 0.995, 0.25, 1],
            [x - 0.002, radius * 0.93, 0.9, 0.45],
            [x + 0.002, radius * 0.8, 1, 0],
            [x - 0.014, radius * 0.69, 1, -0.5],
          ]
        : [
            [x - tireWidth, radius * 0.92, -0.3, 1],
            [x - tireWidth * 0.88, radius, 0, 1],
            [x - 0.042, radius, 0.08, 1],
            [x - 0.018, radius * 0.985, 0.4, 0.9],
            [x - 0.003, radius * 0.945, 0.85, 0.5],
            [x + 0.003, radius * 0.86, 1, 0.08],
            [x + 0.001, radius * 0.77, 1, -0.12],
            [x - 0.01, radius * 0.705, 0.9, -0.45],
            [x - 0.022, radius * 0.69, 0.3, -1],
          ];
      let previousRing: number[] | undefined;
      for (const [px, ringRadius, nx, nr] of tireProfile) {
        const ring: number[] = [];
        const normalLength = hypot(nx, nr);
        for (let i = 0; i <= segments; i++) {
          const angle = (i / segments) * 2 * PI;
          const cos = cosCarModels(angle);
          const sin = sinCarModels(angle);
          ring.push(
            mesh.addVertex(
              [side * px, radius + sin * ringRadius, z + cos * ringRadius],
              [(side * nx) / normalLength, (sin * nr) / normalLength, (cos * nr) / normalLength],
              treadUv(ringRadius / radius),
            ),
          );
        }
        if (previousRing) {
          for (let i = 0; i < segments; i++) {
            mesh.indices.push(previousRing[i], previousRing[i + 1], ring[i + 1], previousRing[i], ring[i + 1], ring[i]);
          }
        }
        previousRing = ring;
      }
    }
    const rimRadius = radius * (isLow ? 0.7 : 0.705);
    const faceX = isLow ? x + 0.01 : x - 0.016;
    const face = [
      [-1, -1],
      [1, -1],
      [1, 1],
      [-1, 1],
    ].map(([cu, cv]) =>
      mesh.addVertex(
        [side * faceX, radius + cv * rimRadius, z + cu * rimRadius],
        [side, 0, 0],
        [(cu + 1) / 2, (cv + 1) / 2, encodeBodyZ(z), isSteel ? 0.533 : 0.53],
      ),
    );
    mesh.indices.push(face[0], face[1], face[2], face[0], face[2], face[3]);
  }
};

const signedPow = (x: number, exponent: number) => sign(x) * Math.pow(abs(x), exponent);

export const addSuperEllipsoid = (mesh: PropShape, x: number, y: number, z: number, rx: number, ry: number, rz: number, material: number[], lonSegments = 10, latSegments = 6, exponent = 0.5, shear = 0) =>
  addLoftSurface(
    mesh,
    linspace(PI / lonSegments, 2 * PI + PI / lonSegments, lonSegments),
    linspace(-PI / 2 + 0.03, PI / 2 - 0.03, latSegments),
    (lon: number, lat: number) => {
      const cosLat = signedPow(cosCarModels(lat), exponent);
      const sinLat = signedPow(sinCarModels(lat), exponent);
      return [
        x + signedPow(cosCarModels(lon), exponent) * cosLat * rx,
        y + sinLat * ry,
        z + signedPow(sinCarModels(lon), exponent) * cosLat * rz + sinLat * shear,
      ];
    },
    material,
    [x, y, z],
  );

export const seamColor = [0.004, 0.004, 0.005, 0.5];

export const defaultFrontPillar = [0.2, 0.12];

export const defaultRearPillar = [0.16, 0.12];

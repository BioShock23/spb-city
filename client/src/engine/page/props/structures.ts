import { vectorLength } from '../../shared/math/vector-length.ts';
import type { DrawProp, PropShape } from '../../shared/geometry/prop-shape.ts';
import type { Vec3 } from '../../shared/math/vec3.ts';
import type { EngineMesh } from '../render/draw-batching.ts';
import type { PropGeometries, buildPropGeometry } from './prop-geometries.ts';
import type { BufferGeometry } from 'three';

/** сетки детской горки и качелей */
export const playgroundBuilders: Record<string, DrawProp> = {
  play: (builder: PropShape) => {
    const red = [0.62, 0.07, 0.05, 0];
    const yellow = [0.75, 0.5, 0.04, 0];
    const blue = [0.04, 0.2, 0.5, 0];
    const wood = [0.34, 0.22, 0.12, 0];
    for (const x of [-0.7, 0.7]) {
      for (const z of [-0.7, 0.7]) {
        builder.box(x, 0, z, 0.12, 2.7, 0.12, blue);
      }
    }
    builder.box(0, 1.25, 0, 1.6, 0.1, 1.6, wood);
    for (const z of [-0.72, 0.72]) {
      builder.box(0, 1.35, z, 1.4, 0.65, 0.05, z < 0 ? red : yellow);
    }
    const roofVertex = (x: number, y: number, z: number) => builder.addVertex([x, y, z], [x < 0 ? -0.6 : 0.6, 0.8, 0], red);
    const addQuad = (a: number, b: number, c: number, d: number) => builder.indices.push(a, b, c, a, c, d);
    addQuad(roofVertex(-0.95, 2.6, 0.95), roofVertex(0, 3.4, 0.95), roofVertex(0, 3.4, -0.95), roofVertex(-0.95, 2.6, -0.95));
    addQuad(roofVertex(0, 3.4, 0.95), roofVertex(0.95, 2.6, 0.95), roofVertex(0.95, 2.6, -0.95), roofVertex(0, 3.4, -0.95));
    for (let i = 0; i < 8; i++) {
      builder.box(0.95 + i * 0.33, 1.2 - i * 0.155, 0, 0.36, 0.07, 0.6, yellow);
    }
    for (const z of [-0.33, 0.33]) {
      for (let i = 0; i < 8; i++) {
        builder.box(0.95 + i * 0.33, 1.2 - i * 0.155, z, 0.36, 0.22, 0.05, red);
      }
    }
    for (let i = 0; i < 5; i++) {
      builder.box(-0.85 - i * 0.16, 1 - i * 0.25, 0, 0.2, 0.07, 0.7, wood);
    }
  },
  swing: (builder: PropShape) => {
    const blue = [0.04, 0.28, 0.42, 0];
    const red = [0.62, 0.07, 0.05, 0];
    const wood = [0.4, 0.27, 0.15, 0];
    for (const x of [-1.5, 1.5]) {
      for (const side of [-1, 1]) {
        addStrut(builder, [x, 0, side * 0.8], [x, 2.3, 0], 0.05, blue);
      }
    }
    addStrut(builder, [-1.6, 2.3, 0], [1.6, 2.3, 0], 0.05, red);
    for (const x of [-0.7, 0.7]) {
      for (const dx of [-0.2, 0.2]) {
        addStrut(builder, [x + dx, 2.3, 0], [x + dx, 0.55, 0], 0.015, [0.2, 0.2, 0.2, 0]);
      }
      builder.box(x, 0.5, 0, 0.48, 0.05, 0.22, red);
    }
    for (const [x, z, width, depth] of [
      [0, 2.3, 2, 0.18],
      [0, 4.3, 2, 0.18],
      [-1, 3.3, 0.18, 2],
      [1, 3.3, 0.18, 2],
    ]) {
      builder.box(x, 0, z, width, 0.3, depth, wood);
    }
  },
};

/** трёхгранный стержень между двумя точками */
const addStrut = (builder: PropShape, from: number[], to: number[], radius: number, color: number[]) => {
  const delta = [0, 1, 2].map((i) => to[i] - from[i]);
  const strutLength = vectorLength(...(delta as Vec3));
  const direction = delta.map((c) => c / strutLength);
  const helperAxis = Math.abs(direction[1]) > 0.9 ? [1, 0, 0] : [0, 1, 0];
  const sideA = [
    direction[1] * helperAxis[2] - direction[2] * helperAxis[1],
    direction[2] * helperAxis[0] - direction[0] * helperAxis[2],
    direction[0] * helperAxis[1] - direction[1] * helperAxis[0],
  ];
  const sideLength = vectorLength(...(sideA as Vec3));
  for (let i = 0; i < 3; i++) {
    sideA[i] /= sideLength;
  }
  const sideB = [
    direction[1] * sideA[2] - direction[2] * sideA[1],
    direction[2] * sideA[0] - direction[0] * sideA[2],
    direction[0] * sideA[1] - direction[1] * sideA[0],
  ];
  const edges: number[][] = [];
  for (let i = 0; i < 3; i++) {
    const angle = i * 2.0944;
    const normal = [0, 1, 2].map((i) => sideA[i] * Math.cos(angle) + sideB[i] * Math.sin(angle));
    edges.push([
      builder.addVertex(
        from.map((c: number, i: number) => c + normal[i] * radius),
        normal,
        color,
      ),
      builder.addVertex(
        to.map((c: number, i: number) => c + normal[i] * radius),
        normal,
        color,
      ),
    ]);
  }
  for (let i = 0; i < 3; i++) {
    const a = edges[i];
    const b = edges[(i + 1) % 3];
    builder.indices.push(a[0], b[0], b[1], a[0], b[1], a[1]);
  }
};

/** решётчатая секция башни между двумя квадратами */
const addLattice = (builder: PropShape, bottomCorners: number[][], topCorners: number[][], sections: number, radius: number, color: number[], isLowDetail: boolean) => {
  const cornersAt = (t: number) => bottomCorners.map((corner: number[], i: number) => corner.map((c: number, axis: number) => c + (topCorners[i][axis] - c) * t));
  for (let i = 0; i < 4; i++) {
    addStrut(builder, bottomCorners[i], topCorners[i], isLowDetail ? radius * 2.2 : radius, color);
  }
  for (let i = 0; i < sections; i++) {
    const lower = cornersAt(i / sections);
    const upper = cornersAt((i + 1) / sections);
    for (let j = 0; j < 4; j++) {
      const next = (j + 1) % 4;
      if (!(isLowDetail && (j % 2 || i % 2))) {
        addStrut(builder, i % 2 ? lower[j] : lower[next], i % 2 ? upper[next] : upper[j], radius * (isLowDetail ? 1.6 : 0.6), color);
      }
    }
  }
};

const squareCorners = (x: number, y: number, z: number, halfSize: number) => [
  [x - halfSize, y, z - halfSize],
  [x + halfSize, y, z - halfSize],
  [x + halfSize, y, z + halfSize],
  [x - halfSize, y, z + halfSize],
];

/** строитель опоры ЛЭП с изоляторами */
export const powerPylonBuilder = (isLowDetail: boolean) => (builder: PropShape) => {
  const steel = [0.27, 0.29, 0.3, 0];
  const insulatorGreen = [0.2, 0.26, 0.22, 0];
  addLattice(builder, squareCorners(0, 0, 0, 2.6), squareCorners(0, 19, 0, 0.85), isLowDetail ? 3 : 5, 0.11, steel, isLowDetail);
  addLattice(builder, squareCorners(0, 19, 0, 0.85), squareCorners(0, 33, 0, 0.45), isLowDetail ? 3 : 5, 0.09, steel, isLowDetail);
  for (let i = 0; i < 4; i++) {
    addStrut(builder, squareCorners(0, 33, 0, 0.45)[i], [0, 37, 0], isLowDetail ? 0.18 : 0.08, steel);
  }
  for (const [height, armLength] of [
    [20, 4.4],
    [25.5, 6.4],
    [31, 4],
  ]) {
    for (const side of [1, -1]) {
      addStrut(builder, [0, height, -0.5], [side * armLength, height, 0], isLowDetail ? 0.2 : 0.08, steel);
      if (!isLowDetail) {
        addStrut(builder, [0, height, 0.5], [side * armLength, height, 0], 0.08, steel);
      }
      addStrut(builder, [0, height + 2, 0], [side * armLength, height, 0], isLowDetail ? 0.16 : 0.07, steel);
      if (!isLowDetail) {
        builder.cylinder(
          side * armLength,
          height - 1.7,
          0,
          [
            [0.13, 0],
            [0.16, 0.3],
            [0.1, 0.8],
            [0.16, 1.2],
            [0.03, 1.7],
          ],
          insulatorGreen,
          6,
        );
      }
    }
  }
};

/** строитель башенного крана */
export const towerCraneBuilder = (isLowDetail: boolean) => (builder: PropShape) => {
  const craneYellow = [0.72, 0.47, 0.05, 0];
  const cabGrey = [0.62, 0.63, 0.62, 0];
  const darkSteel = [0.16, 0.17, 0.18, 0];
  const hookRed = [0.55, 0.07, 0.05, 0];
  builder.box(0, 0, 0, 5.6, 1, 5.6, [0.36, 0.35, 0.33, 0]);
  addLattice(builder, squareCorners(0, 1, 0, 0.95), squareCorners(0, 62, 0, 0.95), isLowDetail ? 8 : 22, 0.12, craneYellow, isLowDetail);
  builder.box(0, 62, 0, 2.6, 1.4, 2.6, darkSteel);
  builder.box(1.7, 62.6, 1.6, 1.7, 2.1, 1.5, cabGrey);
  builder.box(2.56, 63.2, 1.6, 0.06, 1.2, 1.3, [0.05, 0.07, 0.09, 0]);
  const jibCorners = (x: number, halfSize: number) => [
    [x, 64, -halfSize],
    [x, 64, halfSize],
    [x, 64 + halfSize * 1.7, halfSize * 0.2],
    [x, 64 + halfSize * 1.7, -halfSize * 0.2],
  ];
  addLattice(builder, jibCorners(1.2, 0.8), jibCorners(52, 0.5), isLowDetail ? 8 : 20, 0.09, craneYellow, isLowDetail);
  addLattice(builder, jibCorners(-1.2, 0.8), jibCorners(-15, 0.8), isLowDetail ? 3 : 6, 0.09, craneYellow, isLowDetail);
  addLattice(builder, squareCorners(0, 63.4, 0, 0.9), squareCorners(0, 72, 0, 0.2), isLowDetail ? 2 : 4, 0.1, craneYellow, isLowDetail);
  addStrut(builder, [0, 72, 0], [34, 65, 0], isLowDetail ? 0.12 : 0.05, darkSteel);
  addStrut(builder, [0, 72, 0], [-14, 65, 0], isLowDetail ? 0.12 : 0.05, darkSteel);
  builder.box(-13.4, 61.6, 0, 3, 2.8, 1.4, [0.4, 0.4, 0.38, 0]);
  addStrut(builder, [30, 64, 0], [30, 34, 0], isLowDetail ? 0.1 : 0.035, darkSteel);
  builder.box(30, 33, 0, 0.6, 1.1, 0.4, hookRed);
  builder.box(30, 63.4, 0, 1.6, 0.5, 1.2, darkSteel);
  builder.box(52, 64.4, 0, 0.35, 0.35, 0.35, [1, 0.08, 0.05, 0.95]);
};

/** Собирает модель и сетку на заданное число экземпляров. */
export interface TowerTools {
  proto: typeof buildPropGeometry;
  mesh: (geometry: BufferGeometry, capacity: number) => EngineMesh;
}

/** инстансы башен с двумя уровнями детализации */
export function* createTowerLods(
  context: TowerTools,
  spots: number[][],
  makeBuilder: (isLowDetail: boolean) => DrawProp,
  distancesByQuality: number[][],
) {
  const capacity = spots.length;
  const makeMesh = (isLowDetail: boolean) => {
    const mesh = context.mesh(context.proto(makeBuilder(isLowDetail)), capacity);
    mesh.userData.on = false;
    mesh.userData.lastShadowCascade = isLowDetail ? 0 : 1;
    return mesh;
  };
  const meshes = [makeMesh(false)];
  yield;
  meshes.push(makeMesh(true));
  yield;
  let lastX = 1000000000;
  let lastY = 0;
  let lastQuality = -1;
  return (x: number, y: number, quality: number) => {
    if (quality == lastQuality && vectorLength(x - lastX, y - lastY) < 40) {
      return;
    }
    lastX = x;
    lastY = y;
    lastQuality = quality;
    const counts = [0, 0];
    const limits = distancesByQuality[quality];
    for (const [spotX, spotY, heading, scale] of spots) {
      const distance = vectorLength(spotX - x, spotY - y);
      if (distance > limits[1]) {
        continue;
      }
      const level = distance < limits[0] ? 0 : 1;
      const attributes = meshes[level].geometry.attributes;
      const i = counts[level]++;
      attributes.iA.setXYZW(i, spotX, 0, -spotY, heading);
      attributes.iB.setXYZW(i, scale, scale, scale, 0.5);
    }
    meshes.forEach((mesh, level) => {
      mesh.userData.on = counts[level] > 0;
      mesh.geometry.instanceCount = counts[level];
      mesh.geometry.attributes.iA.needsUpdate = mesh.geometry.attributes.iB.needsUpdate = true;
    });
  };
}

export const addQuad = (builder: Pick<PropShape, 'addVertex' | 'indices'>, corners: number[][], normal: number[], color: number[]) => {
  const indices = corners.map((corner) => builder.addVertex(corner, normal, color));
  builder.indices.push(indices[0], indices[1], indices[2], indices[0], indices[2], indices[3]);
};

/** заготовка сидящей кошки */
export function addCatProto(protos: PropGeometries, prepareProto: typeof buildPropGeometry) {
  protos.cat = prepareProto((builder: PropShape) => {
    const black = [0.05, 0.045, 0.042, 0.45];
    const white = [0.62, 0.6, 0.56, 0.45];
    const eyeYellow = [0.7, 0.55, 0.08, 0.45];
    builder.cylinder(
      0,
      0,
      -0.02,
      [
        [0.1, 0],
        [0.125, 0.06],
        [0.115, 0.16],
        [0.08, 0.28],
        [0.05, 0.34],
        [0, 0.36],
      ],
      black,
      12,
      0.85,
      1.15,
    );
    builder.cylinder(
      0,
      0.29,
      0.055,
      [
        [0, 0],
        [0.05, 0.02],
        [0.072, 0.065],
        [0.062, 0.115],
        [0, 0.14],
      ],
      black,
      12,
      1,
      0.95,
    );
    for (const side of [1, -1]) {
      builder.cylinder(
        side * 0.045,
        0.395,
        0.045,
        [
          [0.026, 0],
          [0, 0.06],
        ],
        black,
        4,
      );
      builder.box(side * 0.026, 0.355, 0.12, 0.016, 0.014, 0.01, eyeYellow);
      builder.cylinder(
        side * 0.045,
        0,
        0.1,
        [
          [0.024, 0],
          [0.022, 0.16],
        ],
        black,
        7,
      );
    }
    builder.box(0, 0.13, 0.1, 0.06, 0.1, 0.02, white, 1, 0.6);
    let previous = [0, 0.03, -0.12];
    for (let i = 0; i < 9; i++) {
      const angle = i * 0.3;
      const point = [Math.sin(angle) * 0.17, 0.03, -0.13 + (1 - Math.cos(angle)) * 0.1];
      builder.box((previous[0] + point[0]) / 2, 0.005, (previous[2] + point[2]) / 2, 0.05, 0.045, 0.06, black);
      previous = point;
    }
  });
}

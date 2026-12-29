import { vectorLength } from '../../../shared/math/vector-length.js';
import { SHIN_LENGTH, SKATE_BLADE_HEIGHT, THIGH_LENGTH } from './kit.js';

/** сетка фигуриста с костями или доска с веслом */
export function buildSkaterGeometry(three, isBoard) {
  const positions = [];
  const normals = [];
  const colors = [];
  const boneTints = [];
  const indices = [];
  let bone = 0;
  let tint = 0;
  const addVertex = (position, normal, color) => {
    positions.push(...position);
    normals.push(...normal);
    colors.push(...color, 0);
    boneTints.push(bone, tint);
    return positions.length / 3 - 1;
  };
  const addLimb = (from, to, radii, color, segments = 12, scaleX = 1, scaleZ = 1) => {
    const span = to.map((coord, axis) => coord - from[axis]);
    const limbLength = vectorLength(...span);
    const direction = span.map((component) => component / limbLength);
    const helper = Math.abs(direction[1]) > 0.8 ? [1, 0, 0] : [0, 1, 0];
    let side = [
      direction[1] * helper[2] - direction[2] * helper[1],
      direction[2] * helper[0] - direction[0] * helper[2],
      direction[0] * helper[1] - direction[1] * helper[0],
    ];
    const sideLength = vectorLength(...side);
    side = side.map((component) => component / sideLength);
    const up = [
      direction[1] * side[2] - direction[2] * side[1],
      direction[2] * side[0] - direction[0] * side[2],
      direction[0] * side[1] - direction[1] * side[0],
    ];
    let previousRing;
    radii.forEach((radius, i) => {
      const t = i / (radii.length - 1);
      const slope = ((radii[i + 1] ?? radius) - (radii[i - 1] ?? radius)) / (limbLength / (radii.length - 1)) / 2;
      const ring = [];
      for (let j = 0; j <= segments; j++) {
        const angle = (j / segments) * 2 * Math.PI;
        const cosAngle = Math.cos(angle);
        const sinAngle = Math.sin(angle);
        const radial = side.map((component, axis) => component * cosAngle + up[axis] * sinAngle);
        const point = [0, 1, 2].map((axis) => from[axis] + span[axis] * t + radial[axis] * radius);
        if (Math.abs(direction[1]) > 0.8) {
          point[0] *= scaleX;
          point[2] *= scaleZ;
        }
        const tilted = radial.map((component, axis) => component - direction[axis] * slope);
        const normalLength = vectorLength(...tilted);
        ring.push(
          addVertex(
            point,
            tilted.map((component) => component / normalLength),
            color,
          ),
        );
      }
      if (previousRing) {
        for (let j = 0; j < segments; j++) {
          indices.push(previousRing[j], previousRing[j + 1], ring[j + 1], previousRing[j], ring[j + 1], ring[j]);
        }
      }
      previousRing = ring;
    });
  };
  const addEllipsoid = (center, radius, color, stretch = [1, 1, 1], segments = 10) => {
    let previousRing;
    for (let i = 0; i <= segments; i++) {
      const polar = (i / segments) * Math.PI;
      const ring = [];
      for (let j = 0; j <= segments; j++) {
        const azimuth = (j / segments) * 2 * Math.PI;
        const normal = [Math.sin(polar) * Math.cos(azimuth), Math.cos(polar), Math.sin(polar) * Math.sin(azimuth)];
        ring.push(
          addVertex(
            center.map((coord, axis) => coord + normal[axis] * radius * stretch[axis]),
            normal,
            color,
          ),
        );
      }
      if (previousRing) {
        for (let j = 0; j < segments; j++) {
          indices.push(previousRing[j], previousRing[j + 1], ring[j + 1], previousRing[j], ring[j + 1], ring[j]);
        }
      }
      previousRing = ring;
    }
  };
  const addBlock = (min, max, color) => {
    for (let axis = 0; axis < 3; axis++) {
      for (const isMaxFace of [0, 1]) {
        const normal = [0, 0, 0];
        normal[axis] = isMaxFace ? 1 : -1;
        const axisU = (axis + 1) % 3;
        const axisV = (axis + 2) % 3;
        const corners = [
          [0, 0],
          [1, 0],
          [1, 1],
          [0, 1],
        ].map(([isU, isV]) => {
          const point = [0, 0, 0];
          point[axis] = isMaxFace ? max[axis] : min[axis];
          point[axisU] = isU ? max[axisU] : min[axisU];
          point[axisV] = isV ? max[axisV] : min[axisV];
          return addVertex(point, normal, color);
        });
        indices.push(corners[0], corners[1], corners[2], corners[0], corners[2], corners[3]);
      }
    }
  };
  const white = [1, 1, 1];
  const skin = [0.72, 0.45, 0.33];
  const dark = [0.05, 0.045, 0.05];
  const offWhite = [0.9, 0.9, 0.88];
  const steel = [0.5, 0.52, 0.56];
  const cream = [0.93, 0.9, 0.84];
  const red = [0.85, 0.03, 0.05];
  const hairColor = [0.16, 0.08, 0.04];
  bone = 0;
  tint = 3;
  addEllipsoid([0, 0, 0], 0.17, white, [1.02, 0.8, 0.86]);
  bone = 1;
  tint = 1;
  addLimb(
    [0, -0.1, 0],
    [0, 0.5, 0],
    [0.165, 0.185, 0.165, 0.187, 0.168, 0.19, 0.172, 0.195, 0.175, 0.197, 0.178, 0.19, 0.16, 0.1],
    white,
    16,
    1.08,
    0.82,
  );
  tint = 0;
  addLimb([0, 0.45, 0.005], [0, 0.565, 0.015], [0.09, 0.115, 0.115, 0.085], cream, 12);
  addBlock([-0.012, -0.08, 0.142], [0.012, 0.42, 0.166], dark);
  bone = 2;
  addEllipsoid([0, 0.12, 0.01], 0.105, skin, [0.9, 1.12, 1]);
  addEllipsoid([0, 0.115, 0.115], 0.017, skin);
  for (const side of [1, -1]) {
    addEllipsoid([side * 0.036, 0.135, 0.1], 0.011, dark);
  }
  addEllipsoid([0, 0.14, -0.035], 0.108, hairColor, [0.96, 1.05, 0.95]);
  tint = 2;
  addLimb([0, 0.15, 0], [0, 0.285, -0.02], [0.117, 0.122, 0.118, 0.112, 0.09, 0.05, 0.01], white, 14);
  tint = 0;
  addLimb([0, 0.145, 0], [0, 0.19, 0], [0.121, 0.128, 0.128, 0.121], offWhite, 14);
  addEllipsoid([0, 0.305, -0.02], 0.045, offWhite);
  for (const armBone of [3, 5]) {
    bone = armBone;
    tint = 1;
    addEllipsoid([0, 0, 0], 0.078, white);
    addLimb([0, 0, 0], [0, -0.29, 0], [0.074, 0.082, 0.07, 0.08, 0.066, 0.074, 0.062], white, 10);
    bone = armBone + 1;
    addLimb([0, 0.02, 0], [0, -0.22, 0], [0.062, 0.074, 0.06, 0.07, 0.056, 0.062, 0.05], white, 10);
    tint = 0;
    addEllipsoid([0, -0.275, 0.005], 0.052, cream, [0.85, 1.25, 1]);
    addLimb([0, -0.2, 0], [0, -0.235, 0], [0.056, 0.058, 0.05], red, 10);
  }
  for (const legBone of [7, 9]) {
    bone = legBone;
    tint = 3;
    addLimb([0, 0.03, 0], [0, -THIGH_LENGTH, 0], [0.075, 0.093, 0.088, 0.08, 0.068, 0.06], white, 10);
    addEllipsoid([0, -THIGH_LENGTH, 0], 0.061, white);
    bone = legBone + 1;
    addLimb([0, 0, 0], [0, -SHIN_LENGTH + 0.12, 0], [0.06, 0.066, 0.063, 0.053, 0.052], white, 10);
    tint = 0;
    addLimb([0, -SHIN_LENGTH + 0.16, 0], [0, -SHIN_LENGTH, 0], [0.062, 0.06, 0.054, 0.056], offWhite, 10);
  }
  for (const footBone of [11, 12]) {
    bone = footBone;
    tint = 0;
    addEllipsoid([0, -0.03, 0.035], 0.06, offWhite, [0.75, 0.75, 1.95]);
    addBlock([-0.038, -0.075, -0.075], [0.038, -0.055, 0.145], dark);
    addBlock([-0.006, -0.1, -0.065], [0.006, -0.07, -0.02], steel);
    addBlock([-0.006, -0.1, 0.075], [0.006, -0.07, 0.115], steel);
    addBlock([-0.0035, -SKATE_BLADE_HEIGHT, -0.125], [0.0035, -0.1, 0.16], steel);
    addBlock([-0.0035, -0.115, 0.155], [0.0035, -0.085, 0.185], steel);
    for (let lace = 0; lace < 3; lace++) {
      addBlock([-0.03, 0 + lace * 0.028, 0.05 - lace * 0.018], [0.03, 0.006 + lace * 0.028, 0.062 - lace * 0.014], red);
    }
  }
  for (const scarfBone of [13, 14]) {
    bone = scarfBone;
    for (let stripe = 0; stripe < 4; stripe++) {
      addBlock([-0.05, -0.085 * (stripe + 1), -0.011], [0.05, -0.085 * stripe, 0.011], stripe == 2 ? red : cream);
    }
  }
  if (isBoard) {
    positions.length = normals.length = colors.length = boneTints.length = indices.length = 0;
    tint = 0;
    bone = 0;
    const boardRed = [1, 0, 0.17];
    const boardYellow = [1, 0.8, 0.05];
    const boardWhite = [0.9, 0.9, 0.88];
    const stations = [-1.62, -1.58, -1.5, -1.3, -0.9, -0.76, -0.74, -0.3, 0.3, 0.86, 0.88, 1.1, 1.12, 1.3, 1.5, 1.6, 1.66];
    const halfWidths = [0, 0.16, 0.235, 0.31, 0.37, 0.38, 0.38, 0.4, 0.4, 0.36, 0.355, 0.31, 0.305, 0.25, 0.16, 0.08, 0];
    const segments = 16;
    let previousRing;
    stations.forEach((z, station) => {
      const ring = [];
      const rocker = 0.16 * Math.max(0, (z - 0.7) / 0.96) ** 2 + 0.03 * Math.max(0, (-z - 1.1) / 0.5) ** 2;
      for (let i = 0; i <= segments; i++) {
        const angle = (i / segments) * 2 * Math.PI;
        const cosAngle = Math.cos(angle);
        const sinAngle = Math.sin(angle);
        const squareness = 0.62;
        const x = Math.sign(cosAngle) * Math.abs(cosAngle) ** squareness * halfWidths[station];
        const y = Math.sign(sinAngle) * Math.abs(sinAngle) ** squareness * 0.065 - 0.065 + rocker;
        const color =
          sinAngle > 0.35
            ? z > -0.75 && z < 0.87 && Math.abs(x) < 0.05
              ? boardWhite
              : z > 0.87 && z < 1.11
                ? boardYellow
                : z < -0.75
                  ? [0.1, 0.11, 0.13]
                  : boardRed
            : boardWhite;
        const normalLength = vectorLength(cosAngle * 0.5, sinAngle);
        ring.push(addVertex([x, y, z], [(cosAngle * 0.5) / normalLength, sinAngle / normalLength, 0], color));
      }
      if (previousRing) {
        for (let i = 0; i < segments; i++) {
          indices.push(previousRing[i], previousRing[i + 1], ring[i + 1], previousRing[i], ring[i + 1], ring[i]);
        }
      }
      previousRing = ring;
    });
    bone = 1;
    addLimb([0, 0.3, 0], [0, 1.93, 0], [0.016, 0.016], dark, 8);
    addLimb([-0.07, 1.94, 0], [0.07, 1.94, 0], [0.018, 0.021, 0.018], boardYellow, 8);
    addEllipsoid([0, 0.2, 0], 0.1, boardRed, [0.92, 2, 0.16]);
    addEllipsoid([0, 0.38, 0], 0.03, boardRed, [1, 2.4, 0.7]);
  }
  const geometry = new three.BufferGeometry();
  for (const [attributeName, source, itemSize] of [
    ['position', positions, 3],
    ['normal', normals, 3],
    ['color', colors, 4],
    ['aT', boneTints, 2],
  ]) {
    geometry.setAttribute(attributeName, new three.BufferAttribute(new Float32Array(source), itemSize));
  }
  geometry.setIndex(indices);
  return geometry;
}

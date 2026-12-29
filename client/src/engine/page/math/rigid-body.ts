// @ts-nocheck
import { vectorLength } from '../../shared/math/vector-length.ts';

/** досчитать инерцию, радиус и свойства по умолчанию типа тела */
export function prepareBodyType(bodyType) {
  const [width, height, depth] = bodyType.size;
  const mass = bodyType.mass;
  const ballInertia = bodyType.ball ? (0.4 * mass * width * width) / 4 : 0;
  bodyType.inverseInertia = bodyType.ball
    ? [1 / ballInertia, 1 / ballInertia, 1 / ballInertia]
    : [
        12 / (mass * (height * height + depth * depth)),
        12 / (mass * (width * width + depth * depth)),
        12 / (mass * (width * width + height * height)),
      ];
  bodyType.contactPoints = Float64Array.from((bodyType.contactPoints || []).flat());
  bodyType.box = Float64Array.from((bodyType.box || []).flat());
  bodyType.cylinderRings = Float64Array.from((bodyType.cylinderRings || []).flat());
  bodyType.restitution ??= 0.2;
  bodyType.friction ??= 0.6;
  bodyType.buoyancy ??= 1.8;
  bodyType.angularDamping ??= 0.6;
  let radius = bodyType.ball ? width / 2 : 0;
  for (let i = 0; i < bodyType.contactPoints.length; i += 4) {
    radius = Math.max(
      radius,
      vectorLength(bodyType.contactPoints[i], bodyType.contactPoints[i + 1], bodyType.contactPoints[i + 2]) + bodyType.contactPoints[i + 3],
    );
  }
  for (let i = 0; i < bodyType.cylinderRings.length; i += 2) {
    radius = Math.max(radius, vectorLength(bodyType.cylinderRings[i], bodyType.cylinderRings[i + 1]));
  }
  bodyType.boundingRadius = radius;
  if (bodyType.ball) {
    bodyType.contactPoints = new Float64Array([0, 0, 0, width / 2]);
  }
  return bodyType;
}

export const makeBoxBodyType = (mass: number, width: number, height: number, depth: number, options = {}) => {
  const cornerRadius = Math.min(width, height, depth) * 0.12;
  const halfWidth = width / 2 - cornerRadius;
  const halfHeight = height / 2 - cornerRadius;
  const halfDepth = depth / 2 - cornerRadius;
  const points = [];
  for (const x of [-halfWidth, halfWidth]) {
    for (const y of [-halfHeight, halfHeight]) {
      for (const z of [-halfDepth, halfDepth]) {
        points.push([x, y, z, cornerRadius]);
      }
    }
  }
  return prepareBodyType({
    mass,
    size: [width, height, depth],
    box: [[0, 0, 0, width / 2, height / 2, depth / 2]],
    contactPoints: points,
    ...options,
  });
};

/** тип тела в форме цилиндра или усечённого конуса */
export const makeCylinderBodyType = (mass: number, bottomRadius: number, topRadius: number, height: number, options = {}) => {
  const points = [];
  const sides = options.sides || 4;
  for (let i = 0; i < sides; i++) {
    const cosAngle = Math.cos((i / sides) * 6.2832);
    const sinAngle = Math.sin((i / sides) * 6.2832);
    points.push(
      [cosAngle * (bottomRadius - 0.012), -height / 2 + 0.012, sinAngle * (bottomRadius - 0.012), 0.012],
      [cosAngle * (topRadius - 0.012), height / 2 - 0.012, sinAngle * (topRadius - 0.012), 0.012],
    );
  }
  const halfWidth = (bottomRadius + topRadius) * 0.44;
  return prepareBodyType({
    mass,
    size: [(bottomRadius + topRadius) * 0.95, height, (bottomRadius + topRadius) * 0.95],
    box: [[0, 0, 0, halfWidth, height / 2, halfWidth]],
    cylinderRings: [
      [-height / 2, bottomRadius],
      [height / 2, topRadius],
    ],
    contactPoints: points,
    ...options,
  });
};

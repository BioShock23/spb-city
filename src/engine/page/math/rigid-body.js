import { vectorLength } from '../../shared/math/vector-length.js';

/** досчитать инерцию, радиус и свойства по умолчанию типа тела */
export function prepareBodyType(bodyType) {
  const [width, height, depth] = bodyType.d;
  const mass = bodyType.m;
  const ballInertia = bodyType.ball ? (0.4 * mass * width * width) / 4 : 0;
  bodyType.ii = bodyType.ball
    ? [1 / ballInertia, 1 / ballInertia, 1 / ballInertia]
    : [
        12 / (mass * (height * height + depth * depth)),
        12 / (mass * (width * width + depth * depth)),
        12 / (mass * (width * width + height * height)),
      ];
  bodyType.pts = Float64Array.from((bodyType.pts || []).flat());
  bodyType.box = Float64Array.from((bodyType.box || []).flat());
  bodyType.cyl = Float64Array.from((bodyType.cyl || []).flat());
  bodyType.re ??= 0.2;
  bodyType.fr ??= 0.6;
  bodyType.bu ??= 1.8;
  bodyType.ad ??= 0.6;
  let radius = bodyType.ball ? width / 2 : 0;
  for (let i = 0; i < bodyType.pts.length; i += 4) {
    radius = Math.max(radius, vectorLength(bodyType.pts[i], bodyType.pts[i + 1], bodyType.pts[i + 2]) + bodyType.pts[i + 3]);
  }
  for (let i = 0; i < bodyType.cyl.length; i += 2) {
    radius = Math.max(radius, vectorLength(bodyType.cyl[i], bodyType.cyl[i + 1]));
  }
  bodyType.R = radius;
  if (bodyType.ball) {
    bodyType.pts = new Float64Array([0, 0, 0, width / 2]);
  }
  return bodyType;
}

export const makeBoxBodyType = (mass, width, height, depth, options = {}) => {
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
    m: mass,
    d: [width, height, depth],
    box: [[0, 0, 0, width / 2, height / 2, depth / 2]],
    pts: points,
    ...options,
  });
};

/** тип тела в форме цилиндра или усечённого конуса */
export const makeCylinderBodyType = (mass, bottomRadius, topRadius, height, options = {}) => {
  const points = [];
  const sides = options.n || 4;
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
    m: mass,
    d: [(bottomRadius + topRadius) * 0.95, height, (bottomRadius + topRadius) * 0.95],
    box: [[0, 0, 0, halfWidth, height / 2, halfWidth]],
    cyl: [
      [-height / 2, bottomRadius],
      [height / 2, topRadius],
    ],
    pts: points,
    ...options,
  });
};

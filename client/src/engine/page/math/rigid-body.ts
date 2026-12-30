import { vectorLength } from '../../shared/math/vector-length.ts';

/** Описание тела, каким его пишут в таблице предметов; prepareBodyType разворачивает списки в ряды чисел. */
export interface BodySpec {
  mass: number;
  size: number[];
  ball?: number;
  /** коробки: середина x, y, z и половины сторон */
  box?: number[][] | Float64Array;
  /** точки касания: x, y, z и радиус */
  contactPoints?: number[][] | Float64Array;
  /** кольца цилиндра: высота и радиус */
  cylinderRings?: number[][] | Float64Array;
  restitution?: number;
  friction?: number;
  buoyancy?: number;
  angularDamping?: number;
  /** насколько глубоко сидит в воде */
  draft?: number;
  impactSound?: string;
  isWindblown?: number;
  /** сколько точек касания по кругу у цилиндра */
  sides?: number;
  inverseInertia?: number[];
  boundingRadius?: number;
}

/** Готовый тип тела. */
export interface BodyType extends BodySpec {
  box: Float64Array;
  contactPoints: Float64Array;
  cylinderRings: Float64Array;
  restitution: number;
  friction: number;
  buoyancy: number;
  angularDamping: number;
  inverseInertia: number[];
  boundingRadius: number;
}

/** досчитать инерцию, радиус и свойства по умолчанию типа тела */
export function prepareBodyType(bodyType: BodySpec): BodyType {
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
  bodyType.contactPoints = Float64Array.from(((bodyType.contactPoints || []) as number[][]).flat());
  bodyType.box = Float64Array.from(((bodyType.box || []) as number[][]).flat());
  bodyType.cylinderRings = Float64Array.from(((bodyType.cylinderRings || []) as number[][]).flat());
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
  return bodyType as BodyType;
}

export const makeBoxBodyType = (mass: number, width: number, height: number, depth: number, options: Partial<BodySpec> = {}) => {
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
export const makeCylinderBodyType = (mass: number, bottomRadius: number, topRadius: number, height: number, options: Partial<BodySpec> = {}) => {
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

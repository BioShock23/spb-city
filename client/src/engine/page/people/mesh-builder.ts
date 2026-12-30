import { vectorLength } from '../../shared/math/vector-length.ts';
import { clampUnit } from '../../shared/math/scalar.ts';
import type { Flag } from '../../shared/math/scalar.ts';
import type { Vec3 } from '../../shared/math/vec3.ts';

export const smoothStep = (edge0: number, edge1: number, x: number) => {
  const t = clampUnit((x - edge0) / (edge1 - edge0));
  return t * t * (3 - 2 * t);
};

export const gaussianBump = (distance: number, width: number) => Math.exp(-(distance / width) * (distance / width));

export const peopleConstant22 = 22;

export const bodyColorSlot = {
  skin: 0,
  top: 1,
  pants: 2,
  hair: 3,
  shoes: 4,
  hat: 5,
  accessory: 6,
  lining: 7,
  dark: 8,
  light: 9,
  vest: 10,
  stripe: 11,
  belt: 12,
  legs: 13,
  glove: 14,
  band: 15,
};

export const bodyMaterial = {
  skin: 0,
  face: 1,
  hair: 2,
  coat: 3,
  denim: 4,
  puff: 5,
  knit: 6,
  leather: 7,
  gloss: 8,
  rubber: 9,
  tee: 10,
  screen: 11,
  umbrella: 12,
  lens: 13,
  plaid: 14,
  fur: 15,
  refl: 16,
  zip: 17,
  suit: 18,
  plain: 19,
  silk: 20,
  rib: 21,
  faceO: 22,
  faceK: 23,
  roll: 24,
};

/** точка кольца: x, y, z и, если есть, затенение от 0 до 1 */
export type SkinPoint = number[];

/** две кости и доля второй: у всей детали или своя у каждой точки */
export type BoneSource = number[] | ((point: SkinPoint) => number[]);

export interface SkinOptions {
  capStart?: Flag;
  capEnd?: Flag;
  /** затенение детали */
  ao?: number | ((point: SkinPoint) => number);
  /** кольца не замкнуты: полоса, а не труба */
  open?: Flag;
}

/** построитель сеток людей: кольца, коробки, трубки, сферы, колёса */
export class SkinMeshBuilder {
  declare positions: number[];
  declare normals: number[];
  declare paint: number[];
  declare b: number[];
  declare indices: number[];
  declare optionId: number;
  /** детская голова крупнее: толпа помечает такую сетку сама */
  declare kid?: Flag;
  /** сколько индексов без зонта: сухая погода рисует только их */
  declare dry?: number;
  constructor() {
    this.positions = [];
    this.normals = [];
    this.paint = [];
    this.b = [];
    this.indices = [];
    this.optionId = 0;
  }
  addVertex(point: number[], normal: number[], colorSlot: number, material: number, occlusion: number, bone: number[]) {
    this.positions.push(point[0], point[1], point[2]);
    this.normals.push(normal[0], normal[1], normal[2]);
    this.paint.push(colorSlot, material, occlusion, this.optionId);
    this.b.push(bone[0], bone[1], bone[2]);
    return this.positions.length / 3 - 1;
  }
  skin(
    rings: SkinPoint[][],
    colorSlot: number,
    material: number,
    bone: BoneSource,
    { capStart, capEnd, ao: occlusion = 1, open: isOpen }: SkinOptions = {},
  ) {
    const sides = rings[0].length;
    const ringCount = rings.length;
    const hasBoneFn = typeof bone == 'function';
    const hasOcclusionFn = typeof occlusion == 'function';
    const positions = this.positions;
    const normals = this.normals;
    const paint = this.paint;
    const bones = this.b;
    const option = this.optionId;
    const baseVertex = positions.length / 3;
    const indices = this.indices;
    const firstIndex = indices.length;
    const addPoint = (point: SkinPoint) => {
      const pointBone = hasBoneFn ? bone(point) : bone;
      let pointOcclusion = (hasOcclusionFn ? occlusion(point) : occlusion) * (point[3] ?? 1);
      pointOcclusion = pointOcclusion < 0.05 ? 0.05 : pointOcclusion > 1 ? 1 : pointOcclusion;
      positions.push(point[0], point[1], point[2]);
      normals.push(0, 0, 0);
      paint.push(colorSlot, material, pointOcclusion, option);
      bones.push(pointBone[0], pointBone[1], pointBone[2]);
      return positions.length / 3 - 1;
    };
    for (let i = 0; i < ringCount; i++) {
      const ring = rings[i];
      for (let j = 0; j < sides; j++) {
        addPoint(ring[j]);
      }
    }
    for (let i = 0, rowStart = baseVertex; i < ringCount - 1; i++, rowStart += sides) {
      for (let j = 0; j < (isOpen ? sides - 1 : sides); j++) {
        const next = j + 1 == sides ? 0 : j + 1;
        indices.push(rowStart + j, rowStart + next, rowStart + sides + next, rowStart + j, rowStart + sides + next, rowStart + sides + j);
      }
    }
    const ringCenters: number[][] = new Array(ringCount);
    for (let i = 0; i < ringCount; i++) {
      const ring = rings[i];
      let sumX = 0;
      let sumY = 0;
      let sumZ = 0;
      for (let j = 0; j < sides; j++) {
        const point = ring[j];
        sumX += point[0];
        sumY += point[1];
        sumZ += point[2];
      }
      ringCenters[i] = isOpen ? [0, sumY / sides, -0.02] : [sumX / sides, sumY / sides, sumZ / sides];
    }
    if (capStart) {
      const startCenter = addPoint(ringCenters[0]);
      for (let j = 0; j < sides; j++) {
        indices.push(startCenter, baseVertex + ((j + 1) % sides), baseVertex + j);
      }
    }
    if (capEnd) {
      const endCenter = addPoint(ringCenters[ringCount - 1]);
      const lastRow = baseVertex + (ringCount - 1) * sides;
      for (let j = 0; j < sides; j++) {
        indices.push(endCenter, lastRow + j, lastRow + ((j + 1) % sides));
      }
    }
    let orientation = 0;
    for (let f = firstIndex; f < indices.length; f += 3) {
      const ia = indices[f] * 3;
      const ib = indices[f + 1] * 3;
      const ic = indices[f + 2] * 3;
      const ax = positions[ia];
      const ay = positions[ia + 1];
      const az = positions[ia + 2];
      const abx = positions[ib] - ax;
      const aby = positions[ib + 1] - ay;
      const abz = positions[ib + 2] - az;
      const acx = positions[ic] - ax;
      const acy = positions[ic + 1] - ay;
      const acz = positions[ic + 2] - az;
      const nx = aby * acz - abz * acy;
      const ny = abz * acx - abx * acz;
      const nz = abx * acy - aby * acx;
      const center = ringCenters[Math.min(ringCount - 1, ((indices[f] - baseVertex) / sides) | 0)];
      orientation += nx * (ax - center[0]) + ny * (ay - center[1]) + nz * (az - center[2]);
      normals[ia] += nx;
      normals[ia + 1] += ny;
      normals[ia + 2] += nz;
      normals[ib] += nx;
      normals[ib + 1] += ny;
      normals[ib + 2] += nz;
      normals[ic] += nx;
      normals[ic + 1] += ny;
      normals[ic + 2] += nz;
    }
    orientation = orientation < 0 ? -1 : 1;
    for (let i = baseVertex * 3; i < normals.length; i += 3) {
      const nx = normals[i];
      const ny = normals[i + 1];
      const nz = normals[i + 2];
      const scale = orientation / (Math.sqrt(nx * nx + ny * ny + nz * nz) || 1);
      normals[i] = nx * scale;
      normals[i + 1] = ny * scale;
      normals[i + 2] = nz * scale;
    }
    return this;
  }
  box(
    x: number,
    y: number,
    z: number,
    width: number,
    height: number,
    depth: number,
    colorSlot: number,
    material: number,
    bone: BoneSource,
    occlusion = 1,
  ) {
    const getBone = typeof bone == 'function' ? bone : () => bone;
    const faces = [
      [
        [-1, 0, 1],
        [1, 0, 1],
        [1, 1, 1],
        [-1, 1, 1],
        [0, 0, 1],
      ],
      [
        [1, 0, -1],
        [-1, 0, -1],
        [-1, 1, -1],
        [1, 1, -1],
        [0, 0, -1],
      ],
      [
        [1, 0, 1],
        [1, 0, -1],
        [1, 1, -1],
        [1, 1, 1],
        [1, 0, 0],
      ],
      [
        [-1, 0, -1],
        [-1, 0, 1],
        [-1, 1, 1],
        [-1, 1, -1],
        [-1, 0, 0],
      ],
      [
        [-1, 1, 1],
        [1, 1, 1],
        [1, 1, -1],
        [-1, 1, -1],
        [0, 1, 0],
      ],
      [
        [-1, 0, -1],
        [1, 0, -1],
        [1, 0, 1],
        [-1, 0, 1],
        [0, -1, 0],
      ],
    ];
    for (const face of faces) {
      const quad = face.slice(0, 4).map((corner) => {
        const point = [x + (corner[0] * width) / 2, y + corner[1] * height, z + (corner[2] * depth) / 2];
        return this.addVertex(point, face[4], colorSlot, material, occlusion, getBone(point));
      });
      this.indices.push(quad[0], quad[1], quad[2], quad[0], quad[2], quad[3]);
    }
    return this;
  }
  /** труба по узлам: x, y, z и радиус */
  tube(path: number[][], colorSlot: number, material: number, bone: BoneSource, sides = 5, occlusion = 1) {
    const rings = path.map((node, i) => {
      const previous = path[Math.max(0, i - 1)];
      const next = path[Math.min(path.length - 1, i + 1)];
      let tangent = [next[0] - previous[0], next[1] - previous[1], next[2] - previous[2]];
      let magnitude = vectorLength(...(tangent as Vec3)) || 1;
      tangent = tangent.map((component) => component / magnitude);
      const helperAxis = Math.abs(tangent[1]) < 0.9 ? [0, 1, 0] : [1, 0, 0];
      let side = [
        helperAxis[1] * tangent[2] - helperAxis[2] * tangent[1],
        helperAxis[2] * tangent[0] - helperAxis[0] * tangent[2],
        helperAxis[0] * tangent[1] - helperAxis[1] * tangent[0],
      ];
      magnitude = vectorLength(...(side as Vec3));
      side = side.map((component) => component / magnitude);
      const binormal = [
        tangent[1] * side[2] - tangent[2] * side[1],
        tangent[2] * side[0] - tangent[0] * side[2],
        tangent[0] * side[1] - tangent[1] * side[0],
      ];
      return Array.from(
        {
          length: sides,
        },
        (unused, k) => {
          const angle = (k / sides) * 2 * Math.PI;
          const cosOffset = Math.cos(angle) * node[3];
          const sinOffset = Math.sin(angle) * node[3];
          return [
            node[0] + side[0] * cosOffset + binormal[0] * sinOffset,
            node[1] + side[1] * cosOffset + binormal[1] * sinOffset,
            node[2] + side[2] * cosOffset + binormal[2] * sinOffset,
          ];
        },
      );
    });
    return this.skin(rings, colorSlot, material, bone, {
      capStart: 1,
      capEnd: 1,
      ao: occlusion,
    });
  }
  blob(
    x: number,
    y: number,
    z: number,
    radiusX: number,
    radiusY: number,
    radiusZ: number,
    colorSlot: number,
    material: number,
    bone: BoneSource,
    sides = 8,
    stacks = 4,
    occlusion = 1,
  ) {
    const rings = [];
    for (let i = 0; i <= stacks; i++) {
      const polar = 0.12 + (i / stacks) * (Math.PI - 0.24);
      const sinPolar = Math.sin(polar);
      rings.push(makeSuperellipseRing(y - Math.cos(polar) * radiusY, x, z, radiusX * sinPolar, radiusZ * sinPolar, sides));
    }
    return this.skin(rings, colorSlot, material, bone, {
      capStart: 1,
      capEnd: 1,
      ao: occlusion,
    });
  }
  wheel(
    x: number,
    y: number,
    z: number,
    radius: number,
    width: number,
    colorSlot: number,
    material: number,
    bone: BoneSource,
    segments = 10,
  ) {
    const rings = [
      [radius * 0.7, -width / 2],
      [radius, -width / 2],
      [radius, width / 2],
      [radius * 0.7, width / 2],
    ].map(([ringRadius, axisOffset]) =>
      Array.from(
        {
          length: segments,
        },
        (unused, k) => {
          const angle = (k / segments) * 2 * Math.PI;
          return [x + axisOffset, y + Math.cos(angle) * ringRadius, z + Math.sin(angle) * ringRadius];
        },
      ),
    );
    return this.skin(rings, colorSlot, material, bone, {
      capStart: 1,
      capEnd: 1,
    });
  }
}

export const makeSuperellipseRing = (y: number, centerX: number, centerZ: number, radiusX: number, radiusZ: number, sides = 12, squareness = 2) => {
  const ring = [];
  const exponent = 2 / squareness;
  for (let i = 0; i < sides; i++) {
    const angle = (i / sides) * 2 * Math.PI;
    const sinAngle = Math.sin(angle);
    const cosAngle = Math.cos(angle);
    ring.push([
      centerX + Math.sign(sinAngle) * Math.abs(sinAngle) ** exponent * radiusX,
      y,
      centerZ + Math.sign(cosAngle) * Math.abs(cosAngle) ** exponent * radiusZ,
    ]);
  }
  return ring;
};

/** эрмитов сплайн по таблице опорных строк */
export const makeSpline = (keys: number[][]) => {
  const keyCount = keys.length;
  const columnCount = keys[0].length;
  const slopes = keys.map((row, i) =>
    row.map((cell, column) => {
      const previous = keys[Math.max(0, i - 1)];
      const next = keys[Math.min(keyCount - 1, i + 1)];
      return column ? (next[column] - previous[column]) / (next[0] - previous[0]) : 0;
    }),
  );
  const result: number[] = [];
  let lastX = NaN;
  return (x: number) => {
    if (x === lastX) {
      return result;
    }
    lastX = x;
    x = clampUnit(x, keys[0][0], keys[keyCount - 1][0]);
    let index = 1;
    for (; index < keyCount - 1 && x > keys[index][0];) {
      index++;
    }
    const from = keys[index - 1];
    const to = keys[index];
    const span = to[0] - from[0];
    const t = (x - from[0]) / span;
    const t2 = t * t;
    const t3 = t2 * t;
    const h00 = 2 * t3 - 3 * t2 + 1;
    const h10 = t3 - 2 * t2 + t;
    const h01 = 3 * t2 - 2 * t3;
    const h11 = t3 - t2;
    for (let column = 1; column < columnCount; column++) {
      result[column - 1] =
        h00 * from[column] + h10 * span * slopes[index - 1][column] + h01 * to[column] + h11 * span * slopes[index][column];
    }
    return result;
  };
};

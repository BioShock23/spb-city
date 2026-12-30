import { Matrix3, Matrix4, Quaternion, Vector3 } from 'three';
import { DEG_TO_RAD } from '../../../shared/people/pose.ts';
import { lerp } from '../../../shared/math/scalar.ts';
import { eulerScratch, makePersonModel, pointScratch } from '../../people/figure.ts';
import type { BufferGeometry } from 'three';
import type { Vec3 } from '../../../shared/math/vec3.ts';
import type { PersonSpec } from './stage.ts';
import type { UvRect } from './texture-atlas.ts';

const quaternion = new Quaternion();

const scaleVector = new Vector3();

/** положение в метрах, поворот в градусах */
export interface Placement {
  x?: number;
  y?: number;
  z?: number;
  /** курс */
  a?: number;
  pitch?: number;
  roll?: number;
  /** одно число или по осям */
  scale?: number | number[];
}

/** матрица из положения, поворота в градусах и масштаба */
export const composeTransform = (spec: Placement = {}, target = new Matrix4()) =>
  target.compose(
    pointScratch.set(spec.x || 0, spec.y || 0, spec.z || 0),
    quaternion.setFromEuler(
      eulerScratch.set((spec.pitch || 0) * DEG_TO_RAD, -(spec.a || 0) * DEG_TO_RAD, (spec.roll || 0) * DEG_TO_RAD, 'YXZ'),
    ),
    Array.isArray(spec.scale) ? scaleVector.set(...(spec.scale as Vec3)) : scaleVector.setScalar(spec.scale || 1),
  );

/** общая сетка сценки, растёт, пока та строится */
export interface MeshBuffers {
  positions: number[];
  normals: number[];
  colors: number[];
  /** по три числа: две кости и доля второй */
  boneAttr: number[];
  uvs: number[];
  indices: number[];
  airIndices: number[];
}

export const createMeshBuffers = (): MeshBuffers => ({
  positions: [],
  normals: [],
  colors: [],
  boneAttr: [],
  uvs: [],
  indices: [],
  airIndices: [],
});

/** к каким костям привязана точка: две кости и доля второй */
export type SkinVertex = (point: number[]) => number[];

/** дописывает готовую модель, перекрашивая её белые места */
export const appendGeometry = (
  buffers: MeshBuffers,
  geometry: BufferGeometry,
  skinVertex: SkinVertex,
  matrix: Matrix4,
  tintColor: number[] | undefined,
  targetIndices: number[],
) => {
  const { positions, normals, colors, boneAttr, uvs } = buffers;
  const srcPositions = geometry.attributes.position.array;
  const srcNormals = geometry.attributes.normal.array;
  const srcColors = geometry.attributes.color.array;
  const baseVertex = positions.length / 3;
  const vertex = new Vector3();
  const normalMatrix = matrix && new Matrix3().getNormalMatrix(matrix);
  for (let i = 0; i < srcPositions.length; i += 3) {
    const skin = skinVertex([srcPositions[i], srcPositions[i + 1], srcPositions[i + 2]]);
    vertex.set(srcPositions[i], srcPositions[i + 1], srcPositions[i + 2]);
    if (matrix) {
      vertex.applyMatrix4(matrix);
    }
    positions.push(vertex.x, vertex.y, vertex.z);
    vertex.set(srcNormals[i], srcNormals[i + 1], srcNormals[i + 2]);
    if (normalMatrix) {
      vertex.applyMatrix3(normalMatrix).normalize();
    }
    normals.push(vertex.x, vertex.y, vertex.z);
    const colorOffset = (i / 3) * 4;
    const isTintable = tintColor && srcColors[colorOffset + 3] < 0.2 && srcColors[colorOffset] > 0.98 && srcColors[colorOffset + 1] > 0.98;
    colors.push(
      ...(isTintable
        ? [...tintColor, 0.1]
        : [srcColors[colorOffset], srcColors[colorOffset + 1], srcColors[colorOffset + 2], srcColors[colorOffset + 3]]),
    );
    boneAttr.push(skin[0], skin[1], skin[2]);
    uvs.push(-1, -1);
  }
  for (const index of geometry.index!.array) {
    targetIndices.push(index + baseVertex);
  }
};

/** дописывает тело человека, его кости начинаются с firstBone */
export const appendPerson = (buffers: MeshBuffers, bodySpec: PersonSpec, firstBone: number) => {
  const { positions, normals, colors, boneAttr, uvs, indices } = buffers;
  const [body, palette, styleCode] = makePersonModel(bodySpec);
  const baseVertex = positions.length / 3;
  const vertexCount = body.positions.length / 3;
  for (let i = 0; i < vertexCount; i++) {
    const i3 = i * 3;
    const i4 = i * 4;
    const rgb = palette[body.paint[i4]] || [0, 0, 0];
    positions.push(body.positions[i3], body.positions[i3 + 1], body.positions[i3 + 2]);
    normals.push(body.normals[i3], body.normals[i3 + 1], body.normals[i3 + 2]);
    if (bodySpec.cast) {
      const shade = 0.4 + 0.6 * body.paint[i4 + 2];
      colors.push(rgb[0] * shade, rgb[1] * shade, rgb[2] * shade, 0.12);
    } else {
      colors.push(rgb[0], rgb[1], rgb[2], body.paint[i4 + 2]);
    }
    boneAttr.push(
      (body.b[i3] > 19 ? body.b[i3] - 7 : body.b[i3]) + firstBone,
      (body.b[i3 + 1] > 19 ? body.b[i3 + 1] - 7 : body.b[i3 + 1]) + firstBone,
      body.b[i3 + 2],
    );
    if (bodySpec.cast) {
      uvs.push(-1, -1);
    } else {
      uvs.push(-2 - body.paint[i4 + 1], styleCode);
    }
  }
  for (const index of body.indices) {
    indices.push(index + baseVertex);
  }
};

interface Board {
  matrix: Matrix4;
  boneIndex: number;
  width: number;
  height: number;
  uvRect?: UvRect;
  rgb: number[];
  glow: number;
}

/** дописывает одну сторону плоской таблички */
export const appendPanelSide = (buffers: MeshBuffers, side: number, { matrix, boneIndex, width, height, uvRect, rgb, glow }: Board) => {
  const { positions, normals, colors, boneAttr, uvs, indices } = buffers;
  const baseVertex = positions.length / 3;
  const normal = new Vector3(0, 0, side).transformDirection(matrix);
  for (const [cornerX, cornerY] of [
    [-1, 0],
    [1, 0],
    [1, 1],
    [-1, 1],
  ]) {
    const corner = new Vector3(((cornerX * width) / 2) * side, cornerY * height, side < 0 ? -0.004 : 0).applyMatrix4(matrix);
    positions.push(corner.x, corner.y, corner.z);
    normals.push(normal.x, normal.y, normal.z);
    colors.push(...rgb, glow);
    boneAttr.push(boneIndex, boneIndex, 0);
    const uFraction = (cornerX + 1) / 2;
    uvs.push(uvRect ? lerp(uvRect[0], uvRect[2], uFraction) : -1, uvRect ? lerp(uvRect[3], uvRect[1], cornerY) : -1);
  }
  indices.push(baseVertex, baseVertex + 1, baseVertex + 2, baseVertex, baseVertex + 2, baseVertex + 3);
};

import { BufferAttribute, InstancedBufferGeometry } from 'three';
import type { BufferGeometry } from 'three';
import type { DrawProp } from '../../../shared/geometry/prop-shape.ts';

/** к каким костям привязана точка: две кости и доля второй */
export type SkinOf = (point: number[]) => number[];

/** узор шерсти в точке: доля белого и сдвиг полос; 0 оставляет цвет модели */
export type MarkOf = ((point: number[]) => number[]) | 0;

export type SkinnedPart = [BufferGeometry, SkinOf, MarkOf];

/** рисует часть тела и запоминает её кости и узор */
export type AddPart = (draw: DrawProp, skinOf: SkinOf, markOf: MarkOf) => void;

/** кольцо поперёк тела */
export const catRingXY = (x: number, y: number, z: number, halfWidth: number, halfHeight: number, sides: number) => {
  const ring = [];
  for (let i = 0; i < sides; i++) {
    const angle = ((i + 0.5) / sides) * 6.2832;
    ring.push([x + Math.cos(angle) * halfWidth, y + Math.sin(angle) * halfHeight, z]);
  }
  return ring;
};

/** кольцо поперёк лапы */
export const catRingXZ = (x: number, y: number, z: number, halfWidth: number, halfDepth: number, sides: number) => {
  const ring = [];
  for (let i = 0; i < sides; i++) {
    const angle = ((i + 0.5) / sides) * 6.2832;
    ring.push([x + Math.cos(angle) * halfWidth, y, z + Math.sin(angle) * halfDepth]);
  }
  return ring;
};

/** склеивает части в инстансную геометрию с костями */
export function mergeSkinnedParts(parts: SkinnedPart[]) {
  const positions = [];
  const normals = [];
  const colors = [];
  const bones = [];
  const indices = [];
  for (const [part, skinOf, markOf] of parts) {
    const partPositions = part.attributes.position.array;
    const partNormals = part.attributes.normal.array;
    const partColors = part.attributes.color.array;
    const firstVertex = positions.length / 3;
    for (let i = 0; i < partPositions.length; i += 3) {
      const point = [partPositions[i], partPositions[i + 1], partPositions[i + 2]];
      const colorOffset = (i / 3) * 4;
      positions.push(...point);
      normals.push(partNormals[i], partNormals[i + 1], partNormals[i + 2]);
      if (markOf) {
        const mark = markOf(point);
        colors.push(mark[0], mark[1], 0, 0);
      } else {
        colors.push(partColors[colorOffset], partColors[colorOffset + 1], partColors[colorOffset + 2], partColors[colorOffset + 3]);
      }
      bones.push(...skinOf(point));
    }
    for (const index of part.index!.array) {
      indices.push(index + firstVertex);
    }
  }
  const geometry = new InstancedBufferGeometry();
  const setFloatAttribute = (attributeName: string, values: number[], itemSize: number) =>
    geometry.setAttribute(attributeName, new BufferAttribute(new Float32Array(values), itemSize));
  setFloatAttribute('position', positions, 3);
  setFloatAttribute('normal', normals, 3);
  setFloatAttribute('color', colors, 4);
  setFloatAttribute('aB', bones, 3);
  geometry.setIndex(indices);
  geometry.instanceCount = 0;
  return geometry;
}

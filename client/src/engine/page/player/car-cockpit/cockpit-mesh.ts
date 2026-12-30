import type { Flag } from '../../../shared/math/scalar.ts';

/** библиотека three, которую передают параметром */
export type ThreeLibrary = typeof import('three');

/** ставит точку детали на место; направление только поворачивает */
export type PartTransform = (point: number[], isDirection?: Flag) => number[];

export interface CockpitMesh {
  positions: number[];
  normals: number[];
  colors: number[];
  partCoords: number[];
  indices: number[];
  partId: number;
  materialId: number;
  paintColor: number[];
  partTransform: PartTransform | null;
}

/** копилка вершин салона: partId выбирает матрицу детали в шейдере, partTransform ставит деталь на место */
export const createCockpitMesh = (): CockpitMesh => ({
  positions: [],
  normals: [],
  colors: [],
  partCoords: [],
  indices: [],
  partId: 0,
  materialId: 0,
  paintColor: [0.05, 0.05, 0.055],
  partTransform: null,
});

export function setPaint(mesh: CockpitMesh, color: number[], material: number) {
  mesh.paintColor = color;
  mesh.materialId = material;
}

/** добавляет вершину текущей краской и возвращает её номер */
export function addVertex(mesh: CockpitMesh, point: number[], normal: number[], u = 0, v = 0) {
  const { positions, paintColor, partTransform } = mesh;
  if (partTransform) {
    point = partTransform(point);
    normal = partTransform(normal, 1);
  }
  positions.push(point[0], point[1], point[2]);
  mesh.normals.push(normal[0], normal[1], normal[2]);
  mesh.colors.push(paintColor[0], paintColor[1], paintColor[2], mesh.materialId);
  mesh.partCoords.push(mesh.partId, u, v);
  return positions.length / 3 - 1;
}

export function createCockpitGeometry(THREE: ThreeLibrary, mesh: CockpitMesh) {
  const geometry = new THREE.BufferGeometry();
  for (const [attributeName, attributeArray, itemSize] of [
    ['position', mesh.positions, 3],
    ['normal', mesh.normals, 3],
    ['color', mesh.colors, 4],
    ['aT', mesh.partCoords, 3],
  ] as [string, number[], number][]) {
    geometry.setAttribute(attributeName, new THREE.BufferAttribute(new Float32Array(attributeArray), itemSize));
  }
  geometry.setIndex(mesh.indices);
  return geometry;
}

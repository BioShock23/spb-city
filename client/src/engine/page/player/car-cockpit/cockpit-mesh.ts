// @ts-nocheck
/** копилка вершин салона: partId выбирает матрицу детали в шейдере, partTransform ставит деталь на место */
export const createCockpitMesh = () => ({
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

export function setPaint(mesh, color: number[], material: number) {
  mesh.paintColor = color;
  mesh.materialId = material;
}

/** добавляет вершину текущей краской и возвращает её номер */
export function addVertex(mesh, point, normal, u = 0, v = 0) {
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

export function createCockpitGeometry(THREE, mesh) {
  const geometry = new THREE.BufferGeometry();
  for (const [attributeName, attributeArray, itemSize] of [
    ['position', mesh.positions, 3],
    ['normal', mesh.normals, 3],
    ['color', mesh.colors, 4],
    ['aT', mesh.partCoords, 3],
  ]) {
    geometry.setAttribute(attributeName, new THREE.BufferAttribute(new Float32Array(attributeArray), itemSize));
  }
  geometry.setIndex(mesh.indices);
  return geometry;
}

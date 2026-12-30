import { POSITION_SCALE } from '../tile-geometry.ts';
import type { TileMeshBuilder } from '../tile-geometry.ts';

let triangleSortBuffer = new Uint32Array(65536);

/** сортирует треугольники по размеру для уровней детализации */
export const sortTrianglesBySize = (mesh: TileMeshBuilder, buildingEnd: number, totalEnd: number) => {
  const indices = mesh.indices.a;
  const positions = mesh.positions;
  const normals = mesh.normals;
  const areaUnit = 4 * POSITION_SCALE ** 4;
  if (triangleSortBuffer.length < totalEnd) {
    triangleSortBuffer = new Uint32Array((totalEnd * 1.3) | 0);
  }
  const sizeClass = new Uint8Array(totalEnd / 3);
  for (let i = 0; i < totalEnd; i += 3) {
    const ia = indices[i] * 4;
    const ib = indices[i + 1] * 4;
    const ic = indices[i + 2] * 4;
    const ux = positions[ib] - positions[ia];
    const uy = positions[ib + 1] - positions[ia + 1];
    const uz = positions[ib + 2] - positions[ia + 2];
    const wx = positions[ic] - positions[ia];
    const wy = positions[ic + 1] - positions[ia + 1];
    const wz = positions[ic + 2] - positions[ia + 2];
    const nx = uy * wz - uz * wy;
    const ny = uz * wx - ux * wz;
    const nz = ux * wy - uy * wx;
    const areaSq = (nx * nx + ny * ny + nz * nz) / areaUnit;
    sizeClass[i / 3] =
      areaSq < 2.56
        ? 0
        : areaSq < (i < buildingEnd ? 144 : 64) && Math.abs(normals[ia + 1]) < 45
          ? 1
          : i < buildingEnd && areaSq < 900
            ? 2
            : 3;
  }
  if (mesh.voLod) for (let k = 0; k < mesh.voLod.length; k += 2)
    sizeClass[mesh.voLod[k]] = mesh.voLod[k + 1];
  let written = 0;
  const appendClass = (from: number, to: number, wanted: number) => {
    for (let i = from; i < to; i += 3) {
      if (sizeClass[i / 3] == wanted) {
        triangleSortBuffer[written] = indices[i];
        triangleSortBuffer[written + 1] = indices[i + 1];
        triangleSortBuffer[written + 2] = indices[i + 2];
        written += 3;
      }
    }
    return written;
  };
  appendClass(buildingEnd, totalEnd, 0);
  const groundEnd = appendClass(buildingEnd, totalEnd, 1);
  const largeEnd = appendClass(0, buildingEnd, 0);
  const mediumEnd = appendClass(0, buildingEnd, 1);
  const smallEnd = appendClass(0, buildingEnd, 2);
  appendClass(0, buildingEnd, 3);
  appendClass(buildingEnd, totalEnd, 2);
  const coarseEnd = written;
  appendClass(buildingEnd, totalEnd, 3);
  indices.set(triangleSortBuffer.subarray(0, totalEnd));
  return [groundEnd, largeEnd, mediumEnd, smallEnd, coarseEnd];
};

// @ts-nocheck
import { MERGED_MESH_PARAMS, viewMeshBuffer } from '../../shared/geometry/mesh-unpack.ts';

export const addStaticMeshes = (three, descriptors, addMesh) =>
  descriptors.map(({ x, z, b: box, counts, buffer }) => {
    const [positions, normals, colors, uvs, indices] = viewMeshBuffer(counts, buffer);
    const geometry = new three.BufferGeometry();
    for (const [attributeName, column, size] of [
      ['aP', positions, 4],
      ['aN', normals, 4],
      ['aK', colors, 4],
      ['aT', uvs, 2],
    ]) {
      geometry.setAttribute(attributeName, new three.BufferAttribute(column, size));
    }
    geometry.setIndex(new three.BufferAttribute(indices, 1));
    const mesh = addMesh(geometry, new three.Vector3(x, MERGED_MESH_PARAMS.originY, z));
    mesh.userData.on = true;
    mesh.userData.bounds = box;
    return mesh;
  });

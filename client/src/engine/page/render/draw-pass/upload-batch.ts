// @ts-nocheck
import { uploadBatch } from '../mesh-registry.ts';
import { selection, sortKeys, drawnMeshes } from './mesh-selection.ts';

export const savedDrawRanges = [];

/** ставит в конец меши, чья геометрия ещё загружается: рисуются с нулевой длиной */
export const addUploadBatch = () => {
  for (const mesh of uploadBatch) {
    if (!hasSameGeometry(drawnMeshes, mesh)) {
      const drawRange = mesh.geometry.drawRange;
      savedDrawRanges.push([drawRange, drawRange.count]);
      drawRange.count = 0;
      {
        const meshInfo = mesh.userData;
        mesh.material = meshInfo.mainMaterial.userData.ok.r || !meshInfo.liteMaterial ? meshInfo.mainMaterial : meshInfo.liteMaterial;
      }
      sortKeys[selection.drawnCount] = 9000000 * 8192 + selection.drawnCount;
      drawnMeshes.push(mesh);
      selection.drawnCount++;
    }
  }
};

const hasSameGeometry = (meshList, mesh) => {
  for (let i = 0; i < meshList.length; i++) {
    if (meshList[i].geometry === mesh.geometry) {
      return true;
    }
  }
  return false;
};

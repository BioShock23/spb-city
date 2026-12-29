// @ts-nocheck
import { Mesh } from 'three';
import { wallFragment, wallVertex } from '../../shaders/wall.ts';
import { isAppleDesktop } from '../webgl-renderer.ts';
import { createMaterial } from '../materials.ts';
import { tiles } from '../../tiles/tile-streaming.ts';
import { postProcessingState } from '../post-processing.ts';
import { horizonOcclusion } from '../draw-pass.ts';

let depthPrepassMaterial = null;

/** ставит ближние стены первыми только в глубину */
export const addDepthPrepass = (drawList) => {
  if (
    !(horizonOcclusion.prepassDistance === 0 || postProcessingState.usesInlineGrade || isAppleDesktop) &&
    (depthPrepassMaterial ||
      (depthPrepassMaterial = createMaterial(
        wallVertex,
        wallFragment,
        {},
        {
          defines: `#define LITE
#define DEPTH
`,
          colorWrite: false,
          polygonOffset: true,
          polygonOffsetFactor: 1,
          polygonOffsetUnits: 1,
        },
      )),
    depthPrepassMaterial.userData.ok.isReady)
  ) {
    for (const tile of tiles.values()) {
      const wallMesh = tile.w;
      if (
        !wallMesh ||
        !tile.cullBox ||
        !tile.isReady ||
        tile.isOccluded ||
        wallMesh.userData.z > (horizonOcclusion.prepassDistance ?? 500) ||
        !wallMesh.geometry.instanceCount
      ) {
        continue;
      }
      const prepassMesh = (wallMesh.userData.prepassMesh ||= Object.assign(new Mesh(wallMesh.geometry, depthPrepassMaterial), {
        frustumCulled: false,
        matrixAutoUpdate: false,
      }));
      const matrixElements = prepassMesh.matrixWorld.elements;
      const origin = wallMesh.userData.uO;
      matrixElements[12] = origin.x;
      matrixElements[13] = origin.y;
      matrixElements[14] = origin.z;
      drawList.push(prepassMesh);
    }
  }
};

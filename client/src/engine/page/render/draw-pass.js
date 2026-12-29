import { createHorizonOcclusion } from './occlusion.js';
import { createDrawBatcher } from './draw-batching.js';
import { sharedUniforms } from './shared-uniforms.js';
import { renderer } from './webgl-renderer.js';
import { isCarShaderReady } from './materials.js';
import { drawGate } from './shader-queue.js';
import { qualityLevel } from '../boot/quality-level.js';
import { mobileShadowCascades, streamingShadowCascades } from './shadow-maps.js';
import { scene } from './mesh-registry.js';
import { tileStreamingState } from '../tiles/tile-streaming.js';
import { camera, gpuProfiler } from './render-frame.js';
import { postProcessingState } from './post-processing.js';
import { landmarkEntries, setLandmarkLevel } from '../landmarks/landmark-lod.js';
import { readFrustumPlanes } from './draw-pass/view-frustum.js';
import { addDepthPrepass } from './draw-pass/depth-prepass.js';
import { selection, selectMeshes, sortKeys, drawnMeshes } from './draw-pass/mesh-selection.js';
import { addUploadBatch, savedDrawRanges } from './draw-pass/upload-batch.js';

let sceneChildren;

export let horizonOcclusion = null;

let drawBatcher;

export let batchState;

let packDrawList;

export function startDrawPass() {
  sceneChildren = scene.children;
  drawBatcher = createDrawBatcher(renderer, sharedUniforms);
  batchState = drawBatcher.batchStats;
  packDrawList = drawBatcher.pack;
}

const drawList = [];

const packedList = [];

/** отбирает и рисует меши прохода: тень d, отражение r, экран m */
export function drawPass(pass, passCamera, cascadeIndex = 0) {
  const shadowCasterFilter = pass == 'd' ? streamingShadowCascades.casterFilter || mobileShadowCascades.casterFilter : 0;
  if (pass != 'd') {
    const mainPosition = pass == 'r' ? camera.position : passCamera.position;
    const cameraPosition = passCamera.position;
    (horizonOcclusion ||= createHorizonOcclusion(tileStreamingState.city)).eye(
      mainPosition.x,
      -mainPosition.z,
      mainPosition.y,
      !horizonOcclusion.off && Math.abs(mainPosition.x - cameraPosition.x) + Math.abs(mainPosition.z - cameraPosition.z) < 0.5,
    );
  }
  readFrustumPlanes();
  selectMeshes(pass, passCamera, cascadeIndex, shadowCasterFilter);
  savedDrawRanges.length = 0;
  if (pass == 'm') {
    addUploadBatch();
  }
  const drawnCount = selection.drawnCount;
  const orderedKeys = sortKeys.subarray(0, drawnCount).sort();
  const packedMeshes = packedList;
  const orderedMeshes = drawList;
  packedMeshes.length = orderedMeshes.length = 0;
  if (pass == 'm') {
    addDepthPrepass(orderedMeshes);
  }
  for (let i = 0; i < drawnCount; i++) {
    orderedMeshes.push(drawnMeshes[orderedKeys[i] % 8192]);
  }
  if (mobileShadowCascades.on) {
    mobileShadowCascades.cut(orderedMeshes);
  } else if (streamingShadowCascades.on) {
    streamingShadowCascades.cut(orderedMeshes);
  }
  if (batchState.log) {
    batchState.log(pass, cascadeIndex, orderedMeshes);
  }
  if (pass != 'd') {
    for (const sceneChild of sceneChildren) {
      const geometry = sceneChild.geometry;
      if (
        sceneChild.visible &&
        geometry.instanceCount !== 0 &&
        geometry.drawRange.count &&
        (!sceneChild.material.fxc || isCarShaderReady()) &&
        sceneChild.material.userData.ok.isReady
      ) {
        orderedMeshes.push(sceneChild);
      }
    }
  }
  if (gpuProfiler && gpuProfiler.only) {
    gpuProfiler.cut(orderedMeshes);
  }
  packDrawList(packedMeshes, orderedMeshes);
  scene.children = packedMeshes;
  renderer.sortObjects = false;
  renderer.render(scene, passCamera);
  renderer.sortObjects = true;
  scene.children = sceneChildren;
  for (const [drawRange, savedCount] of savedDrawRanges) {
    drawRange.count = savedCount;
  }
}

export const drawMobilePanorama = (pass, passCamera) => {
  if (!drawGate || qualityLevel || !postProcessingState.usesInlineGrade) {
    return drawPass(pass, passCamera);
  }
  drawGate.begin();
  drawPanorama(pass, passCamera);
  return drawGate.end();
};

export const drawPanorama = (pass, passCamera) => {
  for (const landmark of landmarkEntries) {
    if (!setLandmarkLevel(landmark, Math.max(landmark.level, 2))) {
      setLandmarkLevel(landmark, landmark.level);
    }
  }
  drawPass(pass, passCamera);
  for (const landmark of landmarkEntries) {
    setLandmarkLevel(landmark, landmark.level);
  }
};

export const farShaderDistances = {
  buildings: 260,
  g: -1,
};

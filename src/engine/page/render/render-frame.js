import { PerspectiveCamera } from 'three';
import { reportStage } from '../boot/telemetry.js';
import { TopDownAmbientMap } from './ambient-map.js';
import { createGpuProfiler } from '../boot/gpu-profile.js';
import { createOcclusionProbe } from './occlusion-queries.js';
import { stepSky, weather } from '../weather/day-state.js';
import { sharedUniforms } from './shared-uniforms.js';
import { gl, inlineGrade, isMobile, mustCompileInSequence, renderer } from './webgl-renderer.js';
import { calmFrames, gpuFences, sequentialJob } from './shader-queue.js';
import { qualityLevel, requestedQuality } from '../boot/quality-level.js';
import { drawShadows } from './shadow-maps.js';
import { scheduleUploads } from './mesh-registry.js';
import { detailTiles, tiles } from '../tiles/tile-streaming.js';
import { leanMode } from '../tiles/visibility.js';
import { placementState, player } from '../player/placement.js';
import { playerCar } from '../player/vehicle-modes.js';
import { nearestLimit } from './render-frame/near-limit.js';
import { rideState } from '../player/ride-mode.js';
import { renderMetro } from '../player/metro-mode.js';
import { postPipeline, postProcessingState, runScreenPass } from './post-processing.js';
import { drawPass } from './draw-pass.js';
import { clamp } from '../../shared/math/scalar.js';
import { targetFov, stepFov, aimCamera } from './render-frame/camera-pose.js';
import { chooseInlineGrade, stepGpuProfiler, updateVisibleWorld } from './render-frame/frame-setup.js';
import { stepSea, placeBoatMesh, stepWaterEffects } from './render-frame/water-step.js';
import { stepReflection } from './render-frame/reflection-step.js';
import { drawInlineGraded, drawPostProcessed, gradeSettings, fillGrade } from './render-frame/main-pass.js';

export { gradeSettings, targetFov };

export const renderFrameState = {
  waterEffects: undefined,
  waterSpray: undefined,
  waterMesh: undefined,
  skyMesh: undefined,
  framesSinceReset: 0,
  shouldSnapFov: 1,
};

export const camera = new PerspectiveCamera(68, 1, 0.2, 30000);

export let reflectionCamera;

export let waterProbe;

let ambientMap;

export let gpuProfiler;

export function startRenderFrame() {
  reflectionCamera = camera.clone();
  camera.rotation.order = reflectionCamera.rotation.order = 'YXZ';
  waterProbe = createOcclusionProbe(gl, gpuFences, () => !!sequentialJob || !!calmFrames);
  ambientMap = new TopDownAmbientMap(renderer, sharedUniforms, runScreenPass, drawPass, isMobile);
  gpuProfiler =
    !isMobile || inlineGrade
      ? createGpuProfiler({
          renderer,
          desk: !isMobile,
          getLevel: () => requestedQuality,
          send: (report) =>
            reportStage(
              'gpu',
              report +
                (leanMode.on ? '-k' + (gl.slowG ? 2 : 1) : '') +
                (isMobile ? (mustCompileInSequence ? '-n' : '-p') + Math.min(9999, innerWidth) + 'x' + innerHeight : ''),
            ),
          parts: () => ({
            sky: renderFrameState.skyMesh,
            water: renderFrameState.waterMesh,
          }),
        })
      : null;
}

/** рисует кадр: камера, видимость, тени, отражение, сцена, обработка */
export function renderFrame(dt) {
  stepSky(dt);
  chooseInlineGrade(dt);
  stepGpuProfiler();
  if (placementState.playerMode == 'sub') {
    return renderMetro();
  }
  if (gpuProfiler && gpuProfiler.activePhase == 'x') {
    gpuProfiler.a('x');
  }
  renderFrameState.framesSinceReset++;
  waterProbe.step();
  stepSea();
  const cameraHeight = placementState.playerMode == 'plane' ? rideState.camera.y : player.cameraHeight;
  camera.near = reflectionCamera.near = clamp((cameraHeight - 6) * 0.04, 0.12, nearestLimit());
  camera.far = reflectionCamera.far = cameraHeight > 60 ? 42000 : 14000;
  stepFov(dt);
  const pose = aimCamera(dt, cameraHeight);
  if (placementState.playerMode == 'car') {
    playerCar.draw(dt, camera);
  }
  updateVisibleWorld();
  placeBoatMesh();
  scheduleUploads();
  stepWaterEffects(dt);
  weather.car = placementState.playerMode == 'car';
  weather.step(dt, pose.position);
  weather.lit();
  sharedUniforms.uFast.value = qualityLevel ? 0 : 1;
  sharedUniforms.uCam.value.copy(pose.position);
  sharedUniforms.uClip.value = 0;
  renderer.setClearColor(16777215, 1);
  if (gpuProfiler) {
    gpuProfiler.a('t');
  }
  drawShadows();
  if (gpuProfiler) {
    gpuProfiler.z('t');
  }
  ambientMap.step(renderFrameState.framesSinceReset, player.x, player.y, tiles.size * 1000 + detailTiles.size);
  stepReflection(pose);
  postPipeline.jitterCamera(camera);
  sharedUniforms.uVP.value.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse);
  sharedUniforms.uIVP.value.copy(sharedUniforms.uVP.value).invert();
  if (placementState.playerMode == 'car') {
    playerCar.updateViewProjection();
  }
  weather.show(true);
  if (renderFrameState.waterSpray) {
    renderFrameState.waterSpray.show();
  }
  fillGrade();
  if (postProcessingState.usesInlineGrade) {
    drawInlineGraded(dt);
  } else {
    drawPostProcessed(dt, pose);
  }
}

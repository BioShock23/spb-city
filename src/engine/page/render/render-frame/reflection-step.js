import { tileIndexAt } from '../../../shared/city/grid.js';
import { gs } from '../../ui/graphics-settings.js';
import { photoLook } from '../../camera/film-look.js';
import { applyObliqueClipPlane, clipState } from '../reflection.js';
import { currentSky, weather } from '../../weather/day-state.js';
import { sharedUniforms } from '../shared-uniforms.js';
import { gl, inlineGrade, isAppleDesktop, isMobile, renderHeight, renderer, webglRendererState } from '../webgl-renderer.js';
import { isLightDesktop, qualityLevel } from '../../boot/quality-level.js';
import { tileStreamingState } from '../../tiles/tile-streaming.js';
import { placementState, player } from '../../player/placement.js';
import { floodState } from '../../water/flood.js';
import { postPipeline } from '../post-processing.js';
import { drawMobilePanorama, drawPanorama, drawPass } from '../draw-pass.js';
import { videoRecorder } from '../../cinema/trailer-session.js';
import { landmarkEntries, setLandmarkLevel } from '../../landmarks/landmark-lod.js';
import { renderFrameState, camera, reflectionCamera, waterProbe, gpuProfiler } from '../render-frame.js';

const isWaterNearPlayer = () => {
  for (let rowOffset = -1; rowOffset < 2; rowOffset++) {
    for (let columnOffset = -1; columnOffset < 2; columnOffset++) {
      if (tileStreamingState.city.W.has(tileIndexAt(player.x + columnOffset * 400, player.y + rowOffset * 400))) {
        return true;
      }
    }
  }
  return false;
};

/** рисует отражённый мир под зеркалом воды или лужи */
const drawMirror = (pose, mirrorHeight, isPuddleReflection) => {
  const { position: cameraPosition, yaw: cameraYaw, pitch: cameraPitch, roll: cameraRoll } = pose;
  reflectionCamera.fov = isPuddleReflection ? camera.fov : camera.fov * 1.055;
  reflectionCamera.position.set(cameraPosition.x, 2 * mirrorHeight - cameraPosition.y, cameraPosition.z);
  reflectionCamera.rotation.set(-cameraPitch, cameraYaw, -(photoLook.roll || 0) - cameraRoll);
  reflectionCamera.updateMatrixWorld();
  reflectionCamera.updateProjectionMatrix();
  postPipeline.jitR(reflectionCamera);
  sharedUniforms.uVP.value.multiplyMatrices(reflectionCamera.projectionMatrix, reflectionCamera.matrixWorldInverse);
  sharedUniforms.uIVP.value.copy(sharedUniforms.uVP.value).invert();
  sharedUniforms.uCam.value.copy(reflectionCamera.position);
  sharedUniforms.uClip.value = 9 + mirrorHeight + (isPuddleReflection ? 0.1 : 0.15);
  if (inlineGrade || isAppleDesktop) {
    applyObliqueClipPlane(sharedUniforms.uVP.value, reflectionCamera, mirrorHeight + (isPuddleReflection ? 0.1 : 0.15));
  }
  weather.show(false);
  const nearLandmarks = landmarkEntries.filter((landmark) => landmark.me.userData.on && !landmark.l && landmark.g[1]);
  for (const landmark of nearLandmarks) {
    setLandmarkLevel(landmark, 1);
  }
  if (gpuProfiler) {
    gpuProfiler.a('r');
  }
  renderer.setRenderTarget(postPipeline.RR);
  renderer.clear();
  drawPass('r', reflectionCamera);
  gl.invalidateFramebuffer(gl.FRAMEBUFFER, [gl.DEPTH_ATTACHMENT]);
  for (const landmark of nearLandmarks) {
    setLandmarkLevel(landmark, 0);
  }
  postPipeline.unjR(reflectionCamera);
  if (gpuProfiler) {
    gpuProfiler.z('r');
  }
  sharedUniforms.uClip.value = 0;
  clipState.on = 0;
  sharedUniforms.uCam.value.copy(cameraPosition);
};

/** решает, нужно ли отражение в этом кадре, и обновляет его */
export function stepReflection(pose) {
  const { position: cameraPosition, yaw: cameraYaw, pitch: cameraPitch, height: cameraHeight } = pose;
  const isWaterNear = isWaterNearPlayer();
  const isPuddleReflection =
    currentSky.wet > 0.05 && placementState.playerMode != 'boat' && cameraHeight < 40 && player.g < 3 && floodState.waterLevel < 0;
  const isReflectionOn =
    qualityLevel > 0 &&
    gs.refl > 0 &&
    (isWaterNear || cameraHeight > 25 || isPuddleReflection || floodState.waterLevel > -0.5) &&
    cameraHeight < 900;
  const isReflectionVisible = isReflectionOn && (isPuddleReflection || waterProbe.vis);
  const mirrorHeight = isPuddleReflection ? 0.12 : floodState.waterLevel;
  sharedUniforms.uRon.value = isReflectionOn ? 1 : 0;
  const shouldDrawReflection =
    isReflectionVisible &&
    ((waterProbe.lag = isLightDesktop() ? 3 : 1),
    waterProbe.need(
      cameraPosition,
      cameraYaw,
      cameraPitch,
      camera.fov,
      isPuddleReflection ||
        renderFrameState.framesSinceReset < 40 ||
        webglRendererState.photoSize ||
        webglRendererState.frameSizeOverride ||
        floodState.waterLevel > -0.2 ||
        (videoRecorder && videoRecorder.on),
    ));
  waterProbe.drew = shouldDrawReflection;
  if (shouldDrawReflection) {
    drawMirror(pose, mirrorHeight, isPuddleReflection);
  }
  if (isReflectionOn && !isPuddleReflection) {
    sharedUniforms.uSt.value.w = 1;
    if (shouldDrawReflection) {
      if (renderFrameState.waterEffects.rdy) {
        renderFrameState.waterEffects.mirror(postPipeline.RR, postPipeline.w, postPipeline.h);
      }
      renderFrameState.waterEffects.U.uMVP.value.multiplyMatrices(reflectionCamera.projectionMatrix, reflectionCamera.matrixWorldInverse);
    } else if (!isReflectionVisible && !waterProbe.old(cameraPosition)) {
      renderFrameState.waterEffects.U.uMVP.value.set(0, 9, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1);
    }
  } else if (renderFrameState.waterEffects.rdy) {
    if (gpuProfiler) {
      gpuProfiler.a('o');
    }
    renderFrameState.waterEffects.pano(
      cameraPosition,
      floodState.waterLevel,
      !qualityLevel && (isMobile || isLightDesktop()) ? (isMobile ? drawMobilePanorama : drawPanorama) : drawPass,
      renderFrameState.framesSinceReset,
      renderHeight,
      currentSky,
    );
    if (gpuProfiler) {
      gpuProfiler.z('o');
    }
  }
}

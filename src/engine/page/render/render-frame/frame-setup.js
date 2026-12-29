import { quality } from '../../boot/quality.js';
import { gs } from '../../ui/graphics-settings.js';
import { currentSky } from '../../weather/day-state.js';
import { sharedUniforms } from '../shared-uniforms.js';
import { canUseInlineGrade, inlineGrade, isMobile, renderHeight, renderWidth, resizeRender } from '../webgl-renderer.js';
import { urgentShadersLeft } from '../shader-queue.js';
import { enterCityState, isVeilUp } from '../../boot/enter-city.js';
import { frameStats, isLightDesktop, qualityLevel } from '../../boot/quality-level.js';
import { loadedDistance, tileStreamingState, tiles } from '../../tiles/tile-streaming.js';
import { leanMode, setLeanMode, updateVisibility, visibilityStateVisibility } from '../../tiles/visibility.js';
import { placementState, player } from '../../player/placement.js';
import { hudState } from '../../ui/hud.js';
import { redrawLampMap, streetLightsState, updateNearestLamps } from '../street-lights.js';
import { postPipeline, postProcessingState } from '../post-processing.js';
import { farShaderDistances } from '../draw-pass.js';
import { renderFrameState, gpuProfiler } from '../render-frame.js';

/** выбирает, где считать цвет: сразу в материалах или постобработкой, и как далеко идут простые шейдеры */
export const chooseInlineGrade = (dt) => {
  const canInline = canUseInlineGrade();
  if (canInline != postProcessingState.usesInlineGrade) {
    postProcessingState.usesInlineGrade = canInline;
    if (!canInline) {
      inlineGrade.off();
    }
    resizeRender();
  }
  if (canInline && (!(enterCityState.secondsAfterVeil > 0) || (enterCityState.secondsAfterVeil -= dt) <= 0 || !urgentShadersLeft())) {
    inlineGrade.poll();
  }
  if (leanMode.on ? qualityLevel : !qualityLevel && quality.weak) {
    setLeanMode(!leanMode.on);
  }
  farShaderDistances.g =
    farShaderDistances.buildings > 100000000
      ? 1000000000
      : currentSky.wet < 0.01 && !(currentSky.autumn > 0.01 && farShaderDistances.buildings > 0)
        ? -1
        : farShaderDistances.buildings < 0
          ? 60
          : 1000000000;
};

/** сообщает замеру видеокарты размер кадра и можно ли мерить */
export const stepGpuProfiler = () => {
  if (gpuProfiler && (postProcessingState.usesInlineGrade || !isMobile)) {
    gpuProfiler.step(
      enterCityState.isWorldReady && placementState.playerMode != 'intro' && !isVeilUp && !placementState.pendingJump,
      player.eyeHeight,
      postProcessingState.usesInlineGrade ? renderWidth : postPipeline.w,
      postProcessingState.usesInlineGrade ? renderHeight : postPipeline.h,
      postProcessingState.usesInlineGrade ? 4 : postPipeline.sceneTarget.samples,
    );
  }
};

/** видимость плиток, деревья, фонари и огни вокруг игрока */
export const updateVisibleWorld = () => {
  const visibilityStart = performance.now();
  updateVisibility();
  tileStreamingState.treeField.update(
    isLightDesktop() ? 0 : gs.trees,
    visibilityStateVisibility.sceneVersion,
    placementState.playerMode != 'sub' && placementState.playerMode != 'intro' && player.eyeHeight < 12,
  );
  if (frameStats) {
    frameStats.addTime('p', performance.now() - visibilityStart);
  }
  redrawLampMap();
  updateNearestLamps();
  streetLightsState.nightLights.step(player.x, player.y, player.eyeHeight, currentSky.night);
  streetLightsState.newYearLights.step(
    player.x,
    player.y,
    player.eyeHeight,
    currentSky.win,
    currentSky.night,
    tiles,
    visibilityStateVisibility.sceneVersion,
  );
  hudState.localDetailsHud.step(qualityLevel, placementState.playerMode != 'intro' && placementState.playerMode != 'sub');
  if (
    streetLightsState.newYearLights.lightStats &&
    streetLightsState.newYearLights.lightStats.lit !== streetLightsState.newYearLampPoints
  ) {
    streetLightsState.newYearLampPoints = streetLightsState.newYearLights.lightStats.lit;
    streetLightsState.isLampMapDirty = true;
  }
  if (renderFrameState.framesSinceReset % 20 == 1) {
    sharedUniforms.uHole.value.x = loadedDistance();
  }
};

import { player } from '../../player/placement.js';
import { citySound } from '../../player/surroundings.js';
import { renderFrame, renderFrameState } from '../../render/render-frame.js';
import {
  allMeshLists,
  compileScheduler,
  pumpSequentialQueue,
  pumpShaderQueue,
  sequentialJob,
  shaderTickets,
  shaderWarmupShaderQueue,
  shouldWaitForShaders,
} from '../../render/shader-queue.js';
import { isMobile, mustCompileInSequence } from '../../render/webgl-renderer.js';
import { areTilesReady, missingTileCount, streamTiles } from '../../tiles/tile-streaming.js';
import { enterCityState, isVeilUp, restoreAfterReload, updateLoadingProgress } from '../enter-city.js';
import { queryElement, resumeState } from '../page-context.js';
import { waitUntilVisible } from '../page-lifecycle.js';
import { reportStage } from '../telemetry.js';
import { assembleFirstTiles } from './arrived-tiles.js';
import { applyTreePixels } from './drawn-textures.js';
import { requestFullShaders } from './shader-requests.js';

/** ждёт того, без чего нельзя начать кадры: первых шейдеров, памятников, рисунков */
export async function waitForFirstFrame(loading, loop) {
  for (; !loop.areFirstShadersReady || !loading.hasLandmarks || (!loading.treePixels && !isMobile);) {
    if (loading.startupError) {
      throw loading.startupError;
    }
    if (mustCompileInSequence) {
      pumpSequentialQueue();
      loop.areFirstShadersReady = [...shaderTickets.values()].slice(0, 10).every((ticket) => ticket.r);
    }
    if (compileScheduler && loop.areFirstShadersReady) {
      pumpShaderQueue(9, 1);
    }
    assembleFirstTiles(loading);
    streamTiles();
    updateLoadingProgress();
    if (shaderWarmupShaderQueue) {
      shaderWarmupShaderQueue.step(allMeshLists());
    }
    await new Promise((resolve) => setTimeout(resolve, 16));
    await waitUntilVisible(isMobile);
  }
  loading.canApplyTreePixels = true;
  if (loading.treePixels) {
    applyTreePixels(loading);
  }
}

/** рисует кадр за заставкой, не сдвигая счёт кадров */
function drawHiddenFrame() {
  renderFrameState.framesSinceReset = 0;
  renderFrame(0);
  renderFrameState.framesSinceReset = 0;
}

function markCityReady(loop) {
  loop.isCityReady = enterCityState.isWorldReady = true;
  if (shaderWarmupShaderQueue && isVeilUp) {
    reportStage('heat', shaderWarmupShaderQueue.say());
  } else {
    reportStage('near');
  }
  loop.areStartTilesReady = false;
  if (isVeilUp && !shaderWarmupShaderQueue) {
    renderFrameState.framesSinceReset = 0;
    const savedYaw = player.yaw;
    for (let frameNumber = 0; frameNumber < (isMobile ? 1 : 2); frameNumber++) {
      renderFrame(0);
      player.yaw += 1.6;
    }
    player.yaw = savedYaw;
    renderFrameState.framesSinceReset = 0;
  }
  if (isMobile && !mustCompileInSequence) {
    requestFullShaders();
  }
  queryElement('#start').classList.add('ready');
  queryElement('#st').textContent = '';
  setTimeout(() => citySound.prep(), 150);
  if (resumeState) {
    restoreAfterReload();
  }
}

/** когда плитки у места старта и шейдеры готовы, город можно показывать */
export function finishLoading(loading, loop) {
  updateLoadingProgress();
  loop.areStartTilesReady = areTilesReady(loop.startSpot[1], loop.startSpot[2], ...loading.readyRadii) || missingTileCount == 0;
  const areShadersWarm =
    !shaderWarmupShaderQueue ||
    !isVeilUp ||
    shaderWarmupShaderQueue.go(allMeshLists(), loop.areStartTilesReady && !shouldWaitForShaders(performance.now()), () => {
      reportStage('near');
      drawHiddenFrame();
    });
  if (loop.areStartTilesReady && !sequentialJob && areShadersWarm) {
    markCityReady(loop);
  }
}

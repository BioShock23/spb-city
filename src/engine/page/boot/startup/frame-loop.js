import { trailerSessionState, videoRecorder } from '../../cinema/trailer-session.js';
import { photoSessionState, stepSnapshotShot } from '../../photo/photo-session.js';
import { movePlayer } from '../../player/movement.js';
import { placementState, player, stepJump } from '../../player/placement.js';
import { propGeometriesState } from '../../props/prop-geometries.js';
import { camera, renderFrame } from '../../render/render-frame.js';
import {
  calmFrames,
  compileScheduler,
  compilingCount,
  pendingTickets,
  primeNextProgram,
  sequentialJob,
  shaderQueueState,
  shaderRevealQueue,
  shaderWarmupShaderQueue,
  stepShaderReveal,
} from '../../render/shader-queue.js';
import { isMobile, mustCompileInSequence } from '../../render/webgl-renderer.js';
import { missingTileCount, streamTiles, tiles } from '../../tiles/tile-streaming.js';
import { cityTour, stepTour } from '../../tour/city-tour.js';
import { VIEWPOINTS } from '../../tour/viewpoints.js';
import { isMapOpen } from '../../ui/city-map.js';
import { gs } from '../../ui/graphics-settings.js';
import { weather } from '../../weather/day-state.js';
import { isContextLost, isVeilUp, liftVeil, stepSnapshot } from '../enter-city.js';
import { queryElement, resumeState } from '../page-context.js';
import { frameStats, qualityLevelState, updateScheduler } from '../quality-level.js';
import { sampleFrameForMidMode, sampleStartFrame } from '../quality.js';
import { assembleArrivedTiles, stepBuildQueue } from './arrived-tiles.js';
import { finishLoading } from './finish-loading.js';
import { countFrame } from './frame-counters.js';
import { countDisplayRate, isTooEarlyForFrame } from './frame-pacing.js';
import { stepShaders } from './frame-shaders.js';
import { stepCaptions } from './street-caption.js';
import { adjustTileWorkers } from './tile-workers.js';
import { createVeilWarmup } from './veil-warmup.js';
import { stepVisibleCity } from './visible-city.js';

/** Состояние цикла кадра. */
export function createLoopState() {
  return {
    areFirstShadersReady: false,
    areStartTilesReady: false,
    isCityReady: false,
    isCanvasShown: false,
    lastFrameAt: performance.now(),
    lastSlowTickAt: 0,
    startSpot: resumeState ? ['', resumeState.x, resumeState.y, resumeState.a] : VIEWPOINTS[0],
  };
}

function stepFrameGovernor(pacing, elapsed, isCityReady) {
  qualityLevelState.frameGovernor.step(
    elapsed,
    isCityReady &&
      !isVeilUp &&
      !placementState.pendingJump &&
      !(cityTour && cityTour.go != null) &&
      gs.fps > 0 &&
      !isMapOpen &&
      !pacing.isIdle &&
      !(trailerSessionState.trailer && trailerSessionState.trailer.on && missingTileCount > 0) &&
      !(videoRecorder && videoRecorder.on && videoRecorder.fix) &&
      !(photoSessionState.photoMode && photoSessionState.photoMode.on),
  );
  if (isCityReady && isVeilUp && !sequentialJob && qualityLevelState.frameGovernor.probe()) {
    qualityLevelState.frameGovernor.begin();
    renderFrame(0);
    qualityLevelState.frameGovernor.end();
  }
}

/** кто двигает камеру: ролик, фоторежим, экскурсия или сам игрок */
function stepCameraOwner(dt) {
  if (trailerSessionState.trailer && trailerSessionState.trailer.on) {
    trailerSessionState.trailer.step(dt);
  } else if (photoSessionState.photoMode && photoSessionState.photoMode.on) {
    photoSessionState.photoMode.step(dt);
  } else if (cityTour) {
    stepTour(dt);
  } else if (!(placementState.playerMode == 'intro')) {
    if (!isMapOpen && !placementState.pendingJump) {
      movePlayer(dt);
    }
  }
}

/** шаг перемещения; возвращает, что игрок только что оказался на новом месте */
function finishJump(dt) {
  const wasJumpPending = placementState.pendingJump;
  stepJump(dt);
  return wasJumpPending && !placementState.pendingJump;
}

/** убирает заставку и показывает холст, когда есть что показать */
function revealCity(loop) {
  if (
    placementState.playerMode != 'intro' &&
    (!sequentialJob || sequentialJob.l) &&
    !(isVeilUp && compileScheduler && loop.isCityReady && compileScheduler.hold(pendingTickets, compilingCount > 0))
  ) {
    liftVeil();
  }
  if (
    mustCompileInSequence &&
    !isVeilUp &&
    !loop.isCanvasShown &&
    (loop.isCityReady ||
      (!sequentialJob && tiles.size > 3 && performance.now() - (shaderQueueState.wallUpgradeWaitStart ||= performance.now()) > 6000))
  ) {
    loop.isCanvasShown = true;
    if (queryElement('#hero')) {
      shaderQueueState.nextSequentialCompileAt = 1 / 0;
    }
    queryElement('#c').style.display = '';
    queryElement('#c').focus();
  }
}

function drawCity(dt) {
  if (photoSessionState.photoMode && photoSessionState.photoMode.ice) {
    if (!sequentialJob && !calmFrames) {
      renderFrame(dt || 0.016);
    }
    stepSnapshot();
  } else if (!isVeilUp) {
    stepVisibleCity(dt);
  }
  if (shaderRevealQueue.length && shaderWarmupShaderQueue) {
    stepShaderReveal();
  }
}

/** Цикл кадра. Порядок шагов важен: от него зависят случайные числа. */
export function createFrameLoop(loading, loop, pacing) {
  const warmBehindVeil = createVeilWarmup(loop.startSpot);

  const stepFrame = (now) => {
    if (isContextLost) {
      return;
    }
    requestAnimationFrame(handleAnimationFrame);
    if (isMobile) {
      countDisplayRate(pacing, now);
    }
    if (isTooEarlyForFrame(pacing, now, loop)) {
      return;
    }
    const dt =
      videoRecorder && videoRecorder.on && videoRecorder.fix ? videoRecorder.next() : Math.min(0.05, (now - loop.lastFrameAt) / 1000);
    const elapsed = now - loop.lastFrameAt;
    loop.lastFrameAt = now;
    if (stepSnapshotShot) {
      return stepSnapshotShot();
    }
    stepShaders(loop, now, elapsed);
    if (!mustCompileInSequence && loop.isCityReady && isVeilUp && placementState.playerMode == 'intro') {
      weather.step(dt, camera.position);
    }
    stepFrameGovernor(pacing, elapsed, loop.isCityReady);
    countFrame(loading, pacing, elapsed);
    stepCameraOwner(dt);
    updateScheduler.step(dt);
    if (isMobile && isVeilUp && loop.isCityReady) {
      primeNextProgram();
    }
    if (isVeilUp && loop.isCityReady && !placementState.pendingJump) {
      warmBehindVeil();
    }
    if (finishJump(dt) && loop.isCityReady) {
      return;
    }
    assembleArrivedTiles(loading, loop.isCityReady);
    stepBuildQueue();
    streamTiles();
    adjustTileWorkers(loading, now, loop.isCityReady);
    propGeometriesState.instanceOrigin = [player.x, player.y];
    revealCity(loop);
    drawCity(dt);
    if (!loop.isCityReady) {
      finishLoading(loading, loop);
    }
    if (now - loop.lastSlowTickAt > 220) {
      loop.lastSlowTickAt = now;
      stepCaptions();
    }
  };

  const handleAnimationFrame = (now) => {
    if (frameStats) {
      frameStats.tick(now, placementState.hasEntered && placementState.playerMode != 'intro');
    }
    const workStart = performance.now();
    stepFrame(now);
    if (loop.lastFrameAt == now) {
      const workTime = performance.now() - workStart;
      if (frameStats) {
        frameStats.end(workTime, updateScheduler.used);
      }
      qualityLevelState.frameGovernor.work(workTime);
      updateScheduler.work(workTime);
      if (compileScheduler) {
        compileScheduler.cpu(workTime);
      }
      if (isMobile && !isVeilUp && !placementState.pendingJump) {
        sampleStartFrame(workTime, now);
        sampleFrameForMidMode(workTime, now);
      }
    }
  };

  return handleAnimationFrame;
}

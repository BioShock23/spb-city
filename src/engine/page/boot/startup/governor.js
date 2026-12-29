import { placementState } from '../../player/placement.js';
import { materialBaker } from '../../render/materials.js';
import { uploadQueue } from '../../render/mesh-registry.js';
import { postProcessingState } from '../../render/post-processing.js';
import {
  compileQuietUntil,
  compilingCount,
  hasSequentialWork,
  hintedCompilingCount,
  isWanted,
  isWantedOrHinted,
  pendingTickets,
  sequentialJob,
  shaderQueueState,
  urgentCompilingCount,
} from '../../render/shader-queue.js';
import { gl, inlineGrade, isMobile, mustCompileInSequence, renderer, resizeRender } from '../../render/webgl-renderer.js';
import { isWallShaderFull, tileAssemblyState } from '../../tiles/tile-assembly.js';
import { isWeakAndLow, missingTileCount } from '../../tiles/tile-streaming.js';
import { setLeanMode, visibilityState } from '../../tiles/visibility.js';
import { cityTour } from '../../tour/city-tour.js';
import { joystick } from '../../ui/controls.js';
import { graphicsSettingDefs } from '../../ui/graphics-settings.js';
import { coverBriefly, isVeilUp } from '../enter-city.js';
import { createFrameGovernor, initialResolutionScale } from '../frame-governor.js';
import { createGpuSync } from '../gpu-profile.js';
import { applyQuality, gpuModel, gpuWeakness, isAutoQuality, qualityLevel, qualityLevelState, requestedQuality } from '../quality-level.js';
import { quality } from '../quality.js';
import { reportStage } from '../telemetry.js';

/** регулятор кадра: подбирает разрешение и уровень качества под скорость видеокарты */
export function setUpFrameGovernor(pacing) {
  quality.onWeak.push(() => {
    if (!qualityLevel) {
      qualityLevelState.economyLevel = quality.weak ? 2 : 0;
      qualityLevelState.frameGovernor?.reset();
      qualityLevelState.resolutionScale = initialResolutionScale(isMobile, 0, gpuWeakness());
      visibilityState[3] = -1;
      resizeRender();
    }
  });
  qualityLevelState.frameGovernor = createFrameGovernor({
    R: renderer,
    MOB: isMobile,
    cad: (frameCadence) => reportStage('cad', frameCadence),
    np: mustCompileInSequence,
    wait: mustCompileInSequence && !isMobile ? null : createGpuSync(renderer),
    jump: () => (!postProcessingState.usesInlineGrade || quality.lv ? 0 : 1),
    load: () => missingTileCount > 0 || uploadQueue.length > 0,
    hz90: () => pacing.frameCount90Hz > 20 && pacing.frameCount90Hz > pacing.frameCountFaster * 4,
    weak: () => {
      if (!qualityLevel) {
        setLeanMode(true);
      }
    },
    calm: () => {
      const now = performance.now();
      const isCompileQuiet = !compilingCount && now > compileQuietUntil - 800;
      shaderQueueState.shaderPumpQuietUntil = now + (isCompileQuiet ? 1200 : 2500);
      return isCompileQuiet;
    },
    apple: !isMobile && /^Apple/.test(gpuModel),
    on: isAutoQuality,
    lq: () => requestedQuality,
    dpr: () => devicePixelRatio || 1,
    resOf: (level) => graphicsSettingDefs.find((settingDef) => settingDef[0] == 'res')[3][level],
    size: (scale) => {
      qualityLevelState.resolutionScale = scale;
      resizeRender();
    },
    eco: (level) => {
      qualityLevelState.economyLevel = isWeakAndLow() ? 2 : level;
      resizeRender();
    },
    slow: isWeakAndLow,
    low: () => !!gl.lowG,
    half: (isHalfRate) => {
      qualityLevelState.isHalfRateOn = isHalfRate;
    },
    prep: (shouldPrepareWalls) => {
      if (shouldPrepareWalls && tileAssemblyState.pendingWallUpgrade) {
        tileAssemblyState.pendingWallUpgrade();
      }
    },
    ready: () =>
      (mustCompileInSequence ? !!isWallShaderFull : !urgentCompilingCount && !pendingTickets.some(isWanted)) &&
      !placementState.pendingJump &&
      !cityTour,
    busy: () =>
      !!(
        placementState.pendingJump ||
        cityTour ||
        sequentialJob ||
        urgentCompilingCount ||
        pendingTickets.some(isWanted) ||
        placementState.playerMode == 'sub'
      ),
    build: () => missingTileCount > 0,
    queue: () =>
      (isMobile && !qualityLevel && (compilingCount > 0 || materialBaker.left > 0 || pendingTickets.some(isWanted))) ||
      (mustCompileInSequence
        ? hasSequentialWork()
        : urgentCompilingCount + hintedCompilingCount > 0 || pendingTickets.some(isWantedOrHinted)),
    level: (level, isQuiet, scale) => {
      if (!isQuiet && !joystick.t && !Object.values(placementState.pressedKeys).some(Boolean)) {
        coverBriefly();
      }
      applyQuality(level, scale);
    },
  });
  if (inlineGrade && gl.slowG) {
    setLeanMode(true);
    if (!isVeilUp) {
      qualityLevelState.frameGovernor.reset();
    }
  }
  if (quality.weak && !qualityLevel) {
    qualityLevelState.economyLevel = 2;
    qualityLevelState.resolutionScale = initialResolutionScale(isMobile, 0, gpuWeakness() || 1);
    qualityLevelState.frameGovernor.reset();
    resizeRender();
  }
}

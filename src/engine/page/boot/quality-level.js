import { reportStage } from './telemetry.js';
import { quality } from './quality.js';
import { applyLevelDefaults, deviceModeFlags, graphicsSettingDefs, gs, resetQualitySettings } from '../ui/graphics-settings.js';
import { initialResolutionScale } from './frame-governor.js';
import { applyFilmLook } from '../camera/film-look.js';
import { createFrameStats } from './frame-stats.js';
import { createUpdateScheduler } from './frame-scheduler.js';
import { urlParams } from './page-context.js';
import { sharedUniforms } from '../render/shared-uniforms.js';
import { gl, isMobile, renderer, resizeRender } from '../render/webgl-renderer.js';
import { compileQuietUntil, compilingCount } from '../render/shader-queue.js';
import { enterCityState } from './enter-city.js';
import { createShadowMap, shadowMapSize, shadowMaps, updateShadowTexel } from '../render/shadow-maps.js';
import { isWallShaderFull, tileAssemblyState, wallDefines, wallDefinesForQuality } from '../tiles/tile-assembly.js';
import { isWeakAndLow } from '../tiles/tile-streaming.js';
import { movingCars } from '../traffic/street-traffic.js';
import { placementState, player } from '../player/placement.js';
import { walkers } from '../people/walkers/kit.js';
import { renderFrameState } from '../render/render-frame.js';

export const qualityLevelState = {
  frameGovernor: undefined,
  graphicsPanel: undefined,
  isHalfRateOn: false,
  resolutionScale: 1,
  economyLevel: undefined,
  isWatchingStats: false,
};

export let frameStats;

export let updateScheduler;

export let isAutoQuality = false;

export let qualityLevel;

export let requestedQuality;

export const gpuWeakness = () => (gl.lowG ? 2 : quality.weak ? 1 : 0);

export function startQuality() {
  updateScheduler = createUpdateScheduler(
    () => !requestedQuality && enterCityState.isWorldReady,
    () =>
      player.y3 > 30 && placementState.playerMode != 'roof' && placementState.playerMode != 'top' && placementState.playerMode != 'intro',
    () => isWeakAndLow() || quality.mid,
  );
  frameStats = self.__bt
    ? createFrameStats({
        send: (report) => reportStage('jank', report),
        gl: renderer.getContext(),
        busy: () => compilingCount > 0 || performance.now() < compileQuietUntil - 1300,
      })
    : null;
  isMobile && (graphicsSettingDefs.find((settingDef) => settingDef[0] == 'res')[3][0] = 1.75);
  qualityLevel = (() => {
    const savedLevel =
      urlParams.get('q') ??
      (() => {
        try {
          return localStorage.getItem('spbgr');
        } catch {
          return null;
        }
      })();
    if (quality.lv && !urlParams.get('q')) {
      isAutoQuality = true;
      return 0;
    }
    if (/^[0-3]$/.test(savedLevel)) {
      return +savedLevel;
    }
    isAutoQuality = true;
    return 0;
  })();
  requestedQuality = qualityLevel;
  qualityLevelState.economyLevel = quality.weak && !qualityLevel ? 2 : 0;
  qualityLevel = Math.min(qualityLevel, 2);
  applyLevelDefaults(requestedQuality);
  qualityLevelState.resolutionScale = initialResolutionScale(isMobile, requestedQuality, gpuWeakness());
}

/** применяет уровень качества ко всем системам */
export function applyQuality(level, scale = initialResolutionScale(isMobile, level, gpuWeakness())) {
  requestedQuality = level;
  qualityLevel = Math.min(level, 2);
  applyLevelDefaults(level);
  if (tileAssemblyState.pendingWallUpgrade) {
    if (level) {
      tileAssemblyState.pendingWallUpgrade();
    }
  } else if (!(isMobile && !level) && (!isWallShaderFull || wallDefines != wallDefinesForQuality())) {
    tileAssemblyState.onWallUpgradeDrawn?.();
  }
  qualityLevelState.resolutionScale = scale;
  qualityLevelState.economyLevel = isWeakAndLow() ? 2 : 0;
  qualityLevelState.frameGovernor?.reset();
  shadowMaps.forEach((shadowMap, cascadeIndex) => {
    const size = shadowMapSize(cascadeIndex);
    if (size != shadowMap.n) {
      shadowMap.r.depthTexture.dispose();
      shadowMap.r.dispose();
      shadowMap.r = createShadowMap((shadowMap.n = size), cascadeIndex).r;
      sharedUniforms['uS' + cascadeIndex].value = shadowMap.r.depthTexture;
    }
  });
  updateShadowTexel();
  for (const shadowMap of shadowMaps) {
    shadowMap.ce = null;
  }
  renderFrameState.framesSinceReset = 0;
  resizeRender();
  qualityLevelState.graphicsPanel?.sync();
}

export function chooseQuality(choice) {
  const isAuto = choice == 'a';
  try {
    if (isAuto) {
      localStorage.removeItem('spbgr');
    } else {
      localStorage.setItem('spbgr', choice);
    }
  } catch {}
  if (!isAuto) {
    resetQualitySettings(choice);
    applyQuality(choice);
  }
  qualityLevelState.frameGovernor?.set(isAuto);
}

export let gpuString;

export let gpuModel;

export let isIntegratedGpu;

export const isLightDesktop = () => !isMobile && qualityLevel < 2 && (isIntegratedGpu || qualityLevelState.economyLevel > 0);

let isLitePreset;

let isMidPreset;

export let frameCounters;

export function detectGpu() {
  gpuString = (() => {
    const gl = renderer.getContext();
    const debugInfo = gl.getExtension('WEBGL_debug_renderer_info');
    return String(debugInfo ? gl.getParameter(debugInfo.UNMASKED_RENDERER_WEBGL) : gl.getParameter(gl.RENDERER));
  })();
  gpuModel = gpuString
    .replace(/^ANGLE \((.*)\)$/, '$1')
    .replace(/^[^,]*, (ANGLE Metal Renderer: )?/, '')
    .replace(/ \(0x.*| Direct3D.*|, .*| OpenGL.*/g, '');
  isIntegratedGpu =
    !isMobile &&
    (/^Apple (M[12]$|GPU)/.test(gpuModel) ||
      /Intel.*(HD|Iris|Graphics)|Radeon(\(TM\))? (Graphics|Vega \d+ G)/.test(gpuModel) ||
      /[?&]weak=1/.test(location.search));
  isLitePreset = deviceModeFlags.lite = () => isIntegratedGpu && !isMobile && qualityLevel < 2;
  isMidPreset = deviceModeFlags.mid = () => qualityLevel == 1 && !isMobile && !isIntegratedGpu && !qualityLevelState.economyLevel;
  frameCounters = {
    fps: 0,
    ms: 0,
    gpu: 0,
    w: 0,
    h: 0,
    tri: 0,
    calls: 0,
    name: gpuModel,
    n: 0,
    t: 0,
  };
}

/** применяет изменённую настройку графики */
export function applySettingChange(settingKey) {
  if (
    (settingKey == 'film' || !settingKey) &&
    (!document.body.classList.contains('pho') && !document.body.classList.contains('cine') && applyFilmLook(gs.film), settingKey)
  ) {
    return;
  }
  if (settingKey == 'crowd' || !settingKey) {
    const carCount = movingCars.length;
    const walkerCount = walkers.length;
    const crowdRatio = gs.crowd / (applySettingChange.c ?? 1);
    applySettingChange.c = gs.crowd;
    if (crowdRatio < 1) {
      movingCars.length = (carCount * crowdRatio) | 0;
      walkers.length = (walkerCount * crowdRatio) | 0;
    }
  }
  const settingDef = settingKey && graphicsSettingDefs.find((candidate) => candidate[0] == settingKey);
  if (!settingDef || settingKey == 'res' || (typeof settingDef[2][0] == 'string' && settingKey != 'fps')) {
    renderFrameState.framesSinceReset = 0;
    resizeRender();
  }
}

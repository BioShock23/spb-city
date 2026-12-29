import { landmarkLodState } from '../../landmarks/landmark-lod.js';
import { photoSessionState } from '../../photo/photo-session.js';
import { placementState } from '../../player/placement.js';
import { pendingTickets } from '../../render/shader-queue.js';
import { renderHeight, renderWidth, renderer, resizeRender, windowHeight, windowWidth } from '../../render/webgl-renderer.js';
import { isWeakAndLow, missingTileCount } from '../../tiles/tile-streaming.js';
import { isMapOpen } from '../../ui/city-map.js';
import { frameCounters, qualityLevelState } from '../quality-level.js';
import { quality } from '../quality.js';

/** признаки кадра для сбора статистики, по биту на признак */
function frameFlags(loading, pacing, governorState) {
  return (
    (pacing.isIdle ? 1 : 0) +
    (governorState.f30 ? 2 : 0) +
    (isWeakAndLow() ? 4 : 0) +
    (missingTileCount > 0 || loading.arrivedTiles.length || landmarkLodState.currentLandmarkWorker() ? 8 : 0) +
    (isMapOpen ? 16 : 0) +
    (placementState.playerMode == 'sub' ? 32 : 0) +
    (quality.mid ? 64 : 0) +
    128 *
      Math.min(
        31,
        pendingTickets.reduce((waitingCount, ticket) => waitingCount + (ticket.w > 0 || ticket.h > 0 ? 1 : 0), 0),
      )
  );
}

/** раз в 450 мс пересчитывает счётчики кадров и замечает смену размера окна */
export function countFrame(loading, pacing, elapsed) {
  frameCounters.n++;
  frameCounters.t += elapsed;
  if (frameCounters.t > 450) {
    if (innerWidth != windowWidth || innerHeight != windowHeight) {
      if (photoSessionState.photoMode) {
        photoSessionState.photoMode.resize();
      }
      resizeRender();
    }
    const governorState = qualityLevelState.frameGovernor.state;
    frameCounters.fps = Math.round((frameCounters.n * 1000) / frameCounters.t);
    frameCounters.ms = frameCounters.t / frameCounters.n;
    frameCounters.gpu = governorState.gpu;
    frameCounters.cpu = governorState.cpu;
    frameCounters.w = renderWidth;
    frameCounters.h = renderHeight;
    if (!qualityLevelState.isWatchingStats) {
      const renderInfo = renderer.info.render;
      frameCounters.tri = Math.max(0, (renderInfo.triangles - (frameCounters.t0 || 0)) / frameCounters.n);
      frameCounters.calls = Math.max(0, (renderInfo.calls - (frameCounters.c0 || 0)) / frameCounters.n);
      frameCounters.t0 = renderInfo.triangles;
      frameCounters.c0 = renderInfo.calls;
    }
    frameCounters.st = frameFlags(loading, pacing, governorState);
    frameCounters.n = frameCounters.t = 0;
  }
}

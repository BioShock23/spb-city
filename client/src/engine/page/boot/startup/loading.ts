// @ts-nocheck
import { clamp } from '../../../shared/math/scalar.ts';
import { pendingTileJobs } from '../../../shared/tiles/tile-streaming.ts';
import { player } from '../../player/placement.ts';
import { isMobile } from '../../render/webgl-renderer.ts';
import { quickReadyRadii, tileStreamingState, tilesAround } from '../../tiles/tile-streaming.ts';
import { qualityLevel } from '../quality-level.ts';
import { quality } from '../quality.ts';

/** Общее состояние загрузки: воркеры плиток и памятников, их очередь и то, без чего нельзя показать первый кадр. */
export function createLoading(packedCity, workerUrl: string, isUsualStart: boolean) {
  const arrivedTiles = [];
  tileStreamingState.queuedPayloadCount = () => arrivedTiles.length + pendingTileJobs.size;
  tileStreamingState.queuedPayloadCount.getCount = () => arrivedTiles.length;
  const startWorkerCount = isMobile
    ? navigator.deviceMemory > 4 && cpuCoreCount() > 5 && !quality.weak
      ? 2
      : 1
    : clamp(cpuCoreCount() - 2, 2, [2, 3, 4][qualityLevel]);
  const readyRadii = quality.weak ? [380, 130] : isMobile ? quickReadyRadii : [900, qualityLevel < 1 ? 400 : 500];
  const firstTiles = isUsualStart ? tilesAround(player.x, player.y, ...readyRadii) : [];
  const isMemoryTight = isMobile && isUsualStart && !quality.wait && !(navigator.deviceMemory > 4);
  return {
    packedCity,
    workerUrl,
    isUsualStart,
    readyRadii,
    firstTiles,
    arrivedTiles,
    tileWorkers: new Set(),
    startWorkerCount,
    liveWorkerCount: startWorkerCount,
    onWorkerReady: null,
    isMemoryTight,
    // 0: памятники ждут первых плиток, 1: строятся памятники, воркеров плиток нет, 2: воркеры плиток возвращаются, 3: обычная работа
    landmarkStage: isMemoryTight ? 0 : 3,
    landmarkWorker: null,
    hasLandmarks: false,
    landmarksStoppedAt: 0,
    landmarksDoneAt: 0,
    landmarkStartX: 0,
    landmarkStartY: 0,
    textureRequest: null,
    treePixels: null,
    canApplyTreePixels: false,
    startupError: undefined,
  };
}

const cpuCoreCount = () => navigator.hardwareConcurrency || 4;

/** сколько воркеров плиток держать, когда город уже построен */
export const steadyWorkerCount = () =>
  qualityLevel < 1 || (isMobile && !(navigator.deviceMemory > 4)) ? 1 : cpuCoreCount() > 11 && !isMobile ? 3 : 2;

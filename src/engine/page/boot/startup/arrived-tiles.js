import { pendingTileJobs } from '../../../shared/tiles/tile-streaming.js';
import { trailerSessionState } from '../../cinema/trailer-session.js';
import { buildQueue } from '../../landmarks/landmark-lod.js';
import { placementState } from '../../player/placement.js';
import { sequentialJob } from '../../render/shader-queue.js';
import { addDetailTile } from '../../tiles/tile-assembly/add-detail-tile.js';
import { addTile } from '../../tiles/tile-assembly/add-tile.js';
import { cityTour } from '../../tour/city-tour.js';
import { enterCityState, isVeilUp } from '../enter-city.js';
import { frameStats, requestedQuality, updateScheduler } from '../quality-level.js';
import { runGuarded } from './run-guarded.js';

const takeArrivedTile = (loading) => {
  const arrivedTile = loading.arrivedTiles.shift();
  pendingTileJobs.delete(arrivedTile.kind ? -arrivedTile.t - 1 : arrivedTile.t);
  return arrivedTile;
};

const assembleTile = (arrivedTile) => (arrivedTile.kind ? addDetailTile(arrivedTile) : addTile(arrivedTile));

/** до первого кадра: не больше трёх плиток за раз, ошибка останавливает запуск */
export function assembleFirstTiles(loading) {
  for (let tileNumber = 0; tileNumber < 3 && loading.arrivedTiles.length; tileNumber++) {
    assembleTile(takeArrivedTile(loading));
  }
}

/** ставит пришедшие плитки, пока не вышло время, отведённое на это в кадре */
export function assembleArrivedTiles(loading, isCityReady) {
  for (
    const assemblyStart = performance.now(),
      assemblyBudget =
        isCityReady &&
        !placementState.pendingJump &&
        !(cityTour && cityTour.go != null) &&
        !(trailerSessionState.trailer && trailerSessionState.trailer.on && trailerSessionState.trailer.i < 0)
          ? 4
          : 14;
    loading.arrivedTiles.length &&
    !(sequentialJob && isCityReady && !sequentialJob.l) &&
    performance.now() - assemblyStart < assemblyBudget &&
    (placementState.pendingJump || isVeilUp || updateScheduler.job('tile'));
  ) {
    const tileStart = performance.now();
    const arrivedTile = takeArrivedTile(loading);
    runGuarded('плитка', () => assembleTile(arrivedTile));
    if (frameStats) {
      frameStats.m('p', performance.now() - tileStart);
    }
  }
}

/** достраивает памятники порциями */
export function stepBuildQueue() {
  if (buildQueue.n) {
    const queueStart = performance.now();
    buildQueue.step(requestedQuality || !enterCityState.isWorldReady ? 6 : 1.2);
    if (frameStats) {
      frameStats.m('p', performance.now() - queueStart);
    }
  }
}

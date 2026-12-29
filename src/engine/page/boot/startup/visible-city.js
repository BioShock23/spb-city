import { hooks } from '../../../../game.js';
import { tileIndexAt } from '../../../shared/city/grid.js';
import { stepPalaceBridge } from '../../city/ground-height.js';
import { stepFestival } from '../../places/river-festival.js';
import { renderTools } from '../../people/walkers.js';
import { prepareWallSegments } from '../../player/collision.js';
import { movementState } from '../../player/movement.js';
import { placementState, player } from '../../player/placement.js';
import { refreshRoofCatSpot } from '../../player/roof-mode.js';
import { stepSurroundings } from '../../player/surroundings.js';
import { stepCar } from '../../player/vehicle-modes.js';
import { updateGrass } from '../../props/prop-geometries.js';
import { dropMesh } from '../../render/mesh-registry.js';
import { camera, gpuProfiler, renderFrame, renderFrameState } from '../../render/render-frame.js';
import { calmFrames, sequentialJob } from '../../render/shader-queue.js';
import { renderHeight, renderer } from '../../render/webgl-renderer.js';
import { isWeakAndLow } from '../../tiles/tile-streaming.js';
import { stepStreet } from '../../traffic/street-traffic.js';
import { lookStick } from '../../ui/controls.js';
import { hudState } from '../../ui/hud.js';
import { updateLandmarkLabels } from '../../ui/landmark-labels.js';
import { NORMAL_WATER_LEVEL, floodState, stepFlood } from '../../water/flood.js';
import { currentSky, weather } from '../../weather/day-state.js';
import { setWindStrength } from '../../weather/wind.js';
import { stepSnapshot } from '../enter-city.js';
import { frameCounters, qualityLevelState, requestedQuality, updateScheduler } from '../quality-level.js';
import { runGuarded } from './run-guarded.js';

/** открытый город: шаг всех систем и рисование кадра */
export function stepVisibleCity(dt) {
  runGuarded('мосты', () => stepPalaceBridge(dt));
  runGuarded('бриг', () => stepFestival(dt));
  if (placementState.playerMode != 'intro') {
    runGuarded('вода', () => stepFlood(dt));
  }
  if (player.eyeHeight < (requestedQuality ? 70 : 25) && renderFrameState.framesSinceReset % 3 == 0) {
    prepareWallSegments(
      tileIndexAt(
        player.x + (renderFrameState.framesSinceReset % 2 ? 110 : -110),
        player.y + (renderFrameState.framesSinceReset % 4 < 2 ? 110 : -110),
      ),
      1.5,
    );
  }
  if (lookStick) {
    lookStick.step(dt);
  }
  runGuarded('движение', () => stepStreet(dt));
  runGuarded('жизнь', () => stepSurroundings(dt));
  if (placementState.playerMode != 'intro' && !placementState.pendingJump && !isWeakAndLow()) {
    runGuarded('предметы', () => {
      setWindStrength(currentSky.wet, floodState.waterLevel > NORMAL_WATER_LEVEL ? 1 : 0, weather.now == 'storm' ? 1 : 0);
      const looseDt = updateScheduler.go('looseProps', dt);
      if (looseDt) {
        movementState.looseProps.step(looseDt);
      }
      const effectsDt = updateScheduler.go('effects', dt);
      if (effectsDt) {
        movementState.effects.step(effectsDt, renderHeight, camera.fov);
      }
    });
  }
  runGuarded('машина', () => stepCar(dt));
  runGuarded('небо', () => hooks.drawSky(renderTools));
  runGuarded('кошка', () => refreshRoofCatSpot());
  if (placementState.playerMode != 'intro' && !placementState.pendingJump) {
    const animalsDt = updateScheduler.go('animals', dt);
    const isWeak = isWeakAndLow();
    if (animalsDt) {
      if (!isWeak) {
        runGuarded('коты', () => hudState.streetCats.step(animalsDt));
      }
      runGuarded('звери', () => hudState.parkAnimals.step(animalsDt, isWeak));
    }
  }
  if (placementState.playerMode != 'sub' && placementState.playerMode != 'intro' && !placementState.pendingJump) {
    const scenesDt = updateScheduler.go('scenes', dt);
    if (scenesDt) {
      runGuarded('сцены', () => hudState.placeScenes.step(scenesDt, dropMesh));
    } else {
      runGuarded('фигуры', () => hudState.placeScenes.showMoving());
    }
  }
  if (!isWeakAndLow()) {
    runGuarded('трава', updateGrass);
  }
  if (!sequentialJob && !calmFrames && !qualityLevelState.frameGovernor.skip) {
    if (qualityLevelState.isWatchingStats) {
      const renderInfo = renderer.info;
      frameCounters.triangles = renderInfo.render.triangles;
      frameCounters.calls = renderInfo.render.calls;
      renderInfo.reset();
    }
    const isProfilingGpu = gpuProfiler && gpuProfiler.activePhase;
    if (!isProfilingGpu) {
      qualityLevelState.frameGovernor.begin(qualityLevelState.isWatchingStats);
    }
    renderFrame(dt || 0.016);
    if (!isProfilingGpu) {
      qualityLevelState.frameGovernor.end();
    }
  }

  runGuarded('подписи', updateLandmarkLabels);
  stepSnapshot();
}

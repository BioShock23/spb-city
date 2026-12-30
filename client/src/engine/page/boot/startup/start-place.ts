import { groundHeightState } from '../../city/ground-height.ts';
import { goToPlace, placePlayer, placementState, player, setPlayerMode } from '../../player/placement.ts';
import { sharedUniforms } from '../../render/shared-uniforms.ts';
import { tileStreamingState } from '../../tiles/tile-streaming.ts';
import { VIEWPOINTS } from '../../city/viewpoints.ts';
import { findScene, hudState } from '../../ui/hud.ts';
import { FLOOD_WATER_LEVEL, floodState } from '../../water/flood.ts';
import { dayStateState } from '../../weather/day-state.ts';
import { enterCityState, liftVeil } from '../enter-city.ts';
import { queryElement, resumeState, urlParams } from '../page-context.ts';
import type { LoopState } from './frame-loop.ts';

/** точка, вокруг которой строятся первые плитки; возвращает, обычный ли это запуск, без координат в ссылке */
export function chooseStartCenter() {
  const isUsualStart = !urlParams.get('at');
  if (isUsualStart) {
    const targetScene = hudState.placeScenes && urlParams.get('n') && findScene(urlParams.get('n')!);
    const startPlace: [name: string, x: number, y: number, ...rest: unknown[]] = resumeState
      ? ['', resumeState.x, resumeState.y]
      : targetScene
        ? ['', targetScene.description.x, targetScene.description.y]
        : VIEWPOINTS[0];
    player.x = startPlace[1];
    player.y = startPlace[2];
    tileStreamingState.extraStreamCenters = [[startPlace[1], startPlace[2], 1300, 720, 0]];
  } else {
    const startCoordinates = urlParams.get('at')!.split(',').map(Number);
    if (startCoordinates[0] * 0 + startCoordinates[1] * 0 === 0) {
      player.x = startCoordinates[0];
      player.y = startCoordinates[1];
    }
  }
  return isUsualStart;
}

/** режим и место из ссылки: координаты, лодка, сценка, наводнение, разведённый мост */
export function enterStartPlace() {
  const startParameter = urlParams.get('at');
  if (startParameter) {
    const startCoordinates = startParameter.split(',').map(Number);
    placementState.hasEntered = true;
    queryElement('#start').classList.add('off');
    document.body.classList.add('play');
    placementState.playerMode = 'walk';
    placePlayer(startCoordinates[0], startCoordinates[1], startCoordinates[2] || 0, startCoordinates[3]);
    player.pitch = ((startCoordinates[4] || 0) * Math.PI) / 180;
    if (urlParams.get('m') == 'boat') {
      setPlayerMode('boat');
    }
  } else {
    placementState.playerMode = 'intro';
    const targetScene = urlParams.get('n') && findScene(urlParams.get('n')!);
    if (targetScene) {
      setTimeout(() => goToPlace(targetScene.description), 50);
    }
  }
  if (urlParams.get('fl')) {
    floodState.isFlooding = true;
    floodState.waterLevel = FLOOD_WATER_LEVEL;
    sharedUniforms.uWl.value = floodState.waterLevel;
    dayStateState.isRaining = true;
    queryElement('#bfl').classList.add('on');
  }
  if (urlParams.get('b')) {
    groundHeightState.bridgeRaise = groundHeightState.bridgeRaiseGoal = 1;
  }
}

/** вид заставки на месте старта; без заставки сразу открывается город */
export function showIntroPlace(startSpot: LoopState['startSpot']) {
  if (placementState.playerMode == 'intro') {
    if (resumeState) {
      queryElement('#start').classList.add('re');
    }
    player.x = startSpot[1];
    player.y = startSpot[2];
    player.yaw = (startSpot[3] * Math.PI) / 180;
    player.pitch = 0;
    player.cameraHeight = player.eyeHeight = 1.8;
    tileStreamingState.extraStreamCenters = [
      [startSpot[1], startSpot[2], 1300, 720, 0],
      ...(enterCityState.savedPlace ? [[enterCityState.savedPlace.x, enterCityState.savedPlace.y, 1300, 720, 900]] : []),
    ];
  } else {
    liftVeil();
  }
}

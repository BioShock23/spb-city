import { player } from '../../player/placement.js';
import { tileStreamingState } from '../../tiles/tile-streaming.js';
import { VIEWPOINTS } from '../../tour/viewpoints.js';
import { findScene, hudState } from '../../ui/hud.js';
import { resumeState, urlParams } from '../page-context.js';

/** точка, вокруг которой строятся первые плитки; возвращает, обычный ли это запуск, без координат в ссылке */
export function chooseStartCenter() {
  const isUsualStart = !urlParams.get('at');
  if (isUsualStart) {
    const targetScene = hudState.placeScenes && urlParams.get('n') && findScene(urlParams.get('n'));
    const startPlace = resumeState
      ? ['', resumeState.x, resumeState.y]
      : targetScene
        ? ['', targetScene.d.x, targetScene.d.y]
        : VIEWPOINTS[0];
    player.x = startPlace[1];
    player.y = startPlace[2];
    tileStreamingState.extraStreamCenters = [[startPlace[1], startPlace[2], 1300, 720, 0]];
  } else {
    const startCoordinates = urlParams.get('at').split(',').map(Number);
    if (startCoordinates[0] * 0 + startCoordinates[1] * 0 === 0) {
      player.x = startCoordinates[0];
      player.y = startCoordinates[1];
    }
  }
  return isUsualStart;
}

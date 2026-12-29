import { createCityEdge } from './city-edge.js';
import { createCitySound } from '../audio/city-sound.js';
import { queryElement } from '../boot/page-context.js';
import { currentSky } from '../weather/day-state.js';
import { isVeilUp } from '../boot/enter-city.js';
import { tileStreamingState } from '../tiles/tile-streaming.js';
import { streetTrafficState } from '../traffic/street-traffic.js';
import { flyVelocity, placementState, player } from './placement.js';
import { isWaterAt } from '../city/ground-height.js';
import { roofWalker } from './roof-mode.js';
import { showToast } from '../ui/hud.js';
import { tramModeState } from './tram-mode.js';
import { metroModeState } from './metro-mode.js';
import { cityTour } from '../tour/city-tour.js';
import { offerNearbyActions, showMetroAction } from './surroundings/action-buttons.js';
import { createGulls, drawGulls, moveGulls } from './surroundings/gulls.js';
import { measureSoundLevels } from './surroundings/sound-levels.js';
import { updateStreetSound } from './surroundings/street-sound.js';
import { stepTrams } from './surroundings/trams.js';

export const surroundingsState = {
  gullMesh: undefined,
};

export let cityEdge = null;

export let citySound;

const soundLevels = {
  water: 0.01,
  green: 0.01,
  road: 0.01,
  t: -0.01,
  fort: 10000,
};

let lastStepNumber = 0;

let gulls;

export function startSurroundings() {
  citySound = createCitySound();
  gulls = createGulls();
}

export { soundPan } from './surroundings/sound-pan.js';

let soundDt = 0;

/** трамваи, суда, чайки, кнопки действий и звук вокруг игрока */
export function stepSurroundings(dt) {
  (cityEdge ||= createCityEdge({
    B: tileStreamingState.city.B,
    pl: player,
    water: isWaterAt,
    btn: queryElement('#edge'),
    toast: showToast,
  })).step(
    dt,
    !isVeilUp &&
      !cityTour &&
      !tramModeState.actionText &&
      !metroModeState.metroNearby &&
      (placementState.playerMode == 'walk' ||
        placementState.playerMode == 'fly' ||
        placementState.playerMode == 'boat' ||
        placementState.playerMode == 'car' ||
        placementState.playerMode == 'skate'),
  );
  if (document.body.classList.contains('sub') != (placementState.playerMode == 'sub')) {
    document.body.classList.toggle('sub', placementState.playerMode == 'sub');
    if (placementState.playerMode != 'sub') {
      citySound.sub(null);
    }
  }
  if (placementState.playerMode == 'sub') {
    showMetroAction();
    return;
  }
  const isNearGround = player.y3 < 420 && placementState.playerMode != 'intro';
  for (const instancedMesh of [tramModeState.tramDoorMesh, surroundingsState.gullMesh]) {
    instancedMesh.userData.on = isNearGround;
  }
  if (!isNearGround) {
    if ((soundDt += dt) < 0.1) {
      return;
    }
    dt = soundDt;
    soundDt = 0;
    citySound.update(
      {
        h: player.y3,
        speed: placementState.playerMode == 'fly' ? flyVelocity.length() : 0,
      },
      dt,
    );
    return;
  }
  if (tileStreamingState.city.tram.length) {
    stepTrams(dt, citySound);
  }
  streetTrafficState.ships.step(dt, player);
  streetTrafficState.ships.ice = currentSky.win > 0.6;
  soundLevels.t -= dt;
  if (soundLevels.t < 0) {
    soundLevels.t = 0.4;
    measureSoundLevels(soundLevels);
    offerNearbyActions();
  }
  moveGulls(gulls, dt, soundLevels.water);
  drawGulls(gulls, surroundingsState.gullMesh);
  const stepNumber = Math.floor(player.bob / Math.PI);
  if (stepNumber != lastStepNumber) {
    lastStepNumber = stepNumber;
    if (placementState.playerMode == 'roof' && !roofWalker.air) {
      citySound.step('roof');
    } else if (placementState.playerMode == 'walk' && !player.air) {
      citySound.step(currentSky.win > 0.5 ? 'snow' : soundLevels.green > 0.5 && soundLevels.road < 0.3 ? 'grass' : '');
    }
  }
  if ((soundDt += dt) < 0.1) {
    return;
  }
  dt = soundDt;
  soundDt = 0;
  updateStreetSound(citySound, soundLevels, dt);
}

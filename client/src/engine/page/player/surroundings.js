import { createCityEdge } from './city-edge.js';
import { createCitySound } from '../audio/city-sound.js';
import { HALL, OPEN, describeSpace } from '../audio/space.js';
import { queryElement } from '../boot/page-context.js';
import { currentSky, weather } from '../weather/day-state.js';
import { isVeilUp } from '../boot/enter-city.js';
import { tileStreamingState } from '../tiles/tile-streaming.js';
import { streetTrafficState } from '../traffic/street-traffic.js';
import { flyVelocity, placementState, player } from './placement.js';
import { isWaterAt } from '../city/ground-height.js';
import { isInsideBuilding, isInsideLandmark } from './collision.js';
import { roofWalker } from './roof-mode.js';
import { showToast } from '../ui/hud.js';
import { boatModeState } from './boat-mode.js';
import { tramModeState } from './tram-mode.js';
import { metroModeState } from './metro-mode.js';
import { offerNearbyActions, showMetroAction } from './surroundings/action-buttons.js';
import { createGulls, drawGulls, moveGulls } from './surroundings/gulls.js';
import { measureSoundLevels } from './surroundings/sound-levels.js';
import { createSpaceProbe } from './surroundings/space-probe.js';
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
  measureDelay: -0.01,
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

/** с какой скоростью воздух шумит в ушах */
const ownSpeed = () =>
  placementState.playerMode == 'boat' ? Math.abs(boatModeState.boatSpeed) : placementState.playerMode == 'fly' ? flyVelocity.length() : 0;

const probeSpace = createSpaceProbe((x, y) => isInsideBuilding(x, y) || isInsideLandmark(x, y));

/** трамваи, суда, чайки, кнопки действий и звук вокруг игрока */
export function stepSurroundings(dt) {
  (cityEdge ||= createCityEdge({
    buildings: tileStreamingState.city.buildings,
    player,
    water: isWaterAt,
    button: queryElement('#edge'),
    toast: showToast,
  })).step(
    dt,
    !isVeilUp &&
      !tramModeState.actionText &&
      !metroModeState.metroNearby &&
      (placementState.playerMode == 'walk' ||
        placementState.playerMode == 'fly' ||
        placementState.playerMode == 'boat' ||
        placementState.playerMode == 'car'),
  );
  if (document.body.classList.contains('sub') != (placementState.playerMode == 'sub')) {
    document.body.classList.toggle('sub', placementState.playerMode == 'sub');
    if (placementState.playerMode != 'sub') {
      citySound.sub(null);
    }
  }
  if (placementState.playerMode == 'sub') {
    citySound.place(HALL);
    citySound.surround({ height: Infinity, space: HALL }, dt);
    citySound.drive({ cars: [], tram: null }, dt);
    showMetroAction();
    return;
  }
  const isNearGround = player.eyeHeight < 420 && placementState.playerMode != 'intro';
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
        listenerHeight: player.eyeHeight,
        speed: placementState.playerMode == 'fly' ? flyVelocity.length() : 0,
      },
      dt,
    );
    citySound.place(OPEN);
    citySound.surround(
      { height: player.eyeHeight, speed: ownSpeed(), rain: player.eyeHeight < 400 ? weather.pour : 0, space: OPEN },
      dt,
    );
    citySound.drive({ cars: [], tram: null }, dt);
    return;
  }
  if (tileStreamingState.city.tram.length) {
    stepTrams(dt, citySound);
  }
  streetTrafficState.ships.step(dt, player);
  streetTrafficState.ships.ice = currentSky.win > 0.6;
  soundLevels.measureDelay -= dt;
  if (soundLevels.measureDelay < 0) {
    soundLevels.measureDelay = 0.4;
    measureSoundLevels(soundLevels);
    offerNearbyActions();
  }
  moveGulls(gulls, dt, soundLevels.water);
  drawGulls(gulls, surroundingsState.gullMesh);
  const stepNumber = Math.floor(player.bobPhase / Math.PI);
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
  const space = describeSpace(probeSpace(player.x, player.y), player.eyeHeight);
  citySound.place(space);
  citySound.surround(
    {
      ...soundLevels,
      space,
      height: player.eyeHeight,
      rain: weather.pour,
      speed: ownSpeed(),
      winter: currentSky.win > 0.5,
      night: currentSky.night > 0.5,
    },
    dt,
  );
  updateStreetSound(citySound, soundLevels, dt);
}

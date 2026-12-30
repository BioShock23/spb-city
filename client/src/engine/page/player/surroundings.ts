import { createCityEdge } from './city-edge.ts';
import { createCitySound } from '../audio/city-sound.ts';
import { HALL, OPEN, describeSpace } from '../audio/space.ts';
import { queryElement } from '../boot/page-context.ts';
import { currentSky, weather } from '../weather/day-state.ts';
import { isVeilUp } from '../boot/enter-city.ts';
import { tileStreamingState } from '../tiles/tile-streaming.ts';
import { streetTrafficState } from '../traffic/street-traffic.ts';
import { flyVelocity, placementState, player } from './placement.ts';
import { isWaterAt } from '../city/ground-height.ts';
import { isInsideBuilding, isInsideLandmark } from './collision.ts';
import { roofWalker } from './roof-mode.ts';
import { showToast } from '../ui/hud.ts';
import { boatModeState } from './boat-mode.ts';
import { tramModeState } from './tram-mode.ts';
import { metroModeState } from './metro-mode.ts';
import { offerNearbyActions, showMetroAction } from './surroundings/action-buttons.ts';
import { createGulls, drawGulls, moveGulls } from './surroundings/gulls.ts';
import { measureSoundLevels } from './surroundings/sound-levels.ts';
import { createSpaceProbe } from './surroundings/space-probe.ts';
import { updateStreetSound } from './surroundings/street-sound.ts';
import { stepTrams } from './surroundings/trams.ts';
import type { CitySound } from '../audio/city-sound.ts';
import type { EngineMesh } from '../render/draw-batching.ts';
import type { Gull } from './surroundings/gulls.ts';

export const surroundingsState = {
  gullMesh: undefined! as EngineMesh,
};

export let cityEdge: ReturnType<typeof createCityEdge> | null = null;

export let citySound: CitySound;

const soundLevels = {
  water: 0.01,
  green: 0.01,
  road: 0.01,
  measureDelay: -0.01,
  fort: 10000,
};

let lastStepNumber = 0;

let gulls: Gull[];

export function startSurroundings() {
  citySound = createCitySound();
  gulls = createGulls();
}

export { soundPan } from './surroundings/sound-pan.ts';

let soundDt = 0;

/** с какой скоростью воздух шумит в ушах */
const ownSpeed = () =>
  placementState.playerMode == 'boat' ? Math.abs(boatModeState.boatSpeed) : placementState.playerMode == 'fly' ? flyVelocity.length() : 0;

const probeSpace = createSpaceProbe((x: number, y: number) => isInsideBuilding(x, y) || isInsideLandmark(x, y));

/** трамваи, суда, чайки, кнопки действий и звук вокруг игрока */
export function stepSurroundings(dt: number) {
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

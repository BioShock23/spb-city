import { Matrix4 } from 'three';
import { vectorLength } from '../../shared/math/vector-length.js';
import { queryElement } from '../boot/page-context.js';
import { currentSky, dayStateState, setRain, setTimeOfDay, setWeather, snapSky, weather } from '../weather/day-state.js';
import { sharedUniforms } from '../render/shared-uniforms.js';
import { enterCity } from '../boot/enter-city.js';
import { movingCars } from '../traffic/street-traffic.js';
import { placePlayer, placementState, player, setPlayerMode } from '../player/placement.js';
import { groundHeightState } from '../city/ground-height.js';
import { NORMAL_WATER_LEVEL, floodState, toggleFlood } from '../water/flood.js';
import { walkers } from '../people/walkers/kit.js';
import { showToast } from '../ui/hud.js';
import { citySound } from '../player/surroundings.js';
import { streetLightsState } from '../render/street-lights.js';
import { isMapOpen, toggleCityMap } from '../ui/city-map.js';
import { trailerSessionState } from '../cinema/trailer-session.js';
import { cityTour, stopTour } from '../tour/city-tour.js';

export const riverFestivalState = {
  shipMesh: undefined,
  shipMatrix: undefined,
  shipState: null,
  fireworkPoints: undefined,
  fireworkUniforms: undefined,
  burstDelay: 0,
  fillFireworkGeometry: null,
};

const shipRoute = [
  [-690, 42],
  [-560, 140],
  [-430, 238],
  [-320, 345],
  [-215, 450],
  [-80, 590],
  [30, 735],
  [-15, 850],
  [-170, 865],
  [-310, 750],
  [-350, 600],
  [-300, 490],
];

const shipLoopStart = 4;

let nextBurst = 0;

export let fireworkFlash = 0;

const fireworkColors = [
  [1, 0.05, 0.06],
  [1, 0.06, 0.2],
  [1, 0.42, 0.05],
  [1, 0.72, 0.32],
  [0.1, 0.32, 1],
  [0.06, 1, 0.22],
  [0.55, 0.1, 1],
];

/** точка плавного пути брига по параметру */
const shipRoutePoint = (routeProgress) => {
  const pointCount = shipRoute.length;
  const wrapIndex = (pointIndex) =>
    pointIndex < pointCount ? pointIndex : shipLoopStart + ((pointIndex - pointCount) % (pointCount - shipLoopStart));
  const segment = Math.floor(routeProgress);
  const t = routeProgress - segment;
  const [before, start, end, after] = [Math.max(0, segment - 1), segment, segment + 1, segment + 2].map(
    (pointIndex) => shipRoute[wrapIndex(pointIndex)],
  );
  return [0, 1].map(
    (axis) =>
      0.5 *
      (2 * start[axis] +
        (-before[axis] + end[axis]) * t +
        (2 * before[axis] - 5 * start[axis] + 4 * end[axis] - after[axis]) * t * t +
        (-before[axis] + 3 * start[axis] - 3 * end[axis] + after[axis]) * t * t * t),
  );
};

export function launchShip(startProgress) {
  if (!riverFestivalState.shipState || startProgress !== undefined) {
    riverFestivalState.shipState = {
      s: startProgress ?? 0.35,
      v: 7,
    };
  }
}

/** праздник: белая ночь, развод моста, бриг, игрок в катере */
export function startScarletSails() {
  enterCity();
  if (cityTour) {
    stopTour(1);
  }
  if (isMapOpen) {
    toggleCityMap(false);
  }
  if (floodState.isFlooding) {
    toggleFlood(false);
    floodState.waterLevel = NORMAL_WATER_LEVEL;
    sharedUniforms.uWl.value = floodState.waterLevel;
  }
  if (weather.now != 'clear') {
    setWeather('clear');
  }
  setTimeOfDay('white');
  riverFestivalState.shipState = null;
  groundHeightState.bridgeRaise = 0;
  groundHeightState.bridgeRaiseGoal = 1;
  groundHeightState.isBridgeRaisedByPlayers = true;
  queryElement('#bbr').classList.add('on');
  launchShip(0.95);
  placementState.playerMode = 'fly';
  player.x = -205;
  player.y = 352;
  player.yaw = player.boatYaw = (276 * Math.PI) / 180;
  setPlayerMode('boat');
  player.yaw = player.boatYaw = (276 * Math.PI) / 180;
  player.pitch = 0.14;
  movingCars.length = 0;
  walkers.length = 0;
  snapSky();
  riverFestivalState.burstDelay = 12;
  showToast('Алые паруса: праздник выпускников. Бриг сейчас пройдёт под мостом');
}

let fireworksTimeLeft = -9;

const FIREWORKS_SECONDS = 62;

export const fireworksLeft = () => Math.max(0, fireworksTimeLeft);

/** салют на столько секунд, ноль прекращает его */
export function playFireworks(seconds) {
  fireworksTimeLeft = seconds;
  riverFestivalState.burstDelay = 1.2;
  queryElement('#bfw').classList.toggle('on', seconds > 0);
  if (seconds > 0) {
    showToast('Салют над Невой');
  }
}

/** запускает салют над Невой или прекращает его */
export function toggleFireworks() {
  enterCity();
  if (cityTour) {
    stopTour(1);
  }
  if (isMapOpen) {
    toggleCityMap(false);
  }
  if (placementState.playerMode == 'sub') {
    placementState.playerMode = 'walk';
  }
  if (fireworksTimeLeft > 0) {
    playFireworks(0);
    return;
  }
  if (dayStateState.isRaining) {
    setRain(false);
  }
  if (dayStateState.targetSky.night < 0.5) {
    setTimeOfDay(dayStateState.targetSky.win > 0.5 ? 'winter' : 'night');
  }
  const distance = vectorLength(player.x + 330, player.y - 560);
  if (distance > 1500 || distance < 60 || (placementState.playerMode == 'walk' && distance > 900)) {
    setPlayerMode('walk');
    placePlayer(-262, 196, 340);
    player.pitch = 0.2;
  }
  playFireworks(FIREWORKS_SECONDS);
}

/** выпускает залпы большого салюта */
function stepFireworksShow(dt) {
  if (riverFestivalState.fillFireworkGeometry) {
    riverFestivalState.fillFireworkGeometry();
  }
  fireworksTimeLeft -= dt;
  sharedUniforms.uFwP.value.set(-330, 130, -600);
  riverFestivalState.burstDelay -= dt;
  if (fireworksTimeLeft <= 0) {
    queryElement('#bfw').classList.remove('on');
    return;
  }
  if (riverFestivalState.burstDelay > 0) {
    return;
  }
  const burstPlaces = riverFestivalState.fireworkUniforms.uA.value;
  const burstColors = riverFestivalState.fireworkUniforms.uB.value;
  const isFinale = fireworksTimeLeft < 9;
  const roll = Math.random();
  const burstKind = isFinale ? 1 : roll < 0.3 ? 0 : roll < 0.5 ? 1 : roll < 0.64 ? 2 : roll < 0.8 ? 3 : 5;
  const burstColor = fireworkColors[(Math.random() * fireworkColors.length) | 0];
  const burstCount = isFinale || Math.random() < 0.4 ? 3 : 1;
  const burstHeight = 95 + Math.random() * 75;
  for (let i = 0; i < burstCount; i++) {
    const burstIndex = nextBurst++ % 14;
    if (burstPlaces[burstIndex].w >= 0 && burstPlaces[burstIndex].w < 3) {
      continue;
    }
    const sideStep = burstCount > 1 ? i - 1 : ((Math.random() * 3) | 0) - 1;
    burstPlaces[burstIndex].set(
      -330 + sideStep * 95 + (Math.random() * 2 - 1) * 14,
      burstHeight + (i == 1 ? 22 : 0),
      -(600 + sideStep * 62 + (Math.random() * 2 - 1) * 14),
      0.0001,
    );
    burstColors[burstIndex].set(...(burstKind == 1 ? [1, 0.62, 0.25] : burstColor), burstKind);
  }
  riverFestivalState.burstDelay = isFinale ? 0.5 + Math.random() * 0.35 : 0.55 + Math.random() * (burstCount > 1 ? 1.6 : 0.8);
}

/** шаг брига, вспышек, их звука и подсветки города */
export function stepFestival(dt) {
  if (streetLightsState.nightLights) {
    streetLightsState.nightLights.beams(
      currentSky.night > 0.2 &&
        currentSky.wet < 0.05 &&
        (fireworksTimeLeft > -3 || (groundHeightState.bridgeRaiseGoal && !!riverFestivalState.shipState)),
      dt,
      player,
      currentSky.night,
    );
  }
  if (!riverFestivalState.shipMesh) {
    return;
  }
  if (fireworksTimeLeft > -5) {
    stepFireworksShow(dt);
  }
  riverFestivalState.shipMesh.userData.on = !!riverFestivalState.shipState;
  if (riverFestivalState.shipState) {
    const shipPoint = shipRoutePoint(riverFestivalState.shipState.s);
    const pointAhead = shipRoutePoint(riverFestivalState.shipState.s + 0.01);
    const metersPerStep = vectorLength(pointAhead[0] - shipPoint[0], pointAhead[1] - shipPoint[1]) / 0.01 || 1;
    riverFestivalState.shipState.v +=
      ((riverFestivalState.shipState.s < 2.1 ? 8 : 4) - riverFestivalState.shipState.v) * Math.min(1, dt * 0.3);
    if (!(riverFestivalState.shipState.s > 1.3 && riverFestivalState.shipState.s < 1.62 && groundHeightState.bridgeRaise < 0.85)) {
      riverFestivalState.shipState.s += (riverFestivalState.shipState.v * dt) / metersPerStep;
    }
    if (riverFestivalState.shipState.s > 200) {
      riverFestivalState.shipState.s -= (shipRoute.length - shipLoopStart) * 20;
    }
    const seconds = performance.now() / 1000;
    const heading = Math.atan2(pointAhead[0] - shipPoint[0], pointAhead[1] - shipPoint[1]);
    riverFestivalState.shipState.x = shipPoint[0];
    riverFestivalState.shipState.y = shipPoint[1];
    riverFestivalState.shipState.h = heading;
    riverFestivalState.shipMatrix
      .makeRotationY(Math.PI / 2 - heading)
      .multiply(new Matrix4().makeRotationX(Math.sin(seconds * 0.6) * 0.018))
      .multiply(new Matrix4().makeRotationZ(Math.sin(seconds * 0.47) * 0.008));
    riverFestivalState.shipMatrix.setPosition(shipPoint[0], floodState.waterLevel + 2.2 + Math.sin(seconds * 0.7) * 0.08, -shipPoint[1]);
  }
  const burstPlaces = riverFestivalState.fireworkUniforms.uA.value;
  const burstColors = riverFestivalState.fireworkUniforms.uB.value;
  const playerDistance = vectorLength(player.x + 385, player.y - 520);
  let isAnyAlive = false;
  let flashSum = 0;
  riverFestivalState.fireworkUniforms.uBig.value = fireworksTimeLeft > -4 ? 1 : 0;
  const flashColor = sharedUniforms.uFwC.value.set(0, 0, 0);
  for (let burstIndex = 0; burstIndex < 14; burstIndex++) {
    const burstPlace = burstPlaces[burstIndex];
    if (burstPlace.w < 0) {
      continue;
    }
    const previousAge = burstPlace.w;
    burstPlace.w += dt;
    if (previousAge < 1.35 && burstPlace.w >= 1.35 && playerDistance < 2500) {
      citySound.boom(vectorLength(player.x - burstPlace.x, player.y + burstPlace.z, burstPlace.y));
    }
    if (burstPlace.w > 5) {
      burstPlace.w = -1;
    } else if (((isAnyAlive = true), burstPlace.w > 1.35)) {
      const brightness = Math.exp(-(burstPlace.w - 1.35) * 1.8);
      flashSum += Math.exp(-(burstPlace.w - 1.35) * 3);
      flashColor.x += burstColors[burstIndex].x * brightness;
      flashColor.y += burstColors[burstIndex].y * brightness;
      flashColor.z += burstColors[burstIndex].z * brightness;
    }
  }
  if (
    !(fireworksTimeLeft > 0) &&
    groundHeightState.bridgeRaiseGoal &&
    currentSky.night > 0.2 &&
    currentSky.wet < 0.05 &&
    playerDistance < 6000 &&
    ((riverFestivalState.burstDelay -= dt), riverFestivalState.burstDelay < 0)
  ) {
    const launchCount = Math.random() < 0.13 ? 4 : 1;
    for (let launchIndex = 0; launchIndex < launchCount; launchIndex++) {
      const burstIndex = nextBurst++ % 14;
      const burstColor = fireworkColors[(Math.random() * fireworkColors.length) | 0];
      const roll = Math.random();
      const burstKind = roll < 0.45 ? 0 : roll < 0.68 ? 1 : roll < 0.82 ? 2 : 3;
      if (burstPlaces[burstIndex].w >= 0 && burstPlaces[burstIndex].w < 3) {
        continue;
      }
      const sideOffset = (Math.random() * 2 - 1) * 75;
      burstPlaces[burstIndex].set(
        (cityTour || trailerSessionState.trailer.on ? -610 : -385) + sideOffset * 0.45,
        72 + Math.random() * 52,
        -((cityTour || trailerSessionState.trailer.on ? 235 : 520) + sideOffset * 0.85 + (Math.random() * 2 - 1) * 12),
        0.0001 + launchIndex * 0,
      );
      burstColors[burstIndex].set(...(burstKind == 1 ? [1, 0.62, 0.25] : burstColor), burstKind);
    }
    riverFestivalState.burstDelay = 0.45 + Math.random() * (launchCount > 1 ? 2.4 : 1.1);
  }
  riverFestivalState.fireworkPoints.visible = isAnyAlive;
  riverFestivalState.fireworkPoints.userData.live = isAnyAlive;
  sharedUniforms.uFwC.value.multiplyScalar(currentSky.night * (fireworksTimeLeft > -4 ? 1.1 : 0.5));
  if (fireworksTimeLeft <= 0) {
    sharedUniforms.uFwP.value.set(cityTour ? -610 : -385, 95, cityTour ? -235 : -520);
  }
  fireworkFlash = (Math.min(1.2, flashSum) * 0.5) / (1 + playerDistance / 500);
}

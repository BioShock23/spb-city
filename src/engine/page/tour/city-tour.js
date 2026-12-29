import { vectorLength } from '../../shared/math/vector-length.js';
import { VIEWPOINTS } from './viewpoints.js';
import { TOUR_STOPS } from './facts.js';
import { queryElement } from '../boot/page-context.js';
import { dayStateState, setRain, setTimeOfDay, setWeather, snapSky, weather } from '../weather/day-state.js';
import { sharedUniforms } from '../render/shared-uniforms.js';
import { coverWithSnapshot, enterCity } from '../boot/enter-city.js';
import { qualityLevel } from '../boot/quality-level.js';
import { isWallShaderFull } from '../tiles/tile-assembly.js';
import { areTilesReady, tileStreamingState } from '../tiles/tile-streaming.js';
import { movingCars, streetTrafficState } from '../traffic/street-traffic.js';
import { cancelJump, flyVelocity, jumpWhenReady, placePlayer, placementState, player } from '../player/placement.js';
import { groundHeightState } from '../city/ground-height.js';
import { NORMAL_WATER_LEVEL, floodState, toggleFlood } from '../water/flood.js';
import { walkers } from '../people/walkers/kit.js';
import { findScene, hudState, showToast, updateHud } from '../ui/hud.js';
import { renderFrameState } from '../render/render-frame.js';
import { isMapOpen, toggleCityMap } from '../ui/city-map.js';
import { launchShip, riverFestivalState } from '../places/river-festival.js';
import { lerp } from '../../shared/math/scalar.js';

export const cityTourState = {
  stepIntroCamera: undefined,
};

export let cityTour = null;

const tourCameraStart = (stop, progress) => {
  const pose = {};
  placeTourCamera(stop, progress, pose);
  return pose;
};

const tourStopArea = (stop) => {
  const startPose = tourCameraStart(stop, 0);
  const shot = stop[4];
  return [
    shot[0] == 'o' ? (startPose.x + shot[1]) / 2 : startPose.x,
    shot[0] == 'o' ? (startPose.y + shot[2]) / 2 : startPose.y,
    2600,
    720,
    250,
  ];
};

export function goToTourStop(stopIndex) {
  if (!cityTour) {
    return;
  }
  const stop = TOUR_STOPS[stopIndex];
  if (!stop) {
    stopTour();
    const unfoundCount = hudState.placeScenes.L.filter((place) => !place.d.hidden && !hudState.placeScenes.found[place.d.id]).length;
    if (unfoundCount) {
      setTimeout(() => cityTour || showToast('Экскурсия закончилась. Ненайденных сцен в городе ещё ' + unfoundCount, 6000), 2800);
    }
    return;
  }
  cityTour.go = stopIndex;
  cityTour.gt = 0;
  cityTour.n = 0;
  tileStreamingState.extraStreamCenters = [tourStopArea(stop)];
  tileStreamingState.extraStreamCenters[0][4] = 0;
}

/** ставит погоду, время и камеру остановки, пишет подписи */
export function showTourStop(stopIndex) {
  const stop = TOUR_STOPS[stopIndex];
  const isTouch = matchMedia('(pointer:coarse)').matches;
  coverWithSnapshot();
  cityTour.i = stopIndex;
  cityTour.go = null;
  cityTour.t = 0;
  placementState.playerMode = 'fly';
  flyVelocity.set(0, 0, 0);
  if (!!stop[3] != dayStateState.isRaining) {
    setRain(!!stop[3]);
  } else if (!dayStateState.isRaining && weather.now != 'clear') {
    setWeather('clear');
  }
  setTimeOfDay(stop[2]);
  const options = stop[5] || {};
  groundHeightState.bridgeRaiseGoal = options.sail ? 1 : 0;
  if (options.sail) {
    groundHeightState.bridgeRaise = 0;
    launchShip(0.95);
    riverFestivalState.burstDelay = 9;
  }
  placeTourCamera(stop, 0);
  snapSky();
  renderFrameState.shouldSnapFov = 1;
  movingCars.length = 0;
  walkers.length = 0;
  if (stop[4][0] == 's') {
    hudState.placeScenes.again(stop[4][1]);
  }
  if (options.cv) {
    streetTrafficState.motorcade.start(1, 170, 175);
  }
  updateHud();
  queryElement('#street').textContent = stop[0];
  queryElement('#house').textContent = stop[1];
  queryElement('#hint').textContent =
    stopIndex +
    1 +
    ' из ' +
    TOUR_STOPS.length +
    (isTouch ? '. Нажми на экран, чтобы остаться здесь' : '. Пробел — дальше, любая другая клавиша — остаться здесь');
  tileStreamingState.extraStreamCenters = TOUR_STOPS[stopIndex + 1] ? [tourStopArea(TOUR_STOPS[stopIndex + 1])] : [];
}

/** ставит камеру на путь остановки: облёт, сценка или проезд */
export function placeTourCamera(stop, progress, pose = player) {
  const shot = stop[4];
  const eased = progress * progress * (3 - 2 * progress) * 0.55 + progress * 0.45;
  const degree = Math.PI / 180;
  if (shot[0] == 'o') {
    const [, centerX, centerY, radius, startHeight, endHeight, lookHeight, startAngle, endAngle] = shot;
    const angle = lerp(startAngle, endAngle, eased) * degree;
    pose.x = centerX + Math.sin(angle) * radius;
    pose.y = centerY + Math.cos(angle) * radius;
    pose.y3 = lerp(startHeight, endHeight, eased);
    pose.yaw = angle + Math.PI;
    pose.pitch = Math.atan2(lookHeight - pose.y3, radius);
  } else if (shot[0] == 's') {
    const [, sceneId, startOffset, endOffset, [focusX, focusY, focusHeight], portraitScale = 1.3] = shot;
    const scale = innerWidth < innerHeight ? portraitScale : 1;
    const place = findScene(sceneId).d;
    const placeYaw = (place.yaw || 0) * degree;
    const toCity = (localX, localY) => [
      place.x - localX * Math.cos(placeYaw) + localY * Math.sin(placeYaw),
      place.y + localX * Math.sin(placeYaw) + localY * Math.cos(placeYaw),
    ];
    const cameraPoint = toCity(
      focusX + (lerp(startOffset[0], endOffset[0], eased) - focusX) * scale,
      focusY + (lerp(startOffset[1], endOffset[1], eased) - focusY) * scale,
    );
    const focusPoint = toCity(focusX, focusY);
    pose.x = cameraPoint[0];
    pose.y = cameraPoint[1];
    pose.y3 = focusHeight + (lerp(startOffset[2], endOffset[2], eased) - focusHeight) * scale;
    pose.yaw = Math.atan2(focusPoint[0] - cameraPoint[0], focusPoint[1] - cameraPoint[1]);
    pose.pitch = Math.atan2(focusHeight - pose.y3, vectorLength(focusPoint[0] - cameraPoint[0], focusPoint[1] - cameraPoint[1]));
  } else {
    const [, x, y, startYaw, endYaw, startHeight, endHeight, startPitch, endPitch, travel] = shot;
    pose.yaw = lerp(startYaw, endYaw, eased) * degree;
    pose.x = x + Math.sin(startYaw * degree) * travel * eased;
    pose.y = y + Math.cos(startYaw * degree) * travel * eased;
    pose.y3 = lerp(startHeight, endHeight, eased);
    pose.pitch = (lerp(startPitch, endPitch, eased) - (innerWidth < innerHeight ? 8 : 0)) * degree;
  }
  pose.ry = pose.y3;
}

/** двигает камеру экскурсии и переключает остановки */
export function stepTour(dt) {
  const stop = TOUR_STOPS[cityTour.i];
  if (stop) {
    cityTour.t += dt;
    const duration = stop[5]?.s || 10;
    placeTourCamera(stop, Math.min(1, cityTour.t / duration));
    if (stop[5]?.nc) {
      for (let i = movingCars.length - 1; i >= 0; i--) {
        if (vectorLength(movingCars[i].x - player.x, movingCars[i].y - player.y) < 130) {
          streetTrafficState.carTraffic.kill(i);
        }
      }
    }
    if (cityTour.t > duration && cityTour.go == null) {
      goToTourStop(cityTour.i + 1);
    }
    if (!cityTour) {
      return;
    }
  } else if (placementState.playerMode == 'intro') {
    cityTourState.stepIntroCamera(performance.now());
  }
  if (cityTour.go == null) {
    return;
  }
  cityTour.gt += dt;
  const nextArea = tourStopArea(TOUR_STOPS[cityTour.go]);
  if (
    ((isWallShaderFull || qualityLevel < 1) && areTilesReady(nextArea[0], nextArea[1], 1500, qualityLevel < 1 ? 300 : 520)) ||
    cityTour.gt > 9
  ) {
    showTourStop(cityTour.go);
  } else if (cityTour.gt > 0.4 && !cityTour.n) {
    cityTour.n = 1;
    showToast(cityTour.i < 0 ? 'Экскурсия начинается' : 'Следующее место: ' + TOUR_STOPS[cityTour.go][0]);
  }
}

/** начинает экскурсию или останавливает идущую */
export function toggleTour() {
  enterCity();
  cancelJump();
  if (cityTour) {
    return stopTour();
  }
  if (isMapOpen) {
    toggleCityMap(false);
  }
  if (floodState.isFlooding) {
    toggleFlood(false);
    floodState.waterLevel = NORMAL_WATER_LEVEL;
    sharedUniforms.uWl.value = floodState.waterLevel;
  }
  placementState.pendingJump = null;
  if (placementState.playerMode != 'intro' && placementState.playerMode != 'sub') {
    placementState.playerMode = 'fly';
  }
  if (placementState.playerMode == 'sub') {
    placementState.playerMode = 'walk';
  }
  cityTour = {
    i: -1,
    t: 0,
    was: [dayStateState.timeOfDayKey, dayStateState.isRaining],
  };
  queryElement('#btour').classList.add('on');
  document.body.classList.add('tour');
  goToTourStop(0);
}

/** заканчивает экскурсию, возвращает погоду и игрока */
export function stopTour(shouldStay) {
  if (!cityTour) {
    return;
  }
  const stop = TOUR_STOPS[cityTour.i] || TOUR_STOPS[0];
  const savedWeather = cityTour.was;
  const shouldReturn = !shouldStay;
  cityTour = null;
  tileStreamingState.extraStreamCenters = [];
  renderFrameState.shouldSnapFov = 0;
  queryElement('#btour').classList.remove('on');
  document.body.classList.remove('tour');
  queryElement('#fade').classList.remove('on');
  placementState.pressedKeys = {};
  const x = player.x;
  const y = player.y;
  const yawDegrees = (player.yaw * 180) / Math.PI;
  placementState.playerMode = 'walk';
  if (shouldReturn) {
    groundHeightState.bridgeRaiseGoal = 0;
    if (savedWeather[1] != dayStateState.isRaining) {
      setRain(savedWeather[1]);
    }
    setTimeOfDay(savedWeather[0]);
    const startViewpoint = VIEWPOINTS[0];
    placementState.playerMode = 'fly';
    jumpWhenReady(startViewpoint[1], startViewpoint[2], () => {
      placementState.playerMode = 'walk';
      placePlayer(startViewpoint[1], startViewpoint[2], startViewpoint[3]);
      snapSky();
      player.pitch = 0.04;
      updateHud();
    });
    return updateHud();
  } else {
    placePlayer(x, y, yawDegrees);
  }
  player.pitch = 0.04;
  updateHud();
}

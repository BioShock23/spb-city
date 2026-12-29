import { vectorLength } from '../../shared/math/vector-length.js';
import { tileIndexAt } from '../../shared/city/grid.js';
import { trafficLightState } from '../traffic/signals.js';
import { createCityEdge } from './city-edge.js';
import { countPointsNear, distanceToPolyline } from '../city/spatial-queries.js';
import { createCitySound } from '../audio/city-sound.js';
import { queryElement } from '../boot/page-context.js';
import { currentSky, weather } from '../weather/day-state.js';
import { sharedUniforms } from '../render/shared-uniforms.js';
import { mustCompileInSequence } from '../render/webgl-renderer.js';
import { lastPlayerMoveAt, urgentShadersLeft } from '../render/shader-queue.js';
import { enterCityState, isVeilUp } from '../boot/enter-city.js';
import { tileStreamingState, tiles } from '../tiles/tile-streaming.js';
import { movingCars, streetTrafficState } from '../traffic/street-traffic.js';
import { flyVelocity, placementState, player } from './placement.js';
import { propGeometriesState } from '../props/prop-geometries.js';
import { groundHeightAt, isWaterAt, roadsNear, streetNameAt } from '../city/ground-height.js';
import { floodState } from '../water/flood.js';
import { boatModeState } from './boat-mode.js';
import { isaacCenter, roofModeState, roofWalker } from './roof-mode.js';
import { vehicleModesState } from './vehicle-modes.js';
import { showToast } from '../ui/hud.js';
import { stepTramRide, tramModeState } from './tram-mode.js';
import { metroModeState } from './metro-mode.js';
import { cityTour } from '../tour/city-tour.js';
import { clamp } from '../../shared/math/scalar.js';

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
  gulls = [...Array(12)].map((unusedValue, gullIndex) => ({
    r: 14 + ((gullIndex * 4) % 30),
    a: gullIndex * 2.4,
    h: 11 + ((gullIndex * 5) % 17),
    v: (0.25 + (gullIndex % 4) * 0.06) * (gullIndex & 1 ? 1 : -1),
    x: 0,
    y: 0,
    c: gullIndex / 12,
    set: 0,
  }));
}

export const soundPan = (x, y) => {
  const angle = Math.atan2(x - player.x, y - player.y) - player.yaw;
  return clamp(Math.sin(angle) * 0.8, -1, 1);
};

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
    const metroAction = metroModeState.metro.act();
    if (metroAction !== tramModeState.actionText) {
      tramModeState.actionText = metroAction;
      const actionButton = queryElement('#tram');
      actionButton.classList.toggle('on', !!metroAction);
      actionButton.classList.remove('top');
      actionButton.textContent = metroAction + (matchMedia('(pointer:coarse)').matches ? '' : ' (E)');
    }
    queryElement('#metro').classList.remove('on');
    metroModeState.metroNearby = null;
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
    streetTrafficState.trams.sg ??= streetTrafficState.trafficSignals.list;
    streetTrafficState.trams.gr ??= (signal) => trafficLightState(sharedUniforms.uTime.value, signal);
  }
  if (tileStreamingState.city.tram.length) {
    streetTrafficState.trams.step(
      floodState.waterLevel > 0 ? 0 : dt,
      player,
      placementState.playerMode == 'walk',
      groundHeightAt,
      (tram, isAtStop) => {
        citySound.tramBell(
          tram.in
            ? {
                d: 9,
                x: player.x,
                y: player.y,
              }
            : tram,
          soundPan,
        );
        if (isAtStop) {
          const streetName = streetNameAt(tram.x, tram.y, 60);
          showToast('Остановка' + (streetName ? ': ' + streetName : ''));
        }
      },
    );
  }
  if (tileStreamingState.city.tram.length) {
    tramModeState.tramPassengers.step(dt, floodState.waterLevel > -0.2);
    stepTramRide();
  }
  streetTrafficState.ships.step(dt, player);
  streetTrafficState.ships.ice = currentSky.win > 0.6;
  soundLevels.t -= dt;
  if (soundLevels.t < 0) {
    soundLevels.t = 0.4;
    let waterAmount = 0;
    for (let directionIndex = 0; directionIndex < 8; directionIndex++) {
      for (const [probeRadius, weight] of [
        [14, 0.09],
        [45, 0.05],
        [120, 0.03],
      ]) {
        if (
          isWaterAt(player.x + Math.cos(directionIndex * 0.785) * probeRadius, player.y + Math.sin(directionIndex * 0.785) * probeRadius)
        ) {
          waterAmount += weight;
        }
      }
    }
    soundLevels.water = floodState.waterLevel > 0 ? 1 : Math.min(1, waterAmount);
    let treeCount = 0;
    for (let rowOffset = -1; rowOffset < 2; rowOffset++) {
      for (let columnOffset = -1; columnOffset < 2; columnOffset++) {
        const tile = tiles.get(tileIndexAt(player.x + columnOffset * 50, player.y + rowOffset * 50));
        if (!(
          !tile ||
          !tile.tr ||
          (columnOffset && tileIndexAt(player.x + columnOffset * 50, player.y) == tileIndexAt(player.x, player.y)) ||
          (rowOffset && tileIndexAt(player.x, player.y + rowOffset * 50) == tileIndexAt(player.x, player.y))
        )) {
          treeCount += countPointsNear(tile.tr, tile.ox - player.x, tile.oy - player.y);
        }
      }
    }
    soundLevels.green = Math.min(1, treeCount / 22);
    let roadDistance = 60;
    for (const road of roadsNear(player.x, player.y, 0)) {
      if (!(road.c < 1 || road.c > 2)) {
        roadDistance = distanceToPolyline(road.p, player.x, player.y, roadDistance);
      }
    }
    soundLevels.road = 1 - roadDistance / 60;
    soundLevels.fort = vectorLength(player.x - 37, player.y - 1240);
    let nearestDistance = 34;
    let stationName = null;
    if (placementState.playerMode == 'walk') {
      for (const entrance of (tileStreamingState.city.sub_ ||= tileStreamingState.city.N.filter(
        (cityPoint) => cityPoint[0] == 4 && cityPoint[3],
      ))) {
        const distance = vectorLength(entrance[1] - player.x, entrance[2] - player.y);
        if (distance < nearestDistance) {
          nearestDistance = distance;
          stationName = tileStreamingState.city.names[entrance[3] - 1].replace(/\s*-\s*\d+$/, '');
        }
      }
    }
    tramModeState.tramNearby = null;
    if (placementState.playerMode == 'walk' && floodState.waterLevel < 0) {
      for (const tram of streetTrafficState.trams) {
        if (tram.sec) {
          for (const [sectionX, sectionY, sectionYaw] of tram.sec) {
            const dx = player.x - sectionX;
            const dy = player.y - sectionY;
            if (
              Math.abs(dx * Math.sin(sectionYaw) + dy * Math.cos(sectionYaw)) < 9 &&
              Math.abs(dx * Math.cos(sectionYaw) - dy * Math.sin(sectionYaw)) < 7
            ) {
              tramModeState.tramNearby = tram;
            }
          }
        }
      }
    }
    roofModeState.isNearColonnade =
      placementState.playerMode == 'walk' && vectorLength(player.x - isaacCenter[0], player.y - isaacCenter[1]) < 168;
    const newActionText =
      placementState.playerMode == 'roof'
        ? 'Спуститься на улицу'
        : placementState.playerMode == 'tram'
          ? 'Выйти из трамвая'
          : placementState.playerMode == 'top'
            ? 'Спуститься на площадь'
            : tramModeState.tramNearby
              ? 'Сесть в трамвай'
              : roofModeState.isNearColonnade
                ? 'Подняться на колоннаду'
                : '';
    if (newActionText !== tramModeState.actionText) {
      tramModeState.actionText = newActionText;
      const actionButton = queryElement('#tram');
      actionButton.classList.toggle('on', !!newActionText);
      actionButton.classList.toggle(
        'top',
        placementState.playerMode == 'top' ||
          placementState.playerMode == 'roof' ||
          (!tramModeState.tramNearby && roofModeState.isNearColonnade),
      );
      if (newActionText) {
        actionButton.textContent = newActionText + (matchMedia('(pointer:coarse)').matches ? '' : ' (E)');
      }
    }
    if (newActionText) {
      stationName = null;
    }
    if (
      mustCompileInSequence &&
      stationName &&
      enterCityState.isWorldReady &&
      stationName !== metroModeState.preparedStation &&
      performance.now() - lastPlayerMoveAt > 1500
    ) {
      metroModeState.preparedStation = stationName;
      metroModeState.metro.prep(stationName, 1);
    }
    if (stationName !== metroModeState.metroNearby) {
      metroModeState.metroNearby = stationName;
      if (stationName && !mustCompileInSequence && enterCityState.isWorldReady && !urgentShadersLeft()) {
        metroModeState.metro.prep();
      }
      const metroButton = queryElement('#metro');
      metroButton.classList.toggle('on', !!stationName);
      if (stationName) {
        metroButton.textContent = 'Метро «' + stationName + '». Спуститься' + (matchMedia('(pointer:coarse)').matches ? '' : ' (E)');
      }
    }
  }
  for (const gull of gulls) {
    gull.a += gull.v * dt;
    const dx = gull.x - player.x;
    const dy = gull.y - player.y;
    if (!gull.set || dx * dx + dy * dy > 40000) {
      if (soundLevels.water < 0.12 || currentSky.win > 0.5) {
        gull.set = 0;
        continue;
      }
      const angle = Math.random() * 6.283;
      const distance = 20 + Math.random() * 90;
      gull.x = player.x + Math.cos(angle) * distance;
      gull.y = player.y + Math.sin(angle) * distance;
      gull.set = 1;
    }
  }
  {
    const gullGeometry = surroundingsState.gullMesh.geometry;
    const attributes = gullGeometry.attributes;
    const now = performance.now();
    let shownGullCount = 0;
    for (const gull of gulls) {
      if (gull.set) {
        attributes.iA.setXYZW(
          shownGullCount,
          gull.x + Math.cos(gull.a) * gull.r - propGeometriesState.instanceOrigin[0],
          gull.h + Math.sin(gull.a * 1.7) * 3,
          -(gull.y + Math.sin(gull.a) * gull.r - propGeometriesState.instanceOrigin[1]),
          Math.PI + gull.a - (gull.v > 0 ? 0 : Math.PI),
        );
        attributes.iB.setXYZW(
          shownGullCount++,
          1,
          1 + 1.6 * Math.sin(now / 110 + gull.c * 30) * Math.max(0, Math.sin(now / 1700 + gull.c * 9)),
          1,
          gull.c,
        );
      }
    }
    if (shownGullCount) {
      attributes.iA.needsUpdate = attributes.iB.needsUpdate = true;
    }
    gullGeometry.instanceCount = shownGullCount;
    surroundingsState.gullMesh.userData.O.value.set(propGeometriesState.instanceOrigin[0], 0, -propGeometriesState.instanceOrigin[1]);
  }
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
  const nearCars = movingCars
    .filter((car) => Math.abs(car.x - player.x) < 70 && Math.abs(car.y - player.y) < 70)
    .map((car) => ({
      d: vectorLength(car.x - player.x, car.y - player.y),
      v: car.v,
      x: car.x,
      y: car.y,
    }))
    .filter((nearCar) => nearCar.d < 70)
    .sort((carA, carB) => carA.d - carB.d)
    .slice(0, 4);
  for (const nearCar of nearCars) {
    nearCar.p = soundPan(nearCar.x, nearCar.y);
  }
  const nearestTram = streetTrafficState.trams.filter((tram) => tram.sec).sort((tramA, tramB) => tramA.d - tramB.d)[0];
  citySound.update(
    {
      h: player.y3,
      ...soundLevels,
      boat: placementState.playerMode == 'boat',
      speed:
        placementState.playerMode == 'boat'
          ? Math.abs(boatModeState.boatSpeed)
          : placementState.playerMode == 'wing'
            ? vehicleModesState.paraglider.v * 1.5
            : placementState.playerMode == 'fly'
              ? flyVelocity.length()
              : 0,
      cars: nearCars,
      tram:
        nearestTram && nearestTram.d < 130
          ? {
              d: nearestTram.in ? 7 : nearestTram.d,
              v: nearestTram.v,
              p: soundPan(nearestTram.x, nearestTram.y),
            }
          : null,
      winter: currentSky.win > 0.5,
      rain: player.y3 < 400 ? weather.pour : 0,
      night: currentSky.night > 0.5,
      noon: () => {
        citySound.cannon(vectorLength(player.x + 60, player.y - 1080));
        showToast('Полуденный выстрел с Нарышкина бастиона');
      },
    },
    dt,
  );
}

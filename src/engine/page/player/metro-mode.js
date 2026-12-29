import { vectorLength } from '../../shared/math/vector-length.js';
import { queryElement } from '../boot/page-context.js';
import { currentSky } from '../weather/day-state.js';
import { mustCompileInSequence } from '../render/webgl-renderer.js';
import { shaderQueueState } from '../render/shader-queue.js';
import { enterCity } from '../boot/enter-city.js';
import { frameStats, qualityLevel } from '../boot/quality-level.js';
import { cancelJump, jumpWhenReady, placePlayer, placementState, player, setPlayerMode, stepAwayFromWalls } from './placement.js';
import { isInsideBuilding } from './collision.js';
import { showToast, updateHud } from '../ui/hud.js';
import { citySound } from './surroundings.js';
import { gradeSettings, renderFrameState, waterProbe } from '../render/render-frame.js';
import { neutralExposure, postPipeline } from '../render/post-processing.js';
import { isMapOpen, toggleCityMap } from '../ui/city-map.js';
import { cityTour, stopTour } from '../tour/city-tour.js';

export const metroModeState = {
  metroStations: [],
  metroNearby: null,
  metro: undefined,
  preparedStation: '',
};

export const fadeThrough = (action) => {
  const fadeClasses = queryElement('#fade').classList;
  const jumpNumber2 = ++placementState.jumpNumber;
  fadeClasses.add('on');
  placementState.pressedKeys = {};
  setTimeout(() => {
    try {
      if (jumpNumber2 == placementState.jumpNumber) {
        action();
      }
    } finally {
      setTimeout(() => fadeClasses.remove('on'), 350);
    }
  }, 600);
};

let pendingDescent = null;

/** спускает игрока на станцию */
export function enterMetro(stationName) {
  enterCity();
  if (cityTour) {
    stopTour(1);
  }
  if (isMapOpen) {
    toggleCityMap(false);
  }
  if (!metroModeState.metro.has(stationName)) {
    const station = metroModeState.metroStations.find((candidate) => candidate[0] == stationName);
    return station && rideToStation(station);
  }
  cancelJump();
  if (!metroModeState.metro.rdy(stationName)) {
    const startX = player.x;
    const startY = player.y;
    const startMode = placementState.playerMode;
    const descentToken = (pendingDescent = {});
    showToast('Спускаемся в метро. Эскалатор уже едет', 12000);
    metroModeState.metro.prep(stationName).then(() => {
      if (
        descentToken === pendingDescent &&
        placementState.playerMode == startMode &&
        !placementState.pendingJump &&
        !cityTour &&
        vectorLength(player.x - startX, player.y - startY) < 60
      ) {
        enterMetro(stationName);
      }
    });
    return;
  }
  fadeThrough(() => {
    if (frameStats) {
      frameStats.note('metro');
    }
    if (placementState.playerMode != 'walk' && placementState.playerMode != 'sub') {
      setPlayerMode('walk');
    }
    metroModeState.metro.lift = 0;
    metroModeState.metro.enter(stationName);
    placementState.playerMode = 'sub';
    metroModeState.metroNearby = null;
    updateHud();
    showToast((metroModeState.metro.out ? 'Наземная станция «' : 'Спускаемся на станцию «') + stationName + '»');
  });
}

/** выводит игрока на улицу у станции */
export function leaveMetro(nextMode) {
  if (placementState.playerMode == 'sub') {
    fadeThrough(() => {
      if (placementState.playerMode != 'sub') {
        return;
      }
      const station = metroModeState.metroStations.find((candidate) => candidate[0] == metroModeState.metro.name);
      placementState.playerMode = 'walk';
      if (mustCompileInSequence) {
        shaderQueueState.fullShadersNotBefore = performance.now() + 12000;
      }
      placePlayer(station[1], station[2], 0);
      player.yaw = [...Array(16)]
        .map((unusedValue, directionIndex) => directionIndex * 0.3927)
        .sort((yawA, yawB) => openDistance(yawB) - openDistance(yawA))[0];
      player.pitch = 0.04;
      stepAwayFromWalls();
      metroModeState.metroNearby = null;
      updateHud();
      showToast('«' + station[0] + '»');
      if (nextMode && nextMode != 'walk') {
        setPlayerMode(nextMode);
      }
    });
  }
}

export function rideToStation(station) {
  citySound.metro();
  jumpWhenReady(station[1], station[2], () => {
    placementState.playerMode = 'walk';
    placePlayer(station[1], station[2], (player.yaw * 180) / Math.PI);
    const yaws = [...Array(16)].map((unusedValue, directionIndex) => directionIndex * 0.3927);
    player.yaw = yaws.sort((yawA, yawB) => openDistance(yawB) - openDistance(yawA))[0];
    stepAwayFromWalls();
    metroModeState.metroNearby = null;
    updateHud();
    showToast('Станция «' + station[0] + '»');
  });
}

const openDistance = (yaw) => {
  let distance = 3;
  for (; distance < 60 && !isInsideBuilding(player.x + Math.sin(yaw) * distance, player.y + Math.cos(yaw) * distance); distance += 4) {}
  return distance;
};

const metroHighlightTint = [1.03, 1, 0.96];

const metroShadowTint = [0.95, 1, 1.05];

export function renderMetro() {
  waterProbe.drop();
  const frame = metroModeState.metro.draw(postPipeline.RT, postPipeline.RR, postPipeline.w, postPipeline.h, qualityLevel, postPipeline);
  const grade = gradeSettings;
  renderFrameState.framesSinceReset++;
  grade.exp = metroModeState.metro.out ? Math.min(1.2, currentSky.exp * 1.6) : 0.98;
  grade.ghi = metroHighlightTint;
  grade.gsh = metroShadowTint;
  grade.sat = 1.18;
  grade.ev = neutralExposure;
  grade.night = 0;
  grade.shOn = grade.sunOn = false;
  grade.thr = 1.5;
  grade.bl = 0.12;
  grade.sub = true;
  postPipeline.run(frame, grade);
}

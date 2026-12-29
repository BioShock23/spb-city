import { vectorLength } from '../../shared/math/vector-length.js';
import { timeOfDayPresets } from '../render/time-of-day.js';
import { createTrailerDirector } from './director.js';
import { createVideoRecorder } from './recorder.js';
import { queryElement } from '../boot/page-context.js';
import { dayStateState, setWeather, snapSky, weather } from '../weather/day-state.js';
import { sharedUniforms } from '../render/shared-uniforms.js';
import { resizeRender, webglRendererState } from '../render/webgl-renderer.js';
import { coverWithSnapshot, enterCity } from '../boot/enter-city.js';
import { qualityLevel } from '../boot/quality-level.js';
import { isWallShaderFull } from '../tiles/tile-assembly.js';
import { areTilesReady, tileStreamingState } from '../tiles/tile-streaming.js';
import { movingCars, streetTrafficState } from '../traffic/street-traffic.js';
import { cancelJump, flyVelocity, placementState, player } from '../player/placement.js';
import { groundHeightState } from '../city/ground-height.js';
import { FLOOD_WATER_LEVEL, NORMAL_WATER_LEVEL, floodState } from '../water/flood.js';
import { vehicleModesState } from '../player/vehicle-modes.js';
import { walkers } from '../people/walkers/kit.js';
import { hudState, showToast, updateHud } from '../ui/hud.js';
import { citySound } from '../player/surroundings.js';
import { renderFrameState, targetFov } from '../render/render-frame.js';
import { isMapOpen, toggleCityMap } from '../ui/city-map.js';
import { cityTour, stopTour } from '../tour/city-tour.js';
import { launchShip, riverFestivalState } from '../places/river-festival.js';
import { Vector3 } from 'three';

export const trailerSessionState = {
  trailer: null,
};

export const startTrailer = () => {
  if (!(!trailerSessionState.trailer || trailerSessionState.trailer.on)) {
    trailerSessionState.trailer.start();
  }
};

export const stopTrailer = () => trailerSessionState.trailer && trailerSessionState.trailer.stop();

let trailerBoltCount = 0;

export let videoRecorder = null;

/** связывает кинопоказ с игрой: погода, сцены, запись, возврат */
export const createTrailerSession = () =>
  createTrailerDirector({
    pl: player,
    rec: (videoRecorder = createVideoRecorder({
      canvas: () => queryElement('#c'),
      snap: () => queryElement('#snap'),
      ac: () => citySound && citySound.ac,
      out: () => citySound && citySound.out,
      frame(aspect) {
        const viewWidth = innerWidth;
        const viewHeight = innerHeight;
        webglRendererState.frameSizeOverride = aspect
          ? aspect > viewWidth / viewHeight
            ? [viewWidth, viewWidth / aspect]
            : [viewHeight * aspect, viewHeight]
          : null;
        resizeRender();
      },
      now: () => sharedUniforms.uTime.value,
      busy: () => showToast('Картинка готова, добавляю музыку', 9000),
      fail: () => showToast('Видео не собралось, попробуй ещё раз', 5000),
      done: (byteCount) => showToast('Видео сохранено, ' + Math.round(byteCount / 1048576) + ' МБ', 5000),
    })),
    say: showToast,
    tall: () =>
      webglRendererState.frameSizeOverride
        ? webglRendererState.frameSizeOverride[0] < webglRendererState.frameSizeOverride[1]
        : innerWidth < innerHeight,
    cross: coverWithSnapshot,
    FOC: (centers) => {
      tileStreamingState.extraStreamCenters = centers;
    },
    fov: () => targetFov(),
    ready: (point, isQuickCheck) =>
      isQuickCheck
        ? areTilesReady(point[0], point[1], 900, 250)
        : (isWallShaderFull || qualityLevel < 1) && areTilesReady(point[0], point[1], 1500, qualityLevel < 1 ? 300 : 520),
    ac: () => citySound && citySound.ac,
    out: () => citySound && citySound.out,
    enter() {
      enterCity();
      cancelJump();
      if (cityTour) {
        stopTour(1);
      }
      if (isMapOpen) {
        toggleCityMap(false);
      }
      if (placementState.playerMode == 'sub') {
        placementState.playerMode = 'walk';
      }
      if (document.exitPointerLock) {
        document.exitPointerLock();
      }
      const savedState = [dayStateState.timeOfDayKey, dayStateState.isRaining, floodState.isFlooding, placementState.isHudVisible];
      if (placementState.playerMode != 'intro') {
        placementState.playerMode = 'fly';
      }
      placementState.isHudVisible = false;
      document.body.classList.add('bare');
      placementState.pressedKeys = {};
      updateHud();
      return savedState;
    },
    set(shot) {
      placementState.playerMode = 'fly';
      flyVelocity.set(0, 0, 0);
      floodState.isFlooding = !!shot.wl;
      floodState.waterLevel = floodState.isFlooding ? FLOOD_WATER_LEVEL : NORMAL_WATER_LEVEL;
      sharedUniforms.uWl.value = floodState.waterLevel;
      dayStateState.timeOfDayKey = shot.t;
      setWeather(shot.w || 'clear', true);
      weather.dry = weather.bowT = weather.bow = 0;
      weather.fix = 1;
      dayStateState.targetSky = weather.goal(timeOfDayPresets[dayStateState.timeOfDayKey]);
      snapSky();
      trailerBoltCount = 0;
      groundHeightState.bridgeRaiseGoal = 0;
      if (shot.sail) {
        groundHeightState.bridgeRaise = 0.6;
        groundHeightState.bridgeRaiseGoal = 1;
        riverFestivalState.shipState = null;
        launchShip(1.62);
        riverFestivalState.burstDelay = 1.5;
      } else if (groundHeightState.bridgeRaise > 0) {
        groundHeightState.bridgeRaise = 0;
        riverFestivalState.shipState = null;
      }
      movingCars.length = 0;
      walkers.length = 0;
      renderFrameState.shouldSnapFov = 1;
      if (shot.sc) {
        hudState.placeScenes.again(shot.sc);
      }
      vehicleModesState.skater.demo(!!shot.sk);
      hudState.placeScenes.mute = !!(shot.fin || shot.mu);
      streetTrafficState.ships.no = shot.nb;
      if (shot.nb) {
        for (let shipIndex = streetTrafficState.ships.length; shipIndex--;) {
          if (
            vectorLength(streetTrafficState.ships[shipIndex].x - shot.nb[0], streetTrafficState.ships[shipIndex].y - shot.nb[1]) <
            shot.nb[2]
          ) {
            streetTrafficState.ships.splice(shipIndex, 1);
          }
        }
      }
    },
    sky() {
      const cameraPoint = new Vector3(player.x, player.ry, -player.y);
      weather.fast = 1;
      weather.step(0.2, cameraPoint);
      weather.hot(4);
      for (let stepIndex = 0, stepCount = qualityLevel ? 26 : 39; stepIndex < stepCount; stepIndex++) {
        weather.step(0, cameraPoint);
      }
    },
    storm(unusedValue, shotTime) {
      if (shotTime > [0.12, 0.5, 0.8, 9][trailerBoltCount]) {
        trailerBoltCount++;
        if (trailerBoltCount == 2) {
          weather.bolt(-24, 2400);
        } else {
          weather.bolt(0, 0, 37, -1241);
        }
      }
    },
    leave(savedState, unusedReason) {
      vehicleModesState.skater.demo(false);
      hudState.placeScenes.mute = false;
      streetTrafficState.ships.no = null;
      placementState.isHudVisible = savedState[3];
      weather.fix = 0;
      document.body.classList.toggle('bare', !placementState.isHudVisible);
      document.body.classList.remove('cend');
      tileStreamingState.extraStreamCenters = [];
      if (floodState.isFlooding != savedState[2] || (floodState.waterLevel != NORMAL_WATER_LEVEL && !floodState.isFlooding)) {
        floodState.isFlooding = false;
        floodState.waterLevel = NORMAL_WATER_LEVEL;
        sharedUniforms.uWl.value = floodState.waterLevel;
      }
      groundHeightState.bridgeRaiseGoal = 0;
      queryElement('#brain').classList.toggle('on', dayStateState.isRaining);
      queryElement('#bfl').classList.toggle('on', floodState.isFlooding);
      queryElement('#bbr').classList.remove('on');
      renderFrameState.shouldSnapFov = 1;
      placementState.pressedKeys = {};
      if (placementState.playerMode != 'intro') {
        placementState.playerMode = 'fly';
        player.y3 = player.ry = Math.max(player.y3, floodState.waterLevel + 1.7);
      }
      updateHud();
    },
  });

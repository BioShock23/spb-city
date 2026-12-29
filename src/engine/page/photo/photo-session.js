import { vectorLength } from '../../shared/math/vector-length.js';
import { weatherKinds } from '../shaders/clouds.js';
import { gs } from '../ui/graphics-settings.js';
import { createPhotoMode } from './mode.js';
import { queryElement } from '../boot/page-context.js';
import { currentHour, dayStateState, setWeather, skyAtHour, snapSky, weather } from '../weather/day-state.js';
import { isMobile, resizeRender, webglRendererState } from '../render/webgl-renderer.js';
import { shaderWarmup } from '../render/shader-queue.js';
import { enterCity } from '../boot/enter-city.js';
import { frameStats, qualityLevelState } from '../boot/quality-level.js';
import { movingCars } from '../traffic/street-traffic.js';
import { cancelJump, flyVelocity, placementState, player } from '../player/placement.js';
import { isInsideBuilding, isInsideLandmark } from '../player/collision.js';
import { isWaterAt } from '../city/ground-height.js';
import { floodState } from '../water/flood.js';
import { roofWalker } from '../player/roof-mode.js';
import { carState, vehicleModesState } from '../player/vehicle-modes.js';
import { walkers } from '../people/walkers/kit.js';
import { showToast, updateHud } from '../ui/hud.js';
import { camera, renderFrame, renderFrameState } from '../render/render-frame.js';
import { postPipeline, postProcessingState } from '../render/post-processing.js';
import { joystick } from '../ui/controls.js';
import { isMapOpen, toggleCityMap } from '../ui/city-map.js';
import { trailerSessionState } from '../cinema/trailer-session.js';
import { cityTour, stopTour } from '../tour/city-tour.js';
import { Vector3 } from 'three';

export const photoSessionState = {
  photoMode: null,
};

export const openPhotoMode = () => {
  if (!(!photoSessionState.photoMode || photoSessionState.photoMode.on || trailerSessionState.trailer.on || placementState.pendingJump)) {
    if (placementState.playerMode == 'sub') {
      return takePhoto();
    }
    photoSessionState.photoMode.open();
  }
};

/** расстояние от камеры до первого предмета под точкой экрана */
function focusDistanceAt(screenX, screenY) {
  const direction = new Vector3(screenX, screenY, -1).applyEuler(camera.rotation).normalize();
  const cameraPosition = camera.position;
  let distance = 0.4;
  let nearestHit = 10000;
  for (const walker of walkers) {
    if (walker.x !== undefined) {
      const dx = walker.x - cameraPosition.x;
      const dz = -walker.y - cameraPosition.z;
      const along = dx * direction.x + dz * direction.z + (1.2 - cameraPosition.y + (walker.z || 0)) * direction.y;
      if (
        along > 0.5 &&
        along < 120 &&
        vectorLength(dx - direction.x * along, dz - direction.z * along) < 0.45 &&
        Math.abs(cameraPosition.y + direction.y * along - (walker.z || 0) - 0.95) < 1
      ) {
        nearestHit = Math.min(nearestHit, along);
      }
    }
  }
  for (const vehicle of movingCars) {
    const dx = vehicle.x - cameraPosition.x;
    const dz = -vehicle.y - cameraPosition.z;
    const along = dx * direction.x + dz * direction.z;
    if (
      along > 1 &&
      along < 160 &&
      vectorLength(dx - direction.x * along, dz - direction.z * along) < 1.6 &&
      cameraPosition.y + direction.y * along < (vehicle.bus ? 3.2 : 1.7) &&
      cameraPosition.y + direction.y * along > -0.2
    ) {
      nearestHit = Math.min(nearestHit, along);
    }
  }
  for (; distance < 900 && distance < nearestHit;) {
    const x = cameraPosition.x + direction.x * distance;
    const y = -(cameraPosition.z + direction.z * distance);
    const height = cameraPosition.y + direction.y * distance;
    if (
      height < (isWaterAt(x, y) ? floodState.waterLevel : 0.1) ||
      (height < 130 &&
        ((height < 60 && isInsideBuilding(x, y) && height < Math.max(4, roofWalker.H(x, y))) || (height < 90 && isInsideLandmark(x, y))))
    ) {
      break;
    }
    distance += Math.max(0.12, distance * 0.022);
  }
  return Math.min(distance, nearestHit, 900);
}

/** связывает фоторежим с игрой: вход, выход, погода, снимок */
export const createPhotoSession = () =>
  createPhotoMode({
    pl: player,
    keys: () => placementState.pressedKeys,
    fov: () => camera.fov,
    hour: currentHour,
    sun: (hour) => {
      dayStateState.targetSky = weather.goal(skyAtHour(hour));
      snapSky();
      weather.hot(3);
    },
    wx: () => weather.now,
    WXL: weatherKinds,
    weather(weatherKind) {
      setWeather(weatherKind);
      weather.redo();
    },
    toast: showToast,
    free: () => placementState.playerMode == 'fly',
    time: () => dayStateState.clockTime,
    ray: focusDistanceAt,
    frame(frameSize) {
      webglRendererState.frameSizeOverride = frameSize;
      resizeRender();
    },
    low: (x, y) => Math.max(floodState.waterLevel + 0.35, isWaterAt(x, y) ? -9 : 0.45),
    hit: (x, y, height) =>
      height < 70 &&
      ((isInsideBuilding(x, y) && height < Math.max(5, roofWalker.H(x, y) + 0.5)) || (height < 50 && isInsideLandmark(x, y))),
    enter() {
      enterCity();
      cancelJump();
      if (cityTour) {
        stopTour(1);
      }
      if (isMapOpen) {
        toggleCityMap(false);
      }
      if (document.exitPointerLock) {
        document.exitPointerLock();
      }
      placementState.pressedKeys = {};
      joystick.x = joystick.y = 0;
      if (frameStats) {
        frameStats.note('photo');
      }
      if (shaderWarmup && postProcessingState.usesInlineGrade) {
        shaderWarmup.start();
      }
      const savedState = {
        mode: placementState.playerMode,
        hud: placementState.isHudVisible,
        preset: dayStateState.timeOfDayKey,
        wx: weather.now,
        p: {
          ...player,
        },
      };
      vehicleModesState.wasDrivingBeforePhoto = placementState.playerMode == 'car';
      if (placementState.playerMode == 'wing' || placementState.playerMode == 'skate') {
        player.x = camera.position.x;
        player.y = -camera.position.z;
        player.ry = player.y3 = camera.position.y;
      }
      if (placementState.playerMode == 'car') {
        carState.v = 0;
        player.x = carState.x - Math.sin(carState.a + 0.5) * 6.5;
        player.y = carState.y - Math.cos(carState.a + 0.5) * 6.5;
        player.ry = player.y3 = carState.g + 1.7;
        player.yaw = carState.a + 0.5;
        player.pitch = -0.04;
      }
      if (placementState.playerMode != 'tram') {
        placementState.playerMode = 'fly';
      }
      placementState.isHudVisible = false;
      updateHud();
      return savedState;
    },
    leave(savedState, isWeatherChanged) {
      if (shaderWarmup) {
        shaderWarmup.stop();
      }
      Object.assign(player, savedState.p);
      placementState.playerMode = savedState.mode;
      placementState.isHudVisible = savedState.hud;
      placementState.pressedKeys = {};
      if (isWeatherChanged || weather.now != savedState.wx || dayStateState.timeOfDayKey != savedState.preset) {
        dayStateState.timeOfDayKey = savedState.preset;
        setWeather(savedState.wx, true);
        weather.dry = weather.bowT = 0;
        weather.redo();
        snapSky();
      }
      renderFrameState.shouldSnapFov = 1;
      flyVelocity.set(0, 0, 0);
      updateHud();
    },
    shot: () => !!stepSnapshotShot,
    shoot(frameSize) {
      if (shaderWarmup && shaderWarmup.on) {
        showToast('Готовлю снимок, несколько секунд');
        shaderWarmup.after(() => photoSessionState.photoMode.on && !stepSnapshotShot && photoSessionState.photoMode.shoot());
        return;
      }
      const shrink = frameSize && isMobile ? Math.min(1, 2560 / Math.max(...frameSize)) : 1;
      takePhoto(frameSize ? frameSize.map((side) => Math.round(side * shrink) & -2) : null);
    },
  });

export let frozenShotTime = null;

export let stepSnapshotShot = null;

/** копит сглаженные кадры и сохраняет PNG */
function takePhoto(size) {
  if (stepSnapshotShot) {
    return;
  }
  const savedEconomyLevel = qualityLevelState.economyLevel;
  const frameGoal = postPipeline.taa || (size && gs.aa > 1) ? 16 : 1;
  const shootButton = queryElement('#ps');
  const showProgress = (message, progress) => {
    shootButton.textContent = message;
    shootButton.style.background = progress < 1 ? `linear-gradient(90deg,#ffce54 ${progress * 100}%,#a98a45 0)` : '';
  };
  if (size) {
    webglRendererState.photoSize = size;
    qualityLevelState.economyLevel = 0;
    resizeRender();
  }
  frozenShotTime = dayStateState.clockTime;
  document.body.classList.add('shot');
  let frameNumber = size ? (savedEconomyLevel ? -20 : -4) : 0;
  let target = postPipeline.RT;
  const firstFrame = frameNumber;
  const finish = () => {
    postPipeline.acc = 0;
    frozenShotTime = stepSnapshotShot = null;
    document.body.classList.remove('shot');
    if (size) {
      webglRendererState.photoSize = null;
      qualityLevelState.economyLevel = savedEconomyLevel;
      resizeRender();
      renderFrame(0);
    }
  };
  stepSnapshotShot = (isCancelled) => {
    if (isCancelled) {
      finish();
      showProgress('Снять', 1);
      return;
    }
    try {
      if (postPipeline.RT != target) {
        target = postPipeline.RT;
        frameNumber = firstFrame;
      }
      frameNumber++;
      postPipeline.acc = Math.max(frameNumber, 0);
      renderFrame(0);
      if (frameNumber < (postPipeline.taa ? frameGoal : 1)) {
        if (size || frameGoal > 1) {
          showProgress(
            'Снимаю ' + Math.round(((frameNumber - firstFrame) / (frameGoal - firstFrame)) * 100) + ' %',
            (frameNumber - firstFrame) / (frameGoal - firstFrame),
          );
        }
        return;
      }
      showProgress('Сохраняю…', 0.999);
      queryElement('#c').toBlob((imageBlob) => {
        showProgress('Снять', 1);
        if (!imageBlob) {
          return showToast('Снимок не вышел: не хватило памяти');
        }
        const link = document.createElement('a');
        const streetName = (queryElement('#street').textContent || 'Петербург').replace(/[\\/:*?"<>|]/g, '');
        link.href = URL.createObjectURL(imageBlob);
        link.download = 'Петербург, ' + streetName + '.png';
        link.click();
        setTimeout(() => URL.revokeObjectURL(link.href), 9000);
        showToast('Снимок сохранён');
      }, 'image/png');
      finish();
    } catch (error) {
      finish();
      showProgress('Снять', 1);
      throw error;
    }
  };
}

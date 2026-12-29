import { trailerSessionState, videoRecorder } from '../../cinema/trailer-session.js';
import { photoSessionState } from '../../photo/photo-session.js';
import { placementState, player } from '../../player/placement.js';
import { isMobile } from '../../render/webgl-renderer.js';
import { isWeakAndLow } from '../../tiles/tile-streaming.js';
import { cityTour } from '../../tour/city-tour.js';
import { isMapOpen } from '../../ui/city-map.js';
import { gs } from '../../ui/graphics-settings.js';
import { isVeilUp } from '../enter-city.js';
import { qualityLevelState } from '../quality-level.js';

/** Когда рисовать кадр: частота экрана, бездействие игрока, питание от батареи. */
export function createFramePacing() {
  return {
    isIdle: false,
    isOnBattery: isMobile,
    lastActivityAt: 0,
    lastPoseX: 0,
    lastPoseY: 0,
    previousCallAt: 0,
    frameCount90Hz: 0,
    frameCountFaster: 0,
  };
}

/** следит за батареей и за тем, трогает ли игрок управление */
export function watchActivity(pacing) {
  if (!isMobile) {
    navigator.getBattery?.().then(
      (battery) => {
        const updateBattery = () => {
          pacing.isOnBattery = !battery.charging;
        };
        updateBattery();
        battery.onchargingchange = updateBattery;
      },
      () => {},
    );
  }
  for (const eventName of ['pointerdown', 'pointermove', 'keydown', 'wheel']) {
    addEventListener(
      eventName,
      () => {
        pacing.lastActivityAt = performance.now();
      },
      {
        passive: true,
        capture: true,
      },
    );
  }
}

/** считает вызовы кадра на экранах 90 Гц и быстрее */
export function countDisplayRate(pacing, now) {
  const callInterval = now - pacing.previousCallAt;
  pacing.previousCallAt = now;
  if (callInterval > 10 && callInterval < 12.5) {
    pacing.frameCount90Hz++;
  } else if (callInterval > 4 && callInterval <= 10) {
    pacing.frameCountFaster++;
  }
}

/** наименьший промежуток между кадрами: на карте и без движения рисовать чаще незачем */
function minFrameInterval(pacing, now, isCityReady) {
  pacing.isIdle = false;
  if (
    !isCityReady ||
    isVeilUp ||
    placementState.pendingJump ||
    cityTour ||
    (trailerSessionState.trailer && trailerSessionState.trailer.on) ||
    (videoRecorder && videoRecorder.on) ||
    (photoSessionState.photoMode && photoSessionState.photoMode.on) ||
    qualityLevelState.isWatchingStats
  ) {
    return 0;
  }
  if (isMapOpen) {
    pacing.isIdle = true;
    return 180;
  }
  const poseX = player.x + player.y3 * 3 + player.yaw * 9;
  const poseY = player.y + player.pitch * 9;
  if (Math.abs(poseX - pacing.lastPoseX) + Math.abs(poseY - pacing.lastPoseY) > 0.02) {
    pacing.lastPoseX = poseX;
    pacing.lastPoseY = poseY;
    pacing.lastActivityAt = now;
  }
  if (pacing.isOnBattery && now - pacing.lastActivityAt > 20000) {
    pacing.isIdle = true;
    return 28;
  }
  return 0;
}

export function isTooEarlyForFrame(pacing, now, loop) {
  return (
    ((gs.fps < 2 || qualityLevelState.isHalfRateOn || isWeakAndLow()) &&
      now - loop.lastFrameAt < (gs.fps && !qualityLevelState.isHalfRateOn && !isWeakAndLow() ? 9.5 : 28)) ||
    now - loop.lastFrameAt < minFrameInterval(pacing, now, loop.isCityReady)
  );
}

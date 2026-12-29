import { hooks } from '../../../../game.js';
import { Vector3 } from 'three';
import { gs } from '../../ui/graphics-settings.js';
import { photoLook } from '../../camera/film-look.js';
import { currentSky } from '../../weather/day-state.js';
import { sharedUniforms } from '../shared-uniforms.js';
import { renderHeight, renderWidth } from '../webgl-renderer.js';
import { placementState, player } from '../../player/placement.js';
import { carState, playerCar, vehicleModesState } from '../../player/vehicle-modes.js';
import { trailerSessionState } from '../../cinema/trailer-session.js';
import { photoSessionState } from '../../photo/photo-session.js';
import { cityTour } from '../../tour/city-tour.js';
import { renderFrameState, camera, reflectionCamera } from '../render-frame.js';

let currentFov = 54;

let fovMode = '';

/** угол обзора для режима и скорости */
export const targetFov = () => {
  if (photoLook.fov) {
    renderFrameState.shouldSnapFov = 1;
    return photoLook.fov;
  }
  const modeFov =
    cityTour || placementState.playerMode == 'intro'
      ? 46
      : placementState.playerMode == 'boat'
        ? 58
        : placementState.playerMode == 'car'
          ? 58 + Math.min(14, Math.abs(carState.v) * 0.36)
          : placementState.playerMode == 'wing'
            ? 60 + (vehicleModesState.paraglider.v - 12) * 0.7
            : placementState.playerMode == 'skate'
              ? 56 + Math.min(10, vehicleModesState.skater.v * 0.8)
              : placementState.playerMode == 'fly'
                ? 52
                : placementState.playerMode == 'roof' || placementState.playerMode == 'top'
                  ? 56
                  : 55;
  return (
    (renderWidth < renderHeight ? Math.min(74, modeFov * 1.32) : modeFov) * (cityTour || placementState.playerMode == 'intro' ? 1 : gs.fov)
  );
};

/** плавно ведёт угол обзора к нужному, при смене на экскурсию и обратно ставит сразу */
export const stepFov = (dt) => {
  const goalFov = targetFov();
  if (
    renderFrameState.shouldSnapFov ||
    (placementState.playerMode != fovMode && (cityTour || placementState.playerMode == 'intro' || fovMode == 'intro'))
  ) {
    currentFov = goalFov;
  } else {
    currentFov += (goalFov - currentFov) * (1 - Math.exp(-dt * 5));
  }
  renderFrameState.shouldSnapFov = 0;
  fovMode = placementState.playerMode;
  camera.fov = currentFov;
};

const pose = { position: null, yaw: 0, pitch: 0, roll: 0, height: 0 };

/** наклон и тряска головы пешком и на катере */
const swayHead = (dt) => {
  if ((placementState.playerMode == 'walk' || placementState.playerMode == 'boat') && !cityTour && !placementState.pendingJump) {
    pose.roll = player.roll || 0;
    pose.pitch += player.dpt || 0;
    if (player.shake > 0.004) {
      player.shake *= Math.exp(-dt * 6);
      pose.pitch += Math.sin(renderFrameState.framesSinceReset * 2.1) * player.shake * 0.05;
      pose.roll += Math.sin(renderFrameState.framesSinceReset * 1.7) * player.shake * 0.06;
    }
  }
};

/** камера и показ параплана и скейта */
const followRide = (cameraPosition, dt) => {
  if (vehicleModesState.paraglider && vehicleModesState.paraglider.on) {
    if (placementState.playerMode == 'wing') {
      vehicleModesState.paraglider.at(player.x, player.y, player.y3);
      vehicleModesState.paraglider.cam(cameraPosition, dt);
      camera.near = reflectionCamera.near = Math.min(camera.near, 2.5);
      vehicleModesState.paraglider.draw(true);
    } else if (photoSessionState.photoMode && photoSessionState.photoMode.on) {
      vehicleModesState.paraglider.draw(true);
    } else {
      vehicleModesState.paraglider.stop();
    }
  }
  if (vehicleModesState.skater && trailerSessionState.trailer && trailerSessionState.trailer.on) {
    vehicleModesState.skater.tick(dt);
  }
  if (vehicleModesState.skater && vehicleModesState.skater.on) {
    if (placementState.playerMode == 'skate') {
      vehicleModesState.skater.cam(cameraPosition, dt);
      camera.near = reflectionCamera.near = Math.min(camera.near, 0.4);
      vehicleModesState.skater.draw(true);
    } else if (photoSessionState.photoMode && photoSessionState.photoMode.on) {
      vehicleModesState.skater.draw(true);
    } else {
      vehicleModesState.skater.stop();
    }
  }
};

/** ставит камеру по игроку и его транспорту, возвращает положение и углы */
export function aimCamera(dt, cameraHeight) {
  const cameraPosition = (pose.position = new Vector3(player.x, cameraHeight, -player.y));
  pose.height = cameraHeight;
  pose.yaw = -player.yaw;
  pose.pitch = player.pitch;
  pose.roll = 0;
  swayHead(dt);
  if (placementState.playerMode == 'boat') {
    const boatYaw = player.boatYaw ?? player.yaw;
    cameraPosition.x -= Math.sin(boatYaw) * 1.9;
    cameraPosition.z += Math.cos(boatYaw) * 1.9;
  }
  if (placementState.playerMode == 'car') {
    const carTilt = playerCar.cam(cameraPosition);
    pose.pitch += carTilt[0];
    pose.roll += carTilt[1];
    camera.near = reflectionCamera.near = 0.12;
  }
  {
    const headlightStrength = placementState.playerMode == 'car' ? currentSky.night : 0;
    sharedUniforms.uCar.value.set(
      carState.x + Math.sin(carState.a) * 2.2,
      -carState.y - Math.cos(carState.a) * 2.2,
      Math.sin(carState.a) * headlightStrength,
      -Math.cos(carState.a) * headlightStrength,
    );
  }
  followRide(cameraPosition, dt);
  [pose.pitch, pose.yaw, pose.roll] = hooks.player.view(pose.pitch, pose.yaw, pose.roll, camera);
  camera.position.copy(cameraPosition);
  camera.rotation.set(pose.pitch, pose.yaw, (photoLook.roll || 0) + pose.roll);
  hooks.player.camera(camera);
  camera.updateMatrixWorld();
  camera.updateProjectionMatrix();
  return pose;
}

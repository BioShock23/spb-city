import { sea } from '../../water/waves.js';
import { gs } from '../../ui/graphics-settings.js';
import { shipSpecs } from '../../traffic/ships.js';
import { currentSky, dayStateState } from '../../weather/day-state.js';
import { sharedUniforms } from '../shared-uniforms.js';
import { renderHeight } from '../webgl-renderer.js';
import { enterCityState } from '../../boot/enter-city.js';
import { isLightDesktop } from '../../boot/quality-level.js';
import { streetTrafficState } from '../../traffic/street-traffic.js';
import { placementState, player } from '../../player/placement.js';
import { floodState } from '../../water/flood.js';
import { boatModeState } from '../../player/boat-mode.js';
import { vehicleModesState } from '../../player/vehicle-modes.js';
import { movementState } from '../../player/movement.js';
import { videoRecorder } from '../../cinema/trailer-session.js';
import { frozenShotTime, photoSessionState } from '../../photo/photo-session.js';
import { riverFestivalState } from '../../places/river-festival.js';
import { clamp, lerp } from '../../../shared/math/scalar.js';
import { renderFrameState, camera, gpuProfiler } from '../render-frame.js';

/** время и сила волн по погоде и наводнению */
export const stepSea = () => {
  sea.t = sharedUniforms.uTime.value =
    photoSessionState.photoMode && photoSessionState.photoMode.ice
      ? photoSessionState.photoMode.t0
      : (frozenShotTime ??
        (videoRecorder && videoRecorder.on && videoRecorder.fix
          ? videoRecorder.clock()
          : (dayStateState.clockTime = (performance.now() / 1000) % 3600)));
  sea.fl = clamp((floodState.waterLevel + 1.5) / 2.5, 0, 1);
  sea.st = lerp(lerp(1, 0.05, currentSky.win), 1.3, currentSky.wet) * (1 + sea.fl * 2.2);
  sharedUniforms.uSt.value.set(sea.st, sea.fl, gs.water, 0);
};

/** ставит катер игрока на волну */
export const placeBoatMesh = () => {
  if (boatModeState.boatMesh) {
    boatModeState.boatMesh.userData.on = placementState.playerMode == 'boat' && !(movementState.throwing && movementState.throwing.seen());
    boatModeState.boatMesh.geometry.attributes.iA.setXYZW(
      0,
      0,
      floodState.waterLevel + 0.05 + Math.sin(performance.now() / 900) * 0.05,
      0,
      Math.PI - (player.boatYaw ?? 0),
    );
    boatModeState.boatMesh.geometry.attributes.iA.needsUpdate = true;
    boatModeState.boatMesh.userData.O.value.set(player.x, 0, -player.y);
  }
};

/** следы на воде от катера, скейта и кораблей, брызги и поле волн */
export const stepWaterEffects = (dt) => {
  if (placementState.playerMode == 'boat') {
    renderFrameState.waterEffects.ship(player, player.x, player.y, player.boatYaw ?? 0, 1.25, 7, boatModeState.boatSpeed);
  } else if (placementState.playerMode == 'skate' && vehicleModesState.skater.kind) {
    renderFrameState.waterEffects.ship(
      vehicleModesState.skater,
      player.x,
      player.y,
      vehicleModesState.skater.h,
      0.26,
      3,
      vehicleModesState.skater.v * 0.75,
    );
  }
  for (const ship of streetTrafficState.ships || []) {
    const shipKind = shipSpecs[ship.k];
    renderFrameState.waterEffects.ship(ship, ship.x, ship.y, ship.h, ship.k == 2 ? 1.6 : shipKind.w, shipKind.L, ship.v);
  }
  if (riverFestivalState.shipState && riverFestivalState.shipState.h !== undefined) {
    renderFrameState.waterEffects.ship(
      riverFestivalState.shipState,
      riverFestivalState.shipState.x,
      riverFestivalState.shipState.y,
      riverFestivalState.shipState.h,
      4,
      34,
      5,
    );
  }
  renderFrameState.waterSpray.step(
    dt,
    floodState.waterLevel,
    placementState.playerMode,
    movementState.locomotion ? boatModeState.boatSpeed * Math.max(0.2, 1 - movementState.locomotion.B.air * 4) : boatModeState.boatSpeed,
  );
  if (gpuProfiler) {
    gpuProfiler.a('f');
  }
  renderFrameState.waterEffects.frame(
    renderFrameState.waterMesh,
    gs.water,
    enterCityState.isWorldReady,
    camera.fov,
    renderHeight,
    isLightDesktop(),
  );
  if (gpuProfiler) {
    gpuProfiler.z('f');
  }
};

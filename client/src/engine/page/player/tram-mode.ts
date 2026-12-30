import { sharedUniforms } from '../render/shared-uniforms.ts';
import { isMobile } from '../render/webgl-renderer.ts';
import { enterCity } from '../boot/enter-city.ts';
import { streetTrafficState } from '../traffic/street-traffic.ts';
import { cancelJump, placePlayer, placementState, player, setPlayerMode } from './placement.ts';
import { isInsideBuilding, pushOutOfWalls } from './collision.ts';
import { groundHeightAt } from '../city/ground-height.ts';
import { NORMAL_WATER_LEVEL, floodState, toggleFlood } from '../water/flood.ts';
import { climbColonnade, leaveColonnade, roofModeState } from './roof-mode.ts';
import { showToast, updateHud } from '../ui/hud.ts';
import { metroModeState } from './metro-mode.ts';
import { isMapOpen, toggleCityMap } from '../ui/city-map.ts';
import type { Flag } from '../../shared/math/scalar.ts';
import type { TramPassengers } from '../people/tram-passengers.ts';
import type { EngineMesh } from '../render/draw-batching.ts';
import type { StreetTram } from '../traffic/trams.ts';

export const tramModeState = {
  tramPassengers: undefined as unknown as TramPassengers,
  tramDoorMesh: undefined as unknown as EngineMesh,
  actionText: '',
  tramSalonMesh: undefined as unknown as EngineMesh,
  tramNearby: null as StreetTram | null,
};

export let riddenTram = null as StreetTram | null;

export const salonPosition = [0, 4.7];

export function boardTram(tram: StreetTram) {
  enterCity();
  riddenTram = tram;
  tram.in = 1;
  tram.z ??= 0.05;
  placementState.playerMode = 'tram';
  salonPosition[0] = 0;
  salonPosition[1] = 4.7;
  placementState.pressedKeys = {};
  player.verticalSpeed = 0;
  player.lastTramYaw = tram.yaw;
  if (tram.yaw !== undefined) {
    player.yaw = tram.yaw;
  }
  player.pitch = 0;
  updateHud();
  showToast(isMobile ? 'Едем. Левый круг — ходить по салону' : 'Едем. Ходить по салону — W и S, выйти — E');
}

/** высаживает игрока на свободное место рядом */
export function leaveTram(isLastStop?: Flag) {
  const tram = riddenTram;
  riddenTram = null;
  if (tram) {
    tram.in = 0;
  }
  const section = tram?.sections ? tram.sections[0] : [player.x, player.y, player.yaw];
  const yawSin = Math.sin(section[2]);
  const yawCos = Math.cos(section[2]);
  placementState.playerMode = 'walk';
  let exitPoint = [section[0], section[1]];
  t: for (const sideOffset of [2.6, -2.6, 4, -4]) {
    for (const alongOffset of [salonPosition[1], 0, -4]) {
      const x = section[0] + yawCos * sideOffset + yawSin * alongOffset;
      const y = section[1] - yawSin * sideOffset + yawCos * alongOffset;
      if (!isInsideBuilding(x, y) && groundHeightAt(x, y, (tram?.z || 0) + 2) !== null) {
        exitPoint = [x, y];
        break t;
      }
    }
  }
  [player.x, player.y] = pushOutOfWalls(exitPoint[0], exitPoint[1], 0.4);
  player.g = groundHeightAt(player.x, player.y, (tram?.z || 0) + 2) ?? 0.15;
  player.eyeHeight = player.g + 1.72;
  player.verticalSpeed = 0;
  if (isLastStop) {
    showToast('Конечная');
  }
  updateHud();
}

export const doNearbyAction = () =>
  placementState.playerMode == 'roof'
    ? setPlayerMode('walk')
    : placementState.playerMode == 'sub'
      ? metroModeState.metro.key()
      : placementState.playerMode == 'top'
        ? leaveColonnade()
        : riddenTram
          ? leaveTram()
          : tramModeState.tramNearby
            ? boardTram(tramModeState.tramNearby)
            : roofModeState.isNearColonnade && climbColonnade();

export function rideNearestTram() {
  enterCity();

  if (isMapOpen) {
    toggleCityMap(false);
  }
  if (floodState.isFlooding) {
    toggleFlood(false);
    floodState.waterLevel = NORMAL_WATER_LEVEL;
    sharedUniforms.uWl.value = floodState.waterLevel;
  }
  cancelJump();
  const tram = streetTrafficState.trams.call(1116, 150, 0);
  if (!tram) {
    return showToast('Трамвай не нашёлся');
  }
  placementState.playerMode = 'walk';
  placePlayer(1116, 150, 0);
  boardTram(tram);
  riddenTram!.z = null as unknown as number;
  player.lastTramYaw = undefined;
}

/** везёт игрока вместе с трамваем и двигает салон */
export function stepTramRide() {
  const tram = riddenTram;
  tramModeState.tramSalonMesh.userData.on = placementState.playerMode == 'tram';
  if (placementState.playerMode != 'tram') {
    if (tram) {
      tram.in = 0;
      riddenTram = null;
    }
    sharedUniforms.uCab.value.set(0, 0, 0, 0);
    return;
  }
  if (!streetTrafficState.trams.includes(tram!)) {
    return leaveTram(1);
  }
  const [sectionX, sectionY, sectionYaw] = tram!.sections![0];
  const yawSin = Math.sin(sectionYaw);
  const yawCos = Math.cos(sectionYaw);
  if (player.lastTramYaw === undefined) {
    player.yaw = sectionYaw;
  } else {
    player.yaw += Math.atan2(Math.sin(sectionYaw - player.lastTramYaw), Math.cos(sectionYaw - player.lastTramYaw));
  }
  player.lastTramYaw = sectionYaw;
  const seconds = performance.now() / 1000;
  const shakeStrength = Math.min(1, tram!.speed / 8);
  player.x = sectionX + yawSin * salonPosition[1] + yawCos * salonPosition[0];
  player.y = sectionY + yawCos * salonPosition[1] - yawSin * salonPosition[0];
  player.g = tram!.z!;
  player.cameraHeight = player.eyeHeight =
    tram!.z! + 2.12 + (Math.sin(seconds * 7.3) * 0.006 + Math.sin(seconds * 2.1) * 0.008) * shakeStrength;
  const attributes = tramModeState.tramSalonMesh.geometry.attributes;
  attributes.iA.setXYZW(0, 0, tram!.z! + 0.06, 0, Math.PI - sectionYaw);
  attributes.iB.setXYZW(0, 1, 1, 1, 0.5);
  attributes.iA.needsUpdate = attributes.iB.needsUpdate = true;
  tramModeState.tramSalonMesh.userData.originUniform.value.set(sectionX, 0, -sectionY);
  sharedUniforms.uCab.value.set(sectionX, -sectionY, yawSin, -yawCos);
}

import * as THREE from 'three';
import { tileIndexAt } from '../../shared/city/grid.js';
import { createPlayerCar } from './car-drive.js';
import { urlParams } from '../boot/page-context.js';
import { currentSky } from '../weather/day-state.js';
import { sharedUniforms } from '../render/shared-uniforms.js';
import { isMobile, renderer } from '../render/webgl-renderer.js';
import { createMaterial } from '../render/materials.js';
import { coverWithSnapshot } from '../boot/enter-city.js';
import { addMesh, scene } from '../render/mesh-registry.js';
import { areTilesReady, detailTiles, tiles } from '../tiles/tile-streaming.js';
import { isOnTramRails, movingCars, roadDirectionAt, standingCars, streetTrafficState } from '../traffic/street-traffic.js';
import { placePlayer, placementState, player } from './placement.js';
import { propGeometries } from '../props/prop-geometries.js';
import { isInsideBuilding, wallSegmentsOf } from './collision.js';
import { groundHeightAt, roadsNear } from '../city/ground-height.js';
import { floodState } from '../water/flood.js';
import { walkers } from '../people/walkers/kit.js';
import { hudState, showToast, updateHud } from '../ui/hud.js';
import { citySound } from './surroundings.js';
import { postPipeline } from '../render/post-processing.js';

export const vehicleModesState = {
  isCarRequested: 0,
};

export const isRiverFrozen = () => currentSky.win > 0.5 && floodState.waterLevel < -1;

export let playerCar;

export let carState;

export let isCarEnabled;

export function startPlayerCar() {
  playerCar = createPlayerCar({
    T: THREE,
    G: sharedUniforms,
    pl: player,
    up: (texture) => renderer.initTexture(texture),
    sh: (...shaderArgs) => createMaterial(...shaderArgs),
    add: (...meshArgs) => addMesh(...meshArgs),
    get scene() {
      return scene;
    },
    roadsNear: (x, y, tileRadius) => roadsNear(x, y, tileRadius),
    ground: (x, y, maxHeight) => groundHeightAt(x, y, maxHeight),
    inB: (x, y) => isInsideBuilding(x, y),
    tileOf: tileIndexAt,
    segs: (tileIndex) => wallSegmentsOf(tileIndex),
    det: detailTiles,
    tiles,
    get cars() {
      return movingCars;
    },
    get still() {
      return standingCars;
    },
    get men() {
      return walkers;
    },
    TR: () => streetTrafficState.trams,
    near: (x, y, farRadius, nearRadius) => areTilesReady(x, y, farRadius, nearRadius),
    onR: (x, y) => roadDirectionAt(x, y),
    onT: (x, y) => isOnTramRails(x, y),
    own: (...motionArgs) => postPipeline.own(...motionArgs),
    P: propGeometries,
    scn: (x, y, radius, height) => hudState.placeScenes && hudState.placeScenes.sols && hudState.placeScenes.sols(x, y, radius, height),
    mob: isMobile,
    toast: (...toastArgs) => showToast(...toastArgs),
    ui: () => updateHud(),
    bump: (strength) => citySound && citySound.bump && citySound.bump(strength),
    honk: (pan) => citySound && citySound.hit && citySound.hit('horn', pan),
    ac: () => citySound && citySound.ac,
    out: () => citySound && citySound.out,
    snd: () => citySound && citySound.on !== false,
  });
  carState = playerCar.D;
  isCarEnabled = urlParams.get('car') != '0';
}

export function startDriving() {
  if (!playerCar.rdy) {
    if (!vehicleModesState.isCarRequested) {
      vehicleModesState.isCarRequested = 1;
      setTimeout(() => vehicleModesState.isCarRequested && showToast('Завожу'), 350);
    }
    return;
  }
  coverWithSnapshot();
  enterCar();
}

export function enterCar() {
  vehicleModesState.isCarRequested = 0;
  if (
    placementState.playerMode == 'boat' ||
    placementState.playerMode == 'fly' ||
    placementState.playerMode == 'roof' ||
    placementState.playerMode == 'top'
  ) {
    placePlayer(player.x, player.y, (player.yaw * 180) / Math.PI);
  }
  if (!playerCar.place(player.x, player.y, player.yaw, player.g)) {
    return showToast('Рядом нет дороги');
  }
  placementState.playerMode = 'car';
  updateHud();
}

export function leaveCar() {
  const standSpot = playerCar.stand();
  playerCar.leave();
  placementState.playerMode = 'walk';
  player.x = standSpot[0];
  player.y = standSpot[1];
  player.g = standSpot[2];
  player.y3 = player.ry = player.g + 1.72;
  player.vy = 0;
  player.pitch = 0.04;
  updateHud();
}

export const returnCarToRoad = () => {
  coverWithSnapshot(500);
  playerCar.back();
};

export function stepCar(dt) {
  if (vehicleModesState.isCarRequested && playerCar.prep()) {
    startDriving();
  }
  if (!!playerCar.on) {
    if (placementState.playerMode != 'car') {
      playerCar.leave();
      return;
    }
    playerCar.horn(!!(placementState.pressedKeys.KeyC || placementState.pressedKeys.Horn));
    playerCar.snd(dt);
  }
}

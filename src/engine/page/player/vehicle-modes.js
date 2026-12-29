import * as THREE from 'three';
import { vectorLength } from '../../shared/math/vector-length.js';
import { tileIndexAt } from '../../shared/city/grid.js';
import { createPlayerCar } from './car-drive.js';
import { urlParams } from '../boot/page-context.js';
import { currentSky, dayStateState } from '../weather/day-state.js';
import { sharedUniforms } from '../render/shared-uniforms.js';
import { isMobile, renderer } from '../render/webgl-renderer.js';
import { createMaterial } from '../render/materials.js';
import { coverWithSnapshot, enterCity } from '../boot/enter-city.js';
import { addMesh, scene } from '../render/mesh-registry.js';
import { areTilesReady, detailTiles, tiles } from '../tiles/tile-streaming.js';
import { isOnTramRails, movingCars, roadDirectionAt, standingCars, streetTrafficState } from '../traffic/street-traffic.js';
import { flyVelocity, jumpWhenReady, placePlayer, placementState, player, setPlayerMode } from './placement.js';
import { propGeometries } from '../props/prop-geometries.js';
import { isInsideBuilding, isInsideLandmark, wallSegmentsOf } from './collision.js';
import { groundHeightAt, roadsNear } from '../city/ground-height.js';
import { floodState } from '../water/flood.js';
import { enterBoat, findBoatSpot } from './boat-mode.js';
import { isaacCenter, pickRoofCatSpot, roofWalker } from './roof-mode.js';
import { walkers } from '../people/walkers/kit.js';
import { hudState, showToast, updateHud } from '../ui/hud.js';
import { citySound } from './surroundings.js';
import { landmarkLabelsState } from '../ui/landmark-labels.js';
import { postPipeline } from '../render/post-processing.js';
import { isMapOpen, toggleCityMap } from '../ui/city-map.js';
import { photoSessionState } from '../photo/photo-session.js';
import { cityTour, stopTour } from '../tour/city-tour.js';

export const vehicleModesState = {
  paraglider: null,
  skater: null,
  isCarRequested: 0,
  wasDrivingBeforePhoto: false,
};

/** раскрывает крыло */
export function startParaglider() {
  if (placementState.playerMode == 'wing') {
    return setPlayerMode('fly');
  }
  if (placementState.playerMode == 'sub') {
    return showToast('Под землёй крыло не раскрыть');
  }
  enterCity();
  if (cityTour) {
    stopTour(1);
  }
  if (isMapOpen) {
    toggleCityMap(false);
  }
  if (placementState.playerMode != 'roof' && placementState.playerMode != 'top' && placementState.playerMode != 'fly') {
    coverWithSnapshot();
    if (placementState.playerMode == 'car' || placementState.playerMode == 'tram') {
      setPlayerMode('walk');
    }
    placementState.playerMode = 'fly';
    player.y3 = Math.max(player.y3, 72, roofWalker.H(player.x, player.y, 1) + 30);
  }
  if (placementState.playerMode == 'fly') {
    player.y3 = Math.max(player.y3, 60);
  }
  if (placementState.playerMode == 'top') {
    landmarkLabelsState.areLabelsOn = false;
    const yaw = Math.atan2(player.x - isaacCenter[0], player.y - isaacCenter[1]);
    player.x = isaacCenter[0] + Math.sin(yaw) * 25;
    player.y = isaacCenter[1] + Math.cos(yaw) * 25;
    if (Math.cos(yaw - player.yaw) < 0.5) {
      player.yaw = yaw;
    }
  }
  vehicleModesState.paraglider.start(placementState.playerMode);
  placementState.playerMode = 'wing';
  flyVelocity.set(0, 0, 0);
  updateHud();
  showToast(
    1
      ? 'Над золотыми искрами крыло набирает высоту'
      : 'A и D — поворот, W — быстрее, S — тормоз. Над золотыми искрами крыло набирает высоту',
    6000,
  );
}

export const isRiverFrozen = () => currentSky.win > 0.5 && floodState.waterLevel < -1;

export function stepOffIce() {
  placePlayer(player.x, player.y, (player.yaw * 180) / Math.PI);
}

/** коньки зимой, сап летом */
export function startSkating() {
  if (placementState.playerMode == 'skate') {
    return setPlayerMode('walk');
  }
  if (placementState.playerMode == 'sub') {
    return showToast('Здесь льда нет');
  }
  if (floodState.waterLevel > -1) {
    return showToast('Сначала пусть уйдёт вода');
  }
  const isPaddleBoard = !(dayStateState.targetSky.win > 0.5);
  const spot = vehicleModesState.skater.spot(player.x, player.y, isPaddleBoard);
  if (!spot) {
    return showToast('Рядом нет воды');
  }
  enterCity();
  if (cityTour) {
    stopTour(1);
  }
  if (isMapOpen) {
    toggleCityMap(false);
  }
  const enter = () => {
    coverWithSnapshot();
    if (vehicleModesState.paraglider && vehicleModesState.paraglider.on) {
      vehicleModesState.paraglider.stop();
    }
    if (placementState.playerMode == 'car') {
      leaveCar();
    }
    placementState.playerMode = 'skate';
    player.vy = 0;
    player.air = false;
    flyVelocity.set(0, 0, 0);
    vehicleModesState.skater.start(spot[0], spot[1], isPaddleBoard && 'sup');
    updateHud();
    if (!isMobile) {
      showToast(
        isPaddleBoard
          ? 'W — грести, A и D — поворачивать, S — назад, Shift — сильнее'
          : 'W — катиться, A и D — рулить, S — тормоз. Пробел и A или D — прыжок с вращением',
        6000,
      );
    }
  };
  if (vectorLength(spot[0] - player.x, spot[1] - player.y) < 130) {
    enter();
  } else {
    jumpWhenReady(spot[0], spot[1], enter);
  }
}

/** посадка на землю, крышу, лёд или воду с рекордом */
export function landParaglider(surface, landingSpot) {
  const flight = vehicleModesState.paraglider.info();
  const distanceText = flight.m < 1000 ? Math.round(flight.m / 10) * 10 + ' м' : (flight.m / 1000).toFixed(1).replace('.', ',') + ' км';
  let record = 0;
  try {
    record = +localStorage.getItem('spbw') || 0;
    if (flight.m > record) {
      localStorage.setItem('spbw', flight.m | 0);
    }
  } catch {}
  vehicleModesState.paraglider.stop();
  let iceSpot;
  if (surface == 'roof') {
    const yaw = player.yaw;
    placementState.playerMode = 'roof';
    roofWalker.put(landingSpot);
    player.yaw = yaw;
    pickRoofCatSpot();
  } else if (
    surface == 'water' &&
    isRiverFrozen() &&
    (iceSpot = vehicleModesState.skater.spot(player.x, player.y, false)) &&
    vectorLength(iceSpot[0] - player.x, iceSpot[1] - player.y) < 130
  ) {
    coverWithSnapshot();
    placementState.playerMode = 'skate';
    player.vy = 0;
    player.air = false;
    flyVelocity.set(0, 0, 0);
    vehicleModesState.skater.start(iceSpot[0], iceSpot[1]);
  } else if (surface == 'water') {
    const boatSpot = findBoatSpot();
    if (boatSpot && (vectorLength(boatSpot[0] - player.x, boatSpot[1] - player.y) < 140 || floodState.waterLevel > 0.9)) {
      coverWithSnapshot();
      enterBoat(boatSpot);
    } else {
      placementState.playerMode = 'fly';
      player.y3 = floodState.waterLevel + 6;
    }
  } else {
    placementState.playerMode = 'walk';
    if (isInsideBuilding(landingSpot[0], landingSpot[1]) || isInsideLandmark(landingSpot[0], landingSpot[1])) {
      placePlayer(landingSpot[0], landingSpot[1], (player.yaw * 180) / Math.PI);
    } else {
      player.x = landingSpot[0];
      player.y = landingSpot[1];
      player.g = landingSpot[2];
      player.y3 = player.ry = landingSpot[2] + 1.72;
      player.vy = 0;
      player.air = false;
    }
  }
  player.pitch = 0.02;
  updateHud();
  showToast(
    (surface == 'roof'
      ? 'Посадка на крышу. '
      : iceSpot
        ? 'Посадка на лёд, коньки уже на ногах. '
        : surface == 'water'
          ? 'Сели на воду, катер рядом. '
          : 'Посадка. ') +
      distanceText +
      ', выше всего ' +
      Math.round(flight.top) +
      ' м' +
      (record > 200 && flight.m > record ? '. Новый рекорд' : ''),
    5200,
  );
}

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
      if (!(photoSessionState.photoMode && photoSessionState.photoMode.on) || !vehicleModesState.wasDrivingBeforePhoto) {
        playerCar.leave();
      } else {
        playerCar.snd(0);
        playerCar.hide();
      }
      return;
    }
    playerCar.horn(!!(placementState.pressedKeys.KeyC || placementState.pressedKeys.Horn));
    playerCar.snd(dt);
  }
}

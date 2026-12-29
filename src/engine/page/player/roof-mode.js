import { vectorLength } from '../../shared/math/vector-length.js';
import { TILE_SIZE, tileIndexAt } from '../../shared/city/grid.js';
import { createRoofWalker } from './roof-walk.js';
import { coverWithSnapshot, enterCity } from '../boot/enter-city.js';
import { readRoofGeometry } from '../tiles/tile-assembly.js';
import { tiles } from '../tiles/tile-streaming.js';
import { flyVelocity, jumpWhenReady, placePlayer, placementState, player, setPlayerMode } from './placement.js';
import { isInsideLandmark } from './collision.js';
import { groundHeightAt } from '../city/ground-height.js';
import { showToast, updateHud } from '../ui/hud.js';
import { landmarkLabelsState } from '../ui/landmark-labels.js';
import { isMapOpen, toggleCityMap } from '../ui/city-map.js';
import { cityTour, stopTour } from '../tour/city-tour.js';
import { clamp } from '../../shared/math/scalar.js';

export const roofModeState = {
  isNearColonnade: false,
};

export let roofWalker;

export let roofCatSpot = null;

/** выводит игрока на ближайшую крышу */
export function climbRoof(x = player.x, y = player.y, exactSpot) {
  if (placementState.playerMode == 'roof') {
    return;
  }
  enterCity();
  if (cityTour) {
    stopTour(1);
  }
  if (isMapOpen) {
    toggleCityMap(false);
  }
  const spot = exactSpot || roofWalker.pick(x, y) || roofWalker.pick(x, y, 140);
  if (!spot) {
    return showToast('Рядом нет крыши, на которую можно выйти');
  }
  const enterRoof = () => {
    if (placementState.playerMode == 'car' || placementState.playerMode == 'tram') {
      setPlayerMode('walk');
    }
    placementState.playerMode = 'roof';
    flyVelocity.set(0, 0, 0);
    const yaw = player.yaw;
    roofWalker.put(spot);
    if (exactSpot) {
      player.yaw = yaw;
    }
    pickRoofCatSpot();
    updateHud();
    showToast('Крыша, ' + Math.round(spot[2]) + ' м над улицей. По краю осторожно');
  };
  placementState.pressedKeys = {};
  if (!exactSpot) {
    coverWithSnapshot();
  }
  enterRoof();
}

export function pickRoofCatSpot() {
  roofCatSpot = null;
  for (let i = 0; i < 60 && !roofCatSpot; i++) {
    const angle = i * 2.4;
    const radius = 7 + i * 0.35;
    const x = player.x + Math.sin(angle) * radius;
    const y = player.y + Math.cos(angle) * radius;
    const height = roofWalker.H(x, y, 1);
    if (
      height > 6 &&
      Math.abs(height - player.g) < 3 &&
      [0, 1, 2, 3].every(
        (quarter) => Math.abs(roofWalker.H(x + Math.sin(quarter * 1.57) * 0.6, y + Math.cos(quarter * 1.57) * 0.6, 1) - height) < 0.45,
      )
    ) {
      roofCatSpot = [x, y, height];
    }
  }
}

export function refreshRoofCatSpot() {
  if (placementState.playerMode == 'roof' && roofCatSpot && vectorLength(roofCatSpot[0] - player.x, roofCatSpot[1] - player.y) > 90) {
    pickRoofCatSpot();
  }
}

export const isaacCenter = [-538.5, -552.3];

export let drumColumns;

export let bellTowers;

export function startRoofWalker() {
  roofWalker = createRoofWalker({
    bad: (x, y) =>
      [
        [0, 0],
        [7, 0],
        [-7, 0],
        [0, 7],
        [0, -7],
        [5, 5],
        [-5, 5],
        [5, -5],
        [-5, -5],
      ].some(([dx, dy]) => isInsideLandmark(x + dx, y + dy)),
    tiles,
    tileOf: tileIndexAt,
    TILE: TILE_SIZE,
    pl: player,
    keys: () => placementState.pressedKeys,
    ground: groundHeightAt,
    rdOf: readRoofGeometry,
  });
  drumColumns = [...Array(24)].map((unusedValue, columnIndex) => {
    const angle = ((columnIndex * 15 - 36.6) * Math.PI) / 180;
    return [isaacCenter[0] + Math.cos(angle) * 16.9, isaacCenter[1] - Math.sin(angle) * 16.9];
  });
  bellTowers = [
    [25, 17],
    [25, -17],
    [-25, 17],
    [-25, -17],
  ].map(([along, across]) => {
    const turnCos = Math.cos(0.6388);
    const turnSin = Math.sin(0.6388);
    return [isaacCenter[0] + along * turnCos + across * turnSin, isaacCenter[1] + along * turnSin - across * turnCos];
  });
}

/** поднимает игрока на колоннаду */
export function climbColonnade(yaw = 322) {
  enterCity();
  if (cityTour) {
    stopTour(1);
  }
  if (isMapOpen) {
    toggleCityMap(false);
  }
  placementState.pressedKeys = {};
  jumpWhenReady(...isaacCenter, () => {
    if (placementState.playerMode == 'car' || placementState.playerMode == 'tram') {
      setPlayerMode('walk');
    }
    placementState.playerMode = 'top';
    yaw *= Math.PI / 180;
    player.x = isaacCenter[0] + Math.sin(yaw) * 18.5;
    player.y = isaacCenter[1] + Math.cos(yaw) * 18.5;
    player.yaw = yaw;
    player.pitch = -0.06;
    player.g = 45;
    player.ry = player.y3 = 46.72;
    player.vy = 0;
    landmarkLabelsState.areLabelsOn = true;
    updateHud();
    showToast('262 ступени позади. Внизу 43 метра');
  });
}

export function leaveColonnade() {
  placementState.playerMode = 'walk';
  landmarkLabelsState.areLabelsOn = false;
  placePlayer(-452, -612, 303);
}

/** шаг по кольцу колоннады с обходом колонн */
export function moveOnColonnade(dx, dy) {
  const stepCount = Math.ceil(vectorLength(dx, dy) / 0.2) || 1;
  for (let stepIndex = 0; stepIndex < stepCount; stepIndex++) {
    let x = player.x + dx / stepCount - isaacCenter[0];
    let y = player.y + dy / stepCount - isaacCenter[1];
    for (let pass = 0; pass < 2; pass++) {
      const centerDistance = vectorLength(x, y) || 1;
      const ringScale = clamp(centerDistance, 14, 18.86) / centerDistance;
      x *= ringScale;
      y *= ringScale;
      for (const column of drumColumns) {
        const columnDx = x + isaacCenter[0] - column[0];
        const columnDy = y + isaacCenter[1] - column[1];
        const columnDistance = vectorLength(columnDx, columnDy);
        if (columnDistance < 1.22 && columnDistance > 0.001) {
          x += (columnDx / columnDistance) * (1.22 - columnDistance);
          y += (columnDy / columnDistance) * (1.22 - columnDistance);
        }
      }
    }
    player.x = x + isaacCenter[0];
    player.y = y + isaacCenter[1];
  }
}

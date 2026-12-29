import { queryElement } from '../boot/page-context.js';
import { dayStateState, setRain } from '../weather/day-state.js';
import { sharedUniforms } from '../render/shared-uniforms.js';
import { streetTrafficState } from '../traffic/street-traffic.js';
import { placePlayer, placementState, player, setPlayerMode } from '../player/placement.js';
import { isInsideBuilding, pushOutOfWalls } from '../player/collision.js';
import { groundHeightState, isWaterAt, roadDeckHeightAt } from '../city/ground-height.js';
import { showToast, updateHud } from '../ui/hud.js';
import { citySound } from '../player/surroundings.js';
import { leaveTram, riddenTram } from '../player/tram-mode.js';
import { cityTour } from '../tour/city-tour.js';

export const floodState = {
  waterLevel: undefined,
  isFlooding: false,
  isWaterBlocked: undefined,
};

export const NORMAL_WATER_LEVEL = -2.2;

export const FLOOD_WATER_LEVEL = NORMAL_WATER_LEVEL + 4.21;

floodState.waterLevel = NORMAL_WATER_LEVEL;

let wasRainingBeforeFlood = false;

floodState.isWaterBlocked = () => false;

export function canBoatBeAt(x, y) {
  if (floodState.waterLevel < 0.9) {
    return isWaterAt(x, y) && !groundHeightState.isInsidePier(x, y) && !floodState.isWaterBlocked(x, y);
  }
  if (isInsideBuilding(x, y) || groundHeightState.isInsidePier(x, y) || floodState.isWaterBlocked(x, y, 1)) {
    return false;
  }
  const deckHeight = roadDeckHeightAt(x, y, 30);
  if (deckHeight > floodState.waterLevel + 0.4 && deckHeight < floodState.waterLevel + 2.6) {
    return false;
  }
  const pushed = pushOutOfWalls(x, y, 0.5);
  return pushed[0] == x && pushed[1] == y;
}

export function toggleFlood(isOn) {
  isOn = isOn ?? !floodState.isFlooding;
  if (isOn != floodState.isFlooding) {
    floodState.isFlooding = isOn;
    queryElement('#bfl').classList.toggle('on', isOn);
    if (isOn) {
      wasRainingBeforeFlood = dayStateState.isRaining;
      setRain(true);
      citySound.cannon(500);
      setTimeout(() => floodState.isFlooding && citySound.cannon(500), 1500);
      showToast('Вода поднимается. 19 ноября 1824 года она поднялась на 4 метра 21 сантиметр');
    } else {
      setRain(wasRainingBeforeFlood);
      showToast('Вода уходит');
    }
  }
}

/** двигает уровень воды и пересаживает игрока в катер */
export function stepFlood(dt) {
  const targetLevel = floodState.isFlooding ? FLOOD_WATER_LEVEL : NORMAL_WATER_LEVEL;
  if (floodState.waterLevel > 0.9 && placementState.playerMode == 'tram' && !cityTour) {
    const tramIndex = streetTrafficState.trams.indexOf(riddenTram);
    leaveTram();
    if (tramIndex >= 0) {
      streetTrafficState.trams.splice(tramIndex, 1);
    }
  }
  if (
    floodState.waterLevel > 0.9 &&
    (placementState.playerMode == 'walk' || placementState.playerMode == 'car' || placementState.playerMode == 'tram') &&
    !cityTour
  ) {
    setPlayerMode('boat');
  }
  if (floodState.waterLevel != targetLevel) {
    floodState.waterLevel =
      targetLevel > floodState.waterLevel
        ? Math.min(targetLevel, floodState.waterLevel + dt * 0.34)
        : Math.max(targetLevel, floodState.waterLevel - dt * 0.5);
    sharedUniforms.uWl.value = floodState.waterLevel;
    if (floodState.waterLevel == FLOOD_WATER_LEVEL) {
      updateHud();
    } else if (
      floodState.waterLevel < 0.7 &&
      !floodState.isFlooding &&
      placementState.playerMode == 'boat' &&
      !isWaterAt(player.x, player.y)
    ) {
      const yawDegrees = (player.yaw * 180) / Math.PI;
      placePlayer(player.x, player.y, yawDegrees);
    }
  }
}

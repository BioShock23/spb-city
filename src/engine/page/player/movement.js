import { hooks } from '../../../game.js';
import { CITY_MIN_X, CITY_MIN_Y, TILE_COLUMNS, TILE_ROWS, TILE_SIZE } from '../../shared/city/grid.js';
import { placementState, player } from './placement.js';
import { playerCar, vehicleModesState } from './vehicle-modes.js';
import { cityEdge } from './surroundings.js';
import { metroModeState } from './metro-mode.js';
import { joystick } from '../ui/controls.js';
import { clamp } from '../../shared/math/scalar.js';
import { steerBoat } from './movement/boat-steering.js';
import { flyPlayer } from './movement/fly.js';
import { changeSkaterForWeather } from './movement/ice-and-water.js';
import { walkOnColonnade, walkOnRoof } from './movement/roof-walk.js';
import { walkInTram } from './movement/tram-walk.js';

export const movementState = {
  throwing: null,
  effects: null,
  locomotion: null,
};

/** двигает игрока по клавишам в текущем режиме */
export function movePlayer(dt) {
  const forward =
    (placementState.pressedKeys.KeyW || placementState.pressedKeys.ArrowUp ? 1 : 0) -
    (placementState.pressedKeys.KeyS || placementState.pressedKeys.ArrowDown ? 1 : 0) +
    (joystick.y || 0);
  const sideways =
    (placementState.pressedKeys.KeyD || placementState.pressedKeys.ArrowRight ? 1 : 0) -
    (placementState.pressedKeys.KeyA || placementState.pressedKeys.ArrowLeft ? 1 : 0) +
    (joystick.x || 0);
  const isFast = placementState.pressedKeys.ShiftLeft || placementState.pressedKeys.ShiftRight || joystick.run;
  const yawCos = Math.cos(player.yaw);
  const yawSin = Math.sin(player.yaw);
  if (cityEdge && placementState.playerMode != 'sub') {
    dt *=
      placementState.playerMode == 'walk' || placementState.playerMode == 'fly'
        ? cityEdge.slow(yawSin * forward + yawCos * sideways, yawCos * forward - yawSin * sideways)
        : cityEdge.slow(yawSin * (forward || 1), yawCos * (forward || 1));
  }
  if (placementState.playerMode == 'walk') {
    movementState.locomotion.walk(
      dt,
      forward * hooks.player.walkSpeed(),
      sideways * hooks.player.walkSpeed(),
      hooks.player.running(isFast, forward),
      placementState.pressedKeys,
    );
  } else if (placementState.playerMode == 'boat') {
    steerBoat(dt, forward, sideways, isFast, movementState.locomotion);
  } else if (placementState.playerMode == 'roof') {
    walkOnRoof(dt, forward, sideways, isFast);
  } else if (placementState.playerMode == 'sub') {
    metroModeState.metro.move(dt, clamp(forward, -1, 1), clamp(sideways, -1, 1), isFast);
  } else if (placementState.playerMode == 'top') {
    walkOnColonnade(dt, forward, sideways, isFast);
  } else if (placementState.playerMode == 'tram') {
    walkInTram(dt, forward, sideways, isFast);
  } else if (placementState.playerMode == 'car') {
    playerCar.step(
      dt,
      clamp(
        (placementState.pressedKeys.KeyW || placementState.pressedKeys.ArrowUp || placementState.pressedKeys.Gas ? 1 : 0) -
          (placementState.pressedKeys.KeyS || placementState.pressedKeys.ArrowDown || placementState.pressedKeys.Brk ? 1 : 0),
        -1,
        1,
      ),
      clamp(sideways, -1, 1),
      placementState.pressedKeys,
    );
  } else if (placementState.playerMode == 'wing') {
    vehicleModesState.paraglider.step(dt, forward, sideways);
  } else if (placementState.playerMode == 'skate') {
    vehicleModesState.skater.step(dt, forward, sideways, isFast, placementState.pressedKeys.Space);
    changeSkaterForWeather();
  } else if (placementState.playerMode == 'fly') {
    flyPlayer(dt, forward, sideways, isFast);
  }
  player.x = clamp(player.x, CITY_MIN_X - 3200, CITY_MIN_X + TILE_COLUMNS * TILE_SIZE + 3200);
  player.y = clamp(player.y, CITY_MIN_Y - 3200, CITY_MIN_Y + TILE_ROWS * TILE_SIZE + 3200);
}

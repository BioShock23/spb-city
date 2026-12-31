import { crew } from '../driving/cabin.ts';
import { allowMotion } from '../race/mode.ts';
import { hooks } from '../../../game.ts';
import { CITY_MIN_X, CITY_MIN_Y, TILE_COLUMNS, TILE_ROWS, TILE_SIZE } from '../../shared/city/grid.ts';
import { isCarried } from './air-modes.ts';
import { stepGlide } from './glide-mode.ts';
import { placementState, player } from './placement.ts';
import { stepRide } from './ride-mode.ts';
import { playerCar } from './vehicle-modes.ts';
import { cityEdge } from './surroundings.ts';
import { metroModeState } from './metro-mode.ts';
import { joystick } from '../ui/controls.ts';
import { clamp } from '../../shared/math/scalar.ts';
import { steerBoat } from './movement/boat-steering.ts';
import { flyPlayer } from './movement/fly.ts';
import { walkOnColonnade, walkOnRoof } from './movement/roof-walk.ts';
import { walkInTram } from './movement/tram-walk.ts';
import type { Particles } from '../render/particles.ts';
import type { createLooseProps } from '../props/loose-bodies/create-loose-props.ts';
import type { createPlayerMovement } from './on-foot.ts';
import type { Flag } from '../../shared/math/scalar.ts';

export const movementState = {
  looseProps: null! as ReturnType<typeof createLooseProps>,
  effects: null! as Particles,
  locomotion: null! as ReturnType<typeof createPlayerMovement>,
};

/** двигает игрока по клавишам в текущем режиме */
export function movePlayer(dt: number) {
  if (crew.riding || !allowMotion(placementState.playerMode)) return;
  const forward =
    (placementState.pressedKeys.KeyW || placementState.pressedKeys.ArrowUp ? 1 : 0) -
    (placementState.pressedKeys.KeyS || placementState.pressedKeys.ArrowDown ? 1 : 0) +
    (joystick.y || 0);
  const sideways =
    (placementState.pressedKeys.KeyD || placementState.pressedKeys.ArrowRight ? 1 : 0) -
    (placementState.pressedKeys.KeyA || placementState.pressedKeys.ArrowLeft ? 1 : 0) +
    (joystick.x || 0);
  const isFast = (placementState.pressedKeys.ShiftLeft || placementState.pressedKeys.ShiftRight || joystick.run) as Flag;
  const yawCos = Math.cos(player.yaw);
  const yawSin = Math.sin(player.yaw);
  if (cityEdge && placementState.playerMode != 'sub' && !isCarried(placementState.playerMode)) {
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
          (placementState.pressedKeys.KeyS || placementState.pressedKeys.ArrowDown || placementState.pressedKeys.Brake ? 1 : 0),
        -1,
        1,
      ),
      clamp(sideways, -1, 1),
      placementState.pressedKeys,
    );
  } else if (placementState.playerMode == 'fly') {
    if (!hooks.player.fly(dt, forward, sideways, !!isFast)) flyPlayer(dt, forward, sideways, isFast);
  } else if (placementState.playerMode == 'plane') {
    stepRide(dt);
  } else if (placementState.playerMode == 'glide') {
    stepGlide(dt, forward, sideways);
  }
  player.x = clamp(player.x, CITY_MIN_X - 3200, CITY_MIN_X + TILE_COLUMNS * TILE_SIZE + 3200);
  player.y = clamp(player.y, CITY_MIN_Y - 3200, CITY_MIN_Y + TILE_ROWS * TILE_SIZE + 3200);
}

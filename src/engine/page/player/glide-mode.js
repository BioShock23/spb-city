import { Vector3 } from 'three';
import { clamp } from '../../shared/math/scalar.js';
import { floodState } from '../water/flood.js';
import { updateHud } from '../ui/hud.js';
import { pushOutOfWalls } from './collision.js';
import { createFlight } from './glide/flight.js';
import { placementState, player } from './placement.js';
import { leaveOwnMode, rideState } from './ride-mode.js';
import { climbRoof } from './roof-mode.js';
import { surfaceAt } from './solid-top.js';
import { citySound } from './surroundings.js';

const EYES = 1.72;
const LEAN = 0.42;
const FLY_IN = 3.5;
const FARTHEST_START = 150;

let flight = null;

/** откуда камера летит к глазам: в самолёте она стояла позади */
const cameraOffset = new Vector3();

const followFlight = ({ x, y, height }) => {
  player.x = x;
  player.y = y;
  player.g = height;
  player.y3 = player.ry = height + EYES;
};

/** параплан под куполом или null: { canopy, bank, speed, sink, above, course } */
export const currentGlider = () => (flight && placementState.playerMode == 'glide' ? flight.state : null);

export function startGlide({ x, y, height, yaw }) {
  const wasRiding = placementState.playerMode == 'plane';
  leaveOwnMode();
  flight = createFlight({ x, y, height, yaw }, { surfaceAt });
  followFlight(flight.state);
  if (wasRiding) {
    cameraOffset.set(rideState.camera.x - x, rideState.camera.y - player.ry, rideState.camera.z + y);
  } else {
    player.yaw = yaw;
  }
  if (!wasRiding || cameraOffset.length() > FARTHEST_START) {
    cameraOffset.set(0, 0, 0);
  }
  placementState.playerMode = 'glide';
  updateHud();
}

const landOnRoof = ({ x, y, height }) => {
  const { pitch } = player;
  climbRoof(0, 0, [x, y, height]);
  player.pitch = pitch;
};

const landOnStreet = ({ x, y, height }) => {
  placementState.playerMode = 'walk';
  player.g = height;
  [player.x, player.y] = pushOutOfWalls(x, y, 0.45);
  player.y3 = player.ry = height + EYES;
  player.vy = 0;
  player.shake = 0.12;
  citySound.step('');
  updateHud();
};

/** над водой дальше действует ходьба: она роняет в воду и включает плавание, а зимой ставит на лёд */
const landOnWater = ({ sink }) => {
  placementState.playerMode = 'walk';
  player.g = floodState.waterLevel;
  player.air = true;
  player.vy = -sink;
  updateHud();
};

const LANDINGS = { roof: landOnRoof, ground: landOnStreet, water: landOnWater };

export function stepGlide(dt, forward, sideways) {
  const { turned, landed } = flight.step(dt, {
    turn: clamp(sideways, -1, 1),
    pitch: clamp(forward, -1, 1),
    look: player.yaw,
  });
  player.yaw += turned;
  followFlight(flight.state);
  if (landed) {
    player.sp0 = placementState.pressedKeys.Space;
    LANDINGS[landed](flight.state);
    flight = null;
  }
}

/** кренит камеру вместе с куполом и плавно подводит её от самолёта к глазам */
export function leanGlideCamera(dt, position, pose) {
  position.add(cameraOffset);
  cameraOffset.multiplyScalar(Math.exp(-dt * FLY_IN));
  pose.roll -= flight.state.bank * LEAN;
}

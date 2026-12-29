import { Vector3 } from 'three';
import { clamp } from '../../shared/math/scalar.js';
import { floodState } from '../water/flood.js';
import { updateHud } from '../ui/hud.js';
import { pushOutOfWalls } from './collision.js';
import { createFlight } from './glide/flight.js';
import { placementState, player } from './placement.js';
import { leaveOwnMode, rideState } from './ride-mode.js';
import { createChase } from './ride/chase.js';
import { climbRoof, roofWalker } from './roof-mode.js';
import { isSolidAt, surfaceAt } from './solid-top.js';
import { citySound } from './surroundings.js';

const EYES = 1.72;
const BEHIND = { distance: 9.5, up: 2.6 };
const LEAN = 0.15;
const FLY_IN = 3.5;
const SETTLED = 0.01;
const FARTHEST_START = 150;

/** прыжок с крыши: ниже этой высоты купол не раскрыть */
const LOWEST_JUMP = 5;
const ROOF_JUMP = { speed: 7, opening: 0.6 };

let flight = null;

const chase = createChase(isSolidAt);

/** где камера была в прошлом кадре и насколько она ещё не долетела до нового места */
const lastCamera = new Vector3();
const cameraOffset = new Vector3();
let isMoving = false;

const followFlight = ({ x, y, height }) => {
  player.x = x;
  player.y = y;
  player.g = height;
  player.eyeHeight = player.cameraHeight = height + EYES;
};

/** параплан под куполом или null: { canopy, bank, speed, sink, above, course } */
export const currentGlider = () => (flight && placementState.playerMode == 'glide' ? flight.state : null);

export function startGlide({ x, y, height, yaw, ...start }) {
  const wasRiding = placementState.playerMode == 'plane';
  leaveOwnMode();
  flight = createFlight({ x, y, height, yaw, ...start }, { surfaceAt });
  followFlight(flight.state);
  if (wasRiding) {
    lastCamera.copy(rideState.camera);
  } else {
    player.yaw = yaw;
    lastCamera.set(x, player.cameraHeight, -y);
  }
  chase.reset();
  isMoving = true;
  placementState.playerMode = 'glide';
  updateHud();
}

const isFalling = () => (placementState.playerMode == 'roof' ? roofWalker.air : placementState.playerMode == 'walk' && player.air && !player.swim);

/** падает ли игрок с такой высоты, что купол успеет раскрыться */
export function canOpenGlider() {
  const height = player.eyeHeight - EYES;
  return isFalling() && height - surfaceAt(player.x, player.y, height).height >= LOWEST_JUMP;
}

/** раскрывает параплан в падении; возвращает, получилось ли */
export function openGlider() {
  if (!canOpenGlider()) {
    return false;
  }
  startGlide({ x: player.x, y: player.y, height: player.eyeHeight - EYES, yaw: player.yaw, sink: Math.max(0, -player.verticalSpeed), ...ROOF_JUMP });
  return true;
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
  player.eyeHeight = player.cameraHeight = height + EYES;
  player.verticalSpeed = 0;
  player.shake = 0.12;
  citySound.step('');
  updateHud();
};

/** над водой дальше действует ходьба: она роняет в воду и включает плавание, а зимой ставит на лёд */
const landOnWater = ({ sink }) => {
  placementState.playerMode = 'walk';
  player.g = floodState.waterLevel;
  player.air = true;
  player.verticalSpeed = -sink;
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
    player.wasSpaceDown = placementState.pressedKeys.Space;
    LANDINGS[landed](flight.state);
    flight = null;
    isMoving = true;
  }
}

/** ставит камеру за спину летящего, а после прыжка и посадки плавно ведёт её на новое место */
export function placeGlideCamera(dt, position, pose) {
  if (placementState.playerMode == 'glide') {
    const { x, y, height } = flight.state;
    const view = chase.step(dt, { x, y, height }, { yaw: player.yaw, pitch: player.pitch, ...BEHIND });
    position.set(view.x, view.height, -view.y);
    pose.roll -= flight.state.bank * LEAN;
  }
  if (isMoving) {
    cameraOffset.copy(lastCamera).sub(position);
    if (cameraOffset.length() > FARTHEST_START) {
      cameraOffset.set(0, 0, 0);
    }
    isMoving = false;
  }
  cameraOffset.multiplyScalar(cameraOffset.length() < SETTLED ? 0 : Math.exp(-dt * FLY_IN));
  position.add(cameraOffset);
  lastCamera.copy(position);
}

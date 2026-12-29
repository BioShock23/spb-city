import { Vector3 } from 'three';
import { vectorLength } from '../../shared/math/vector-length.js';
import { lerp, wrapAngle } from '../../shared/math/scalar.js';
import { coverWithSnapshot, enterCity } from '../boot/enter-city.js';
import { updateHud } from '../ui/hud.js';
import { cancelJump, placementState, player, setPlayerMode } from './placement.js';
import { cameraBehind, clearShare } from './ride/camera.js';
import { isSolidAt } from './solid-top.js';

const EYES = 1.72;
const HEAD = 1.5;
const BEHIND = { distance: 6, up: 2 };
const LEAP = 50;
const HIGH = 100;
const FOLLOW = 12;
const TURN = 3;
const DRAW_BACK = 2.5;

export const rideState = {
  camera: new Vector3(),
  distance: 0,
  /** с места можно прыгнуть: так говорит оно само (canJump) или его высота */
  canJump: false,
};

let readPlace = null;
let anchor = null;
let share = 1;

const ease = (dt, rate) => 1 - Math.exp(-dt * rate);

const jumpTo = (spot) => {
  anchor = { x: spot.x, y: spot.y, height: spot.height, yaw: spot.yaw };
  share = 1;
  player.yaw = spot.yaw;
};

/** подтягивает опору камеры к месту: сеть присылает его неровно */
const follow = (dt, spot) => {
  const part = ease(dt, FOLLOW);
  anchor.x = lerp(anchor.x, spot.x, part);
  anchor.y = lerp(anchor.y, spot.y, part);
  anchor.height = lerp(anchor.height, spot.height, part);
  const turned = wrapAngle(spot.yaw - anchor.yaw) * ease(dt, TURN);
  anchor.yaw += turned;
  player.yaw += turned;
};

const aim = (dt, { distance = BEHIND.distance, up = BEHIND.up }) => {
  const head = { x: anchor.x, y: anchor.y, height: anchor.height + HEAD };
  const wanted = cameraBehind(anchor, player.yaw, player.pitch, distance, up);
  const free = clearShare(head, wanted, isSolidAt);
  share = free < share ? free : lerp(share, free, ease(dt, DRAW_BACK));
  rideState.distance = distance * share;
  rideState.camera.set(lerp(head.x, wanted.x, share), lerp(head.height, wanted.height, share), -lerp(head.y, wanted.y, share));
};

const offerJump = (canJump) => {
  if (canJump != rideState.canJump) {
    rideState.canJump = canJump;
    updateHud();
  }
};

/** кадр в чужом месте: игрок стоит в нём, камера сзади; пока места нет, всё замирает */
export function stepRide(dt) {
  const spot = readPlace?.();
  if (!spot) {
    return;
  }
  if (!anchor || vectorLength(spot.x - anchor.x, spot.y - anchor.y) > LEAP) {
    jumpTo(spot);
  } else {
    follow(dt, spot);
  }
  player.x = spot.x;
  player.y = spot.y;
  player.g = spot.height;
  player.y3 = player.ry = spot.height + EYES;
  aim(dt, spot);
  offerJump(spot.canJump ?? spot.height > HIGH);
}

/** выходит из машины, метро и трамвая перед полётом */
export const leaveOwnMode = () => {
  enterCity();
  cancelJump();
  if (!['walk', 'fly', 'plane', 'glide'].includes(placementState.playerMode)) {
    setPlayerMode('walk');
  }
  Object.assign(player, { vy: 0, air: false, swim: 0, roll: 0 });
};

/** place() каждый кадр: { x, y, height, yaw, distance, up, canJump } или null; последние три необязательны */
export function startRide(place) {
  leaveOwnMode();
  const spot = place();
  if (spot && vectorLength(spot.x - player.x, spot.y - player.y, spot.height + EYES - player.y3) > LEAP) {
    coverWithSnapshot(600);
  }
  readPlace = place;
  anchor = null;
  placementState.playerMode = 'plane';
  player.pitch = -0.2;
  rideState.canJump = false;
  stepRide(0);
  updateHud();
}

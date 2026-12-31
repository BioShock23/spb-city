import { race } from '../../../race/mode.ts';
import { Vector3 } from 'three';
import { vectorLength } from '../../shared/math/vector-length.ts';
import { lerp, wrapAngle } from '../../shared/math/scalar.ts';
import { coverWithSnapshot, enterCity } from '../boot/enter-city.ts';
import { updateHud } from '../ui/hud.ts';
import { cancelJump, placementState, player, setPlayerMode } from './placement.ts';
import { createChase } from './ride/chase.ts';
import { isSolidAt } from './solid-top.ts';
import type { BodySpot } from './ride/camera.ts';

const EYES = 1.72;
const BEHIND = { distance: 6, up: 2 };
const LEAP = 50;
const HIGH = 100;
const FOLLOW = 12;
const TURN = 3;

/** Чужое место, в котором едет игрок; высота, откуда смотреть и можно ли прыгнуть, необязательны. */
export interface RideSpot extends BodySpot {
  yaw: number;
  distance?: number;
  up?: number;
  canJump?: boolean;
}

export const rideState = {
  camera: new Vector3(),
  distance: 0,
  /** с места можно прыгнуть: так говорит оно само (canJump) или его высота */
  canJump: false,
};

let readPlace: (() => RideSpot | null) | null = null;
let anchor: (BodySpot & { yaw: number }) | null = null;
const chase = createChase(isSolidAt);

const ease = (dt: number, rate: number) => 1 - Math.exp(-dt * rate);

const jumpTo = (spot: RideSpot) => {
  anchor = { x: spot.x, y: spot.y, height: spot.height, yaw: spot.yaw };
  chase.reset();
  player.yaw = spot.yaw;
};

/** подтягивает опору камеры к месту: сеть присылает его неровно */
const follow = (dt: number, spot: RideSpot) => {
  const part = ease(dt, FOLLOW);
  anchor!.x = lerp(anchor!.x, spot.x, part);
  anchor!.y = lerp(anchor!.y, spot.y, part);
  anchor!.height = lerp(anchor!.height, spot.height, part);
  const turned = wrapAngle(spot.yaw - anchor!.yaw) * ease(dt, TURN);
  anchor!.yaw += turned;
  player.yaw += turned;
};

const aim = (dt: number, { distance = BEHIND.distance, up = BEHIND.up }: RideSpot) => {
  const view = chase.step(dt, anchor!, { yaw: player.yaw, pitch: player.pitch, distance, up });
  rideState.distance = view.distance;
  rideState.camera.set(view.x, view.height, -view.y);
};

const offerJump = (canJump: boolean) => {
  if (canJump != rideState.canJump) {
    rideState.canJump = canJump;
    updateHud();
  }
};

/** кадр в чужом месте: игрок стоит в нём, камера сзади; пока места нет, всё замирает */
export function stepRide(dt: number) {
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
  player.eyeHeight = player.cameraHeight = spot.height + EYES;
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
  Object.assign(player, { verticalSpeed: 0, air: false, swim: 0, roll: 0 });
};

/** place() каждый кадр: { x, y, height, yaw, distance, up, canJump } или null; последние три необязательны */
export function startRide(place: () => RideSpot | null) {
  if (race.enabled) return;
  leaveOwnMode();
  const spot = place();
  if (spot && vectorLength(spot.x - player.x, spot.y - player.y, spot.height + EYES - player.eyeHeight) > LEAP) {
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

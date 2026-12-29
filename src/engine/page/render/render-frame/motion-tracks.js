import { Matrix4 } from 'three';
import { movingCars, streetTrafficState } from '../../traffic/street-traffic.js';
import { placementState, player } from '../../player/placement.js';
import { playerCar } from '../../player/vehicle-modes.js';
import { movementState } from '../../player/movement.js';
import { postPipeline } from '../post-processing.js';

const boatMatrix = new Matrix4();

/** сообщает сглаживанию, где машина или катер игрока */
export const trackOwnVehicle = () => {
  if (placementState.playerMode == 'car') {
    playerCar.own();
  } else if (placementState.playerMode == 'boat') {
    const boatAxes = movementState.locomotion.RB;
    boatMatrix.set(
      boatAxes[0],
      boatAxes[1],
      boatAxes[2],
      player.x,
      boatAxes[3],
      boatAxes[4],
      boatAxes[5],
      movementState.locomotion.B.z,
      boatAxes[6],
      boatAxes[7],
      boatAxes[8],
      -player.y,
      0,
      0,
      0,
      1,
    );
    postPipeline.own(player.x, movementState.locomotion.B.z + 0.4, -player.y, 3.9, boatMatrix);
  }
};

const trackMotion = (cameraPosition, motionState, x, y, z, yaw, halfWidth, halfLength, height) => {
  const squaredDistance = (x - cameraPosition.x) ** 2 + (y + cameraPosition.z) ** 2;
  if (squaredDistance < 6400) {
    postPipeline.mv(motionState, x, y, z, yaw, halfWidth, halfLength, height, squaredDistance);
  }
};

/** сообщает сглаживанию, как сдвинулись ближние машины и трамваи */
export const trackTraffic = (cameraPosition) => {
  for (const car of movingCars) {
    trackMotion(
      cameraPosition,
      car,
      car.x,
      car.y,
      car.z || 0,
      car.yaw,
      (car.wd || 0.95) + 0.2,
      (car.hl || 2.25) + 0.25,
      car.bus ? 3.7 : 2.3,
    );
  }
  if (streetTrafficState.trams) {
    for (const tram of streetTrafficState.trams) {
      if (tram.sec) {
        tram.sec.forEach((section, sectionIndex) =>
          trackMotion(
            cameraPosition,
            (tram.mo_ || (tram.mo_ = [{}, {}, {}]))[sectionIndex],
            section[0],
            section[1],
            tram.z,
            section[2],
            1.45,
            tram.sl || 7.6,
            4,
          ),
        );
      }
    }
  }
};

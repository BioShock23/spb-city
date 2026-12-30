import { Matrix4 } from 'three';
import { movingCars, streetTrafficState } from '../../traffic/street-traffic.ts';
import { placementState, player } from '../../player/placement.ts';
import { playerCar } from '../../player/vehicle-modes.ts';
import { movementState } from '../../player/movement.ts';
import { postPipeline } from '../post-processing.ts';
import type { MotionOwner } from '../post-pipeline/motion.ts';
import type { Vector3 } from 'three';

const boatMatrix = new Matrix4();

/** сообщает сглаживанию, где машина или катер игрока */
export const trackOwnVehicle = () => {
  if (placementState.playerMode == 'car') {
    playerCar.own();
  } else if (placementState.playerMode == 'boat') {
    const boatAxes = movementState.locomotion!.boatMatrix;
    boatMatrix.set(
      boatAxes[0],
      boatAxes[1],
      boatAxes[2],
      player.x,
      boatAxes[3],
      boatAxes[4],
      boatAxes[5],
      movementState.locomotion!.boatState.z,
      boatAxes[6],
      boatAxes[7],
      boatAxes[8],
      -player.y,
      0,
      0,
      0,
      1,
    );
    postPipeline.own(player.x, movementState.locomotion!.boatState.z + 0.4, -player.y, 3.9, boatMatrix);
  }
};

const trackMotion = (
  cameraPosition: Vector3,
  motionState: MotionOwner,
  x: number,
  y: number,
  z: number,
  yaw: number,
  halfWidth: number,
  halfLength: number,
  height: number,
) => {
  const squaredDistance = (x - cameraPosition.x) ** 2 + (y + cameraPosition.z) ** 2;
  if (squaredDistance < 6400) {
    postPipeline.trackVehicle(motionState, x, y, z, yaw, halfWidth, halfLength, height, squaredDistance);
  }
};

/** сообщает сглаживанию, как сдвинулись ближние машины и трамваи */
export const trackTraffic = (cameraPosition: Vector3) => {
  for (const car of movingCars) {
    trackMotion(
      cameraPosition,
      car,
      car.x,
      car.y,
      car.z || 0,
      car.yaw,
      (car.halfWidth || 0.95) + 0.2,
      (car.halfLength || 2.25) + 0.25,
      car.bus ? 3.7 : 2.3,
    );
  }
  if (streetTrafficState.trams) {
    for (const tram of streetTrafficState.trams) {
      if (tram.sections) {
        tram.sections.forEach((section, sectionIndex: number) =>
          trackMotion(
            cameraPosition,
            (tram.sectionMotion || (tram.sectionMotion = [{}, {}, {}]))[sectionIndex],
            section[0],
            section[1],
            tram.z,
            section[2],
            1.45,
            tram.sectionHalfLength || 7.6,
            4,
          ),
        );
      }
    }
  }
};

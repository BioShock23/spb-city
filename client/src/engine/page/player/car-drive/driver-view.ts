import { hooks } from '../../../../game.ts';
import { clamp, wrapAngle } from '../../../shared/math/scalar.ts';
import { DRIVER_EYE } from '../car-interior.ts';
import type { CarGame } from '../car-drive.ts';
import type { CarState } from './state.ts';

/** куда встаёт камера; поворот камеры возвращается отдельно */
export interface CameraPlace {
  x: number;
  y: number;
  z: number;
}

export type DriverView = ReturnType<typeof createDriverView>;

/** глаза водителя, матрица кузова и камера в салоне */
export function createDriverView({ game, carState }: { game: CarGame; carState: CarState }) {
  const { THREE, player } = game;
  const Matrix4 = THREE.Matrix4;
  const bodyMatrix = new Matrix4();
  const scratchMatrix = new Matrix4();
  const eyePosition = [-0, -0, -0];
  const updateBodyMatrix = () =>
    bodyMatrix
      .makeRotationY(-carState.a)
      .multiply(scratchMatrix.makeRotationX(carState.slopePitch + carState.pitch))
      .multiply(scratchMatrix.makeRotationZ(carState.r + (carState.slopeRoll || 0)))
      .setPosition(carState.x, carState.g + carState.heave, -carState.y);
  const syncPlayerToCar = () => {
    updateBodyMatrix();
    const elements = bodyMatrix.elements;
    const eyeX = DRIVER_EYE[0] + clamp(-carState.w * carState.speed * 0.0035, -0.03, 0.03);
    const eyeY = DRIVER_EYE[1];
    const eyeZ = DRIVER_EYE[2] + clamp(carState.forwardAcceleration * 0.006, -0.04, 0.025);
    eyePosition[0] = elements[0] * eyeX + elements[4] * eyeY + elements[8] * eyeZ + elements[12];
    eyePosition[1] = elements[1] * eyeX + elements[5] * eyeY + elements[9] * eyeZ + elements[13];
    eyePosition[2] = elements[2] * eyeX + elements[6] * eyeY + elements[10] * eyeZ + elements[14];
    player.x = carState.x;
    player.y = carState.y;
    player.g = carState.g;
    player.cameraHeight = player.eyeHeight = eyePosition[1];
  };
  const cameraTilt = [-0, -0];
  const aimCamera = (cameraOut: CameraPlace): number[] => {
    if (!hooks.car.inside) {
      return hooks.car.camera(carState, cameraOut, player);
    }
    cameraOut.x = eyePosition[0];
    cameraOut.y = eyePosition[1];
    cameraOut.z = eyePosition[2];
    const yawOffset = wrapAngle(player.yaw - carState.a);
    const bodyPitch = carState.slopePitch + carState.pitch * 0.9;
    const bodyRoll = (carState.slopeRoll || 0) + carState.r * 0.8;
    cameraTilt[0] = bodyPitch * Math.cos(yawOffset) + bodyRoll * Math.sin(yawOffset);
    cameraTilt[1] = bodyRoll * Math.cos(yawOffset) - bodyPitch * Math.sin(yawOffset);
    return cameraTilt;
  };
  const depthSquash = 0.25;
  const depthSquashMatrix = new Matrix4().set(1, 0, 0, 0, 0, 1, 0, 0, 0, 0, depthSquash, depthSquash - 1, 0, 0, 0, 1);
  const depthUnsquashMatrix = depthSquashMatrix.clone().invert();
  /** своё движение машины для сглаживания кадра */
  const reportOwnMotion = () =>
    hooks.car.inside
      ? game.own(eyePosition[0], eyePosition[1], eyePosition[2], 0.34, updateBodyMatrix(), depthUnsquashMatrix)
      : game.own(carState.x, carState.g + 6, -carState.y, 6.15, updateBodyMatrix());
  return { bodyMatrix, depthSquashMatrix, syncPlayerToCar, aimCamera, reportOwnMotion };
}

import type { RigidBody } from '../../../math/rigid-body/rigid-body.ts';
import type { HideSlot, SetSlotTransform } from './slot-mesh.ts';

const rotationScratch = new Float64Array(9);

const quaternionToMatrix = (qx: number, qy: number, qz: number, qw: number) => {
  const matrix = rotationScratch;
  matrix[0] = 1 - 2 * (qy * qy + qz * qz);
  matrix[1] = 2 * (qx * qy - qz * qw);
  matrix[2] = 2 * (qx * qz + qy * qw);
  matrix[3] = 2 * (qx * qy + qz * qw);
  matrix[4] = 1 - 2 * (qx * qx + qz * qz);
  matrix[5] = 2 * (qy * qz - qx * qw);
  matrix[6] = 2 * (qx * qz - qy * qw);
  matrix[7] = 2 * (qy * qz + qx * qw);
  matrix[8] = 1 - 2 * (qx * qx + qy * qy);
  return matrix;
};

export type PoseBody = ReturnType<typeof createBodyPoser>;

/** ставит слот тела между двумя шагами физики: alpha 1 означает точное положение */
export const createBodyPoser = ({ setSlotTransform, hideSlot }: { setSlotTransform: SetSlotTransform; hideSlot: HideSlot }) => {
  const poseBody = (body: RigidBody, alpha: number): void => {
    if (!body.on) {
      return hideSlot(body.slot);
    }
    if (alpha >= 1 || !body.up) {
      setSlotTransform(body.slot, body.rotation, body.x, body.y, body.z, body.scale);
      return;
    }
    const sign = body.qx * body.previousQx + body.qy * body.previousQy + body.qz * body.previousQz + body.qw * body.previousQw < 0 ? -1 : 1;
    const qx = body.previousQx * sign + (body.qx - body.previousQx * sign) * alpha;
    const qy = body.previousQy * sign + (body.qy - body.previousQy * sign) * alpha;
    const qz = body.previousQz * sign + (body.qz - body.previousQz * sign) * alpha;
    const qw = body.previousQw * sign + (body.qw - body.previousQw * sign) * alpha;
    const inverseNorm = 1 / Math.sqrt(qx * qx + qy * qy + qz * qz + qw * qw);
    setSlotTransform(
      body.slot,
      quaternionToMatrix(qx * inverseNorm, qy * inverseNorm, qz * inverseNorm, qw * inverseNorm),
      body.previousX + (body.x - body.previousX) * alpha,
      body.previousY + (body.y - body.previousY) * alpha,
      body.previousZ + (body.z - body.previousZ) * alpha,
      body.scale,
    );
  };
  return poseBody;
};

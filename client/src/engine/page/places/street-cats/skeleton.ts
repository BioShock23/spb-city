import { Euler, Matrix4 } from 'three';
import { CAT_BONE_COUNT, CAT_DEGREE } from './constants.ts';

const catRootPivot = [0, 0.22, -0.13];

const catJointPivots = [
  catRootPivot,
  [0, 0.235, -0.02],
  [0, 0.285, 0.15],
  [0, 0.255, -0.2],
  [0, 0.255, -0.285],
  [0, 0.255, -0.365],
  [0.045, 0.2, 0.105],
  [0.045, 0.105, 0.1],
  [-0.045, 0.2, 0.105],
  [-0.045, 0.105, 0.1],
  [0.052, 0.2, -0.13],
  [0.052, 0.105, -0.15],
  [-0.052, 0.2, -0.13],
  [-0.052, 0.105, -0.15],
];

export const catJointParents = [-1, 0, 1, 0, 3, 4, 1, 6, 1, 8, 0, 10, 0, 12];

const sparrowPivots = [
  [0, 0.1, 0],
  [0, 0.15, 0.06],
  [0.035, 0.14, 0],
  [-0.035, 0.14, 0],
];

const catBoneMatrices = [...Array(14)].map(() => new Matrix4());

const catRotation = new Matrix4();

const catEuler = new Euler();

const catMatrixA = new Matrix4();

const catMatrixB = new Matrix4();

const rotateAroundPivot = (matrix: Matrix4, pivot: number[], pitch: number, yaw: number, roll: number) => {
  catRotation.makeRotationFromEuler(catEuler.set(pitch * CAT_DEGREE, yaw * CAT_DEGREE, roll * CAT_DEGREE, 'YXZ'));
  matrix
    .multiply(catMatrixA.makeTranslation(pivot[0], pivot[1], pivot[2]))
    .multiply(catRotation)
    .multiply(catMatrixB.makeTranslation(-pivot[0], -pivot[1], -pivot[2]));
};

/** переводит позу кота в матрицы текстуры костей */
export function writeCatBones(pose: number[], x: number, y: number, z: number, yaw: number, scale: number, boneData: Float32Array, row: number) {
  const bones = catBoneMatrices;
  bones[0]
    .makeTranslation(x, y + pose[0] * scale, z)
    .multiply(catRotation.makeRotationFromEuler(catEuler.set(-pose[1] * CAT_DEGREE, yaw, pose[2] * CAT_DEGREE, 'YXZ')))
    .multiply(catMatrixA.makeScale(scale, scale, scale))
    .multiply(catMatrixB.makeTranslation(0, -catRootPivot[1], -catRootPivot[2] - 0.05));
  const rotateJoint = (joint: number, pitch: number, yaw: number) =>
    rotateAroundPivot(bones[joint].copy(bones[catJointParents[joint]]), catJointPivots[joint], pitch, yaw, 0);
  rotateJoint(1, -pose[3], pose[4]);
  rotateJoint(2, -pose[5], pose[6]);
  rotateJoint(3, pose[7], pose[8]);
  rotateJoint(4, pose[9], pose[10]);
  rotateJoint(5, pose[11], pose[12]);
  for (let leg = 0; leg < 4; leg++) {
    rotateJoint(6 + leg * 2, -pose[13 + leg * 2], 0);
    rotateJoint(7 + leg * 2, -pose[14 + leg * 2], 0);
  }
  for (let bone = 0; bone < CAT_BONE_COUNT; bone++) {
    boneData.set(bones[bone].elements, (row + bone) * 16);
  }
}

/** ставит воробья: тело, клюющая голова и машущие крылья */
export function writeSparrowBones(x: number, y: number, z: number, heading: number, isFlying: boolean, peck: number, flap: number, boneData: Float32Array, row: number) {
  const bones = catBoneMatrices;
  bones[0]
    .makeTranslation(x, y, z)
    .multiply(catRotation.makeRotationFromEuler(catEuler.set(isFlying ? -0.5 : peck * 0.012, heading, 0, 'YXZ')))
    .multiply(catMatrixA.makeScale(1.05, 1.05, 1.05));
  rotateAroundPivot(bones[1].copy(bones[0]), sparrowPivots[1], peck, 0, 0);
  for (const side of [1, -1]) {
    rotateAroundPivot(bones[side > 0 ? 2 : 3].copy(bones[0]), sparrowPivots[side > 0 ? 2 : 3], 0, 0, side * flap);
    if (!isFlying) {
      bones[side > 0 ? 2 : 3].multiply(catMatrixA.makeScale(0.42, 1, 1));
    }
  }
  for (let bone = 0; bone < 4; bone++) {
    boneData.set(bones[bone].elements, (row + bone) * 16);
  }
}

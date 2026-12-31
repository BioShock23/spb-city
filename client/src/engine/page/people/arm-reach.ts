import { vectorLength } from '../../shared/math/vector-length.ts';
import { pointScratch } from './skeleton.ts';
import { cross, dot } from '../../shared/math/vec3.ts';
import { Matrix4 } from 'three';
import { clamp, lerp } from '../../shared/math/scalar.ts';
import type { Flag } from '../../shared/math/scalar.ts';
import type { Grip } from './pose-library.ts';
import type { Vec3 } from '../../shared/math/vec3.ts';

export const POSE_BONE_COUNT = 15;

export const jointPositions = {
  hip: [0, 0.93, 0],
  waist: [0, 1, 0],
  neck: [0, 1.5, 0],
  leftShoulder: [0.2, 1.44, 0],
  leftElbow: [0.225, 1.15, 0],
  rightShoulder: [-0.2, 1.44, 0],
  rightElbow: [-0.225, 1.15, 0],
  leftHip: [0.092, 0.92, 0],
  leftKnee: [0.095, 0.5, 0.005],
  rightHip: [-0.092, 0.92, 0],
  rightKnee: [-0.095, 0.5, 0.005],
  leftAnkle: [0.097, 0.09, -0.012],
  rightAnkle: [-0.097, 0.09, -0.012],
};

const wristPoint = [0.231, 0.915, 0.005];

const palmPoint = [0.206, 0.815, 0.018];

const UPPER_ARM_LENGTH = vectorLength(0.025, 0.29);

const FOREARM_LENGTH = vectorLength(0.006, 0.235, 0.005);

const normalizeArm = (vector: number[]): Vec3 => {
  const magnitude = vectorLength(vector[0], vector[1], vector[2]) || 1;
  return [vector[0] / magnitude, vector[1] / magnitude, vector[2] / magnitude];
};

const rejectFromAxis = (vector: number[], axis: number[]) => {
  const projection = dot(vector, axis);
  return normalizeArm([vector[0] - axis[0] * projection, vector[1] - axis[1] * projection, vector[2] - axis[2] * projection]);
};

/** матрица, переводящая одну пару осей и точку в другую */
const setFrameTransform = (matrix: Matrix4, fromPrimary: number[], fromSecondary: number[], toPrimary: number[], toSecondary: number[], fromPoint: number[], toPoint: number[]) => {
  fromSecondary = rejectFromAxis(fromSecondary, fromPrimary);
  toSecondary = rejectFromAxis(toSecondary, toPrimary);
  const fromThird = cross(fromPrimary, fromSecondary);
  const toThird = cross(toPrimary, toSecondary);
  const getElement = (row: number, column: number) =>
    toPrimary[row] * fromPrimary[column] + toSecondary[row] * fromSecondary[column] + toThird[row] * fromThird[column];
  const getTranslation = (row: number) =>
    toPoint[row] - getElement(row, 0) * fromPoint[0] - getElement(row, 1) * fromPoint[1] - getElement(row, 2) * fromPoint[2];
  return matrix.set(
    getElement(0, 0),
    getElement(0, 1),
    getElement(0, 2),
    getTranslation(0),
    getElement(1, 0),
    getElement(1, 1),
    getElement(1, 2),
    getTranslation(1),
    getElement(2, 0),
    getElement(2, 1),
    getElement(2, 2),
    getTranslation(2),
    0,
    0,
    0,
    1,
  );
};

const upperArmMatrix = new Matrix4();

const forearmMatrix = new Matrix4();

const handMatrix = new Matrix4();

const armScratchMatrix = new Matrix4();

const forearmTwistMatrix = new Matrix4();

/** обратная кинематика: довести руку до точки хвата */
export function solveArmReach(bones: Matrix4[], upperArmIndex: number, grip: Grip, side: number, bodySpace: Matrix4, weight = 1) {
  const shoulder = jointPositions[side > 0 ? 'leftShoulder' : 'rightShoulder'];
  const restElbow = jointPositions[side > 0 ? 'leftElbow' : 'rightElbow'];
  const restWrist = [wristPoint[0] * side, wristPoint[1], wristPoint[2]];
  const restPalm = [palmPoint[0] * side, palmPoint[1], palmPoint[2]];
  const toBodySpace = (vector: number[], isPoint?: Flag) => {
    if (!grip.root && !grip.hip) {
      return vector;
    }
    const inverse = armScratchMatrix.copy(bodySpace).invert().elements;
    return [0, 1, 2].map(
      (i) => inverse[i] * vector[0] + inverse[i + 4] * vector[1] + inverse[i + 8] * vector[2] + (isPoint ? inverse[i + 12] : 0),
    );
  };
  const target = toBodySpace(grip.handPoint, 1);
  const fingerDirection = normalizeArm(toBodySpace(grip.fingerDirection));
  const palmNormal = rejectFromAxis(toBodySpace(grip.palmNormal), fingerDirection);
  setFrameTransform(handMatrix, [0, -1, 0], [-side, 0, 0], fingerDirection, palmNormal, restPalm, target);
  const handElements = handMatrix.elements;
  const wristTarget = [0, 1, 2].map(
    (i) => handElements[i] * restWrist[0] + handElements[i + 4] * restWrist[1] + handElements[i + 8] * restWrist[2] + handElements[i + 12],
  );
  const toWrist = [wristTarget[0] - shoulder[0], wristTarget[1] - shoulder[1], wristTarget[2] - shoulder[2]];
  const distance = vectorLength(...(toWrist as Vec3));
  const reachDistance = clamp(distance, 0.09, UPPER_ARM_LENGTH + FOREARM_LENGTH - 0.003);
  const reachDirection = normalizeArm(toWrist);
  const missDistance = Math.abs(distance - reachDistance);
  const alongReach =
    (UPPER_ARM_LENGTH * UPPER_ARM_LENGTH - FOREARM_LENGTH * FOREARM_LENGTH + reachDistance * reachDistance) / (2 * reachDistance);
  const elbowPole = rejectFromAxis(grip.elbowDirection ? toBodySpace(grip.elbowDirection) : [side * 0.35, -1, -0.35], reachDirection);
  const elbowOffset = Math.sqrt(Math.max(0, UPPER_ARM_LENGTH * UPPER_ARM_LENGTH - alongReach * alongReach));
  const elbow = [0, 1, 2].map((i) => shoulder[i] + reachDirection[i] * alongReach + elbowPole[i] * elbowOffset);
  const wrist = [0, 1, 2].map((i) => shoulder[i] + reachDirection[i] * reachDistance);
  if (missDistance > 0.0001) {
    handElements[12] += wrist[0] - wristTarget[0];
    handElements[13] += wrist[1] - wristTarget[1];
    handElements[14] += wrist[2] - wristTarget[2];
  }
  const upperDirection = normalizeArm([elbow[0] - shoulder[0], elbow[1] - shoulder[1], elbow[2] - shoulder[2]]);
  const forearmDirection = normalizeArm([wrist[0] - elbow[0], wrist[1] - elbow[1], wrist[2] - elbow[2]]);
  let bendAxis = cross(upperDirection, forearmDirection);
  bendAxis = vectorLength(...(bendAxis as Vec3)) < 0.02 ? rejectFromAxis([-1, 0, 0], upperDirection) : normalizeArm(bendAxis);
  const restUpperDirection = normalizeArm([restElbow[0] - shoulder[0], restElbow[1] - shoulder[1], 0]);
  const restForearmDirection = normalizeArm([restWrist[0] - restElbow[0], restWrist[1] - restElbow[1], restWrist[2]]);
  setFrameTransform(upperArmMatrix, restUpperDirection, [-1, 0, 0], upperDirection, bendAxis, shoulder, shoulder);
  setFrameTransform(forearmMatrix, restForearmDirection, [-1, 0, 0], forearmDirection, bendAxis, restElbow, elbow);
  const forearmElements = forearmMatrix.elements;
  const forearmSide = rejectFromAxis(
    [-side * forearmElements[0], -side * forearmElements[1], -side * forearmElements[2]],
    forearmDirection,
  );
  const handSide = rejectFromAxis([-side * handElements[0], -side * handElements[1], -side * handElements[2]], forearmDirection);
  const twistAngle = Math.atan2(dot(cross(forearmSide, handSide), forearmDirection), dot(forearmSide, handSide));
  forearmTwistMatrix.makeRotationAxis(pointScratch.set(...forearmDirection), twistAngle * 0.5);
  forearmMatrix
    .premultiply(armScratchMatrix.makeTranslation(-elbow[0], -elbow[1], -elbow[2]))
    .premultiply(forearmTwistMatrix)
    .premultiply(armScratchMatrix.makeTranslation(...(elbow as Vec3)));
  const chestMatrix = bones[1];
  (
    [
    [upperArmIndex, upperArmMatrix],
    [upperArmIndex + 1, forearmMatrix],
    [side > 0 ? 13 : 14, handMatrix],
  ] as [number, Matrix4][]
  ).forEach(([boneIndex, solved]) => {
    if (weight >= 0.999) {
      bones[boneIndex].multiplyMatrices(chestMatrix, solved);
    } else {
      const current = bones[boneIndex].elements;
      const goal = armScratchMatrix.multiplyMatrices(chestMatrix, solved).elements;
      for (let i = 0; i < 16; i++) {
        current[i] = lerp(current[i], goal[i], weight);
      }
    }
  });
  return missDistance;
}

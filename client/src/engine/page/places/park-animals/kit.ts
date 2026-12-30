import { clamp } from '../../../shared/math/scalar.ts';

export const { sin: animalSin, cos: animalCos, PI: ANIMAL_PI, hypot: animalHypot, min: animalMin, max: animalMax, abs: animalAbs } = Math;

export const {
  sin: parkSin,
  cos: parkCos,
  PI: PARK_PI,
  hypot: parkHypot,
  atan2: parkAtan2,
  min: parkMin,
  max: parkMax,
  abs: parkAbs,
  random: parkRandom,
} = Math;

export const wrapAngle = (angle: number) => parkAtan2(parkSin(angle), parkCos(angle));

export const lookAngleTo = (animal: { x: number; y: number; yaw: number }, target: { x: number; y: number }, limit: number) =>
  clamp(wrapAngle(parkAtan2(target.x - animal.x, -(target.y - animal.y)) - animal.yaw), -limit, limit);

export const easeAnimalPose = (animal: { poseAngles: number[] }, dt: number, rate: number, ...targets: number[]) => {
  const blend = parkMin(1, dt * rate);
  for (let i = 0; i < 6; i++) {
    animal.poseAngles[i] += (targets[i] - animal.poseAngles[i]) * blend;
  }
};

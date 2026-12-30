import { clamp } from './math.ts';

/** камера для расчётов: место в мире и угол обзора */
export interface CameraMatrices {
  matrixWorld: { elements: number[] };
  projectionMatrix: { elements: number[] };
}

const { sign } = Math;

/** Направление мира в осях камеры. */
export const toCamera = (camera: CameraMatrices, [x, y, z]: number[]) => {
  const m = camera.matrixWorld.elements;
  return [0, 4, 8].map((i) => x * m[i] + y * m[i + 1] + z * m[i + 2]);
};

export const toClip = (camera: CameraMatrices, point: number[]) => {
  const m = camera.matrixWorld.elements;
  const p = camera.projectionMatrix.elements;
  const [x, y, z] = toCamera(camera, point.map((value: number, i: number) => value - m[i + 12]));
  return [x * p[0] + z * p[8], y * p[5] + z * p[9], 0, -z];
};

/** Место метки на экране, от -1 до 1. Цель сбоку или сзади прижимается к краю. */
export const markPlace = ([x, y, , depth]: number[]) => {
  if (depth < 0.1) return [sign(x || 1) * 0.8, -0.2];
  return [clamp(x / depth, -0.8, 0.8), clamp(y / depth, -0.75, 0.75)];
};

import { toCamera } from '../../shared/clip.ts';
import type { CameraMatrices } from '../../shared/clip.ts';
import type { Size } from '../projection.ts';

/** прямоугольник в мире: левый верхний угол и на сколько сдвигает одна точка вправо и вниз */
export interface Plane {
  corner: number[];
  right: number[];
  down: number[];
}

/** Матрица для CSS, с которой страница лежит в мире как настоящий щит: с перспективой и на своём месте. */
export const matrixOf = (camera: CameraMatrices, { corner, right, down }: Plane, { width, height }: Size) => {
  const [m, p] = [camera.matrixWorld.elements, camera.projectionMatrix.elements];
  const see = (vector: number[]) => {
    const [x, y, z] = toCamera(camera, vector);
    const [across, up, depth] = [x * p[0] + z * p[8], y * p[5] + z * p[9], -z];
    return [((across + depth) * width) / 2, ((depth - up) * height) / 2, 0, depth];
  };
  const [u, v, origin] = [right, down, corner.map((value, i) => value - m[12 + i])].map(see);
  const depth = origin[3];
  return [...u, ...v, 0, 0, depth, 0, ...origin].map((value) => value / depth);
};

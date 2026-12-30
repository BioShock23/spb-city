import type { CameraMatrices } from './clip.ts';

/** Точка экрана над местом в городе или null, если оно за спиной. */
export const project = ({ matrixWorld: { elements: e }, projectionMatrix: { elements: p } }: CameraMatrices, [x, y, z]: number[]) => {
  const d = [x - e[12], y - e[13], z - e[14]];
  const along = (i: number) => d[0] * e[i] + d[1] * e[i + 1] + d[2] * e[i + 2];
  const depth = -along(8);
  if (depth < 0.5) return null;
  return [0.5 + (along(0) * p[0]) / depth / 2, 0.5 - (along(4) * p[5]) / depth / 2];
};

import type { BufferGeometry } from 'three';

const hasBoxShape = (kind: number) => kind < 4 || (kind > 7 && kind < 12) || kind == 28 || kind == 29 || kind == 30 || kind == 26;

/** размеры коробки, которая вдали заменяет модель; у автобусов, трамваев и судов её нет */
export const boxScaleOf = (model: BufferGeometry, kind: number) => {
  if (!hasBoxShape(kind)) {
    return null;
  }
  const positions = model.attributes.position!.array;
  const bounds = [0, 0, 1000000000, -1000000000];
  for (let i = 0; i < positions.length; i += 3) {
    bounds[0] = Math.max(bounds[0], positions[i]);
    bounds[1] = Math.max(bounds[1], positions[i + 1]);
    bounds[2] = Math.min(bounds[2], positions[i + 2]);
    bounds[3] = Math.max(bounds[3], positions[i + 2]);
  }
  return [Math.min(bounds[0], 1) * 0.93, bounds[1] * 0.96, ((bounds[3] - bounds[2]) / 2) * 0.95];
};

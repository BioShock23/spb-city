import type { MeshBuilder } from '../../../shared/geometry/mesh-builder.ts';
/** ставит сетку посередине стены между двумя точками, возвращает длину стены */
export const placeBetween = (mesh: MeshBuilder, from: number[], to: number[]) => {
  mesh.at((from[0] + to[0]) / 2, (from[1] + to[1]) / 2, (Math.atan2(to[1] - from[1], to[0] - from[0]) * 180) / Math.PI);
  return Math.hypot(to[0] - from[0], to[1] - from[1]);
};

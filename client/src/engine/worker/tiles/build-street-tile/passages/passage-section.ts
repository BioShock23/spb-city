import { vectorLength } from '../../../../shared/math/vector-length.ts';
import type { QuadCorners } from '../../tile-geometry.ts';
import type { Vec3 } from '../../../../shared/math/vec3.ts';
import type { PassageParts } from '../passages.ts';

/** отрезок арки: свод с двух сторон, пол и торцы у продлённых концов */
export function addPassageSection({ xs, i, ys, ground, normalsX, normalsY, vaultColor, halfWidth, height, extendedEnds }: Pick<PassageParts, 'xs' | 'i' | 'ys' | 'ground' | 'normalsX' | 'normalsY' | 'vaultColor' | 'halfWidth' | 'height' | 'extendedEnds'>) {
  const ax = xs[i];
  const ay = ys[i];
  const bx = xs[i + 1];
  const by = ys[i + 1];
  const segmentLength = vectorLength(bx - ax, by - ay);
  if (segmentLength < 0.3) {
    return;
  }
  const dirX = (bx - ax) / segmentLength;
  const dirY = (by - ay) / segmentLength;
  const vertexAt = (end: number, offset: number, y: number, normal: number[], texU: number, texV: number) =>
    ground.addVertex(
      xs[i + end] + normalsX[i + end] * offset,
      y,
      -(ys[i + end] + normalsY[i + end] * offset),
      14,
      ...(normal as Vec3),
      ...(vaultColor as Vec3),
      texU,
      texV,
    );
  const arcSteps = 6;
  const profile = [[-halfWidth, 0]];
  for (let k = 0; k <= arcSteps; k++) {
    const angle = Math.PI * (1 - k / arcSteps);
    profile.push([Math.cos(angle) * halfWidth, height - halfWidth * 0.55 + Math.sin(angle) * halfWidth * 0.55]);
  }
  profile.push([halfWidth, 0]);
  for (let k = 0; k < profile.length - 1; k++) {
    const [u0, y0] = profile[k];
    const [u1, y1] = profile[k + 1];
    const profileLength = vectorLength(u1 - u0, y1 - y0);
    const outU = (y1 - y0) / profileLength;
    const outY = -(u1 - u0) / profileLength;
    const normal = [-dirY * outU, outY, -dirX * outU];
    const face: QuadCorners = [
      vertexAt(0, u0, y0 + 0.1, normal, 0, k),
      vertexAt(1, u0, y0 + 0.1, normal, segmentLength, k),
      vertexAt(1, u1, y1 + 0.1, normal, segmentLength, k + 1),
      vertexAt(0, u1, y1 + 0.1, normal, 0, k + 1),
    ];
    ground.quad(...face);
    ground.quad(face[1], face[0], face[3], face[2]);
  }
  const floorVertex = (end: number, offset: number) =>
    ground.addVertex(
      xs[i + end] + normalsX[i + end] * offset,
      0.1,
      -(ys[i + end] + normalsY[i + end] * offset),
      0,
      0,
      1,
      0,
      80,
      80,
      82,
      0,
      0,
    );
  ground.quad(floorVertex(0, halfWidth), floorVertex(0, -halfWidth), floorVertex(1, -halfWidth), floorVertex(1, halfWidth));
  for (const end of [0, 1]) {
    if (extendedEnds.includes(i + end)) {
      const sign = end ? -1 : 1;
      const frontVertex = (offset: number, y: number) =>
        ground.addVertex(
          xs[i + end] + normalsX[i + end] * offset,
          y,
          -(ys[i + end] + normalsY[i + end] * offset),
          14,
          sign * dirX,
          0,
          -sign * dirY,
          ...(vaultColor as Vec3),
          offset,
          y,
        );
      for (let k = 1; k < profile.length - 2; k++) {
        const [u0, y0] = profile[k];
        const [u1, y1] = profile[k + 1];
        const face: QuadCorners = [frontVertex(u0, 0.1), frontVertex(u1, 0.1), frontVertex(u1, y1 + 0.1), frontVertex(u0, y0 + 0.1)];
        ground.quad(...face);
        ground.quad(face[1], face[0], face[3], face[2]);
      }
    }
  }
}

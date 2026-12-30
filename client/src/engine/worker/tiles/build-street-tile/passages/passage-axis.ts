import { vectorLength } from '../../../../shared/math/vector-length.ts';
import { buildingHits } from '../../ground-mask.ts';
import type { PassageParts } from '../passages.ts';
import type { ArchSpot } from '../../../../shared/city/decode/buildings.ts';

/** ось арки: точки, нормали со скосом и концы, продлённые до стены дома */
export function tracePassageAxis({ pointCount, path, passage, originX, originY, halfWidth, tile }: Pick<PassageParts, 'pointCount' | 'path' | 'passage' | 'originX' | 'originY' | 'halfWidth' | 'tile'>) {
  const xs: number[] = [];
  const ys: number[] = [];
  const normalsX: number[] = [];
  const normalsY: number[] = [];
  const extendedEnds: number[] = [];
  for (let i = 0; i < pointCount; i++) {
    const prev = Math.max(0, i - 1);
    const next = Math.min(pointCount - 1, i + 1);
    const directionBetween = (from: number, to: number) => {
      const dx = path[to * 2] - path[from * 2];
      const dy = path[to * 2 + 1] - path[from * 2 + 1];
      const spanLength = vectorLength(dx, dy) || 1;
      return [dx / spanLength, dy / spanLength];
    };
    const before = directionBetween(prev, i);
    const after = directionBetween(i, next);
    const sumX = before[0] + after[0];
    const sumY = before[1] + after[1];
    const sumLength = vectorLength(sumX, sumY) || 1;
    const nx = -sumY / sumLength;
    const ny = sumX / sumLength;
    const gate = i == 0 ? passage.g![0] : i == pointCount - 1 && passage.g![1];
    const alignment = gate ? gate[1] * nx + gate[2] * ny : 0;
    const miter = i && i < pointCount - 1 ? Math.min(1.5, 2 / sumLength) : 1;
    if (Math.abs(alignment) > 0.3) {
      xs.push((gate as ArchSpot)[3] - originX);
      ys.push((gate as ArchSpot)[4] - originY);
      normalsX.push((gate as ArchSpot)[1] * Math.sign(alignment));
      normalsY.push((gate as ArchSpot)[2] * Math.sign(alignment));
    } else {
      let x = path[i * 2];
      let y = path[i * 2 + 1];
      let isExtended = 0;
      if (!gate && (i == 0 || i == pointCount - 1)) {
        const sign = i ? -1 : 1;
        const reach = Math.min(4, vectorLength(path[next * 2] - path[prev * 2], path[next * 2 + 1] - path[prev * 2 + 1]) - 0.6);
        for (let distance = 0; distance < reach; distance += 0.25) {
          const x2 = x + ((sign * sumX) / sumLength) * distance;
          const y2 = y + ((sign * sumY) / sumLength) * distance;
          if ([-halfWidth, 0, halfWidth].every((offset) => buildingHits.in(tile, x2 + nx * offset, y2 + ny * offset))) {
            x = x2 + ((sign * sumX) / sumLength) * 0.35;
            y = y2 + ((sign * sumY) / sumLength) * 0.35;
            isExtended = 1;
            break;
          }
        }
      }
      if (isExtended) {
        extendedEnds.push(i);
      }
      xs.push(x - originX);
      ys.push(y - originY);
      normalsX.push(nx * miter);
      normalsY.push(ny * miter);
    }
  }
  return { xs, ys, normalsX, normalsY, extendedEnds };
}

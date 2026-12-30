/**
 * не пускает сквозь парапеты набережных.
 * result: [высота парапета под ногами или -1, x, y]
 */
export function resolveParapets(parapets: ArrayLike<number> | undefined, x: number, y: number, radius: number, feetZ: number, result: number[]) {
  result[0] = -1;
  result[1] = x;
  result[2] = y;
  if (!parapets) {
    return result;
  }
  for (let i = 0; i < parapets.length; i += 8) {
    const ax = parapets[i];
    const ay = parapets[i + 1];
    const bx = parapets[i + 2];
    const by = parapets[i + 3];
    if (Math.min(ax, bx) > x + 1.2 || Math.max(ax, bx) < x - 1.2 || Math.min(ay, by) > y + 1.2 || Math.max(ay, by) < y - 1.2) {
      continue;
    }
    const dx = bx - ax;
    const dy = by - ay;
    const segmentLength = Math.sqrt(dx * dx + dy * dy);
    const along = ((x - ax) * dx + (y - ay) * dy) / segmentLength;
    if (along < -0.2 || along > segmentLength + 0.2) {
      continue;
    }
    const sideOffset = (x - ax) * parapets[i + 6] + (y - ay) * parapets[i + 7];
    const thickness = parapets[i + 4];
    const parapetTop = parapets[i + 5];
    if (!(sideOffset > radius || sideOffset < -thickness - radius)) {
      if (feetZ > parapetTop - 0.42) {
        if (sideOffset > -thickness - radius * 0.45 && sideOffset < radius * 0.45 && parapetTop > result[0]) {
          result[0] = parapetTop;
        }
      } else {
        const targetSide = sideOffset < -thickness / 2 ? -thickness - radius : radius;
        result[1] += parapets[i + 6] * (targetSide - sideOffset);
        result[2] += parapets[i + 7] * (targetSide - sideOffset);
        x = result[1];
        y = result[2];
      }
    }
  }
  return result;
}

/** выталкивает из корпусов судов; hull: [x, y, курс, полудлина, полуширина]; место в result[1], result[2] */
export function pushOutOfHulls(hulls: number[][], x: number, y: number, radius: number, result: number[]) {
  result[1] = x;
  result[2] = y;
  for (const hull of hulls) {
    const dx = x - hull[0];
    const dy = y - hull[1];
    const sinA = Math.sin(hull[2]);
    const cosA = Math.cos(hull[2]);
    const along = dx * sinA + dy * cosA;
    const lateral = dx * cosA - dy * sinA;
    const halfLength = hull[3] + radius;
    const halfWidth = hull[4] + radius;
    if (Math.abs(along) > halfLength || Math.abs(lateral) > halfWidth) {
      continue;
    }
    let outAlong = along;
    let outLateral = lateral;
    if (halfLength - Math.abs(along) < halfWidth - Math.abs(lateral)) {
      outAlong = along < 0 ? -halfLength : halfLength;
    } else {
      outLateral = lateral < 0 ? -halfWidth : halfWidth;
    }
    result[1] = x = hull[0] + sinA * outAlong + cosA * outLateral;
    result[2] = y = hull[1] + cosA * outAlong - sinA * outLateral;
  }
  return result;
}

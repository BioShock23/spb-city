import { iceCoverAt } from '../../water/waves.js';
import { vectorLength } from '../../../shared/math/vector-length.js';

/** где можно кататься: открытая вода или прочный лёд, свободный курс, направление от берега */
export function createIceSpots(host) {
  const isSolidIce = (x, y) => !iceCoverAt || iceCoverAt(x, y) > 0.5;
  const isOpenArea = (x, y, margin = 0.5) =>
    host.water(x, y) && host.water(x + margin, y) && host.water(x - margin, y) && host.water(x, y + margin) && host.water(x, y - margin);
  const clearDistance = (x, y, heading, limit) => {
    let distance = 2;
    for (; distance < limit && host.water(x + Math.sin(heading) * distance, y + Math.cos(heading) * distance); distance += 3) {}
    return distance;
  };
  const findClearHeading = (x, y, preferred = 0) => {
    let bestScore = 0;
    let bestHeading = 0;
    for (let i = 0; i < 24; i++) {
      const candidate = preferred + (i & 1 ? 1 : -1) * Math.ceil(i / 2) * 0.2618;
      const score = clearDistance(x, y, candidate, 120) - Math.abs(i) * 0.4;
      if (score > bestScore) {
        bestScore = score;
        bestHeading = candidate;
      }
    }
    return bestHeading;
  };
  const findSkatingSpot = (x, y, ignoreThinIce, maxRadius = 1200) => {
    for (let radius = 0; radius < maxRadius; radius += radius < 80 ? 3 : 9) {
      for (let i = 0, count = Math.max(1, (radius * 0.8) | 0); i < count; i++) {
        const angle = (i / count) * 2 * Math.PI;
        const spotX = x + Math.sin(angle) * radius;
        const spotY = y + Math.cos(angle) * radius;
        if (isOpenArea(spotX, spotY, 3) && (ignoreThinIce || isSolidIce(spotX, spotY))) {
          return [spotX, spotY];
        }
      }
    }
    return null;
  };
  const shoreNormal = (x, y, out) => {
    let sumX = 0;
    let sumY = 0;
    for (let i = 0; i < 12; i++) {
      const sinAngle = Math.sin((i * Math.PI) / 6);
      const cosAngle = Math.cos((i * Math.PI) / 6);
      const sign = host.water(x + sinAngle * 1.1, y + cosAngle * 1.1) ? 1 : -1;
      sumX += sinAngle * sign;
      sumY += cosAngle * sign;
    }
    const normalLength = vectorLength(sumX, sumY) || 1;
    out[0] = sumX / normalLength;
    out[1] = sumY / normalLength;
  };
  return { isSolidIce, isOpenArea, clearDistance, findClearHeading, findSkatingSpot, shoreNormal };
}

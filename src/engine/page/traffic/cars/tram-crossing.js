import { vectorLength } from '../../../shared/math/vector-length.js';
import { samplePath } from './path-geometry.js';

const { min, max, abs } = Math;

const isAlongTram = (tram, end, minCos) => end && end[3] * tram.hx + end[4] * tram.hy > minCos;

/** не пересечёт ли машина на перекрёстке путь трамвая раньше, чем он проедет */
export function createTramCrossing(traffic) {
  /** расстояния от трамвая, на которых проверяется его путь: немного назад и далеко вперёд */
  const lookaheadSteps = [];
  for (let s = -26; s < 700; s += 2.2) {
    lookaheadSteps.push(s);
  }
  const stepsUpTo = (distance) => {
    let i = 0;
    for (; i < lookaheadSteps.length && lookaheadSteps[i] <= distance;) {
      i++;
    }
    return i;
  };

  const tramPathCache = new WeakMap();
  const tramPathPoints = (tram, trams) => {
    let cache = tramPathCache.get(tram);
    const coordCount = stepsUpTo(max(3, tram.v) * 9 + 7) * 2;
    if (!cache || cache.P.length < coordCount) {
      cache = {
        T: -1,
        P: new Float64Array(coordCount + 60),
      };
      tramPathCache.set(tram, cache);
    }
    if (cache.T !== traffic.simTime) {
      cache.T = traffic.simTime;
      for (let i = 0; i < coordCount; i += 2) {
        const point = trams.at(tram, max(0, tram.s + lookaheadSteps[i / 2]));
        cache.P[i] = point[0];
        cache.P[i + 1] = point[1];
      }
    }
    return cache.P;
  };

  const isStandingLong = (tram, approachEnd, crossingTime) =>
    tram.v < 0.4 && (tram.bg < 9 || tram.wait > crossingTime + 1 || (tram.rd && !isAlongTram(tram, approachEnd, 0.5)));

  /** машина едет прямо по рельсам вместе с трамваем, пересечения не будет */
  const sharesTrack = (tram, approachEnd, junction, tramPoints, tramSteps) => {
    if (!isAlongTram(tram, approachEnd, 0.8) || abs(junction.t) >= 0.5) {
      return false;
    }
    for (let i = 0; i < tramSteps; i++) {
      if (vectorLength(tramPoints[i * 2] - approachEnd[0], tramPoints[i * 2 + 1] - approachEnd[1]) < 1.6) {
        return true;
      }
    }
    return false;
  };

  const willMeetTram = (car, junction, approachEnd, tram, trams) => {
    const crossingSpeed = max(4, min(7, car.v + 2));
    let totalLength = max(0, junction.d) + car.hl * 2;
    for (const path of junction.Z) {
      totalLength += path.len;
    }
    const isTramStopped = isStandingLong(tram, approachEnd, totalLength / crossingSpeed);
    const tramSpeed = max(3, tram.v);
    const tramPoints = tramPathPoints(tram, trams);
    const tramSteps = stepsUpTo(isTramStopped ? 0 : tramSpeed * 9 + 7);
    if (sharesTrack(tram, approachEnd, junction, tramPoints, tramSteps)) {
      return false;
    }
    let base = max(0, junction.d);
    for (const path of junction.Z) {
      for (let i = 0; i < path.sm.length; i++) {
        const sample = path.sm[i];
        const arrivalTime = (base + (path.len * i) / (path.sm.length - 1) + car.hl * 2) / crossingSpeed + 1;
        for (let k = 0; k < tramSteps && !(lookaheadSteps[k] > 7 + tramSpeed * arrivalTime); k++) {
          const dx = sample[0] - tramPoints[k * 2];
          const dy = sample[1] - tramPoints[k * 2 + 1];
          if (dx * dx + dy * dy < 7.3 + car.bus && abs(sample[2] - (tram.z || 0)) < 2.5) {
            return true;
          }
        }
      }
      base += path.len;
    }
    return false;
  };

  /** трамвай, которого надо пропустить на перекрёстке */
  return function findCrossingTram(car, junction, approach, trams) {
    for (const tram of trams) {
      if (!tram.sec || vectorLength(tram.x - junction.cl.x, tram.y - junction.cl.y) > 75) {
        continue;
      }
      const approachEnd = approach ? samplePath(approach, approach.len) : null;
      if (willMeetTram(car, junction, approachEnd, tram, trams)) {
        return tram;
      }
    }
    return null;
  };
}

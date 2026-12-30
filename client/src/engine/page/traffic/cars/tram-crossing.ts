import { vectorLength } from '../../../shared/math/vector-length.ts';
import { samplePath } from './path-geometry.ts';
import type { StreetTram } from '../trams.ts';
import type { TrafficState, TramList } from '../cars.ts';
import type { Junction } from './junction-approach.ts';
import type { TrafficCar } from './car-record.ts';
import type { CarPath } from './path-geometry.ts';

const { min, max, abs } = Math;

const isAlongTram = (tram: StreetTram, end: number[] | null, minCos: number) => end && end[3] * tram.headingX + end[4] * tram.headingY > minCos;

/** не пересечёт ли машина на перекрёстке путь трамвая раньше, чем он проедет */
export function createTramCrossing(traffic: TrafficState) {
  /** расстояния от трамвая, на которых проверяется его путь: немного назад и далеко вперёд */
  const lookaheadSteps: number[] = [];
  for (let s = -26; s < 700; s += 2.2) {
    lookaheadSteps.push(s);
  }
  const stepsUpTo = (distance: number) => {
    let i = 0;
    for (; i < lookaheadSteps.length && lookaheadSteps[i] <= distance;) {
      i++;
    }
    return i;
  };

  const tramPathCache = new WeakMap<StreetTram, { updatedAt: number; points: Float64Array }>();
  const tramPathPoints = (tram: StreetTram, trams: TramList) => {
    let cache = tramPathCache.get(tram);
    const coordCount = stepsUpTo(max(3, tram.speed) * 9 + 7) * 2;
    if (!cache || cache.points.length < coordCount) {
      cache = {
        updatedAt: -1,
        points: new Float64Array(coordCount + 60),
      };
      tramPathCache.set(tram, cache);
    }
    if (cache.updatedAt !== traffic.simTime) {
      cache.updatedAt = traffic.simTime;
      for (let i = 0; i < coordCount; i += 2) {
        const point = trams.at(tram, max(0, tram.pathDistance + lookaheadSteps[i / 2]));
        cache.points[i] = point[0];
        cache.points[i + 1] = point[1];
      }
    }
    return cache.points;
  };

  const isStandingLong = (tram: StreetTram, approachEnd: number[] | null, crossingTime: number) =>
    tram.speed < 0.4 &&
    (tram.blockDistance! < 9 || tram.wait > crossingTime + 1 || (tram.isWaitingLight && !isAlongTram(tram, approachEnd, 0.5)));

  /** машина едет прямо по рельсам вместе с трамваем, пересечения не будет */
  const sharesTrack = (tram: StreetTram, approachEnd: number[] | null, junction: Junction, tramPoints: Float64Array, tramSteps: number) => {
    if (!isAlongTram(tram, approachEnd, 0.8) || abs(junction.turnAngle) >= 0.5) {
      return false;
    }
    for (let i = 0; i < tramSteps; i++) {
      if (vectorLength(tramPoints[i * 2] - approachEnd![0], tramPoints[i * 2 + 1] - approachEnd![1]) < 1.6) {
        return true;
      }
    }
    return false;
  };

  const willMeetTram = (car: TrafficCar, junction: Junction, approachEnd: number[] | null, tram: StreetTram, trams: TramList) => {
    const crossingSpeed = max(4, min(7, car.speed + 2));
    let totalLength = max(0, junction.distance) + car.halfLength * 2;
    for (const path of junction.crossingPaths) {
      totalLength += path.len;
    }
    const isTramStopped = isStandingLong(tram, approachEnd, totalLength / crossingSpeed);
    const tramSpeed = max(3, tram.speed);
    const tramPoints = tramPathPoints(tram, trams);
    const tramSteps = stepsUpTo(isTramStopped ? 0 : tramSpeed * 9 + 7);
    if (sharesTrack(tram, approachEnd, junction, tramPoints, tramSteps)) {
      return false;
    }
    let base = max(0, junction.distance);
    for (const path of junction.crossingPaths) {
      for (let i = 0; i < path.samples.length; i++) {
        const sample = path.samples[i];
        const arrivalTime = (base + (path.len * i) / (path.samples.length - 1) + car.halfLength * 2) / crossingSpeed + 1;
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
  return function findCrossingTram(car: TrafficCar, junction: Junction, approach: CarPath | undefined, trams: TramList) {
    for (const tram of trams) {
      if (!tram.sections || vectorLength(tram.x - junction.cluster.x, tram.y - junction.cluster.y) > 75) {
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

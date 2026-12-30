import type { TrafficCar } from './car-record.ts';
import type { Junction } from './junction-approach.ts';
import type { CarPath } from './path-geometry.ts';

const { cos, sin, min, max, abs, sqrt } = Math;

/** по id пути последняя отметка сближения, в firstContact первая */
interface PathConflict {
  [pathId: number]: number;
  firstContact: Record<number, number>;
}

/** время на distance метров при разгоне с accel до maxSpeed */
const timeToTravel = (distance: number, speed: number, accel: number, maxSpeed: number) => {
  const finalSpeedSq = speed * speed + 2 * accel * distance;
  return finalSpeedSq < maxSpeed * maxSpeed
    ? (sqrt(finalSpeedSq) - speed) / accel
    : speed >= maxSpeed
      ? distance / speed
      : (maxSpeed - speed) / accel + (distance - (maxSpeed * maxSpeed - speed * speed) / 2 / accel) / maxSpeed;
};

/** успеет ли машина проехать точку пересечения раньше другой или вслед за ней */
const canPassConflict = (car: TrafficCar, junction: Junction, ownPath: CarPath, other: TrafficCar, otherPath: CarPath, conflict: PathConflict) => {
  if (other.convoyPlace !== undefined || (other.waitReason && other.speed < 1)) {
    return 0;
  }
  let ownDistance = max(0, junction.distance);
  for (const path of junction.crossingPaths) {
    if (path === ownPath) {
      break;
    }
    ownDistance += path.len;
  }
  let otherDistance = -other.at;
  let i = other.route.indexOf(other.currentPath);
  for (; i < other.route.length && other.route[i] !== otherPath;) {
    otherDistance += other.route[i++].len;
  }
  if (i < 0 || i >= other.route.length) {
    return 0;
  }
  otherDistance -= other.halfLength;
  return ownPath.a === otherPath.a && ownPath.laneIndex === otherPath.laneIndex
    ? other.speed > 2 && other.speed > car.speed - 3 && ownDistance + ownPath.len - otherDistance - otherPath.len > other.halfLength * 2 + 7
    : timeToTravel(ownDistance + conflict[ownPath.id] + car.halfLength * 2 + 3.5, car.speed, 1.3, abs(junction.turnAngle) > 0.5 ? 5 : 7) +
          2.2 <
        timeToTravel(max(0, otherDistance + conflict.firstContact[otherPath.id] - 2), other.speed, 1.9, 14)
      ? 1
      : other.speed > 3 &&
        timeToTravel(max(0, otherDistance + conflict[otherPath.id] + other.halfLength * 2 + 3.5), other.speed, 0.4, other.speed + 1) + 1.2 <
          timeToTravel(max(0, ownDistance + conflict.firstContact[ownPath.id] - 2), car.speed, 2.1, 14);
};

/** задевает ли стоящий кузов пути */
export const isBodyOnPaths = (paths: CarPath[], car: TrafficCar, radiusSq: number) => {
  const bodyPoints = car.collisionBody!.circleCenters;
  const coordCount = bodyPoints.length;
  for (let i = 0; i < paths.length; i++) {
    const samples = paths[i].samples;
    for (let j = 0; j < samples.length; j++) {
      const sample = samples[j];
      if (abs(sample[2] - car.z) < 2) {
        for (let k = 0; k < coordCount; k += 2) {
          const dx = bodyPoints[k] - sample[0];
          const dy = bodyPoints[k + 1] - sample[1];
          if (dx * dx + dy * dy < radiusSq) {
            return true;
          }
        }
      }
    }
  }
  return false;
};

/** где два пути сближаются: по id пути последняя отметка сближения, в firstContact первая; false, если не сближаются */
const findPathConflict = (first: CarPath, second: CarPath, hasBus: number) => {
  let conflict: PathConflict | false = false;
  const radiusSq = (hasBus ? 2.75 : 2.3) ** 2;
  const firstCount = first.samples.length;
  const secondCount = second.samples.length;
  for (let i = 0; i < firstCount; i++) {
    for (let j = 0; j < secondCount; j++) {
      const firstPoint = first.samples[i];
      const secondPoint = second.samples[j];
      const dx = firstPoint[0] - secondPoint[0];
      const dy = firstPoint[1] - secondPoint[1];
      if (dx * dx + dy * dy < radiusSq && abs(firstPoint[2] - secondPoint[2]) < 2) {
        conflict = conflict || {
          [first.id]: 0,
          [second.id]: 0,
          firstContact: {
            [first.id]: 1000,
            [second.id]: 1000,
          },
        };
        conflict.firstContact[first.id] = min(conflict.firstContact[first.id], (first.len * i) / (firstCount - 1));
        conflict.firstContact[second.id] = min(conflict.firstContact[second.id], (second.len * j) / (secondCount - 1));
        conflict[first.id] = max(conflict[first.id], (first.len * i) / (firstCount - 1));
        conflict[second.id] = max(conflict[second.id], (second.len * j) / (secondCount - 1));
      }
    }
  }
  return conflict;
};

/** пересечения путей на перекрёстках, каждая пара считается один раз */
export function createPathConflicts() {
  const conflicts = new Map<number, PathConflict | false>();
  const pathConflict = (first: CarPath, second: CarPath, hasBus: number) => {
    if (first === second) {
      return false;
    }
    const key = (first.id < second.id ? first.id * 1048576 + second.id : second.id * 1048576 + first.id) * 2 + hasBus;
    let conflict = conflicts.get(key);
    if (conflict !== undefined) {
      return conflict;
    }
    conflict = findPathConflict(first, second, hasBus);
    conflicts.set(key, conflict);
    return conflict;
  };

  /** мешает ли машине проехать перекрёсток другая, которой остались otherPaths */
  return function hasPathConflict(car: TrafficCar, junction: Junction, approach: CarPath | undefined, other: TrafficCar, otherPaths: CarPath[], otherApproach: CarPath | undefined) {
    const isLeavingAhead =
      approach &&
      otherApproach &&
      otherApproach.a === approach.a &&
      other.speed > 1.5 &&
      other.speed > car.speed - 2 &&
      cos(other.yaw - car.yaw) > 0.6 &&
      (other.x - car.x) * sin(car.yaw) + (other.y - car.y) * cos(car.yaw) > car.halfLength + other.halfLength + 4;
    if (isLeavingAhead) {
      return false;
    }
    const busFlag = car.bus || other.bus ? 1 : 0;
    return otherPaths.some((otherPath: CarPath) => {
      const passedS = otherPath === other.currentPath ? other.at - other.halfLength - 1.2 : -9;
      return junction.crossingPaths.some((ownPath: CarPath) => {
        if (ownPath === otherPath || (otherApproach === approach && ownPath.fromLane === otherPath.fromLane && ownPath.fromLane)) {
          return false;
        }
        const conflict = pathConflict(ownPath, otherPath, busFlag);
        return (
          conflict &&
          conflict[otherPath.id] >= passedS &&
          !(otherApproach !== approach && canPassConflict(car, junction, ownPath, other, otherPath, conflict))
        );
      });
    });
  };
}

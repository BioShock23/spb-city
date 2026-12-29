const { cos, sin, min, max, abs, sqrt } = Math;

/** время на distance метров при разгоне с accel до maxSpeed */
export const timeToTravel = (distance, speed, accel, maxSpeed) => {
  const finalSpeedSq = speed * speed + 2 * accel * distance;
  return finalSpeedSq < maxSpeed * maxSpeed
    ? (sqrt(finalSpeedSq) - speed) / accel
    : speed >= maxSpeed
      ? distance / speed
      : (maxSpeed - speed) / accel + (distance - (maxSpeed * maxSpeed - speed * speed) / 2 / accel) / maxSpeed;
};

/** успеет ли машина проехать точку пересечения раньше другой или вслед за ней */
const canPassConflict = (car, junction, ownPath, other, otherPath, conflict) => {
  if (other.cv !== undefined || (other.why && other.v < 1)) {
    return 0;
  }
  let ownDistance = max(0, junction.d);
  for (const path of junction.Z) {
    if (path === ownPath) {
      break;
    }
    ownDistance += path.len;
  }
  let otherDistance = -other.at;
  let i = other.rt.indexOf(other.cp);
  for (; i < other.rt.length && other.rt[i] !== otherPath;) {
    otherDistance += other.rt[i++].len;
  }
  if (i < 0 || i >= other.rt.length) {
    return 0;
  }
  otherDistance -= other.hl;
  return ownPath.a === otherPath.a && ownPath.ln === otherPath.ln
    ? other.v > 2 && other.v > car.v - 3 && ownDistance + ownPath.len - otherDistance - otherPath.len > other.hl * 2 + 7
    : timeToTravel(ownDistance + conflict[ownPath.id] + car.hl * 2 + 3.5, car.v, 1.3, abs(junction.t) > 0.5 ? 5 : 7) + 2.2 <
        timeToTravel(max(0, otherDistance + conflict.f[otherPath.id] - 2), other.v, 1.9, 14)
      ? 1
      : other.v > 3 &&
        timeToTravel(max(0, otherDistance + conflict[otherPath.id] + other.hl * 2 + 3.5), other.v, 0.4, other.v + 1) + 1.2 <
          timeToTravel(max(0, ownDistance + conflict.f[ownPath.id] - 2), car.v, 2.1, 14);
};

/** задевает ли стоящий кузов пути */
export const isBodyOnPaths = (paths, car, radiusSq) => {
  const bodyPoints = car.bd.L;
  const coordCount = bodyPoints.length;
  for (let i = 0; i < paths.length; i++) {
    const samples = paths[i].sm;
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

/** где два пути сближаются: по id пути последняя отметка сближения, в f первая; false, если не сближаются */
const findPathConflict = (first, second, hasBus) => {
  let conflict = false;
  const radiusSq = (hasBus ? 2.75 : 2.3) ** 2;
  const firstCount = first.sm.length;
  const secondCount = second.sm.length;
  for (let i = 0; i < firstCount; i++) {
    for (let j = 0; j < secondCount; j++) {
      const firstPoint = first.sm[i];
      const secondPoint = second.sm[j];
      const dx = firstPoint[0] - secondPoint[0];
      const dy = firstPoint[1] - secondPoint[1];
      if (dx * dx + dy * dy < radiusSq && abs(firstPoint[2] - secondPoint[2]) < 2) {
        conflict = conflict || {
          [first.id]: 0,
          [second.id]: 0,
          f: {
            [first.id]: 1000,
            [second.id]: 1000,
          },
        };
        conflict.f[first.id] = min(conflict.f[first.id], (first.len * i) / (firstCount - 1));
        conflict.f[second.id] = min(conflict.f[second.id], (second.len * j) / (secondCount - 1));
        conflict[first.id] = max(conflict[first.id], (first.len * i) / (firstCount - 1));
        conflict[second.id] = max(conflict[second.id], (second.len * j) / (secondCount - 1));
      }
    }
  }
  return conflict;
};

/** пересечения путей на перекрёстках, каждая пара считается один раз */
export function createPathConflicts() {
  const conflicts = new Map();
  const pathConflict = (first, second, hasBus) => {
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
  return function hasPathConflict(car, junction, approach, other, otherPaths, otherApproach) {
    const isLeavingAhead =
      approach &&
      otherApproach &&
      otherApproach.a === approach.a &&
      other.v > 1.5 &&
      other.v > car.v - 2 &&
      cos(other.yaw - car.yaw) > 0.6 &&
      (other.x - car.x) * sin(car.yaw) + (other.y - car.y) * cos(car.yaw) > car.hl + other.hl + 4;
    if (isLeavingAhead) {
      return false;
    }
    const busFlag = car.bus || other.bus ? 1 : 0;
    return otherPaths.some((otherPath) => {
      const passedS = otherPath === other.cp ? other.at - other.hl - 1.2 : -9;
      return junction.Z.some((ownPath) => {
        if (ownPath === otherPath || (otherApproach === approach && ownPath.pa === otherPath.pa && ownPath.pa)) {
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

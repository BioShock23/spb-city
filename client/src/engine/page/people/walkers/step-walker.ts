import { keepOffWalls, sidewalkOffset, sidewalkPoint, yardRoadsAt } from '../sidewalks.ts';
import { isOnTramRails, isRoadShut, movingCars, roadDirectionAt, signalToCross, streetTrafficState } from '../../traffic/street-traffic.ts';
import { nodeKey } from '../../traffic/cars.ts';
import { vectorLength } from '../../../shared/math/vector-length.ts';
import { isInsideBuilding } from '../../player/collision.ts';
import { isOnAnotherRoad, isWaterAt } from '../../city/ground-height.ts';
import { placementState, player } from '../../player/placement.ts';
import { farWalkerPhase } from './step-walkers.ts';
import { isOutOfView, walkersState } from './kit.ts';
import { hudState } from '../../ui/hud.ts';
import { sitterObstacles } from '../sitters.ts';
import { carState } from '../../player/vehicle-modes.ts';
import { sharedUniforms } from '../../render/shared-uniforms.ts';
import { TRAFFIC_LIGHT_PERIOD } from '../../traffic/signals.ts';
import { clamp, lerp } from '../../../shared/math/scalar.ts';
import type { Flag } from '../../../shared/math/scalar.ts';
import type { Walker } from './kit.ts';
import type { StreetCar } from '../../traffic/cars/car-record.ts';

/** переводит пешехода на другую дорогу в узле */
const turnToNextRoad = (walker: Walker) => {
  const points = walker.r.points;
  const endOffset = walker.dir > 0 ? points.length - 2 : 0;
  const options =
    walker.r.roadClass == 4
      ? yardRoadsAt(points[endOffset], points[endOffset + 1], walker.r)
      : (streetTrafficState.roadsByNode!.get(nodeKey(points[endOffset], points[endOffset + 1])) || []).filter(
          ([road]) => road !== walker.r && road.roadClass > 0 && road.roadClass <= 3,
        );
  if (!options.length) {
    return 0;
  }
  const [road, pointIndex] = options[(Math.random() * options.length) | 0];
  const lastPoint = road.points.length / 2 - 1;
  const direction = pointIndex == 0 ? 1 : pointIndex == lastPoint ? -1 : Math.random() < 0.5 ? 1 : -1;
  const segmentIndex = direction > 0 ? pointIndex : pointIndex - 1;
  const segmentLength = vectorLength(
    road.points[segmentIndex * 2 + 2] - road.points[segmentIndex * 2],
    road.points[segmentIndex * 2 + 3] - road.points[segmentIndex * 2 + 1],
  );
  const distance = direction > 0 ? 0 : segmentLength;
  const leftPoint = sidewalkPoint(walker, road, segmentIndex, distance, 1);
  const rightPoint = sidewalkPoint(walker, road, segmentIndex, distance, -1);
  const nearestSide =
    vectorLength(leftPoint[0] - walker.x, leftPoint[1] - walker.y) < vectorLength(rightPoint[0] - walker.x, rightPoint[1] - walker.y)
      ? 1
      : -1;
  walker.r = road;
  walker.segmentIndex = segmentIndex;
  walker.dir = direction;
  walker.segmentDistance = distance;
  walker.side = Math.random() < 0.8 ? nearestSide : -nearestSide;
  if (!sidewalkOffset(road, segmentIndex, distance, walker.side)) {
    walker.side *= -1;
  }
  return 1;
};

const walkerPoint = [0, 0, 0, 0, 0];

let companionObstacles: number[] | null | undefined = null;

const canCompanionStand = (x: number, y: number) => {
  const obstacles = companionObstacles;
  if (obstacles) {
    for (let i = 0; i < obstacles.length; i += 3) {
      const dx = x - obstacles[i];
      const dy = y - obstacles[i + 1];
      const radius = obstacles[i + 2] + 0.2;
      if (dx * dx + dy * dy < radius * radius) {
        return false;
      }
    }
  }
  return !isInsideBuilding(x, y) && !isWaterAt(x, y);
};

/** обводит пешехода вокруг машины */
function pushWalkerOffCar(walker: Walker, car: StreetCar, dx: number, dy: number, isWalking: Flag, dt: number) {
  const carSin = Math.sin(car.yaw);
  const carCos = Math.cos(car.yaw);
  const along = dx * carSin + dy * carCos;
  const across = dx * carCos - dy * carSin;
  const halfLength = car.halfLength + 0.3;
  const halfWidth = car.halfWidth + 0.3;
  const sideOverlap = halfWidth - Math.abs(across);
  if (sideOverlap <= 0 || along < -halfLength || along > halfLength + (car.speed > 0.3 ? car.speed * 1.1 + 0.4 : 0)) {
    return;
  }
  const endOverlap = halfLength - Math.abs(along);
  const isSidePush = car.speed > 0.3 || sideOverlap <= endOverlap;
  let push = Math.min(isSidePush ? sideOverlap : endOverlap, dt * 3.5);
  let moveX = 0;
  let moveY = 0;
  const slide = car.speed < 0.5 && isWalking ? dt * 1.5 : 0;
  walker.slideDirection ??= 1;
  if (slide && (walker.slideCar !== car || walker.isSidePush !== isSidePush)) {
    walker.slideCar = car;
    walker.isSidePush = isSidePush;
    const yaw = walker.yaw;
    const facing = isSidePush ? Math.cos(yaw - car.yaw) : Math.sin(yaw - car.yaw);
    walker.slideDirection = (Math.abs(facing) > 0.3 ? facing : isSidePush ? along : across) < 0 ? -1 : 1;
  }
  if (isSidePush) {
    push *= across < 0 ? -1 : 1;
    moveX = carCos * push + carSin * walker.slideDirection * slide;
    moveY = -carSin * push + carCos * walker.slideDirection * slide;
  } else {
    push *= along < 0 ? -1 : 1;
    moveX = carSin * push + carCos * walker.slideDirection * slide;
    moveY = carCos * push - carSin * walker.slideDirection * slide;
  }
  if (!isInsideBuilding(walker.x + moveX, walker.y + moveY) && (!isWaterAt(walker.x + moveX, walker.y + moveY) || walker.r.isBridge)) {
    walker.x += moveX;
    walker.y += moveY;
  }
}

const isDetourFree = (x: number, y: number, directionX: number, directionY: number, offset: number) => {
  const farOffset = offset + Math.sign(offset) * 0.3;
  return (
    !isInsideBuilding(x - directionY * offset, y + directionX * offset) &&
    !isInsideBuilding(x - directionY * farOffset, y + directionX * farOffset)
  );
};

function pushWalkerOffCars(walker: Walker, isWalking: Flag, dt: number) {
  for (let i = 0; i < movingCars.length; i++) {
    const car = movingCars[i];
    const dx = walker.x - car.x;
    const dy = walker.y - car.y;
    if (dx * dx + dy * dy <= 220) {
      pushWalkerOffCar(walker, car, dx, dy, isWalking, dt);
    }
  }
}

/** пешеход обходит игрока и не толкает его */
export const makeWayForPlayer = (walker: Walker, isWalking: number, dt: number, previousX?: number, previousY?: number) => {
  if (placementState.playerMode != 'walk') {
    return;
  }
  const dx = walker.x - player.x;
  const dy = walker.y - player.y;
  if (dx * dx + dy * dy > 7.3 || Math.abs((walker.z || 0) - (player.g || 0)) > 2) {
    return;
  }
  const isFree = (x: number, y: number) => !isInsideBuilding(x, y) && (!isWaterAt(x, y) || (walker.r && walker.r.isBridge));
  const yawSin = Math.sin(walker.yaw);
  const yawCos = Math.cos(walker.yaw);
  const ahead = -dx * yawSin - dy * yawCos;
  const sideways = dx * yawCos - dy * yawSin;
  let isStuck = 0;
  if (isWalking && ahead > -0.45 && Math.abs(sideways) < 1) {
    if (!walker.playerPassSide || Math.abs(sideways) > 0.3) {
      walker.playerPassSide = sideways < 0 ? -1 : 1;
    }
    isStuck = 1;
    for (let attempt = 0; attempt < 2 && isStuck; attempt++) {
      const sideStep = walker.playerPassSide * Math.min(1 - walker.playerPassSide * sideways, dt * 2.6);
      const newX = walker.x + yawCos * sideStep;
      const newY = walker.y - yawSin * sideStep;
      if (isFree(newX + yawCos * walker.playerPassSide * 0.25, newY - yawSin * walker.playerPassSide * 0.25)) {
        walker.x = newX;
        walker.y = newY;
        isStuck = 0;
      } else {
        walker.playerPassSide *= -1;
      }
    }
    if (isStuck && ahead > 0 && ahead < 1.1 && previousX !== undefined) {
      walker.x = previousX;
      walker.y = previousY!;
      walker.speed = 0;
    }
  }
  const awayX = walker.x - player.x;
  const awayY = walker.y - player.y;
  const distance = vectorLength(awayX, awayY);
  if (distance < 0.55) {
    const push = Math.min(0.55 - distance, dt * 4);
    const directionX = distance > 0.01 ? awayX / distance : yawCos;
    const directionY = distance > 0.01 ? awayY / distance : -yawSin;
    for (const [pushX, pushY] of [
      [directionX, directionY],
      [-directionY, directionX],
      [directionY, -directionX],
    ]) {
      if (isFree(walker.x + pushX * (push + 0.2), walker.y + pushY * (push + 0.2))) {
        walker.x += pushX * push;
        walker.y += pushY * push;
        break;
      }
    }
  }
};

/** шаг пешехода: тротуар, обход людей, машин и стен, переходы */
export function stepWalker(walkers: Walker[], index: number, frameDt: number) {
  let dt = frameDt;
  const walker = walkers[index];
  const leader = walker.leader || walker;
  if (leader.x !== undefined && (leader.x - player.x) ** 2 + (leader.y - player.y) ** 2 > 3600) {
    const turnGroup = ((leader.seed * 999) % 3) | 0;
    walker.pendingTime = (walker.pendingTime || 0) + frameDt;
    if (turnGroup !== farWalkerPhase) {
      return;
    }
    dt = Math.min(walker.pendingTime, 0.2);
  } else {
    dt = frameDt + (walker.pendingTime || 0);
  }
  walker.pendingTime = 0;
  if (walker.leader) {
    if (walker.leader.isRemoved) {
      walkers.splice(index, 1);
      return;
    }
    companionObstacles = walker.leader.obstacles;
    walkersState.crowd.follow(walker, dt, canCompanionStand);
    walkersState.crowd.live(walker, dt);
    makeWayForPlayer(walker, 0, dt);
    return;
  }
  walkersState.crowd.live(walker, dt);
  const walkSpeed = walker.act || (walker.waitTime! > 0 && !walker.isOnRoad) ? 0 : walker.walkSpeed;
  const isNearPlayer =
    frameDt <= dt &&
    walker.x !== undefined &&
    !walker.r.isBridge &&
    !walker.r.in &&
    (walker.x - player.x) ** 2 + (walker.y - player.y) ** 2 < 14400;
  if (walkSpeed && isNearPlayer && (walker.wallCheckTimer = (walker.wallCheckTimer || 0) - dt) < 0) {
    walker.wallCheckTimer = 0.3;
    keepOffWalls(walker);
  }
  sidewalkPoint(walker, walker.r, walker.segmentIndex, walker.segmentDistance, walker.side, walkerPoint);
  let targetX = walkerPoint[0];
  let targetY = walkerPoint[1];
  let pieceLength = walkerPoint[2];
  let directionX = walkerPoint[3];
  let directionY = walkerPoint[4];
  const previousX = walker.x;
  const previousY = walker.y;
  if (
    (walker.yaw === null ? 0 : vectorLength(targetX + (walker.shiftX || 0) - walker.x, targetY + (walker.shiftY || 0) - walker.y)) < 1.1 &&
    ((walker.segmentDistance += walkSpeed * dt * walker.dir), walker.segmentDistance > pieceLength || walker.segmentDistance < 0)
  ) {
    const nextPiece = walker.segmentIndex + walker.dir;
    const points = walker.r.points;
    if (nextPiece >= 0 && nextPiece < points.length / 2 - 1) {
      const overshoot = walker.segmentDistance < 0 ? -walker.segmentDistance : walker.segmentDistance - pieceLength;
      const nextLength = vectorLength(
        points[nextPiece * 2 + 2] - points[nextPiece * 2],
        points[nextPiece * 2 + 3] - points[nextPiece * 2 + 1],
      );
      walker.segmentIndex = nextPiece;
      walker.segmentDistance = walker.dir > 0 ? overshoot : nextLength - overshoot;
    } else if (!turnToNextRoad(walker)) {
      walker.dir *= -1;
      walker.segmentDistance = clamp(walker.segmentDistance, 0, pieceLength);
    }
    sidewalkPoint(walker, walker.r, walker.segmentIndex, walker.segmentDistance, walker.side, walkerPoint);
    targetX = walkerPoint[0];
    targetY = walkerPoint[1];
    pieceLength = walkerPoint[2];
    directionX = walkerPoint[3];
    directionY = walkerPoint[4];
  }
  let avoidX = 0;
  let avoidY = 0;
  if (
    (walker.obstacleTimer = (walker.obstacleTimer || 0) - dt) < 0 &&
    ((walker.obstacleTimer = 0.5 + Math.random() * 0.4),
    (walker.obstacles = null),
    walkSpeed &&
      hudState.placeScenes &&
      walker.x !== undefined &&
      hudState.placeScenes.into(walker.x, walker.y, directionX * walker.dir * 1.5, directionY * walker.dir * 1.5) &&
      (walker.dir *= -1),
    Math.abs(walker.x - player.x) + Math.abs(walker.y - player.y) < 90)
  ) {
    for (let i = 0; i < sitterObstacles.length; i += 3) {
      const obstacleX = sitterObstacles[i];
      const obstacleY = sitterObstacles[i + 1];
      if (Math.abs(obstacleX - walker.x) < 7 && Math.abs(obstacleY - walker.y) < 7) {
        (walker.obstacles ||= []).push(obstacleX, obstacleY, sitterObstacles[i + 2]);
      }
    }
  }
  if (walker.obstacles && walkSpeed) {
    let leftShift = 0;
    let rightShift = 0;
    for (let i = 0; i < walker.obstacles.length; i += 3) {
      const dx = targetX - walker.obstacles[i];
      const dy = targetY - walker.obstacles[i + 1];
      const along = dx * directionX + dy * directionY;
      const across = -dx * directionY + dy * directionX;
      const clearance = walker.obstacles[i + 2] + 0.38;
      if (Math.abs(along) < clearance + 1.3 && Math.abs(across) < clearance) {
        leftShift = Math.max(leftShift, clearance - across);
        rightShift = Math.min(rightShift, -clearance - across);
      }
    }
    if (leftShift || rightShift) {
      if (!walker.detourSide) {
        walker.detourSide =
          leftShift < -rightShift
            ? isDetourFree(targetX, targetY, directionX, directionY, leftShift)
              ? 1
              : -1
            : isDetourFree(targetX, targetY, directionX, directionY, rightShift)
              ? -1
              : 1;
      }
      const sideShift = walker.detourSide > 0 ? leftShift : rightShift;
      avoidX = -directionY * sideShift;
      avoidY = directionX * sideShift;
    } else {
      walker.detourSide = 0;
    }
  }
  if (walker.isOnRoad || walker.isRoadAhead || walker.shiftX || walker.shiftY || avoidX || avoidY) {
    let goalShiftX = avoidX;
    let goalShiftY = avoidY;
    if (walker.isOnRoad || walker.isRoadAhead) {
      for (const car of movingCars) {
        const dx = targetX - car.x;
        const dy = targetY - car.y;
        if (car.speed > 1.5 || dx * dx + dy * dy > 90) {
          continue;
        }
        const carSin = Math.sin(car.yaw);
        const carCos = Math.cos(car.yaw);
        const alongCar = dx * carSin + dy * carCos;
        const acrossCar = dx * carCos - dy * carSin;
        const lengthClearance = car.halfLength + 0.7;
        const isParallel = Math.abs(directionX * carSin + directionY * carCos) > 0.7;
        const widthClearance = car.halfWidth + 0.7;
        if (Math.abs(acrossCar) < (isParallel ? widthClearance : 3.2) && Math.abs(alongCar) < lengthClearance + (isParallel ? 1 : 0)) {
          if (walker.detourCar !== car) {
            walker.detourCar = car;
            walker.carDetourSide = (isParallel ? acrossCar : alongCar) < 0 ? -1 : 1;
          }
          if (isParallel) {
            const pushDistance = walker.carDetourSide! * widthClearance - acrossCar;
            goalShiftX = carCos * pushDistance;
            goalShiftY = -carSin * pushDistance;
          } else {
            const pushDistance = walker.carDetourSide! * lengthClearance - alongCar;
            goalShiftX = carSin * pushDistance;
            goalShiftY = carCos * pushDistance;
          }
          break;
        }
      }
    }
    const shiftX = goalShiftX - (walker.shiftX || 0);
    const shiftY = goalShiftY - (walker.shiftY || 0);
    const shiftLength = vectorLength(shiftX, shiftY);
    const shiftPart = shiftLength > 0.001 ? Math.min(1, (dt * 2.4) / shiftLength) : 1;
    walker.shiftX = (walker.shiftX || 0) + shiftX * shiftPart;
    walker.shiftY = (walker.shiftY || 0) + shiftY * shiftPart;
    targetX += walker.shiftX;
    targetY += walker.shiftY;
  }
  if (walker.yaw === null) {
    walker.x = targetX;
    walker.y = targetY;
    walker.yaw = Math.atan2(directionX * walker.dir, directionY * walker.dir);
  }
  {
    const dx = targetX - walker.x;
    const dy = targetY - walker.y;
    const targetDistance = vectorLength(dx, dy);
    const step = Math.min(targetDistance, walkSpeed * 1.35 * dt);
    walker.speed = targetDistance > 0.02 ? step / dt : 0;
    if (walker.speed > 1.8) {
      walker.speed = 1.8;
    }
    let stepX = dx / (targetDistance || 1);
    let stepY = dy / (targetDistance || 1);
    if (step > 0.0001) {
      if (
        isNearPlayer &&
        isInsideBuilding(walker.x + stepX * (step + 0.22), walker.y + stepY * (step + 0.22)) &&
        !isInsideBuilding(walker.x, walker.y)
      ) {
        let hasFoundWay = 0;
        const preferredSide = walker.wallTurnSide || 1;
        for (const turnAngle of [
          0.7 * preferredSide,
          -0.7 * preferredSide,
          1.4 * preferredSide,
          -1.4 * preferredSide,
          2 * preferredSide,
          -2 * preferredSide,
        ]) {
          const turnCos = Math.cos(turnAngle);
          const turnSin = Math.sin(turnAngle);
          const turnedX = stepX * turnCos - stepY * turnSin;
          const turnedY = stepX * turnSin + stepY * turnCos;
          if (
            !isInsideBuilding(walker.x + turnedX * (step + 0.22), walker.y + turnedY * (step + 0.22)) &&
            !isWaterAt(walker.x + turnedX * (step + 0.22), walker.y + turnedY * (step + 0.22))
          ) {
            stepX = turnedX;
            stepY = turnedY;
            walker.wallTurnSide = turnAngle < 0 ? -1 : 1;
            hasFoundWay = 1;
            break;
          }
        }
        walker.blockedTime = (walker.blockedTime || 0) + dt;
        if (hasFoundWay) {
          walker.x += stepX * step;
          walker.y += stepY * step;
        } else {
          walker.speed = 0;
        }
        if (walker.blockedTime > 3) {
          walker.blockedTime = 0;
          walker.dir *= -1;
        }
      } else {
        walker.blockedTime = Math.max(0, (walker.blockedTime || 0) - dt * 0.5);
        walker.x += stepX * step;
        walker.y += stepY * step;
      }
    }
    const moveYaw = targetDistance > 0.5 ? Math.atan2(stepX, stepY) : Math.atan2(directionX * walker.dir, directionY * walker.dir);
    if (walkSpeed || (walker.act && walker.act.yaw !== undefined)) {
      const goalYaw = walkSpeed ? moveYaw : walker.act!.yaw;
      const yawGap = Math.atan2(Math.sin(goalYaw! - walker.yaw), Math.cos(goalYaw! - walker.yaw));
      walker.yaw += yawGap * Math.min(1, dt * 4);
    }
    if (
      walker.shoveX &&
      !isInsideBuilding(walker.x + walker.shoveStepX!, walker.y + walker.shoveStepY!) &&
      !isWaterAt(walker.x + walker.shoveStepX!, walker.y + walker.shoveStepY!)
    ) {
      walker.x += walker.shoveStepX!;
      walker.y += walker.shoveStepY!;
    }
  }
  pushWalkerOffCars(walker, walkSpeed, dt);
  makeWayForPlayer(walker, walkSpeed, dt, previousX, previousY);
  walker.z = walker.r.z
    ? lerp(walker.r.z[walker.segmentIndex], walker.r.z[walker.segmentIndex + 1], clamp(walker.segmentDistance / pieceLength, 0, 1))
    : 0;
  targetX = walker.x;
  targetY = walker.y;
  if (false) {
    const dx = walker.x - carState.x;
    const dy = walker.y - carState.y;
    if (dx * dx + dy * dy < 200) {
      const carSin = Math.sin(carState.a);
      const carCos = Math.cos(carState.a);
      const along = dx * carSin + dy * carCos;
      const across = dx * carCos - dy * carSin;
      const side = across >= 0 ? 1 : -1;
      const sideDistance = Math.abs(across);
      const ahead = Math.sign(carState.speed || 1) * along;
      if (Math.abs(carState.speed) > 1 && ahead > 0 && ahead < 4 + Math.abs(carState.speed) * 0.7 && sideDistance < 1.9) {
        walker.carDodgeOffset = clamp((walker.carDodgeOffset || 0) + side * dt * (Math.abs(carState.speed) > 5 ? 1.2 : 9), -3, 3);
      }
      const dodgedAcross = across + (walker.carDodgeOffset || 0);
      let clearAcross = dodgedAcross;
      if (Math.abs(carState.speed) < 4 && Math.abs(along) < 2.5 && Math.abs(dodgedAcross) < 1.25) {
        clearAcross = side * 1.25;
      }
      walker.x += (clearAcross - across) * carCos;
      walker.y -= (clearAcross - across) * carSin;
    }
    walker.carDodgeOffset = (walker.carDodgeOffset || 0) * Math.exp(-dt * 1.2);
  }
  if ((walker.checkTimer = (walker.checkTimer ?? -1) - dt) < 0) {
    walker.checkTimer = 0.4 + Math.random() * 0.4;
    const playerDistance = vectorLength(targetX - player.x, targetY - player.y);
    const isUnseen = playerDistance > 150 || (playerDistance > 12 && isOutOfView(targetX, targetY, playerDistance)) || !walker.yaw0;
    if (
      (walker.r.isBridge && isOnAnotherRoad(walker.r, targetX, targetY, walker.z, directionX, directionY)) ||
      (!walker.yaw0 && (isOnTramRails(targetX, targetY) || isInsideBuilding(targetX, targetY)))
    ) {
      if (walker.flippedRoad === walker.r || walker.yaw0) {
        if (isUnseen) {
          walker.isRemoved = 1;
          walkers.splice(index, 1);
          return;
        }
      } else {
        walker.flippedRoad = walker.r;
        walker.side *= -1;
        walker.yaw = null as unknown as number;
        walker.checkTimer = 0;
        return;
      }
    }
    if (!sidewalkOffset(walker.r, walker.segmentIndex, walker.segmentDistance, walker.side)) {
      if (sidewalkOffset(walker.r, walker.segmentIndex, walker.segmentDistance, -walker.side)) {
        walker.side *= -1;
      } else if (isUnseen) {
        walker.isRemoved = 1;
        walkers.splice(index, 1);
        return;
      }
    }
    const yawSin = Math.sin(walker.yaw || 0);
    const yawCos = Math.cos(walker.yaw || 0);
    const roadDirection = roadDirectionAt(targetX, targetY);
    const isOnRails = isOnTramRails(targetX, targetY);
    walker.isOnRoad = roadDirection || isOnRails ? 1 : 0;
    if (roadDirection || isOnRails) {
      const isCrossingRoad = !roadDirection || Math.abs(roadDirection[0] * yawCos - roadDirection[1] * yawSin) > 0.6;
      walker.onRoadChecks = (walker.onRoadChecks || 0) + 1;
      if (!walker.yaw0 || (walker.onRoadChecks > (isCrossingRoad ? 60 : 8) && isUnseen)) {
        walker.isRemoved = 1;
        walkers.splice(index, 1);
        return;
      }
    } else {
      walker.onRoadChecks = 0;
      walker.yaw0 = 1;
    }
  }
  if (!walker.isOnRoad && (walker.roadCheckTimer = (walker.roadCheckTimer ?? Math.random() * 0.3) - dt) < 0) {
    walker.roadCheckTimer = 0.3;
    const unusedDelta = targetX - walker.x;
    const yawSin = Math.sin(walker.yaw);
    const yawCos = Math.cos(walker.yaw);
    let shouldWait = 0;
    walker.isRoadAhead = 0;
    if (roadDirectionAt(walker.x + yawSin * 1.3, walker.y + yawCos * 1.3) && (walker.isRoadAhead = 1)) {
      for (const car of movingCars) {
        if (car.speed < 0.8) {
          continue;
        }
        const carSin = Math.sin(car.yaw);
        const carCos = Math.cos(car.yaw);
        const dx = walker.x + yawSin * 4 - car.x;
        const dy = walker.y + yawCos * 4 - car.y;
        const along = dx * carSin + dy * carCos;
        const across = Math.abs(dx * carCos - dy * carSin);
        if (along > -3 && along < 7 + car.speed * (car.convoyPlace !== undefined ? 6 : 2.2) && across < 5.5) {
          shouldWait = 1;
          break;
        }
      }
    }
    if (walker.isRoadAhead && !shouldWait) {
      const crossing = signalToCross(walker.x + yawSin * 4, walker.y + yawCos * 4, yawSin, yawCos);
      if (crossing && (sharedUniforms.uTime.value / TRAFFIC_LIGHT_PERIOD + crossing[6]) % 1 > 0.3) {
        shouldWait = 1;
      }
    }
    walker.waitTime = shouldWait ? (walker.waitTime || 0) + 0.3 : 0;
    if (walker.waitTime > 25) {
      walker.waitTime = -4;
    }
  }
  if (vectorLength(walker.x - player.x, walker.y - player.y) > (walker.r.roadClass == 4 ? 160 : 230) || isRoadShut(walker.r)) {
    walker.isRemoved = 1;
    walkers.splice(index, 1);
  }
}

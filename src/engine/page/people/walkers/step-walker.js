import { keepOffWalls, sidewalkOffset, sidewalkPoint, yardRoadsAt } from '../sidewalks.js';
import { isOnTramRails, isRoadShut, movingCars, roadDirectionAt, signalToCross, streetTrafficState } from '../../traffic/street-traffic.js';
import { nodeKey } from '../../traffic/cars.js';
import { vectorLength } from '../../../shared/math/vector-length.js';
import { isInsideBuilding } from '../../player/collision.js';
import { isOnAnotherRoad, isWaterAt } from '../../city/ground-height.js';
import { placementState, player } from '../../player/placement.js';
import { farWalkerPhase } from './step-walkers.js';
import { isOutOfView, walkersState } from './kit.js';
import { hudState } from '../../ui/hud.js';
import { sitterObstacles } from '../sitters.js';
import { carState } from '../../player/vehicle-modes.js';
import { sharedUniforms } from '../../render/shared-uniforms.js';
import { TRAFFIC_LIGHT_PERIOD } from '../../traffic/signals.js';
import { clamp, lerp } from '../../../shared/math/scalar.js';

/** переводит пешехода на другую дорогу в узле */
const turnToNextRoad = (walker) => {
  const points = walker.r.p;
  const endOffset = walker.dir > 0 ? points.length - 2 : 0;
  const options =
    walker.r.c == 4
      ? yardRoadsAt(points[endOffset], points[endOffset + 1], walker.r)
      : (streetTrafficState.roadsByNode.get(nodeKey(points[endOffset], points[endOffset + 1])) || []).filter(
          ([road]) => road !== walker.r && road.c > 0 && road.c <= 3,
        );
  if (!options.length) {
    return 0;
  }
  const [road, pointIndex] = options[(Math.random() * options.length) | 0];
  const lastPoint = road.p.length / 2 - 1;
  const direction = pointIndex == 0 ? 1 : pointIndex == lastPoint ? -1 : Math.random() < 0.5 ? 1 : -1;
  const segmentIndex = direction > 0 ? pointIndex : pointIndex - 1;
  const segmentLength = vectorLength(
    road.p[segmentIndex * 2 + 2] - road.p[segmentIndex * 2],
    road.p[segmentIndex * 2 + 3] - road.p[segmentIndex * 2 + 1],
  );
  const distance = direction > 0 ? 0 : segmentLength;
  const leftPoint = sidewalkPoint(walker, road, segmentIndex, distance, 1);
  const rightPoint = sidewalkPoint(walker, road, segmentIndex, distance, -1);
  const nearestSide =
    vectorLength(leftPoint[0] - walker.x, leftPoint[1] - walker.y) < vectorLength(rightPoint[0] - walker.x, rightPoint[1] - walker.y)
      ? 1
      : -1;
  walker.r = road;
  walker.i = segmentIndex;
  walker.dir = direction;
  walker.s = distance;
  walker.sd = Math.random() < 0.8 ? nearestSide : -nearestSide;
  if (!sidewalkOffset(road, segmentIndex, distance, walker.sd)) {
    walker.sd *= -1;
  }
  return 1;
};

const walkerPoint = [0, 0, 0, 0, 0];

let companionObstacles = null;

const canCompanionStand = (x, y) => {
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
function pushWalkerOffCar(walker, car, dx, dy, isWalking, dt) {
  const carSin = Math.sin(car.yaw);
  const carCos = Math.cos(car.yaw);
  const along = dx * carSin + dy * carCos;
  const across = dx * carCos - dy * carSin;
  const halfLength = car.hl + 0.3;
  const halfWidth = car.wd + 0.3;
  const sideOverlap = halfWidth - Math.abs(across);
  if (sideOverlap <= 0 || along < -halfLength || along > halfLength + (car.v > 0.3 ? car.v * 1.1 + 0.4 : 0)) {
    return;
  }
  const endOverlap = halfLength - Math.abs(along);
  const isSidePush = car.v > 0.3 || sideOverlap <= endOverlap;
  let push = Math.min(isSidePush ? sideOverlap : endOverlap, dt * 3.5);
  let moveX = 0;
  let moveY = 0;
  const slide = car.v < 0.5 && isWalking ? dt * 1.5 : 0;
  walker.se ??= 1;
  if (slide && (walker.sb !== car || walker.sq !== isSidePush)) {
    walker.sb = car;
    walker.sq = isSidePush;
    const yaw = walker.yaw;
    const facing = isSidePush ? Math.cos(yaw - car.yaw) : Math.sin(yaw - car.yaw);
    walker.se = (Math.abs(facing) > 0.3 ? facing : isSidePush ? along : across) < 0 ? -1 : 1;
  }
  if (isSidePush) {
    push *= across < 0 ? -1 : 1;
    moveX = carCos * push + carSin * walker.se * slide;
    moveY = -carSin * push + carCos * walker.se * slide;
  } else {
    push *= along < 0 ? -1 : 1;
    moveX = carSin * push + carCos * walker.se * slide;
    moveY = carCos * push - carSin * walker.se * slide;
  }
  if (!isInsideBuilding(walker.x + moveX, walker.y + moveY) && (!isWaterAt(walker.x + moveX, walker.y + moveY) || walker.r.br)) {
    walker.x += moveX;
    walker.y += moveY;
  }
}

const isDetourFree = (x, y, directionX, directionY, offset) => {
  const farOffset = offset + Math.sign(offset) * 0.3;
  return (
    !isInsideBuilding(x - directionY * offset, y + directionX * offset) &&
    !isInsideBuilding(x - directionY * farOffset, y + directionX * farOffset)
  );
};

function pushWalkerOffCars(walker, isWalking, dt) {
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
export const makeWayForPlayer = (walker, isWalking, dt, previousX, previousY) => {
  if (placementState.playerMode != 'walk') {
    return;
  }
  const dx = walker.x - player.x;
  const dy = walker.y - player.y;
  if (dx * dx + dy * dy > 7.3 || Math.abs((walker.z || 0) - (player.g || 0)) > 2) {
    return;
  }
  const isFree = (x, y) => !isInsideBuilding(x, y) && (!isWaterAt(x, y) || (walker.r && walker.r.br));
  const yawSin = Math.sin(walker.yaw);
  const yawCos = Math.cos(walker.yaw);
  const ahead = -dx * yawSin - dy * yawCos;
  const sideways = dx * yawCos - dy * yawSin;
  let isStuck = 0;
  if (isWalking && ahead > -0.45 && Math.abs(sideways) < 1) {
    if (!walker.vs || Math.abs(sideways) > 0.3) {
      walker.vs = sideways < 0 ? -1 : 1;
    }
    isStuck = 1;
    for (let attempt = 0; attempt < 2 && isStuck; attempt++) {
      const sideStep = walker.vs * Math.min(1 - walker.vs * sideways, dt * 2.6);
      const newX = walker.x + yawCos * sideStep;
      const newY = walker.y - yawSin * sideStep;
      if (isFree(newX + yawCos * walker.vs * 0.25, newY - yawSin * walker.vs * 0.25)) {
        walker.x = newX;
        walker.y = newY;
        isStuck = 0;
      } else {
        walker.vs *= -1;
      }
    }
    if (isStuck && ahead > 0 && ahead < 1.1 && previousX !== undefined) {
      walker.x = previousX;
      walker.y = previousY;
      walker.v = 0;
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
export function stepWalker(walkers, index, frameDt) {
  let dt = frameDt;
  const walker = walkers[index];
  const leader = walker.ld || walker;
  if (leader.x !== undefined && (leader.x - player.x) ** 2 + (leader.y - player.y) ** 2 > 3600) {
    const turnGroup = ((leader.c * 999) % 3) | 0;
    walker.dd = (walker.dd || 0) + frameDt;
    if (turnGroup !== farWalkerPhase) {
      return;
    }
    dt = Math.min(walker.dd, 0.2);
  } else {
    dt = frameDt + (walker.dd || 0);
  }
  walker.dd = 0;
  if (walker.ld) {
    if (walker.ld.dead_) {
      walkers.splice(index, 1);
      return;
    }
    companionObstacles = walker.ld.ob;
    walkersState.crowd.follow(walker, dt, canCompanionStand);
    walkersState.crowd.live(walker, dt);
    makeWayForPlayer(walker, 0, dt);
    return;
  }
  walkersState.crowd.live(walker, dt);
  const walkSpeed = walker.act || walker.jolt > 0 || (walker.wt > 0 && !walker.or) ? 0 : walker.v0;
  const isNearPlayer =
    frameDt <= dt &&
    walker.x !== undefined &&
    !walker.r.br &&
    !walker.r.in &&
    (walker.x - player.x) ** 2 + (walker.y - player.y) ** 2 < 14400;
  if (walkSpeed && isNearPlayer && (walker.wq = (walker.wq || 0) - dt) < 0) {
    walker.wq = 0.3;
    keepOffWalls(walker);
  }
  sidewalkPoint(walker, walker.r, walker.i, walker.s, walker.sd, walkerPoint);
  let targetX = walkerPoint[0];
  let targetY = walkerPoint[1];
  let pieceLength = walkerPoint[2];
  let directionX = walkerPoint[3];
  let directionY = walkerPoint[4];
  const previousX = walker.x;
  const previousY = walker.y;
  if (
    (walker.yaw === null ? 0 : vectorLength(targetX + (walker.sx || 0) - walker.x, targetY + (walker.sy || 0) - walker.y)) < 1.1 &&
    ((walker.s += walkSpeed * dt * walker.dir), walker.s > pieceLength || walker.s < 0)
  ) {
    const nextPiece = walker.i + walker.dir;
    const points = walker.r.p;
    if (nextPiece >= 0 && nextPiece < points.length / 2 - 1) {
      const overshoot = walker.s < 0 ? -walker.s : walker.s - pieceLength;
      const nextLength = vectorLength(
        points[nextPiece * 2 + 2] - points[nextPiece * 2],
        points[nextPiece * 2 + 3] - points[nextPiece * 2 + 1],
      );
      walker.i = nextPiece;
      walker.s = walker.dir > 0 ? overshoot : nextLength - overshoot;
    } else if (!turnToNextRoad(walker)) {
      walker.dir *= -1;
      walker.s = clamp(walker.s, 0, pieceLength);
    }
    sidewalkPoint(walker, walker.r, walker.i, walker.s, walker.sd, walkerPoint);
    targetX = walkerPoint[0];
    targetY = walkerPoint[1];
    pieceLength = walkerPoint[2];
    directionX = walkerPoint[3];
    directionY = walkerPoint[4];
  }
  let avoidX = 0;
  let avoidY = 0;
  if (
    (walker.ot = (walker.ot || 0) - dt) < 0 &&
    ((walker.ot = 0.5 + Math.random() * 0.4),
    (walker.ob = null),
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
        (walker.ob ||= []).push(obstacleX, obstacleY, sitterObstacles[i + 2]);
      }
    }
  }
  if (walker.ob && walkSpeed) {
    let leftShift = 0;
    let rightShift = 0;
    for (let i = 0; i < walker.ob.length; i += 3) {
      const dx = targetX - walker.ob[i];
      const dy = targetY - walker.ob[i + 1];
      const along = dx * directionX + dy * directionY;
      const across = -dx * directionY + dy * directionX;
      const clearance = walker.ob[i + 2] + 0.38;
      if (Math.abs(along) < clearance + 1.3 && Math.abs(across) < clearance) {
        leftShift = Math.max(leftShift, clearance - across);
        rightShift = Math.min(rightShift, -clearance - across);
      }
    }
    if (leftShift || rightShift) {
      if (!walker.og) {
        walker.og =
          leftShift < -rightShift
            ? isDetourFree(targetX, targetY, directionX, directionY, leftShift)
              ? 1
              : -1
            : isDetourFree(targetX, targetY, directionX, directionY, rightShift)
              ? -1
              : 1;
      }
      const sideShift = walker.og > 0 ? leftShift : rightShift;
      avoidX = -directionY * sideShift;
      avoidY = directionX * sideShift;
    } else {
      walker.og = 0;
    }
  }
  if (walker.or || walker.er || walker.sx || walker.sy || avoidX || avoidY) {
    let goalShiftX = avoidX;
    let goalShiftY = avoidY;
    if (walker.or || walker.er) {
      for (const car of movingCars) {
        const dx = targetX - car.x;
        const dy = targetY - car.y;
        if (car.v > 1.5 || dx * dx + dy * dy > 90) {
          continue;
        }
        const carSin = Math.sin(car.yaw);
        const carCos = Math.cos(car.yaw);
        const alongCar = dx * carSin + dy * carCos;
        const acrossCar = dx * carCos - dy * carSin;
        const lengthClearance = car.hl + 0.7;
        const isParallel = Math.abs(directionX * carSin + directionY * carCos) > 0.7;
        const widthClearance = car.wd + 0.7;
        if (Math.abs(acrossCar) < (isParallel ? widthClearance : 3.2) && Math.abs(alongCar) < lengthClearance + (isParallel ? 1 : 0)) {
          if (walker.sc !== car) {
            walker.sc = car;
            walker.sg = (isParallel ? acrossCar : alongCar) < 0 ? -1 : 1;
          }
          if (isParallel) {
            const pushDistance = walker.sg * widthClearance - acrossCar;
            goalShiftX = carCos * pushDistance;
            goalShiftY = -carSin * pushDistance;
          } else {
            const pushDistance = walker.sg * lengthClearance - alongCar;
            goalShiftX = carSin * pushDistance;
            goalShiftY = carCos * pushDistance;
          }
          break;
        }
      }
    }
    const shiftX = goalShiftX - (walker.sx || 0);
    const shiftY = goalShiftY - (walker.sy || 0);
    const shiftLength = vectorLength(shiftX, shiftY);
    const shiftPart = shiftLength > 0.001 ? Math.min(1, (dt * 2.4) / shiftLength) : 1;
    walker.sx = (walker.sx || 0) + shiftX * shiftPart;
    walker.sy = (walker.sy || 0) + shiftY * shiftPart;
    targetX += walker.sx;
    targetY += walker.sy;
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
    walker.v = targetDistance > 0.02 ? step / dt : 0;
    if (walker.v > 1.8) {
      walker.v = 1.8;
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
        const preferredSide = walker.ws || 1;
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
            walker.ws = turnAngle < 0 ? -1 : 1;
            hasFoundWay = 1;
            break;
          }
        }
        walker.wk = (walker.wk || 0) + dt;
        if (hasFoundWay) {
          walker.x += stepX * step;
          walker.y += stepY * step;
        } else {
          walker.v = 0;
        }
        if (walker.wk > 3) {
          walker.wk = 0;
          walker.dir *= -1;
        }
      } else {
        walker.wk = Math.max(0, (walker.wk || 0) - dt * 0.5);
        walker.x += stepX * step;
        walker.y += stepY * step;
      }
    }
    const moveYaw = targetDistance > 0.5 ? Math.atan2(stepX, stepY) : Math.atan2(directionX * walker.dir, directionY * walker.dir);
    if (walkSpeed || (walker.act && walker.act.yaw !== undefined)) {
      const goalYaw = walkSpeed ? moveYaw : walker.act.yaw;
      const yawGap = Math.atan2(Math.sin(goalYaw - walker.yaw), Math.cos(goalYaw - walker.yaw));
      walker.yaw += yawGap * Math.min(1, dt * 4);
    }
    if (
      walker.jx &&
      !isInsideBuilding(walker.x + walker.kx, walker.y + walker.ky) &&
      !isWaterAt(walker.x + walker.kx, walker.y + walker.ky)
    ) {
      walker.x += walker.kx;
      walker.y += walker.ky;
    }
  }
  pushWalkerOffCars(walker, walkSpeed, dt);
  makeWayForPlayer(walker, walkSpeed, dt, previousX, previousY);
  walker.z = walker.r.z ? lerp(walker.r.z[walker.i], walker.r.z[walker.i + 1], clamp(walker.s / pieceLength, 0, 1)) : 0;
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
      const ahead = Math.sign(carState.v || 1) * along;
      if (Math.abs(carState.v) > 1 && ahead > 0 && ahead < 4 + Math.abs(carState.v) * 0.7 && sideDistance < 1.9) {
        walker.dg = clamp((walker.dg || 0) + side * dt * (Math.abs(carState.v) > 5 ? 1.2 : 9), -3, 3);
      }
      const dodgedAcross = across + (walker.dg || 0);
      let clearAcross = dodgedAcross;
      if (Math.abs(carState.v) < 4 && Math.abs(along) < 2.5 && Math.abs(dodgedAcross) < 1.25) {
        clearAcross = side * 1.25;
      }
      walker.x += (clearAcross - across) * carCos;
      walker.y -= (clearAcross - across) * carSin;
    }
    walker.dg = (walker.dg || 0) * Math.exp(-dt * 1.2);
  }
  if ((walker.ck = (walker.ck ?? -1) - dt) < 0) {
    walker.ck = 0.4 + Math.random() * 0.4;
    const playerDistance = vectorLength(targetX - player.x, targetY - player.y);
    const isUnseen = playerDistance > 150 || (playerDistance > 12 && isOutOfView(targetX, targetY, playerDistance)) || !walker.yaw0;
    if (
      (walker.r.br && isOnAnotherRoad(walker.r, targetX, targetY, walker.z, directionX, directionY)) ||
      (!walker.yaw0 && (isOnTramRails(targetX, targetY) || isInsideBuilding(targetX, targetY)))
    ) {
      if (walker.sd0 === walker.r || walker.yaw0) {
        if (isUnseen) {
          walker.dead_ = 1;
          walkers.splice(index, 1);
          return;
        }
      } else {
        walker.sd0 = walker.r;
        walker.sd *= -1;
        walker.yaw = null;
        walker.ck = 0;
        return;
      }
    }
    if (!sidewalkOffset(walker.r, walker.i, walker.s, walker.sd)) {
      if (sidewalkOffset(walker.r, walker.i, walker.s, -walker.sd)) {
        walker.sd *= -1;
      } else if (isUnseen) {
        walker.dead_ = 1;
        walkers.splice(index, 1);
        return;
      }
    }
    const yawSin = Math.sin(walker.yaw || 0);
    const yawCos = Math.cos(walker.yaw || 0);
    const roadDirection = roadDirectionAt(targetX, targetY);
    const isOnRails = isOnTramRails(targetX, targetY);
    walker.or = roadDirection || isOnRails ? 1 : 0;
    if (roadDirection || isOnRails) {
      const isCrossingRoad = !roadDirection || Math.abs(roadDirection[0] * yawCos - roadDirection[1] * yawSin) > 0.6;
      walker.bad = (walker.bad || 0) + 1;
      if (!walker.yaw0 || (walker.bad > (isCrossingRoad ? 60 : 8) && isUnseen)) {
        walker.dead_ = 1;
        walkers.splice(index, 1);
        return;
      }
    } else {
      walker.bad = 0;
      walker.yaw0 = 1;
    }
  }
  if (!walker.or && (walker.lk = (walker.lk ?? Math.random() * 0.3) - dt) < 0) {
    walker.lk = 0.3;
    const unusedDelta = targetX - walker.x;
    const yawSin = Math.sin(walker.yaw);
    const yawCos = Math.cos(walker.yaw);
    let shouldWait = 0;
    walker.er = 0;
    if (roadDirectionAt(walker.x + yawSin * 1.3, walker.y + yawCos * 1.3) && (walker.er = 1)) {
      for (const car of movingCars) {
        if (car.v < 0.8) {
          continue;
        }
        const carSin = Math.sin(car.yaw);
        const carCos = Math.cos(car.yaw);
        const dx = walker.x + yawSin * 4 - car.x;
        const dy = walker.y + yawCos * 4 - car.y;
        const along = dx * carSin + dy * carCos;
        const across = Math.abs(dx * carCos - dy * carSin);
        if (along > -3 && along < 7 + car.v * (car.cv !== undefined ? 6 : 2.2) && across < 5.5) {
          shouldWait = 1;
          break;
        }
      }
    }
    if (walker.er && !shouldWait) {
      const crossing = signalToCross(walker.x + yawSin * 4, walker.y + yawCos * 4, yawSin, yawCos);
      if (crossing && (sharedUniforms.uTime.value / TRAFFIC_LIGHT_PERIOD + crossing[6]) % 1 > 0.3) {
        shouldWait = 1;
      }
    }
    walker.wt = shouldWait ? (walker.wt || 0) + 0.3 : 0;
    if (walker.wt > 25) {
      walker.wt = -4;
    }
  }
  if (vectorLength(walker.x - player.x, walker.y - player.y) > (walker.r.c == 4 ? 160 : 230) || isRoadShut(walker.r)) {
    walker.dead_ = 1;
    walkers.splice(index, 1);
  }
}

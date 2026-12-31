import { race } from '../../../race/mode.ts';
import { vectorLength } from '../../shared/math/vector-length.ts';
import { shipSpecs } from '../traffic/ships.ts';
import { tileStreamingState } from '../tiles/tile-streaming.ts';
import { movingCars, streetTrafficState } from '../traffic/street-traffic.ts';
import { flyVelocity, placementState, player } from './placement.ts';
import { isWaterAt, roadDeckHeightAt } from '../city/ground-height.ts';
import { canBoatBeAt, floodState } from '../water/flood.ts';
import { updateHud } from '../ui/hud.ts';
import { riverFestivalState } from '../places/river-festival.ts';
import { clamp } from '../../shared/math/scalar.ts';
import type { EngineMesh } from '../render/draw-batching.ts';
import type { Flag } from '../../shared/math/scalar.ts';

export const boatModeState = {
  boatMesh: undefined! as EngineMesh,
  boatSpeed: 0,
};

/** суда, затопленные автобусы и трамваи рядом с катером */
export function boatObstacles() {
  const obstacles: number[][] = [];
  const isNear = (x: number, y: number) => Math.abs(x - player.x) < 60 && Math.abs(y - player.y) < 60;
  if (
    riverFestivalState.shipState &&
    riverFestivalState.shipState.heading !== undefined &&
    isNear(riverFestivalState.shipState.x, riverFestivalState.shipState.y)
  ) {
    obstacles.push([riverFestivalState.shipState.x, riverFestivalState.shipState.y, riverFestivalState.shipState.heading, 17, 4]);
  }
  for (const ship of streetTrafficState.ships ? [...streetTrafficState.ships, ...streetTrafficState.ships.moor] : []) {
    if (isNear(ship.x, ship.y)) {
      obstacles.push([ship.x, ship.y, ship.heading, shipSpecs[ship.kind]!.hullLength / 2, shipSpecs[ship.kind]!.w]);
    }
  }
  if (floodState.waterLevel > 0.9) {
    for (const car of movingCars) {
      if (car.bus && isNear(car.x, car.y)) {
        obstacles.push([car.x, car.y, car.yaw, 5.9, 1.3]);
      }
    }
    for (const tram of streetTrafficState.trams) {
      for (const section of tram.sections || []) {
        if (isNear(section[0], section[1])) {
          obstacles.push([section[0], section[1], section[2], 6.6, 1.3]);
        }
      }
    }
  }
  return obstacles;
}

/** отталкивает катер от судов */
export function pushBoatOffShips(dt: number) {
  const boatSin = Math.sin(player.boatYaw!);
  const boatCos = Math.cos(player.boatYaw!);
  let hasCollided = 0;
  for (const [x, y, heading, halfLength, halfWidth] of boatObstacles()) {
    const shipSin = Math.sin(heading);
    const shipCos = Math.cos(heading);
    for (const [hullOffset, hullRadius] of [
      [2.5, 1.15],
      [0, 1.45],
      [-2.1, 1.4],
    ]) {
      const dx = player.x + boatSin * hullOffset - x;
      const dy = player.y + boatCos * hullOffset - y;
      const along = dx * shipSin + dy * shipCos;
      const across = dx * shipCos - dy * shipSin;
      const nearestAlong = clamp(along, -halfLength, halfLength);
      const nearestAcross = clamp(
        across,
        -halfWidth * (1 - Math.pow(Math.abs(nearestAlong) / halfLength, 4) * 0.7),
        halfWidth * (1 - Math.pow(Math.abs(nearestAlong) / halfLength, 4) * 0.7),
      );
      const gapAlong = along - nearestAlong;
      const gapAcross = across - nearestAcross;
      const distance = vectorLength(gapAlong, gapAcross);
      if (distance >= hullRadius) {
        continue;
      }
      let pushAlong;
      let pushAcross;
      if (distance > 0.0001) {
        pushAlong = (gapAlong / distance) * (hullRadius - distance);
        pushAcross = (gapAcross / distance) * (hullRadius - distance);
      } else {
        pushAlong = 0;
        pushAcross = (across < 0 ? -1 : 1) * (halfWidth + hullRadius - Math.abs(across));
      }
      const pushLimit = Math.min(1, 0.6 / (vectorLength(pushAlong, pushAcross) || 1));
      const newX = player.x + (pushAlong * shipSin + pushAcross * shipCos) * pushLimit;
      const newY = player.y + (pushAlong * shipCos - pushAcross * shipSin) * pushLimit;
      hasCollided = 1;
      if (canBoatBeAt(newX, newY)) {
        player.x = newX;
        player.y = newY;
      }
    }
  }
  if (hasCollided) {
    boatModeState.boatSpeed *= Math.exp(-dt * 5);
  }
  return hasCollided;
}

export function freeWaterAhead(x: number, y: number, heading: number, maxDistance: number) {
  const directionX = Math.sin(heading);
  const directionY = Math.cos(heading);
  let distance = 0;
  for (; distance < maxDistance && canBoatBeAt(x + directionX * (distance + 6), y + directionY * (distance + 6)); distance += 6) {}
  return distance;
}

/** ищет место и курс для катера у точки */
export function findBoatSpot(x = player.x, y = player.y, preferredYaw = player.yaw) {
  const isRingClear = (x: number, y: number, radius: number) =>
    [0, 1, 2, 3, 4, 5, 6, 7].every((i) => canBoatBeAt(x + Math.cos(i * 0.785) * radius, y + Math.sin(i * 0.785) * radius));
  const isFlooded = floodState.waterLevel > 0.9;
  let farSpot: number[] | null = null;
  for (const [clearRadius, minRun] of isFlooded
    ? [
        [4.5, 30],
        [3.8, 0],
      ]
    : [
        [10, 90],
        [6, 60],
      ]) {
    let bestSpot: number[] | null = null;
    let bestScore = 1000000000;
    for (let radius = 0; radius < (farSpot ? 110 : 1000) && radius - 170 < bestScore; radius += 6) {
      const angleCount = radius ? Math.ceil((radius * 6.3) / 14) + 5 : 1;
      for (let angleIndex = 0; angleIndex < angleCount; angleIndex++) {
        const angle = (angleIndex / angleCount) * 6.2832;
        const candidateX = x + Math.cos(angle) * radius;
        const candidateY = y + Math.sin(angle) * radius;
        if (
          !canBoatBeAt(candidateX, candidateY) ||
          !isRingClear(candidateX, candidateY, clearRadius) ||
          !isRingClear(candidateX, candidateY, clearRadius / 2) ||
          (!isFlooded && roadDeckHeightAt(candidateX, candidateY, 30) > -5) ||
          (!isFlooded && boatObstacles().some((obstacle) => vectorLength(obstacle[0] - candidateX, obstacle[1] - candidateY) < 26))
        ) {
          continue;
        }
        const score = radius - (!isFlooded && isRingClear(candidateX, candidateY, 45) ? 170 : 0);
        if (score >= bestScore) {
          continue;
        }
        let bestHeading = 0;
        let bestRunScore = -1;
        let bestRun = 0;
        for (let headingIndex = 0; headingIndex < 24; headingIndex++) {
          const heading = preferredYaw + headingIndex * 0.2618;
          const run = freeWaterAhead(candidateX, candidateY, heading, 240);
          const runScore = run - Math.min(headingIndex, 24 - headingIndex) * 5;
          if (runScore > bestRunScore) {
            bestRunScore = runScore;
            bestHeading = heading;
            bestRun = run;
          }
        }
        if (!(bestRun < minRun)) {
          bestSpot = [candidateX, candidateY, bestHeading];
          bestScore = score;
        }
      }
    }
    if (bestSpot && !isFlooded && clearRadius > 6 && vectorLength(bestSpot[0] - x, bestSpot[1] - y) > 170) {
      farSpot = bestSpot;
      continue;
    }
    if (bestSpot) {
      return bestSpot;
    }
  }
  return farSpot;
}

export function enterBoat(spot: number[]) {
  if (race.enabled) return;
  player.escapeCourse = null;
  player.stuckCheckX = null;
  player.x = spot[0];
  player.y = spot[1];
  player.yaw = player.boatYaw = spot[2];
  player.pitch = 0.02;
  boatModeState.boatSpeed = 0;
  flyVelocity.set(0, 0, 0);
  placementState.playerMode = 'boat';
  updateHud();
}

/** название реки или канала под катером */
export function waterPlaceName() {
  let nearestDistance = 1000000000;
  let nearestNameIndex = 0;
  let isOpenWater: Flag = 1;
  for (let i = 0; isOpenWater && i < 8; i++) {
    isOpenWater = isWaterAt(player.x + Math.cos(i * 0.785) * 46, player.y + Math.sin(i * 0.785) * 46);
  }
  if (isOpenWater && player.x < -5300) {
    return 'Финский залив';
  }
  for (const { nameIndex, points } of tileStreamingState.city.waterLines) {
    if (!isOpenWater || /Нев/.test(tileStreamingState.city.names[nameIndex - 1])) {
      for (let i = 0; i < points.length - 2; i += 2) {
        const dx = points[i + 2] - points[i];
        const dy = points[i + 3] - points[i + 1];
        const t = clamp(((player.x - points[i]) * dx + (player.y - points[i + 1]) * dy) / (dx * dx + dy * dy + 1e-9), 0, 1);
        const distance = vectorLength(points[i] + dx * t - player.x, points[i + 1] + dy * t - player.y);
        if (distance < nearestDistance) {
          nearestDistance = distance;
          nearestNameIndex = nameIndex;
        }
      }
    }
  }
  return nearestDistance > (/Нев/.test(tileStreamingState.city.names[nearestNameIndex - 1]) ? 420 : 130)
    ? player.x < -3500
      ? 'Финский залив'
      : 'На катере'
    : tileStreamingState.city.names[nearestNameIndex - 1];
}

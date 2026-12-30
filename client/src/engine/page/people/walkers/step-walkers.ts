import { MAX_WALKERS, createSpawnSampler, crowdFactor, walkerWeight } from '../../traffic/density.ts';
import { placementState, player } from '../../player/placement.ts';
import { vectorLength } from '../../../shared/math/vector-length.ts';
import { isInsideBuilding } from '../../player/collision.ts';
import { isOutOfView, walkers, walkersState } from './kit.ts';
import { tileStreamingState } from '../../tiles/tile-streaming.ts';
import { collectYardRoads, sidewalkOffset, sidewalkPoint } from '../sidewalks.ts';
import { hudState } from '../../ui/hud.ts';
import { movingCars } from '../../traffic/street-traffic.ts';
import { isWaterAt } from '../../city/ground-height.ts';
import { gs } from '../../ui/graphics-settings.ts';
import { currentSky } from '../../weather/day-state.ts';
import { quality } from '../../boot/quality.ts';
import { qualityLevelState } from '../../boot/quality-level.ts';
import { leanMode } from '../../tiles/visibility.ts';
import { stepWalker } from './step-walker.ts';
import type { Road } from '../../../shared/city/decode/roads-and-water.ts';
import type { Walker } from './kit.ts';
import type { Flag } from '../../../shared/math/scalar.ts';

const maxWalkers = MAX_WALKERS;

let walkerSpawnSampler: ReturnType<typeof createSpawnSampler> | null = null;

let walkerSpawnTable: ReturnType<ReturnType<typeof createSpawnSampler>>;

const isInSight = (x: number, y: number) => {
  const dx = x - player.x;
  const dy = y - player.y;
  const stepCount = Math.ceil(vectorLength(dx, dy) / 3);
  for (let i = 1; i < stepCount; i++) {
    if (isInsideBuilding(player.x + (dx * i) / stepCount, player.y + (dy * i) / stepCount)) {
      return false;
    }
  }
  return true;
};

export let farWalkerPhase = 0;

/** добавляет и убирает пешеходов вокруг игрока, затем двигает всех */
export function stepWalkers(dt: number, roads: Road[]) {
  walkersState.crowd.prepare(dt, placementState.playerMode == 'walk');
  const allWalkers = walkers;
  walkerSpawnTable = (walkerSpawnSampler ||= createSpawnSampler(190, (road: Road) => walkerWeight(tileStreamingState.city, road)))(
    dt,
    roads.concat(collectYardRoads()),
    player.x,
    player.y,
  );
  const nearRadius = 70;
  const yawSin = Math.sin(player.yaw);
  const yawCos = Math.cos(player.yaw);
  const isLow = player.eyeHeight < 25;
  const isAhead = (x: number, y: number, distance: number) => (x - player.x) * yawSin + (y - player.y) * yawCos > distance * 0.66;
  if (allWalkers.lastPlayerX !== undefined && vectorLength(player.x - allWalkers.lastPlayerX, player.y - allWalkers.lastPlayerY!) > 30) {
    allWalkers.length = 0;
    allWalkers.warm = allWalkers.cool = 0;
    walkerSpawnSampler.reset();
  }
  allWalkers.lastPlayerX = player.x;
  allWalkers.lastPlayerY = player.y;
  let aheadCount = 0;
  let nearCount = 0;
  if (isLow) {
    for (const walker of allWalkers) {
      if (walker.x === undefined) {
        continue;
      }
      const distance = vectorLength(walker.x - player.x, walker.y - player.y);
      if (distance > nearRadius) {
        walker.isInSight = 0;
        continue;
      }
      if ((walker.sightTimer = (walker.sightTimer || 0) - dt) < 0) {
        walker.sightTimer = 0.8 + Math.random() * 0.6;
        walker.isInSight = isInSight(walker.x, walker.y);
      }
      if (walker.isInSight) {
        nearCount++;
        if (isAhead(walker.x, walker.y, distance)) {
          aheadCount++;
        }
      }
    }
  }
  const addWalker = (nearMode: number) => {
    for (let attempt = 0; attempt < (nearMode ? 70 : 10); attempt++) {
      const spot = walkerSpawnTable!.pick();
      if (!spot) {
        return;
      }
      const [road, pieceIndex, pieceOffset] = spot;
      let isUnseen: Flag = 0;
      if (nearMode) {
        const spotX = spot[3];
        const spotY = spot[4];
        const distance = vectorLength(spotX - player.x, spotY - player.y);
        if (distance > (allWalkers.warm ? 115 : nearRadius)) {
          continue;
        }
        if (allWalkers.warm) {
          isUnseen = isOutOfView(spotX, spotY, distance) || !isInSight(spotX, spotY);
        } else if (distance < 5 || (nearMode > 1 && !isAhead(spotX, spotY, distance)) || !isInSight(spotX, spotY)) {
          continue;
        }
      }
      const walker: Walker = {
        r: road,
        segmentIndex: pieceIndex,
        segmentDistance: pieceOffset,
        dir: Math.random() < 0.5 ? 1 : -1,
        speed: 0.95 + Math.random() * 0.6,
        seed: Math.random(),
        side: Math.random() < 0.5 ? 1 : -1,
        lateralOffset: Math.random() * 1.6,
        heightScale: 0.92 + Math.random() * 0.14,
        yaw: null as unknown as number,
        x: 0.1,
        y: 0.1,
        walkSpeed: 0.1,
        pendingTime: -0,
        obstacleTimer: -0,
        shiftX: -0,
        shiftY: -0,
        headYaw: -0,
        headPitch: -0,
        detourSide: 0,
        waitTime: -0,
        sightTimer: -0,
        walkAmount: -0,
        previousX: 0.1,
        previousY: 0.1,
        gaitPhase: undefined,
        gaitTime: undefined,
        gaitSpeed: undefined,
        obstacles: undefined,
        isOnRoad: undefined,
        isRoadAhead: undefined,
        detourCar: undefined,
        carDetourSide: 0,
        act: undefined,
        shoveX: undefined,
        shoveY: undefined,
        shoveStepX: undefined,
        shoveStepY: undefined,
        isInSight: undefined,
        appearance: undefined,
        typeIndex: undefined,
        walkClip: undefined,
        standClip: undefined,
        previousClip: undefined,
        blendStart: undefined,
        isRemoved: undefined,
        isStationary: undefined,
        leader: undefined,
        handCompanion: undefined,
      };
      const [x, y] = sidewalkPoint(walker, road, pieceIndex, pieceOffset, walker.side);
      const distance = vectorLength(x - player.x, y - player.y);
      if (!(
        distance <
          (allWalkers.warm
            ? isOutOfView(x, y, distance) || isUnseen
              ? nearMode
                ? 12
                : 25
              : nearMode
                ? 78
                : road.roadClass == 4
                  ? 85
                  : 135
            : 3) ||
        !sidewalkOffset(road, pieceIndex, pieceOffset, walker.side) ||
        isInsideBuilding(x, y) ||
        (hudState.placeScenes && hudState.placeScenes.busy(x, y, 2)) ||
        movingCars.some((car) => Math.abs(car.x - x) < 4 && Math.abs(car.y - y) < 4)
      )) {
        walker.walkSpeed = walker.speed;
        walker.x = x;
        walker.y = y;
        allWalkers.push(walker);
        if (nearMode && allWalkers.warm) {
          const [, , , directionX, directionY] = sidewalkPoint(walker, road, pieceIndex, pieceOffset, walker.side);
          walker.dir = directionX * (player.x + yawSin * 18 - x) + directionY * (player.y + yawCos * 18 - y) > 0 ? 1 : -1;
        }
        if (road.roadClass == 4 && Math.random() < 0.15) {
          const [, , pieceLength, directionX, directionY] = sidewalkPoint(walker, road, pieceIndex, pieceOffset, walker.side);
          if (pieceOffset + 0.95 < pieceLength) {
            const companion = {
              ...walker,
              segmentDistance: pieceOffset + 0.95,
              seed: Math.random(),
              heightScale: 0.92 + Math.random() * 0.14,
              speed: 0,
              walkSpeed: 0,
            };
            [companion.x, companion.y] = sidewalkPoint(companion, road, pieceIndex, companion.segmentDistance, companion.side);
            walker.speed = walker.walkSpeed = 0;
            walker.isStationary = 1;
            companion.isStationary = 1;
            companion.leader = 0;
            walker.act = {
              clip: 'talk',
              endsAt: 1000000000,
            };
            companion.act = {
              clip: Math.random() < 0.4 ? 'laugh' : 'sCross',
              endsAt: 1000000000,
            };
            walker.yaw = Math.atan2(directionX, directionY);
            companion.yaw = walker.yaw + Math.PI;
            if (!isInsideBuilding(companion.x, companion.y)) {
              allWalkers.push(companion);
            }
          }
        } else if (!(
          road.roadClass < 4 &&
          !road.isBridge &&
          (() => {
            const [, , , directionX, directionY] = sidewalkPoint(walker, road, pieceIndex, pieceOffset, walker.side);
            return walkersState.crowd.shore(walker, -directionY * walker.side, directionX * walker.side, isWaterAt);
          })()
        )) {
          for (const mate of walkersState.crowd.mates(walker)) {
            allWalkers.push(mate);
          }
        }
        return;
      }
    }
  };
  const wantedCount = walkerSpawnTable
    ? (Math.min(
        maxWalkers * Math.max(1, gs.crowd),
        walkerSpawnTable.total * crowdFactor('man', currentSky) * gs.crowd * quality.crowdScale,
      ) *
        (qualityLevelState.economyLevel ? 0.7 : 1) *
        (quality.weak ? 1 : leanMode.on ? 0.5 : quality.mid ? 0.6 : 1)) |
      0
    : allWalkers.length;
  allWalkers.want = wantedCount;
  let attemptsLeft = allWalkers.length < wantedCount * 0.7 ? 40 : 2;
  const wantedAhead = isLow ? Math.min(22, wantedCount * 0.2) : 0;
  const wantedNear = isLow ? wantedCount * 0.45 : 0;
  for (const spawnStart = performance.now(); allWalkers.length < wantedCount && attemptsLeft-- && performance.now() - spawnStart < 3;) {
    const previousCount = allWalkers.length;
    const nearMode = allWalkers.cool! > 0 ? 0 : aheadCount < wantedAhead ? 2 : nearCount < wantedNear ? 1 : 0;
    addWalker(nearMode);
    if (nearMode && allWalkers.length == previousCount) {
      allWalkers.cool = 3;
      addWalker(0);
    } else if (nearMode) {
      nearCount += allWalkers.length - previousCount;
      if (nearMode > 1) {
        aheadCount += allWalkers.length - previousCount;
      }
    }
  }
  if (allWalkers.cool! > 0) {
    allWalkers.cool! -= dt;
  }
  if (
    allWalkers.warm &&
    !(allWalkers.cool! > 0) &&
    (aheadCount < wantedAhead - 1 || nearCount < wantedNear - 2) &&
    allWalkers.length >= wantedCount - 1
  ) {
    const farIndex = allWalkers.findIndex((walker) => {
      if (walker.leader || walker.x === undefined) {
        return 0;
      }
      const distance = vectorLength(walker.x - player.x, walker.y - player.y);
      return (
        distance > 115 ||
        (distance > 80 && isOutOfView(walker.x, walker.y, distance)) ||
        (distance > 25 && !walker.isInSight && !isInSight(walker.x, walker.y))
      );
    });
    if (farIndex >= 0) {
      allWalkers[farIndex].isRemoved = 1;
      allWalkers.splice(farIndex, 1);
    }
  }
  if (allWalkers.length > wantedCount * 0.7) {
    allWalkers.warm = 1;
  }
  if (!allWalkers.length) {
    allWalkers.warm = 0;
  }
  if (allWalkers.length > wantedCount + 3 && Math.random() < dt * 4) {
    const extraIndex = allWalkers.findIndex((walker) => {
      const distance = vectorLength(walker.x - player.x, walker.y - player.y);
      return distance > 150 || (distance > 25 && isOutOfView(walker.x, walker.y, distance));
    });
    if (extraIndex >= 0) {
      allWalkers[extraIndex].isRemoved = 1;
      allWalkers.splice(extraIndex, 1);
    }
  }
  farWalkerPhase = (farWalkerPhase + 1) % 3;
  for (let index = allWalkers.length - 1; index >= 0; index--) {
    stepWalker(allWalkers, index, dt);
  }
}

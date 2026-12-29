import { MAX_WALKERS, createSpawnSampler, crowdFactor, walkerWeight } from '../../traffic/density.js';
import { placementState, player } from '../../player/placement.js';
import { vectorLength } from '../../../shared/math/vector-length.js';
import { isInsideBuilding } from '../../player/collision.js';
import { isOutOfView, walkers, walkersState } from './kit.js';
import { tileStreamingState } from '../../tiles/tile-streaming.js';
import { collectYardRoads, sidewalkOffset, sidewalkPoint } from '../sidewalks.js';
import { hudState } from '../../ui/hud.js';
import { movingCars } from '../../traffic/street-traffic.js';
import { isWaterAt } from '../../city/ground-height.js';
import { gs } from '../../ui/graphics-settings.js';
import { currentSky } from '../../weather/day-state.js';
import { quality } from '../../boot/quality.js';
import { qualityLevelState } from '../../boot/quality-level.js';
import { leanMode } from '../../tiles/visibility.js';
import { stepWalker } from './step-walker.js';

const maxWalkers = MAX_WALKERS;

let walkerSpawnSampler = null;

let walkerSpawnTable;

const isInSight = (x, y) => {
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
export function stepWalkers(dt, roads) {
  walkersState.crowd.pre(dt, placementState.playerMode == 'walk');
  const allWalkers = walkers;
  walkerSpawnTable = (walkerSpawnSampler ||= createSpawnSampler(190, (road) => walkerWeight(tileStreamingState.city, road)))(
    dt,
    roads.concat(collectYardRoads()),
    player.x,
    player.y,
  );
  const nearRadius = 70;
  const yawSin = Math.sin(player.yaw);
  const yawCos = Math.cos(player.yaw);
  const isLow = player.y3 < 25;
  const isAhead = (x, y, distance) => (x - player.x) * yawSin + (y - player.y) * yawCos > distance * 0.66;
  if (allWalkers.px !== undefined && vectorLength(player.x - allWalkers.px, player.y - allWalkers.py) > 30) {
    allWalkers.length = 0;
    allWalkers.warm = allWalkers.cool = 0;
    walkerSpawnSampler.reset();
  }
  allWalkers.px = player.x;
  allWalkers.py = player.y;
  let aheadCount = 0;
  let nearCount = 0;
  if (isLow) {
    for (const walker of allWalkers) {
      if (walker.x === undefined) {
        continue;
      }
      const distance = vectorLength(walker.x - player.x, walker.y - player.y);
      if (distance > nearRadius) {
        walker.lo = 0;
        continue;
      }
      if ((walker.lq = (walker.lq || 0) - dt) < 0) {
        walker.lq = 0.8 + Math.random() * 0.6;
        walker.lo = isInSight(walker.x, walker.y);
      }
      if (walker.lo) {
        nearCount++;
        if (isAhead(walker.x, walker.y, distance)) {
          aheadCount++;
        }
      }
    }
  }
  const addWalker = (nearMode) => {
    for (let attempt = 0; attempt < (nearMode ? 70 : 10); attempt++) {
      const spot = walkerSpawnTable.pick();
      if (!spot) {
        return;
      }
      const [road, pieceIndex, pieceOffset] = spot;
      let isUnseen = 0;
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
      const walker = {
        r: road,
        i: pieceIndex,
        s: pieceOffset,
        dir: Math.random() < 0.5 ? 1 : -1,
        v: 0.95 + Math.random() * 0.6,
        c: Math.random(),
        sd: Math.random() < 0.5 ? 1 : -1,
        o: Math.random() * 1.6,
        h: 0.92 + Math.random() * 0.14,
        yaw: null,
        x: 0.1,
        y: 0.1,
        v0: 0.1,
        dd: -0,
        ot: -0,
        sx: -0,
        sy: -0,
        hy: -0,
        hp: -0,
        og: 0,
        wt: -0,
        lq: -0,
        am: -0,
        gx: 0.1,
        gy: 0.1,
        ph: undefined,
        gt: undefined,
        gv: undefined,
        ob: undefined,
        or: undefined,
        er: undefined,
        sc: undefined,
        sg: 0,
        act: undefined,
        jolt: undefined,
        jx: undefined,
        jy: undefined,
        kx: undefined,
        ky: undefined,
        lo: undefined,
        pk: undefined,
        ty: undefined,
        cw: undefined,
        cs: undefined,
        ps: undefined,
        bt: undefined,
        dead_: undefined,
        pal: undefined,
        ld: undefined,
        hn_: undefined,
      };
      const [x, y] = sidewalkPoint(walker, road, pieceIndex, pieceOffset, walker.sd);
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
                : road.c == 4
                  ? 85
                  : 135
            : 3) ||
        !sidewalkOffset(road, pieceIndex, pieceOffset, walker.sd) ||
        isInsideBuilding(x, y) ||
        (hudState.placeScenes && hudState.placeScenes.busy(x, y, 2)) ||
        movingCars.some((car) => Math.abs(car.x - x) < 4 && Math.abs(car.y - y) < 4)
      )) {
        walker.v0 = walker.v;
        walker.x = x;
        walker.y = y;
        allWalkers.push(walker);
        if (nearMode && allWalkers.warm) {
          const [, , , directionX, directionY] = sidewalkPoint(walker, road, pieceIndex, pieceOffset, walker.sd);
          walker.dir = directionX * (player.x + yawSin * 18 - x) + directionY * (player.y + yawCos * 18 - y) > 0 ? 1 : -1;
        }
        if (road.c == 4 && Math.random() < 0.15) {
          const [, , pieceLength, directionX, directionY] = sidewalkPoint(walker, road, pieceIndex, pieceOffset, walker.sd);
          if (pieceOffset + 0.95 < pieceLength) {
            const companion = {
              ...walker,
              s: pieceOffset + 0.95,
              c: Math.random(),
              h: 0.92 + Math.random() * 0.14,
              v: 0,
              v0: 0,
            };
            [companion.x, companion.y] = sidewalkPoint(companion, road, pieceIndex, companion.s, companion.sd);
            walker.v = walker.v0 = 0;
            walker.pal = 1;
            companion.pal = 1;
            companion.ld = 0;
            walker.act = {
              c: 'talk',
              e: 1000000000,
            };
            companion.act = {
              c: Math.random() < 0.4 ? 'laugh' : 'sCross',
              e: 1000000000,
            };
            walker.yaw = Math.atan2(directionX, directionY);
            companion.yaw = walker.yaw + Math.PI;
            if (!isInsideBuilding(companion.x, companion.y)) {
              allWalkers.push(companion);
            }
          }
        } else if (!(
          road.c < 4 &&
          !road.br &&
          (() => {
            const [, , , directionX, directionY] = sidewalkPoint(walker, road, pieceIndex, pieceOffset, walker.sd);
            return walkersState.crowd.shore(walker, -directionY * walker.sd, directionX * walker.sd, isWaterAt);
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
    ? (Math.min(maxWalkers * Math.max(1, gs.crowd), walkerSpawnTable.total * crowdFactor('man', currentSky) * gs.crowd * quality.cr) *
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
    const nearMode = allWalkers.cool > 0 ? 0 : aheadCount < wantedAhead ? 2 : nearCount < wantedNear ? 1 : 0;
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
  if (allWalkers.cool > 0) {
    allWalkers.cool -= dt;
  }
  if (
    allWalkers.warm &&
    !(allWalkers.cool > 0) &&
    (aheadCount < wantedAhead - 1 || nearCount < wantedNear - 2) &&
    allWalkers.length >= wantedCount - 1
  ) {
    const farIndex = allWalkers.findIndex((walker) => {
      if (walker.ld || walker.x === undefined) {
        return 0;
      }
      const distance = vectorLength(walker.x - player.x, walker.y - player.y);
      return (
        distance > 115 ||
        (distance > 80 && isOutOfView(walker.x, walker.y, distance)) ||
        (distance > 25 && !walker.lo && !isInSight(walker.x, walker.y))
      );
    });
    if (farIndex >= 0) {
      allWalkers[farIndex].dead_ = 1;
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
      allWalkers[extraIndex].dead_ = 1;
      allWalkers.splice(extraIndex, 1);
    }
  }
  farWalkerPhase = (farWalkerPhase + 1) % 3;
  for (let index = allWalkers.length - 1; index >= 0; index--) {
    stepWalker(allWalkers, index, dt);
  }
}

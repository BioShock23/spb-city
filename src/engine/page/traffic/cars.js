import { vectorLength } from '../../shared/math/vector-length.js';
import { trafficLightState } from './signals.js';
import { laneOffset } from './lanes.js';
import { findBusStop, busStopShift } from './cars/bus-stops.js';
import { advanceCar, currentPath, routePoint } from './cars/car-position.js';
import { carSpeedByClass, createCar } from './cars/car-record.js';
import { createConnectors } from './cars/connectors.js';
import { createLanePaths } from './cars/lane-paths.js';
import { samplePath } from './cars/path-geometry.js';
import { createRoadGraph, headingAtEnd } from './cars/road-graph.js';
import { createRoutePlanner } from './cars/route-planner.js';
import { createSpawner } from './cars/spawner.js';
import { clamp } from '../../shared/math/scalar.js';

export { nodeKey } from './cars/road-graph.js';

const { sin, cos, atan2, min, max, abs, sqrt } = Math;

/** симуляция машин: полосы, перекрёстки, светофоры, обгоны, спавн */
export function createCarTraffic(env) {
  const world = {
    city: env.C,
    cars: env.cars,
    player: env.pl,
    people: env.men,
    parkedCars: env.still,
    trams: env.TR,
    tramPassengers: env.TC,
    playerCar: env.my,
    isPlayerWalking: env.walk,
    isRoadShut: env.shut,
    roadsNearPlayer: env.roads,
    densityFactor: env.k,
    randomCarModel: env.kind,
    currentWeather: env.cur,
    currentTime: env.time,
    beforeSpawn: env.pre,
  };
  const { city, cars, player } = world;
  const traffic = {
    nextId: 1,
    nextPathId: 1,
    simTime: 0,
    frameCount: 0,
    resetTime: 0,
    isWarm: 0,
    wantedCars: 0,
    spawnField: null,
    arcLoad: new Map(),
    weather: null,
    time: 0,
    trams: null,
    bodies: null,
    walkers: null,
    bystanders: null,
    tramDoorZones: null,
  };
  const graph = createRoadGraph({ traffic, nodeIndex: env.nodeIx });
  const laneOf = createLanePaths({ traffic, graph, signals: env.SG, city });
  const connectors = createConnectors({ traffic, graph });
  const extendRoute = createRoutePlanner({ traffic, world, graph, laneOf, connectors });
  const addCar = (lane, s, options) => createCar(traffic, world, lane, s, options);
  const spawner = createSpawner({ traffic, world, graph, laneOf, addCar });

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
    conflict = false;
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
    conflicts.set(key, conflict);
    return conflict;
  };
  const nextJunction = (car) => {
    let distance = -car.s - car.hl;
    for (let i = 0; i < car.rt.length; i++) {
      const path = car.rt[i];
      if (path.cl && distance + path.len > 0 && !car.gr.some((grant) => grant.cl === path.cl)) {
        const crossingPaths = [];
        const clusters = new Set();
        let j = i;
        for (; j < car.rt.length; j++) {
          const piece = car.rt[j];
          if (piece.cl) {
            crossingPaths.push(piece);
            clusters.add(piece.cl);
          } else if (
            !piece.con &&
            j < car.rt.length - 1 &&
            (piece.len < car.hl * 2 + 2.5 || (piece.len < 25 && !piece.sg.length && clusters.has(car.rt[j + 1].cl)))
          ) {
            crossingPaths.push(piece);
          } else if (piece.con && !piece.cl) {
            crossingPaths.push(piece);
          } else {
            break;
          }
        }
        return {
          i,
          cl: path.cl,
          CL: clusters,
          d: distance,
          Z: crossingPaths,
          out: car.rt[j] || null,
          j,
          t: -0,
          red: 0,
          line: -0,
          sig: undefined,
          ph0: undefined,
          pr: -0,
          full: undefined,
        };
      }
      distance += path.len;
    }
    return null;
  };
  const isLeaderShortOfExit = (car, clusters, distance) => {
    const leader = car.bk;
    return (
      leader &&
      leader.v < 1.5 &&
      !(leader.gr && leader.gr.some((grant) => clusters.has(grant.cl))) &&
      vectorLength(leader.x - car.x, leader.y - car.y) < distance + car.hl + (leader.hl || 6)
    );
  };
  const crosswalkGrid = new Map();
  const crosswalkCellKey = (x, y) => Math.floor(x / 16) * 8191 + Math.floor(y / 16);
  {
    const trafficLights = city.N.filter((poi) => poi[0] == 1);
    const lightGrid = new Map();
    for (const light of trafficLights) {
      lightGrid.set(crosswalkCellKey(light[1], light[2]), [...(lightGrid.get(crosswalkCellKey(light[1], light[2])) || []), light]);
    }
    for (const poi of city.N) {
      if (poi[0] != 3) {
        continue;
      }
      let isSignalled = 0;
      for (let cellDx = -2; cellDx < 3 && !isSignalled; cellDx++) {
        for (let cellDy = -2; cellDy < 3 && !isSignalled; cellDy++) {
          for (const light of lightGrid.get(crosswalkCellKey(poi[1] + cellDx * 16, poi[2] + cellDy * 16)) || []) {
            if (vectorLength(light[1] - poi[1], light[2] - poi[2]) < 30) {
              isSignalled = 1;
            }
          }
        }
      }
      if (isSignalled) {
        continue;
      }
      const key = crosswalkCellKey(poi[1], poi[2]);
      if (crosswalkGrid.has(key)) {
        crosswalkGrid.get(key).push(poi);
      } else {
        crosswalkGrid.set(key, [poi]);
      }
    }
  }
  const isNearCrosswalk = (x, y) => {
    for (let cellDx = -1; cellDx < 2; cellDx++) {
      for (let cellDy = -1; cellDy < 2; cellDy++) {
        for (const crosswalk of crosswalkGrid.get(crosswalkCellKey(x + cellDx * 16, y + cellDy * 16)) || []) {
          if (vectorLength(crosswalk[1] - x, crosswalk[2] - y) < 9) {
            return 1;
          }
        }
      }
    }
    return 0;
  };
  const isQueuedBehind = (car, target) => {
    for (let i = 0; car && i < 8; i++) {
      if (!(car.v < 0.3 && car.ws > 1.5)) {
        return 0;
      }
      if (car.bk === target) {
        return 1;
      }
      car = car.bk;
    }
    return 0;
  };
  const timeToTravel = (distance, speed, accel, maxSpeed) => {
    const finalSpeedSq = speed * speed + 2 * accel * distance;
    return finalSpeedSq < maxSpeed * maxSpeed
      ? (sqrt(finalSpeedSq) - speed) / accel
      : speed >= maxSpeed
        ? distance / speed
        : (maxSpeed - speed) / accel + (distance - (maxSpeed * maxSpeed - speed * speed) / 2 / accel) / maxSpeed;
  };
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
  const walkerPredictTimes = [1.5, 0.8, 0];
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
  const isBodyOnPaths = (paths, car, radiusSq) => {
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
  const followAccel = (car, freeAccel, maxAccel, gap, leaderSpeed, minGap, headway) => {
    const desiredGap = minGap + max(0, car.v * headway + (car.v * (car.v - leaderSpeed)) / 5.2);
    return min(freeAccel, maxAccel * (1 - (desiredGap / max(0.35, gap)) ** 2));
  };
  const stopAccel = (car, freeAccel, maxAccel, distance, minGap) =>
    distance < 48 ? (distance < 0.25 ? -5 : followAccel(car, freeAccel, maxAccel, distance, 0, minGap, 0.35)) : 99;
  const parkedBodies = new WeakMap();
  const probeSample = [0, 0, 0, 0, 0];
  const nearBodies = [];
  const nearWalkers = [];
  const collectNearby = (car, bodies, walkers, bystanders, connector, range) => {
    const foundBodies = nearBodies;
    const foundWalkers = nearWalkers;
    foundBodies.length = 0;
    foundWalkers.length = 0;
    const rangeSq = (range + 9) ** 2;
    const hx = sin(car.yaw);
    const hy = cos(car.yaw);
    const minAhead = (car.cp.con && abs(car.cp.turn) > 1) || (connector && connector.con && abs(connector.turn) > 1) ? -99 : -car.hl - 1.5;
    for (const body of bodies) {
      if (body.o === car || abs(body.z - car.z) > 2.4) {
        continue;
      }
      const dx = body.x - car.x;
      const dy = body.y - car.y;
      if (
        dx * dx + dy * dy < rangeSq + (body.h > 3 ? 60 : 0) &&
        dx * hx + dy * hy > minAhead - body.h &&
        !(
          car.ws > 2 &&
          body.o.bk === car &&
          body.o.ws > 2 &&
          (cos(body.yaw - car.yaw) < -0.5
            ? car.ws > 5 && car.id < body.o.id && abs(dx * hy - dy * hx) > 1.5
            : car.why != 'red' && dx * hx + dy * hy < 0)
        )
      ) {
        foundBodies.push(body);
      }
    }
    for (const walker of walkers) {
      const dx = walker[0] - car.x;
      const dy = walker[1] - car.y;
      if (dx * dx + dy * dy < rangeSq && abs(walker[4] - car.z) < 2) {
        foundWalkers.push(walker);
      }
    }
    if (car.cp.con || car.cp.len - car.at < range) {
      for (const walker of bystanders) {
        const dx = walker[0] - car.x;
        const dy = walker[1] - car.y;
        if (dx * dx + dy * dy < 190 && abs(walker[6] - car.z) < 2) {
          foundWalkers.push(walker);
        }
      }
    }
  };
  const accelForObstacles = (car, accel, freeAccel, maxAccel, range, connector, isMotorcade) => {
    const bodies = nearBodies;
    const walkers = nearWalkers;
    if (bodies.length || walkers.length) {
      let nearestBodyGap = 1000000000;
      let walkerGap = 1000000000;
      for (let reach = car.hl * 0.75; reach < range + car.hl; reach += 1.2) {
        const sample = routePoint(car, car.s + reach, probeSample);
        let shift = car.sh;
        if (car.ob && car.v > 0.3) {
          shift += clamp(car.shT - car.sh, -0.17 * (reach - car.hl * 0.75), 0.17 * (reach - car.hl * 0.75));
        }
        if (car.bs) {
          shift += busStopShift(car, car.s + reach);
        }
        const px = sample[0] + sample[4] * shift;
        const py = sample[1] - sample[3] * shift;
        for (let i = bodies.length - 1; i >= 0; i--) {
          const body = bodies[i];
          const broadRadius = body.h + car.wd + body.w + 1.1;
          if (abs(body.x - px) > broadRadius || abs(body.y - py) > broadRadius) {
            continue;
          }
          const otherPath = body.o.cp;
          const otherConnector = otherPath && (otherPath.con ? otherPath : body.o.rt[body.o.rt.indexOf(otherPath) + 1]);
          const isMergingAhead =
            !isMotorcade &&
            otherConnector &&
            connector &&
            (otherConnector === otherPath || (body.v > 2 && !connector.cl)) &&
            otherConnector.con &&
            otherConnector !== connector &&
            otherConnector.a === connector.a &&
            otherConnector.ln === connector.ln &&
            otherConnector.len - (otherConnector === otherPath ? body.o.at : body.o.at - otherPath.len) <
              connector.len - (connector === car.cp ? car.at : car.at - car.cp.len) + (body.o.id < car.id ? 2 : -2) &&
            cos(body.yaw - car.yaw) > 0.5;
          const clearance = car.wd + body.w + (isMotorcade ? -0.04 : isMergingAhead ? 1.1 : 0.16 + 0.5 * abs(sin(body.yaw - car.yaw)));
          if (!(abs(body.x - px) > body.h + clearance || abs(body.y - py) > body.h + clearance)) {
            for (let k = 0; k < body.L.length; k += 2) {
              const dx = body.L[k] - px;
              const dy = body.L[k + 1] - py;
              if (dx * dx + dy * dy >= clearance * clearance) {
                continue;
              }
              const alongOffset = dx * sample[3] + dy * sample[4];
              if (reach < car.hl + 0.5 && alongOffset < 0.3 && isMergingAhead && body.v > 2 && !connector.cl) {
                accel = min(accel, (body.v - 1.5 - car.v) * 1.5);
              }
              if (
                (reach < car.hl + 0.5 && alongOffset < 0.3) ||
                (body.gh && (isMotorcade || cos(body.yaw - atan2(sample[3], sample[4])) > 0.75 || reach - car.hl < (car.v * car.v) / 12))
              ) {
                continue;
              }
              const gap = reach + max(0, alongOffset) - body.w - car.hl;
              const headingCos = cos(body.yaw - atan2(sample[3], sample[4]));
              const leaderSpeed = max(0, (body.v || 0) * headingCos);
              if (!(body.o.cv === undefined && headingCos < -0.3 && body.v > 0.5 && gap > 12 && !isMotorcade)) {
                const limit = followAccel(
                  car,
                  freeAccel,
                  maxAccel,
                  gap,
                  leaderSpeed,
                  isMotorcade && body.o.cv !== undefined ? 4.5 : 1.9,
                  isMotorcade ? 0.32 : 1.15,
                );
                if (limit < accel) {
                  accel = limit;
                  car.bk = body.o;
                  car.bb = body;
                }
              }
              nearestBodyGap = min(nearestBodyGap, gap);
              bodies.splice(i, 1);
              break;
            }
          }
        }
        for (const walker of walkers) {
          for (let i = walker[5] ? 2 : 0; i < 3; i++) {
            const predictTime = walkerPredictTimes[i];
            const dx = walker[0] + walker[2] * predictTime - px;
            const dy = walker[1] + walker[3] * predictTime - py;
            if (dx * dx + dy * dy < (car.wd + (walker[5] == 3 ? 0.25 : 0.85)) ** 2) {
              if (walker[5] == 2) {
                if (isMotorcade || car.v * car.v > 6.4 * (reach - car.hl - 1.6) + 1) {
                  break;
                }
                car.zb = traffic.simTime;
              }
              walkerGap = min(walkerGap, reach - car.hl - 0.6);
              break;
            }
          }
        }
        if (!bodies.length && !walkers.length) {
          break;
        }
      }
      if (walkerGap < 100000000) {
        accel = min(accel, stopAccel(car, freeAccel, maxAccel, walkerGap, 1.4));
        car.ph = 1;
      } else {
        car.ph = 0;
      }
    } else {
      car.ph = 0;
    }
    return accel;
  };
  const driveCar = (car, dt, weather, time, bodies, walkers, bystanders, tramDoorZones) => {
    const isMotorcade = car.cv !== undefined;
    const maxAccel = isMotorcade ? 3.4 : car.bus ? 1.7 : 2.3;
    const desiredSpeed = isMotorcade
      ? car.vm * (car.cv ? 1.2 : 1)
      : min(99, carSpeedByClass[car.r.c] * car.vk * (car.yl && car.yl.run ? 1.5 : 1)) * (weather.win > 0.5 ? 0.82 : 1);
    const freeAccel = max(-2, maxAccel * (1 - (car.v / max(0.1, desiredSpeed)) ** 4));
    let accel = freeAccel;
    const range = min(48, 8 + car.v * 1.4 + (car.v * car.v) / 4.4);
    if ((traffic.frameCount + car.id) & 1 && !isMotorcade && car.a0 === car.a0) {
      accel = car.a0;
    } else {
      car.bk = null;
      {
        let base = -car.s;
        for (const path of car.rt) {
          for (let i = 0; i < path.lim.length; i++) {
            const limitS = path.lim[i][0];
            const limitSpeed = path.lim[i][1];
            const gap = path.con ? base + limitS - 1.5 : base + limitS - 3;
            if (!(gap < (path.con ? -3.5 : -6))) {
              if (car.v > limitSpeed) {
                const decel = (car.v * car.v - limitSpeed * limitSpeed) / (2 * max(0.5, gap));
                if (gap <= 0) {
                  accel = min(accel, -2.6);
                } else if (decel > 1.3) {
                  accel = min(accel, -decel);
                }
              } else if (gap <= 0) {
                accel = min(accel, (limitSpeed - car.v) * 1.6);
              }
            }
          }
          base += path.len;
          if (base > range) {
            break;
          }
        }
      }
      const connector = car.cp.con ? car.cp : car.rt[car.rt.indexOf(car.cp) + 1];
      collectNearby(car, bodies, walkers, bystanders, connector, range);
      const bodies2 = nearBodies;
      const walkers2 = nearWalkers;
      if (bodies2.length || walkers2.length) {
        accel = accelForObstacles(car, accel, freeAccel, maxAccel, range, connector, isMotorcade);
      } else {
        car.ph = 0;
      }
      if (!isMotorcade && (car.ob || (car.bk && car.v < 9))) {
        planDetour(car);
      }
      for (const zone of tramDoorZones) {
        const dx = car.x - zone[0];
        const dy = car.y - zone[1];
        const along = dx * zone[2] + dy * zone[3];
        const side = dx * zone[3] - dy * zone[2];
        if (
          side > 1.4 &&
          side < 9 &&
          along < -car.hl &&
          along > -car.hl - 26 &&
          sin(car.yaw) * zone[2] + cos(car.yaw) * zone[3] > 0.7 &&
          !isMotorcade
        ) {
          const gap = -along - car.hl;
          if (car.v * car.v < 2 * 5.5 * gap || gap < 3) {
            accel = min(accel, stopAccel(car, freeAccel, maxAccel, gap, 0.6));
          }
        }
      }
      car.rd = 0;
      if (car.end) {
        let remaining = -car.s - car.hl;
        for (const path of car.rt) {
          remaining += path.len;
        }
        accel = min(accel, stopAccel(car, freeAccel, maxAccel, remaining - 0.6, 0.5));
      }
      if (isMotorcade) {
        const junction = car.q;
        if (junction && car.why == 'busy' && car.v * car.v < 14 * max(0.3, junction.d)) {
          accel = min(accel, stopAccel(car, freeAccel, maxAccel, junction.d - 0.4, 0.5));
        }
      } else {
        const junction = car.q;
        if (junction) {
          const stopDistance = junction.sig && junction.line < junction.d ? junction.line : junction.d - 0.4;
          if (junction.red && stopDistance > 7 && car.v > 3) {
            const secondsToGreen = (((junction.ph0 ?? 0) - ((time / 30) % 1) + 2.56) % 1) * 30;
            const glideSpeed = max(3, stopDistance / max(1, secondsToGreen));
            if (car.v > glideSpeed) {
              accel = min(accel, max(-1.7, (glideSpeed - car.v) * 0.6 - 0.3));
            }
          }
          if (car.v * car.v < 2 * 7.5 * max(0.3, stopDistance) || car.v < 2) {
            accel = min(accel, stopAccel(car, freeAccel, maxAccel, stopDistance, 0.5));
            if (stopDistance < 14) {
              car.rd = junction.red;
            }
          } else if (junction.red || junction.d > 0) {
            accel = min(accel, -6.5);
          }
        }
        let base = -car.s - car.hl;
        for (const path of car.rt) {
          for (let i = 0; i < path.sg.length; i++) {
            const stopS = path.sg[i][0];
            const phase = path.sg[i][1];
            const gap = base + stopS;
            if (car.jam || gap < -0.6 || gap > 45 || (junction && gap >= junction.line - 0.1)) {
              continue;
            }
            const lightState = trafficLightState(time, phase);
            const grant = lightState != 2 && car.gr.find((grant) => grant.Z.includes(path) || grant.st === path);
            if (grant) {
              if (
                gap < (car.v < 1 ? -0.3 : 0.5) ||
                car.v * car.v > max(1, 2 * 4.1 * gap) ||
                grant.Z.includes(car.cp) ||
                (car.gr.some((grant) => grant.Z.includes(car.cp)) && stopS < car.hl * 2 + 3)
              ) {
                continue;
              }
              car.gr = car.gr.filter((grant2) => {
                if (grant2.Z !== grant.Z) {
                  return 1;
                }
                grant2.cl.in.delete(car);
              });
              accel = min(accel, stopAccel(car, freeAccel, maxAccel, gap, 0.5));
              continue;
            }
            if (lightState != 2 && car.v * car.v < 2 * (lightState ? 4.2 : 7) * max(0.1, gap)) {
              accel = min(accel, stopAccel(car, freeAccel, maxAccel, gap, 0.5));
              if (gap < 14) {
                car.rd = 1;
              }
            }
          }
          base += path.len;
          if (base > 50) {
            break;
          }
        }
      }
      if ((car.bus || car.k == 4) && !isMotorcade && (car.bs || findBusStop(car), car.bs)) {
        const toBusStop = car.bs.o - car.s;
        if (car.dw === 0) {
          if (toBusStop < 0.9 && car.v < 0.25) {
            car.dw = car.bus ? 7 + car.c * 4 : 3 + car.c * 2;
          } else if (toBusStop > -1) {
            accel = min(accel, stopAccel(car, freeAccel, maxAccel, toBusStop + 0.35, 0.3));
          }
        } else if (car.dw > 0) {
          accel = -3;
          car.dw -= dt * (isMotorcade ? 1 : 2);
          if (car.dw <= 0) {
            if (
              (car.dx = (car.dx || 0) + 1) < 5 &&
              cars.some((other) => {
                if (other === car || other.v < 1.5) {
                  return 0;
                }
                const dx = other.x - car.x;
                const dy = other.y - car.y;
                const ahead = dx * sin(car.yaw) + dy * cos(car.yaw);
                const side = dx * cos(car.yaw) - dy * sin(car.yaw);
                return ahead < car.hl && ahead > -22 && side < 1 && side > -3.6 && cos(other.yaw - car.yaw) > 0.7;
              })
            ) {
              car.dw = 1.2;
            } else {
              car.dw = -1;
              car.dx = 0;
            }
          }
        }
        if (toBusStop < -24 || (car.dw == 0 && toBusStop < -2)) {
          car.last = car.bs.id;
          car.bs = null;
        }
      }
      if (car.yl) {
        accel = min(accel, sirenYieldAccel(car, dt));
      }
      car.a0 = accel;
    }
    if (car.mel > 0) {
      car.mel -= dt;
      accel = min(accel, car.v > (isMotorcade ? 6 : 2) ? -4.2 : -0.1);
    }
    accel = clamp(accel, -7.5, 2.4);
    car.ac += clamp(accel - car.ac, -26 * dt, (car.ac < 0 ? 14 : 4) * dt);
    if (accel < -3) {
      car.ac = min(car.ac, accel * 0.8);
    }
    car.v += car.ac * dt;
    if (car.v < 0.02 && accel <= 0.05) {
      car.v = 0;
      car.ac = min(0, car.ac);
    }
    car.v = max(0, car.v);
    car.nv = car.v;
  };
  /** отмечает машины этого шага и считает, сколько их на каждом направлении дороги */
  const countCarsOnRoads = () => {
    const { arcLoad, simTime } = traffic;
    arcLoad.clear();
    for (const car of cars) {
      car.tk = simTime;
    }
    for (const car of cars) {
      if (car.arc) {
        arcLoad.set(car.arc, (arcLoad.get(car.arc) || 0) + 1 + car.bus * 0.4);
      }
    }
  };

  function tick(dt) {
    traffic.simTime += dt;
    traffic.frameCount++;
    const weather = (traffic.weather = world.currentWeather());
    const time = (traffic.time = world.currentTime());
    countCarsOnRoads();
    spawner.updateDemand(dt);
    if (world.beforeSpawn) {
      world.beforeSpawn(dt);
    }
    if (traffic.spawnField) {
      spawner.spawnMissingCars();
    }
    const trams = world.trams();
    const bodies = [];
    const makeBody = (owner, x, y, yaw, halfLength, halfWidth, body) => {
      const hx = sin(yaw);
      const hy = cos(yaw);
      const circleCount = Math.ceil(halfLength / 1.35);
      const spacing = ((halfLength - halfWidth) / max(1, circleCount - 1)) * 2;
      if (!body || body.L.length != circleCount * 2) {
        body = {
          o: owner,
          x,
          y,
          z: 0,
          yaw,
          v: 0,
          L: new Array(circleCount * 2).fill(0),
          w: halfWidth,
          h: halfLength,
          gh: 0,
        };
      }
      const points = body.L;
      for (let i = 0; i < circleCount; i++) {
        const offset = circleCount > 1 ? -(halfLength - halfWidth) + spacing * i : 0;
        points[i * 2] = x + hx * offset;
        points[i * 2 + 1] = y + hy * offset;
      }
      body.o = owner;
      body.x = x;
      body.y = y;
      body.z = owner.z || 0;
      body.yaw = yaw;
      body.v = owner.v;
      body.w = halfWidth;
      body.h = halfLength;
      return body;
    };
    for (const car of cars) {
      bodies.push((car.bd = makeBody(car, car.x, car.y, car.yaw, car.hl, car.wd, car.bd)));
    }
    for (const parked of world.parkedCars) {
      if (parked.on !== 0) {
        let body = parkedBodies.get(parked);
        if (!body || body.x !== parked.x || body.y !== parked.y || body.yaw !== parked.yaw || body.z !== (parked.z || 0)) {
          parkedBodies.set(
            parked,
            (body = makeBody(
              {
                v: 0,
                z: parked.z || 0,
                still: 1,
              },
              parked.x,
              parked.y,
              parked.yaw,
              2.3,
              1,
            )),
          );
        }
        bodies.push(body);
      }
    }
    {
      const playerCar = world.playerCar && world.playerCar();
      if (playerCar) {
        bodies.push(
          makeBody(
            {
              v: abs(playerCar.v),
              z: playerCar.g || 0,
              still: 1,
            },
            playerCar.x,
            playerCar.y,
            playerCar.a,
            2.3,
            0.98,
          ),
        );
      }
    }
    for (const tram of trams) {
      if (tram.sec) {
        for (const section of tram.sec) {
          bodies.push(
            makeBody(
              {
                v: tram.v,
                z: tram.z || 0,
                tram,
              },
              section[0],
              section[1],
              section[2],
              6.6,
              1.28,
            ),
          );
        }
      }
    }
    for (const tram of trams) {
      if (tram.sec && tram.v > 1 && tram.d < 450) {
        for (const seconds of [0.8, 1.6]) {
          const s = tram.s + tram.v * seconds;
          const point = trams.at(tram, s);
          const behind = trams.at(tram, s - 2);
          const ghost = makeBody(
            {
              v: tram.v,
              z: tram.z || 0,
              tram,
            },
            point[0],
            point[1],
            atan2(point[0] - behind[0], point[1] - behind[1]),
            1.3,
            1.28,
          );
          ghost.gh = 1;
          bodies.push(ghost);
        }
      }
    }
    const walkers = [];
    const bystanders = [];
    for (const man of world.people) {
      if (man.or) {
        const record = man.pr_ || (man.pr_ = [0, 0, 0, 0, 0]);
        record[0] = man.x;
        record[1] = man.y;
        record[2] = sin(man.yaw || 0) * man.v;
        record[3] = cos(man.yaw || 0) * man.v;
        record[4] = man.z || 0;
        walkers.push(record);
      } else if (man.wt > 0.5) {
        const hx = sin(man.yaw || 0);
        const hy = cos(man.yaw || 0);
        if (man.zx !== man.x) {
          man.zx = man.x;
          man.zz = isNearCrosswalk(man.x + hx * 4, man.y + hy * 4);
        }
        if (man.zz) {
          for (const distance of [2.4, 4.8, 7.2]) {
            walkers.push([man.x + hx * distance, man.y + hy * distance, 0, 0, man.z || 0, 2]);
          }
        }
      } else {
        const record = man.pq_ || (man.pq_ = [0, 0, 0, 0, 0, 3]);
        record[0] = man.x;
        record[1] = man.y;
        record[6] = man.z || 0;
        bystanders.push(record);
      }
    }
    const crowd = world.tramPassengers();
    if (crowd) {
      for (const person of crowd.TP) {
        if (person.st == 'go' || person.st == 'off') {
          walkers.push([person.x, person.y, 0, 0, person.z || 0]);
        }
      }
    }
    if (world.isPlayerWalking()) {
      walkers.push([player.x, player.y, 0, 0, (player.g || 0) - 0.15, 1]);
    }
    const tramDoorZones = trams
      .filter((tram) => tram.sec && (tram.dr > 0.02 || (tram.wait > 0 && tram.v < 2 && !tram.no)) && tram.d < 260)
      .map((tram) => {
        const [x, y, yaw] = tram.sec[1];
        const hx = sin(yaw);
        const hy = cos(yaw);
        return [x - hx * 7, y - hy * 7, hx, hy];
      });
    if (traffic.frameCount & 1) {
      for (const car of cars) {
        if (car.q) {
          car.q.d -= car.v * dt;
          car.q.line -= car.v * dt;
        }
      }
    } else {
      const waitingByCluster = new Map();
      for (const car of cars) {
        extendRoute(car, 55 + car.v * 3);
        if (car.gr.length) {
          car.gr = car.gr.filter((grant) => {
            let toExit = -car.s + car.hl + 0.4;
            const lastIndex = car.rt.indexOf(grant.last);
            if (lastIndex < 0) {
              return false;
            }
            for (let i = 0; i <= lastIndex; i++) {
              toExit += car.rt[i].len;
            }
            return toExit > 0;
          });
        }
        if (car.gr.length && car.v < 0.3 && car.ws > 1.5 && car.cv === undefined && !car.gr.some((grant) => grant.Z.includes(car.cp))) {
          let toEntry = -car.s - car.hl;
          let i = 0;
          for (; i < car.rt.length && !car.gr.some((grant) => grant.Z[0] === car.rt[i]);) {
            toEntry += car.rt[i++].len;
          }
          if (toEntry > -0.5 && (car.ws > 2.5 || isLeaderShortOfExit(car, new Set(car.gr.map((grant) => grant.cl)), toEntry))) {
            for (const grant of car.gr) {
              grant.cl.in.delete(car);
            }
            car.gr = [];
          }
        }
        const junction = (car.q = nextJunction(car));
        if (!junction) {
          continue;
        }
        const firstPath = junction.Z[0];
        const approach = car.rt[junction.i - 1];
        const road = approach ? approach.a.r : firstPath.a.r;
        junction.t = firstPath.turn || 0;
        junction.red = 0;
        junction.line = junction.d;
        {
          let base = -car.s - car.hl;
          let stopLines = null;
          for (let i = 0; i <= junction.i + 1 && i < car.rt.length; i++) {
            const pathStops = car.rt[i].sg;
            for (let j = 0; j < pathStops.length; j++) {
              const stopS = pathStops[j][0];
              const phase = pathStops[j][1];
              const distance = base + stopS;
              if (distance > -1.4 && distance < junction.d + 6 && distance > junction.d - 30) {
                (stopLines || (stopLines = [])).push([distance, phase]);
              }
            }
            base += car.rt[i].len;
          }
          if (stopLines) {
            stopLines.sort((first, second) => first[0] - second[0]);
            const farthest = stopLines[stopLines.length - 1][0];
            const lastGroup = stopLines.filter((stopLine) => stopLine[0] > farthest - 14);
            const nearest = lastGroup[0];
            junction.sig = 1;
            junction.ph0 = 1 - nearest[1];
            junction.line = min(junction.d, nearest[0]);
            for (const [distance, phase] of lastGroup) {
              if (abs(((((phase - nearest[1]) % 1) + 1.5) % 1) - 0.5) > 0.1) {
                continue;
              }
              const lightState = trafficLightState(time, phase);
              if (lightState != 2 && (car.v < 3 || !(car.v * car.v > 2 * (lightState ? 4.2 : 7) * max(0.05, distance)))) {
                junction.red = 1;
              }
            }
          }
        }
        junction.pr =
          (car.cv !== undefined ? 99 - car.cv : 0) +
          (4 - road.c) * 1.2 +
          (abs(junction.t) < 0.5 ? 1.4 : junction.t < 0 ? 0.9 : 0) +
          min(9, car.wq * 0.35) +
          car.c * 0.2;
        if (junction.d < (car.v * car.v) / 3.2 + 34) {
          for (const cluster of junction.CL) {
            const queue = waitingByCluster.get(cluster);
            if (queue) {
              queue.push(car);
            } else {
              waitingByCluster.set(cluster, [car]);
            }
          }
        }
      }
      const queuedCars = cars.filter((car) => car.q).sort((first, second) => second.q.pr - first.q.pr);
      for (const car of queuedCars) {
        const junction = car.q;
        const isMotorcade = car.cv !== undefined;
        if (!isMotorcade && ((junction.red && !car.jam) || junction.line > (car.v * car.v) / 3.4 + 9)) {
          car.why = 'red';
          continue;
        }
        if (!isMotorcade && isLeaderShortOfExit(car, junction.CL, junction.d)) {
          car.why = 'за';
          continue;
        }
        const busFlag = car.bus ? 1 : 0;
        const approach = car.rt[junction.i - 1];
        const hx = sin(car.yaw);
        const hy = cos(car.yaw);
        const hasPathConflict = (other, otherPaths, otherApproach) =>
          !(
            approach &&
            otherApproach &&
            otherApproach.a === approach.a &&
            other.v > 1.5 &&
            other.v > car.v - 2 &&
            cos(other.yaw - car.yaw) > 0.6 &&
            (other.x - car.x) * hx + (other.y - car.y) * hy > car.hl + other.hl + 4
          ) &&
          otherPaths.some((otherPath) => {
            const passedS = otherPath === other.cp ? other.at - other.hl - 1.2 : -9;
            return junction.Z.some((ownPath) => {
              if (ownPath === otherPath || (otherApproach === approach && ownPath.pa === otherPath.pa && ownPath.pa)) {
                return false;
              }
              const conflict = pathConflict(ownPath, otherPath, busFlag | (other.bus ? 1 : 0));
              return (
                conflict &&
                conflict[otherPath.id] >= passedS &&
                !(otherApproach !== approach && canPassConflict(car, junction, ownPath, other, otherPath, conflict))
              );
            });
          });
        let canGo = 1;
        for (const cluster of junction.CL) {
          for (const other of cluster.in) {
            if (other.tk !== traffic.simTime) {
              cluster.in.delete(other);
              continue;
            }
            if (other === car) {
              continue;
            }
            const grant = other.gr.find((grant) => grant.cl === cluster);
            if (!grant || (car.jam && other.cv !== undefined)) {
              continue;
            }
            if (isMotorcade && !grant.Z.includes(other.cp) && other.rt.indexOf(grant.Z[0], other.rt.indexOf(other.cp)) > 0) {
              let gap = -other.at - other.hl;
              let i = other.rt.indexOf(other.cp);
              for (; i < other.rt.length && other.rt[i] !== grant.Z[0];) {
                gap += other.rt[i++].len;
              }
              if (other.v * other.v < 8 * max(0.2, gap)) {
                other.gr = other.gr.filter((grant2) => {
                  if (grant2.Z !== grant.Z) {
                    return 1;
                  }
                  grant2.cl.in.delete(other);
                });
                continue;
              }
            }
            let i = 0;
            for (; i < grant.Z.length && !other.rt.includes(grant.Z[i]);) {
              i++;
            }
            const otherCurrent = currentPath(other);
            const remainingPaths = grant.Z.slice(max(i, grant.Z.indexOf(otherCurrent)));
            if (
              !isQueuedBehind(other, car) &&
              !((isMotorcade || car.jam) && (other.cv !== undefined || (other.v < 0.3 && other.ws > 1.2))) &&
              hasPathConflict(other, remainingPaths, grant.st)
            ) {
              canGo = 0;
              car.why = 'busy';
              car.bq = other;
              break;
            }
          }
          if (!canGo) {
            break;
          }
        }
        if (canGo && junction.out && !isMotorcade && !car.jam) {
          let freeRoom = junction.out.len;
          let claimedRoom = 0;
          for (const other of cars) {
            if (other === car) {
              continue;
            }
            if (currentPath(other) === junction.out) {
              freeRoom = min(freeRoom, other.at - other.hl + min(14, other.v * 1.6));
            } else {
              for (const grant of other.gr) {
                if (grant.out === junction.out) {
                  claimedRoom += other.hl * 2 + 2;
                }
              }
            }
          }
          if (freeRoom - claimedRoom < car.hl * 2 + 1.6) {
            canGo = 0;
            car.why = 'full';
            junction.full = 1;
          }
        }
        if (canGo && !isMotorcade && !car.jam) {
          let crossingLength = 0;
          for (const path of junction.Z) {
            crossingLength += path.len;
          }
          const crossingTime = (max(0, junction.d) + crossingLength + car.hl * 2) / max(4, car.v);
          for (const cluster of junction.CL) {
            for (const rival of waitingByCluster.get(cluster) || []) {
              const rivalJunction = rival.q;
              if (
                !(
                  rival === car ||
                  !rivalJunction ||
                  rivalJunction.red ||
                  rivalJunction.full ||
                  rivalJunction.pr <= junction.pr ||
                  rival.gr.some((grant) => grant.cl === cluster)
                ) &&
                !(max(0, rivalJunction.d) / max(3.5, rival.v) > crossingTime + 0.7) &&
                !(rival.v < 1 && rival.why) &&
                hasPathConflict(rival, rivalJunction.Z, rival.rt[rivalJunction.i - 1])
              ) {
                canGo = 0;
                car.why = 'yield';
                car.bq = rival;
                break;
              }
            }
          }
        }
        if (canGo && !isMotorcade) {
          for (const other of cars) {
            if (
              other === car ||
              other.v > 1 ||
              vectorLength(other.x - junction.cl.x, other.y - junction.cl.y) > 60 ||
              cos(other.yaw - car.yaw) > 0.5 ||
              (car.ws > 7 && other.bk === car && other.ws > 5)
            ) {
              continue;
            }
            const radiusSq = (car.wd + other.wd) ** 2;
            if (isBodyOnPaths(junction.Z, other, radiusSq)) {
              canGo = 0;
              car.why = 'body';
              car.bq = other;
              break;
            }
          }
        }
        if (canGo && !isMotorcade) {
          for (const tram of trams) {
            if (!tram.sec || vectorLength(tram.x - junction.cl.x, tram.y - junction.cl.y) > 75) {
              continue;
            }
            const approachEnd = approach ? samplePath(approach, approach.len) : null;
            const crossingSpeed = max(4, min(7, car.v + 2));
            let totalLength = max(0, junction.d) + car.hl * 2;
            for (const path of junction.Z) {
              totalLength += path.len;
            }
            const isTramStopped =
              tram.v < 0.4 &&
              (tram.bg < 9 ||
                tram.wait > totalLength / crossingSpeed + 1 ||
                (tram.rd && !(approachEnd && approachEnd[3] * tram.hx + approachEnd[4] * tram.hy > 0.5)));
            const tramSpeed = max(3, tram.v);
            const tramPoints = tramPathPoints(tram, trams);
            const tramSteps = stepsUpTo(isTramStopped ? 0 : tramSpeed * 9 + 7);
            if (approachEnd && approachEnd[3] * tram.hx + approachEnd[4] * tram.hy > 0.8 && abs(junction.t) < 0.5) {
              let isHit = 0;
              for (let i = 0; i < tramSteps && !isHit; i++) {
                if (vectorLength(tramPoints[i * 2] - approachEnd[0], tramPoints[i * 2 + 1] - approachEnd[1]) < 1.6) {
                  isHit = 1;
                }
              }
              if (isHit) {
                continue;
              }
            }
            let base = max(0, junction.d);
            for (const path of junction.Z) {
              for (let i = 0; i < path.sm.length && canGo; i++) {
                const sample = path.sm[i];
                const arrivalTime = (base + (path.len * i) / (path.sm.length - 1) + car.hl * 2) / crossingSpeed + 1;
                for (let k = 0; k < tramSteps && !(lookaheadSteps[k] > 7 + tramSpeed * arrivalTime); k++) {
                  const dx = sample[0] - tramPoints[k * 2];
                  const dy = sample[1] - tramPoints[k * 2 + 1];
                  if (dx * dx + dy * dy < 7.3 + car.bus && abs(sample[2] - (tram.z || 0)) < 2.5) {
                    canGo = 0;
                    car.why = 'tram';
                    car.bq = tram;
                    break;
                  }
                }
              }
              base += path.len;
            }
            if (!canGo) {
              break;
            }
          }
        }
        if (canGo) {
          for (const cluster of junction.CL) {
            cluster.in.add(car);
            car.gr.push({
              cl: cluster,
              Z: junction.Z,
              st: approach,
              out: junction.out,
              last: junction.Z[junction.Z.length - 1],
            });
          }
          car.q = null;
          car.why = '';
        }
      }
    }
    for (const car of cars) {
      driveCar(car, dt, weather, time, bodies, walkers, bystanders, tramDoorZones);
    }
    for (const car of cars) {
      advanceCar(car, dt);
    }
    spawner.removeFarCars(dt);
  }
  const planDetour = (car) => {
    if (car.ob) {
      const obstacle = car.ob;
      const dx = obstacle.x - car.x;
      const dy = obstacle.y - car.y;
      const ahead = dx * sin(car.yaw) + dy * cos(car.yaw);
      const isStill = obstacle.o.still || obstacle.o.dw > 0 || (obstacle.o.v || 0) < 0.4;
      if (obstacle.o.bd) {
        car.ob = obstacle.o.bd;
      }
      if (
        car.yl ||
        car.cp.con ||
        ahead < -(obstacle.h + car.hl + 0.6) ||
        (!isStill && ahead > obstacle.h + car.hl + 1) ||
        ((car.obt += 0.07) > 25 && car.v < 0.3)
      ) {
        car.ob = null;
        if (!car.yl || car.yl.run) {
          car.shT = 0;
        }
      }
      return;
    }
    const blockerBody = car.bb;
    if (
      !blockerBody ||
      blockerBody.o !== car.bk ||
      car.yl ||
      car.bs ||
      car.cp.con ||
      car.cp.ln < 0 ||
      blockerBody.v > 0.15 ||
      !(blockerBody.o.still || blockerBody.o.dw > 0)
    ) {
      return;
    }
    const lane = car.cp;
    const road = car.r;
    const dx = blockerBody.x - car.x;
    const dy = blockerBody.y - car.y;
    const ahead = dx * sin(car.yaw) + dy * cos(car.yaw);
    if (
      ahead < 0 ||
      ahead > 45 ||
      lane.len - car.at < ahead + blockerBody.h + car.hl + 5 ||
      (car.q && car.q.line < ahead + blockerBody.h + car.hl + 3)
    ) {
      return;
    }
    const sample = routePoint(car, car.s + ahead);
    const side = (blockerBody.x - sample[0]) * sample[4] - (blockerBody.y - sample[1]) * sample[3];
    const shift = side - blockerBody.w - car.wd - 0.35;
    if (shift > -0.25 || shift < -3.4) {
      return;
    }
    const laneOffset2 = -laneOffset(road, car.dir, lane.ln) * car.dir;
    const leftEdge = road.ow ? -road.w / 2 + 0.4 : 0;
    const crossesCenter = laneOffset2 + shift - car.wd < leftEdge;
    if (!(road.ow && crossesCenter) && !(crossesCenter && laneOffset2 + shift - car.wd < -road.w / 2 + 1.2)) {
      for (const other of cars) {
        if (other === car || other === blockerBody.o) {
          continue;
        }
        const dx = other.x - car.x;
        const dy = other.y - car.y;
        const ahead2 = dx * sample[3] + dy * sample[4];
        const side = dx * sample[4] - dy * sample[3];
        if (sin(other.yaw) * sample[3] + cos(other.yaw) * sample[4] < -0.3) {
          if (crossesCenter && ahead2 > -6 && ahead2 < ahead + 30 + other.v * 7 && side > -7 && side < 2) {
            return;
          }
        } else if (
          side < -0.9 &&
          side > shift - other.wd - car.wd - 0.3 &&
          ahead2 > -12 - max(0, other.v - car.v) * 3 &&
          ahead2 < ahead + blockerBody.h + car.hl + 4
        ) {
          return;
        }
      }
      for (const tram of world.trams()) {
        if (
          tram.sec &&
          tram.sec.some((section) => {
            const dx = section[0] - car.x;
            const dy = section[1] - car.y;
            const ahead2 = dx * sample[3] + dy * sample[4];
            const side = dx * sample[4] - dy * sample[3];
            return ahead2 > -30 && ahead2 < ahead + 45 && side < 0 && side > shift - 2.4;
          })
        ) {
          return;
        }
      }
      car.ob = blockerBody;
      car.obt = 0;
      car.shT = shift;
    }
  };
  const sirenYieldAccel = (car, dt) => {
    if (
      car.yl.run ||
      car.cp.cl ||
      car.gr.some((grant) => car.rt.indexOf(grant.Z[0]) <= car.rt.indexOf(car.cp) + 1 && car.cp.len - car.at < car.hl + 3)
    ) {
      return 99;
    }
    if (car.gr.length) {
      for (const grant of car.gr) {
        grant.cl.in.delete(car);
      }
      car.gr = [];
    }
    return abs(car.shT - car.sh) > 0.15 ? (3.2 - car.v) * 1.4 : -2.6;
  };
  const tramBlockDistance = (tram) => {
    const range = min(46, 9 + tram.v * 1.2 + (tram.v * tram.v) / 2.6);
    const clearDistance = 1000000000;
    const trams = world.trams();
    const nearCars = cars.filter(
      (car) => vectorLength(car.x - tram.x, car.y - tram.y) < range + 9 && car.bd && abs(car.z - (tram.z || 0)) < 2.4,
    );
    const motorcadePoints = [];
    for (const car of cars) {
      if (car.cv !== undefined && vectorLength(car.x - tram.x, car.y - tram.y) < 110) {
        for (let reach = -car.hl; reach < 30 + car.v * 2.2; reach += 2.5) {
          const point = routePoint(car, max(0, car.s + reach));
          if (vectorLength(point[0] - tram.x, point[1] - tram.y) < range + 9) {
            motorcadePoints.push(point);
          }
        }
      }
    }
    const futurePoints = [];
    for (const car of nearCars) {
      if (car.v > 1) {
        for (const seconds of [0.5, 1, 1.6]) {
          const ahead = car.hl + car.v * seconds;
          if (car.q && ahead > car.q.d + car.hl) {
            break;
          }
          futurePoints.push(routePoint(car, car.s + ahead));
        }
      }
    }
    if (!nearCars.length && !motorcadePoints.length) {
      return clearDistance;
    }
    for (let distance = 1; distance < range; distance += 1.6) {
      const tramPoint = trams.at(tram, tram.s + distance);
      for (const point of futurePoints) {
        const dx = point[0] - tramPoint[0];
        const dy = point[1] - tramPoint[1];
        if (dx * dx + dy * dy < 4.4) {
          return distance - 3;
        }
      }
      if (distance > 4 + (tram.v * tram.v) / 5) {
        for (const point of motorcadePoints) {
          const dx = point[0] - tramPoint[0];
          const dy = point[1] - tramPoint[1];
          if (dx * dx + dy * dy < 6.2 && abs(point[3] * tram.hx + point[4] * tram.hy) < 0.85) {
            return distance - 1.5;
          }
        }
      }
      for (const car of nearCars) {
        for (let i = 0; i < car.bd.L.length; i += 2) {
          const dx = car.bd.L[i] - tramPoint[0];
          const dy = car.bd.L[i + 1] - tramPoint[1];
          if (dx * dx + dy * dy < (1.48 + car.wd) ** 2) {
            return distance - car.wd;
          }
        }
      }
    }
    return clearDistance;
  };
  const isSpotFree = (x, y) => !cars.some((car) => vectorLength(car.x - x, car.y - y) < 9 + car.bus);
  const resetTraffic = () => {
    graph.clearJunctions();
    spawner.reset();
  };

  let lastCount = 0;
  const step = (dt) => {
    if (lastCount && !cars.length) {
      resetTraffic();
    }
    for (let remaining = dt; remaining > 0.0001; remaining -= 0.034) {
      tick(min(remaining, 0.034));
    }
    lastCount = cars.length;
  };
  return {
    get want() {
      return traffic.wantedCars;
    },
    step,
    reset: resetTraffic,
    block: tramBlockDistance,
    free: isSpotFree,
    edges: graph.roadEdges,
    ins: graph.inArcs,
    arcOf: graph.arcOf,
    lane: laneOf,
    con: connectors.connectLanes,
    outs: graph.outArcs,
    add: addCar,
    clus: graph.junctionCluster,
    headAt: headingAtEnd,
    pos: routePoint,
    at: samplePath,
    kill: spawner.removeCar,
    curOf: currentPath,
    get warm() {
      return traffic.isWarm;
    },
    get T() {
      return traffic.simTime;
    },
  };
}

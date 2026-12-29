import { vectorLength } from '../../shared/math/vector-length.js';
import { trafficLightState } from './signals.js';
import { createBodyCollector } from './cars/bodies.js';
import { advanceCar, currentPath, routePoint } from './cars/car-position.js';
import { createCar } from './cars/car-record.js';
import { createConnectors } from './cars/connectors.js';
import { createDriver } from './cars/driver.js';
import { createLanePaths } from './cars/lane-paths.js';
import { samplePath } from './cars/path-geometry.js';
import { createRoadGraph, headingAtEnd } from './cars/road-graph.js';
import { createRoutePlanner } from './cars/route-planner.js';
import { createSpawner } from './cars/spawner.js';
import { openTramDoorZones, tramBlockDistance } from './cars/tram-surroundings.js';
import { createWalkerCollector } from './cars/walkers-ahead.js';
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
  const { city, cars } = world;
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
    bodies: [],
    walkers: [],
    bystanders: [],
    tramDoorZones: [],
  };
  const graph = createRoadGraph({ traffic, nodeIndex: env.nodeIx });
  const laneOf = createLanePaths({ traffic, graph, signals: env.SG, city });
  const connectors = createConnectors({ traffic, graph });
  const extendRoute = createRoutePlanner({ traffic, world, graph, laneOf, connectors });
  const addCar = (lane, s, options) => createCar(traffic, world, lane, s, options);
  const spawner = createSpawner({ traffic, world, graph, laneOf, addCar });
  const collectBodies = createBodyCollector(world);
  const collectWalkers = createWalkerCollector(world);
  const driveCar = createDriver({ traffic, world });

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
    traffic.weather = world.currentWeather();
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
    traffic.bodies = collectBodies(trams);
    traffic.walkers = [];
    traffic.bystanders = [];
    collectWalkers(traffic.walkers, traffic.bystanders);
    traffic.tramDoorZones = openTramDoorZones(trams);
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
      driveCar(car, dt);
    }
    for (const car of cars) {
      advanceCar(car, dt);
    }
    spawner.removeFarCars(dt);
  }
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
    block: (tram) => tramBlockDistance(world, tram),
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

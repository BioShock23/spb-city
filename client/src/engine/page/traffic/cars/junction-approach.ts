import { respectPriority } from './race-rules.ts';
import { vectorLength } from '../../../shared/math/vector-length.ts';
import { trafficLightState } from '../signals.ts';
import { dropPassedGrants, releaseAllGrants } from './junction-grants.ts';
import type { Cluster } from './road-nodes.ts';
import type { CarPath, StopLine } from './path-geometry.ts';
import type { Flag } from '../../../shared/math/scalar.ts';
import type { TrafficCar } from './car-record.ts';
import type { Grant } from './junction-grants.ts';
import type { Road } from '../../../shared/city/decode/roads-and-water.ts';
import type { ExtendRoute } from './route-planner.ts';

const { min, max, abs } = Math;

/** ближайший перекрёсток на маршруте машины */
export interface Junction {
  stop?: boolean;
  entryIndex: number;
  exitIndex: number;
  cluster: Cluster;
  clusters: Set<Cluster>;
  distance: number;
  crossingPaths: CarPath[];
  /** полоса за перекрёстком */
  out: CarPath | null;
  turnAngle: number;
  red: Flag;
  /** расстояние до стоп-линии */
  line: number;
  hasTrafficLight?: Flag;
  greenPhase?: number;
  priority: number;
  /** за перекрёстком нет места */
  full?: Flag;
}

/** передняя машина стоит, не доехав до перекрёстка, и разрешения не имеет: ехать за ней некуда */
export const isLeaderShortOfExit = (car: TrafficCar, clusters: Set<Cluster>, distance: number) => {
  const leader = car.blocker;
  return (
    leader &&
    leader.speed < 1.5 &&
    !(leader.grants && leader.grants.some((grant: Grant) => clusters.has(grant.cluster))) &&
    vectorLength(leader.x! - car.x, leader.y! - car.y) < distance + car.halfLength + (leader.halfLength || 6)
  );
};

/** ближайший перекрёсток, разрешения на который ещё нет: расстояние до него, пути через него и выезд */
const nextJunction = (car: TrafficCar) => {
  let distance = -car.routeDistance - car.halfLength;
  for (let i = 0; i < car.route.length; i++) {
    const path = car.route[i];
    if (path.cluster && distance + path.len > 0 && !car.grants.some((grant: Grant) => grant.cluster === path.cluster)) {
      const crossingPaths = [];
      const clusters = new Set<Cluster>();
      let j = i;
      for (; j < car.route.length; j++) {
        const piece = car.route[j];
        if (piece.cluster) {
          crossingPaths.push(piece);
          clusters.add(piece.cluster);
        } else if (
          !piece.isConnector &&
          j < car.route.length - 1 &&
          (piece.len < car.halfLength * 2 + 2.5 || (piece.len < 25 && !piece.stopLines.length && clusters.has(car.route[j + 1].cluster!)))
        ) {
          crossingPaths.push(piece);
        } else if (piece.isConnector && !piece.cluster) {
          crossingPaths.push(piece);
        } else {
          break;
        }
      }
      return {
        entryIndex: i,
        cluster: path.cluster,
        clusters,
        distance,
        crossingPaths,
        out: car.route[j] || null,
        exitIndex: j,
        turnAngle: -0,
        red: 0,
        line: -0,
        hasTrafficLight: undefined,
        greenPhase: undefined,
        priority: -0,
        full: undefined,
      };
    }
    distance += path.len;
  }
  return null;
};

/** возвращает разрешения, если машина застряла перед въездом, чтобы не держать остальных */
const giveUpStalledGrants = (car: TrafficCar) => {
  let toEntry = -car.routeDistance - car.halfLength;
  let i = 0;
  for (; i < car.route.length && !car.grants.some((grant: Grant) => grant.crossingPaths[0] === car.route[i]);) {
    toEntry += car.route[i++].len;
  }
  if (toEntry > -0.5 && (car.stoppedTime > 2.5 || isLeaderShortOfExit(car, new Set(car.grants.map((grant: Grant) => grant.cluster)), toEntry))) {
    releaseAllGrants(car);
  }
};

/** находит стоп-линии перед перекрёстком и решает, горит ли машине красный */
const readTrafficLights = (car: TrafficCar, junction: Junction, time: number) => {
  let base = -car.routeDistance - car.halfLength;
  let stopLines: StopLine[] | null = null;
  for (let i = 0; i <= junction.entryIndex + 1 && i < car.route.length; i++) {
    const pathStops = car.route[i].stopLines;
    for (let j = 0; j < pathStops.length; j++) {
      const stopS = pathStops[j][0];
      const phase = pathStops[j][1];
      const distance = base + stopS;
      if (distance > -1.4 && distance < junction.distance + 6 && distance > junction.distance - 30) {
        (stopLines || (stopLines = [])).push([distance, phase]);
      }
    }
    base += car.route[i].len;
  }
  if (!stopLines) {
    return;
  }
  stopLines.sort((first, second) => first[0] - second[0]);
  const farthest = stopLines[stopLines.length - 1][0];
  const lastGroup = stopLines.filter((stopLine) => stopLine[0] > farthest - 14);
  const nearest = lastGroup[0];
  junction.hasTrafficLight = 1;
  junction.greenPhase = 1 - nearest[1];
  junction.line = min(junction.distance, nearest[0]);
  for (const [distance, phase] of lastGroup) {
    if (abs(((((phase - nearest[1]) % 1) + 1.5) % 1) - 0.5) > 0.1) {
      continue;
    }
    const lightState = trafficLightState(time, phase);
    if (lightState != 2 && (car.speed < 3 || !(car.speed * car.speed > 2 * (lightState ? 4.2 : 7) * max(0.05, distance)))) {
      junction.red = 1;
    }
  }
};

/** кто проезжает первым: кортеж, главная дорога, едущий прямо, давно ждущий */
const crossingPriority = (car: TrafficCar, junction: Junction, road: Road) =>
  (car.convoyPlace !== undefined ? 99 - car.convoyPlace : 0) +
  (4 - road.roadClass) * 1.2 +
  (abs(junction.turnAngle) < 0.5 ? 1.4 : junction.turnAngle < 0 ? 0.9 : 0) +
  min(9, car.junctionWaitTime * 0.35) +
  car.colorSeed * 0.2;

/** подводит машину к перекрёстку: достраивает маршрут и собирает сведения о ближайшем перекрёстке */
const approachJunction = (car: TrafficCar, extendRoute: ExtendRoute, time: number) => {
  extendRoute(car, 55 + car.speed * 3);
  if (car.grants.length) {
    dropPassedGrants(car);
  }
  if (
    car.grants.length &&
    car.speed < 0.3 &&
    car.stoppedTime > 1.5 &&
    car.convoyPlace === undefined &&
    !car.grants.some((grant: Grant) => grant.crossingPaths.includes(car.currentPath))
  ) {
    giveUpStalledGrants(car);
  }
  const junction = (car.nextJunction = nextJunction(car));
  if (!junction) {
    return;
  }
  const firstPath = junction.crossingPaths[0];
  const approach = car.route[junction.entryIndex - 1];
  const road = approach ? approach.a.r : firstPath.a.r;
  junction.turnAngle = firstPath.turn || 0;
  junction.red = 0;
  junction.line = junction.distance;
  readTrafficLights(car, junction, time);
  junction.priority = crossingPriority(car, junction, road);
  if (car.routeSeed != null) respectPriority(car, junction, approach, time);
};

/** готовит машины к ближайшим перекрёсткам и возвращает, кто у какого ждёт */
export const approachJunctions = (cars: TrafficCar[], extendRoute: ExtendRoute, time: number) => {
  const waitingByCluster = new Map<Cluster, TrafficCar[]>();
  for (const car of cars) {
    approachJunction(car, extendRoute, time);
    const junction = car.nextJunction;
    if (junction && junction.distance < (car.speed * car.speed) / 3.2 + 34) {
      for (const cluster of junction.clusters) {
        const queue = waitingByCluster.get(cluster);
        if (queue) {
          queue.push(car);
        } else {
          waitingByCluster.set(cluster, [car]);
        }
      }
    }
  }
  return waitingByCluster;
};

/** между пересчётами расстояние до перекрёстка убывает само */
export const coastToJunctions = (cars: TrafficCar[], dt: number) => {
  for (const car of cars) {
    if (car.nextJunction) {
      car.nextJunction.distance -= car.speed * dt;
      car.nextJunction.line -= car.speed * dt;
    }
  }
};

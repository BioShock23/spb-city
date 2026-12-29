import { vectorLength } from '../../../shared/math/vector-length.js';
import { trafficLightState } from '../signals.js';
import { dropPassedGrants, releaseAllGrants } from './junction-grants.js';

const { min, max, abs } = Math;

/** передняя машина стоит, не доехав до перекрёстка, и разрешения не имеет: ехать за ней некуда */
export const isLeaderShortOfExit = (car, clusters, distance) => {
  const leader = car.bk;
  return (
    leader &&
    leader.v < 1.5 &&
    !(leader.gr && leader.gr.some((grant) => clusters.has(grant.cl))) &&
    vectorLength(leader.x - car.x, leader.y - car.y) < distance + car.hl + (leader.hl || 6)
  );
};

/** ближайший перекрёсток, разрешения на который ещё нет: расстояние до него, пути через него и выезд */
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

/** возвращает разрешения, если машина застряла перед въездом, чтобы не держать остальных */
const giveUpStalledGrants = (car) => {
  let toEntry = -car.s - car.hl;
  let i = 0;
  for (; i < car.rt.length && !car.gr.some((grant) => grant.Z[0] === car.rt[i]);) {
    toEntry += car.rt[i++].len;
  }
  if (toEntry > -0.5 && (car.ws > 2.5 || isLeaderShortOfExit(car, new Set(car.gr.map((grant) => grant.cl)), toEntry))) {
    releaseAllGrants(car);
  }
};

/** находит стоп-линии перед перекрёстком и решает, горит ли машине красный */
const readTrafficLights = (car, junction, time) => {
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
  if (!stopLines) {
    return;
  }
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
};

/** кто проезжает первым: кортеж, главная дорога, едущий прямо, давно ждущий */
const crossingPriority = (car, junction, road) =>
  (car.cv !== undefined ? 99 - car.cv : 0) +
  (4 - road.c) * 1.2 +
  (abs(junction.t) < 0.5 ? 1.4 : junction.t < 0 ? 0.9 : 0) +
  min(9, car.wq * 0.35) +
  car.c * 0.2;

/** подводит машину к перекрёстку: достраивает маршрут и собирает сведения о ближайшем перекрёстке */
const approachJunction = (car, extendRoute, time) => {
  extendRoute(car, 55 + car.v * 3);
  if (car.gr.length) {
    dropPassedGrants(car);
  }
  if (car.gr.length && car.v < 0.3 && car.ws > 1.5 && car.cv === undefined && !car.gr.some((grant) => grant.Z.includes(car.cp))) {
    giveUpStalledGrants(car);
  }
  const junction = (car.q = nextJunction(car));
  if (!junction) {
    return;
  }
  const firstPath = junction.Z[0];
  const approach = car.rt[junction.i - 1];
  const road = approach ? approach.a.r : firstPath.a.r;
  junction.t = firstPath.turn || 0;
  junction.red = 0;
  junction.line = junction.d;
  readTrafficLights(car, junction, time);
  junction.pr = crossingPriority(car, junction, road);
};

/** готовит машины к ближайшим перекрёсткам и возвращает, кто у какого ждёт */
export const approachJunctions = (cars, extendRoute, time) => {
  const waitingByCluster = new Map();
  for (const car of cars) {
    approachJunction(car, extendRoute, time);
    const junction = car.q;
    if (junction && junction.d < (car.v * car.v) / 3.2 + 34) {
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
  return waitingByCluster;
};

/** между пересчётами расстояние до перекрёстка убывает само */
export const coastToJunctions = (cars, dt) => {
  for (const car of cars) {
    if (car.q) {
      car.q.d -= car.v * dt;
      car.q.line -= car.v * dt;
    }
  }
};

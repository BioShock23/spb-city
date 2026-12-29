import { vectorLength } from '../../../shared/math/vector-length.js';
import { currentPath } from './car-position.js';
import { isLeaderShortOfExit } from './junction-approach.js';
import { revokeGrant } from './junction-grants.js';
import { createPathConflicts, isBodyOnPaths } from './path-conflicts.js';
import { createTramCrossing } from './tram-crossing.js';

const { cos, min, max } = Math;

/** стоит ли машина в очереди за target: тогда ждать её самой нельзя, иначе встанут обе */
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

/** какие пути перекрёстка машине ещё предстоит проехать */
const remainingGrantPaths = (car, grant) => {
  let i = 0;
  for (; i < grant.Z.length && !car.rt.includes(grant.Z[i]);) {
    i++;
  }
  return grant.Z.slice(max(i, grant.Z.indexOf(currentPath(car))));
};

/** хватит ли машине места за перекрёстком, чтобы не встать на нём */
const hasRoomAfter = (car, junction, cars) => {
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
  return freeRoom - claimedRoom >= car.hl * 2 + 1.6;
};

/** стоящая машина поперёк пути через перекрёсток */
const findBodyInTheWay = (car, junction, cars) => {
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
      return other;
    }
  }
  return null;
};

/** кортеж отбирает разрешение у машины, которая ещё не въехала и успеет остановиться */
const canTakeOverGrant = (other, grant) => {
  if (grant.Z.includes(other.cp) || other.rt.indexOf(grant.Z[0], other.rt.indexOf(other.cp)) <= 0) {
    return false;
  }
  let gap = -other.at - other.hl;
  let i = other.rt.indexOf(other.cp);
  for (; i < other.rt.length && other.rt[i] !== grant.Z[0];) {
    gap += other.rt[i++].len;
  }
  return other.v * other.v < 8 * max(0.2, gap);
};

/** раздаёт разрешения на проезд перекрёстков: по старшинству и только тем, кто никому не помешает */
export function createJunctionPermits({ traffic, world }) {
  const { cars } = world;
  const hasPathConflict = createPathConflicts();
  const findCrossingTram = createTramCrossing(traffic);

  /** машина, которая уже получила разрешение и ещё мешает */
  const findRivalOnJunction = (car, junction, approach) => {
    const isMotorcade = car.cv !== undefined;
    const isPushy = isMotorcade || car.jam;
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
        if (isMotorcade && canTakeOverGrant(other, grant)) {
          revokeGrant(other, grant);
          continue;
        }
        const remainingPaths = remainingGrantPaths(other, grant);
        if (
          !isQueuedBehind(other, car) &&
          !(isPushy && (other.cv !== undefined || (other.v < 0.3 && other.ws > 1.2))) &&
          hasPathConflict(car, junction, approach, other, remainingPaths, grant.st)
        ) {
          return other;
        }
      }
    }
    return null;
  };

  /** ждущая машина, у которой старшинство выше и которая вот-вот поедет наперерез */
  const findSeniorRival = (car, junction, approach, waitingByCluster) => {
    let senior = null;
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
          hasPathConflict(car, junction, approach, rival, rivalJunction.Z, rival.rt[rivalJunction.i - 1])
        ) {
          senior = rival;
          break;
        }
      }
    }
    return senior;
  };

  const waitFor = (car, reason, blocker) => {
    car.why = reason;
    car.bq = blocker;
  };

  /** проверяет препятствия по очереди и записывает в машину первое найденное */
  const mayCross = (car, junction, approach, waitingByCluster) => {
    const isMotorcade = car.cv !== undefined;
    const rival = findRivalOnJunction(car, junction, approach);
    if (rival) {
      waitFor(car, 'busy', rival);
      return false;
    }
    if (isMotorcade) {
      return true;
    }
    if (!car.jam) {
      if (traffic.flow?.blocked(car, junction) || (junction.out && !hasRoomAfter(car, junction, cars))) {
        car.why = 'full';
        junction.full = 1;
        return false;
      }
      const senior = findSeniorRival(car, junction, approach, waitingByCluster);
      if (senior) {
        waitFor(car, 'yield', senior);
        return false;
      }
    }
    const body = findBodyInTheWay(car, junction, cars);
    if (body) {
      waitFor(car, 'body', body);
      return false;
    }
    const tram = findCrossingTram(car, junction, approach, world.trams());
    if (tram) {
      waitFor(car, 'tram', tram);
      return false;
    }
    return true;
  };

  const grantPassage = (car, junction, approach) => {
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
  };

  return (waitingByCluster) => {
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
      const approach = car.rt[junction.i - 1];
      if (mayCross(car, junction, approach, waitingByCluster)) {
        grantPassage(car, junction, approach);
      }
    }
  };
}

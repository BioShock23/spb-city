import { cityEnabled } from '../../shared/driving/enabled.js';
import { roadNet } from '../../shared/driving/roads.js';
import { vectorLength } from '../../shared/math/vector-length.js';
import { parkingSide } from '../../shared/traffic/lanes.js';
import { laneOffset } from './lanes.js';

const { sin, cos, abs, min, max, random } = Math;

const motorcadeIntervalRange = [200, 420];

const MOTORCADE_FIRST_DELAY = 75;

const MOTORCADE_LEAD_DISTANCE = 300;

const MOTORCADE_SPEED = 16.5;

const MOTORCADE_SPACING = 14;

const motorcadeLineup = [
  [5, 0.9, 1.03, 1.03, 1],
  [0, 0.14, 1.04, 1.13, 1.05],
  [1, 0.15, 1.07, 1.08, 1.05],
  [0, 0.16, 1.05, 1.24, 1.06],
  [1, 0.17, 1.07, 1.08, 1.05],
  [4, 0.18, 0.93, 0.95, 1],
  [7, 0.8, 1.03, 1, 1],
];

/** кортеж: выбор маршрута, появление, уступание дороги */
export function createMotorcade(env) {
  const { traffic, city, cars, player } = env;
  const isMajorRoad = (road, isLoose) =>
    road.roadClass > 0 && road.roadClass < 3 && road.w >= (isLoose ? 7 : 9) && road.points.length >= 4 && !env.shut(road);
  let countdown = MOTORCADE_FIRST_DELAY;
  let motorcade = null;
  let isAnnounced = 0;
  const roadRank = (road) =>
    [0, 1.5, 0.9][road.roadClass] +
    min(0.8, road.w / 22) +
    (road.nameIndex && city.names[road.nameIndex - 1] == 'Невский проспект' ? 2 : 0);
  const arcHeadings = (arc) => {
    const headingForward = traffic.headAt(arc.edge, 1);
    const headingBackward = traffic.headAt(arc.edge, -1);
    return arc.direction > 0
      ? [headingBackward, headingForward]
      : [
          [-headingForward[0], -headingForward[1]],
          [-headingBackward[0], -headingBackward[1]],
        ];
  };
  const isAlongTramTrack = (arc) =>
    (arc.isOnTramTrack ??= (() => {
      const lane = traffic.lane(arc, -1);
      let onTrackCount = 0;
      let sampleCount = 0;
      for (let s = 0; s < lane.len; s += 9) {
        const point = traffic.pos(
          {
            route: [lane],
          },
          s,
        );
        sampleCount++;
        if (env.isOnTramTrack(point[0], point[1])) {
          onTrackCount++;
        }
      }
      return onTrackCount > 1 && onTrackCount / sampleCount > 0.3 ? 1 : 0;
    })());
  const adjacentArcs = (arc, isIncoming, isRelaxed) => {
    const node = isIncoming ? arc.from : arc.to;
    const headings = arcHeadings(arc);
    const ownHeading = isIncoming ? headings[0] : headings[1];
    const scored = [];
    for (const other of isIncoming ? traffic.inArcs(node) : traffic.outs(node)) {
      if (
        other.edge === arc.edge ||
        (cityEnabled && !(isIncoming ? roadNet.turn(other, arc) : roadNet.turn(arc, other))) ||
        (isRelaxed ? env.shut(other.r) || other.r.roadClass > 3 || other.r.w < 5 : !isMajorRoad(other.r, 1) || isAlongTramTrack(other))
      ) {
        continue;
      }
      const otherHeadings = arcHeadings(other);
      const otherHeading = isIncoming ? otherHeadings[1] : otherHeadings[0];
      const alignment = ownHeading[0] * otherHeading[0] + ownHeading[1] * otherHeading[1];
      if (alignment >= (isRelaxed ? -0.5 : 0.1)) {
        scored.push([alignment * 3 + roadRank(other.r) + (other.r.nameIndex && other.r.nameIndex === arc.r.nameIndex ? 1.2 : 0), other]);
      }
    }
    return scored;
  };
  const reachableLength = (arc, need, depth, visited) => {
    if (need <= 0 || !depth || visited.has(arc)) {
      return 0;
    }
    visited.add(arc);
    let longest = 0;
    for (const [, following] of adjacentArcs(arc)) {
      longest = max(longest, min(need, following.len + reachableLength(following, need - following.len, depth - 1, visited)));
      if (longest >= need) {
        break;
      }
    }
    return longest;
  };
  const bestAdjacentArc = (arc, isIncoming) => {
    let bestScore = -9;
    let bestArc = null;
    for (const [score, candidate] of adjacentArcs(arc, isIncoming)) {
      const total = score + (isIncoming ? 0 : reachableLength(candidate, 700, 40, new Set([arc])) / 100);
      if (total > bestScore) {
        bestScore = total;
        bestArc = candidate;
      }
    }
    if (!bestArc && !isIncoming) {
      for (const [score, candidate] of adjacentArcs(arc, 0, 1)) {
        if (score > bestScore) {
          bestScore = score;
          bestArc = candidate;
        }
      }
    }
    return bestArc;
  };
  const dismissMotorcade = () => {
    for (const car of cars) {
      if (car.sirenYield) {
        car.sirenYield = null;
        car.targetShift = 0;
        car.isJammed = 0;
      }
    }
    motorcade = null;
    env.siren(null, 1000000000);
    countdown = motorcadeIntervalRange[0] + random() * (motorcadeIntervalRange[1] - motorcadeIntervalRange[0]);
  };
  function startMotorcade(isFacingPlayer, searchRadius = 170, leadDistance = MOTORCADE_LEAD_DISTANCE) {
    if (motorcade) {
      for (let i = cars.length - 1; i >= 0; i--) {
        if (cars[i].convoyPlace !== undefined) {
          traffic.kill(i);
        }
      }
      dismissMotorcade();
    }
    let bestScore = isFacingPlayer ? 170 : 110;
    let bestEdge = null;
    for (const road of env.roads()) {
      if (isMajorRoad(road) && roadNet.directions(road).length) {
        for (const edge of traffic.edges(road)) {
          for (let s = 0; s <= edge.len; s += 20) {
            const arc = traffic.arcOf(edge, roadNet.permits(edge.r, 1) ? 1 : -1);
            const lane = traffic.lane(arc, -1);
            const point = traffic.pos(
              {
                route: [lane],
              },
              min(s, lane.len),
            );
            const distance = vectorLength(point[0] - player.x, point[1] - player.y);
            const score = distance - roadRank(road) * 22;
            if (distance < searchRadius && score < bestScore && edge.len > 25 && !isAlongTramTrack(arc)) {
              bestScore = score;
              bestEdge = edge;
            }
          }
        }
      }
    }
    if (!bestEdge) {
      return false;
    }
    const heading = traffic.headAt(bestEdge, 1);
    const againstView = heading[0] * sin(player.yaw) + heading[1] * cos(player.yaw) > 0 ? -1 : 1;
    const preferred = isFacingPlayer ? againstView : -againstView;
    for (const direction of roadNet.directions(bestEdge.r, preferred)) {
      const arc = traffic.arcOf(bestEdge, direction);
      let approachLength = arc.len / 2;
      const arcs = [arc];
      for (; approachLength < leadDistance + MOTORCADE_SPACING * motorcadeLineup.length && arcs.length < 40;) {
        const previousArc = bestAdjacentArc(arcs[0], 1);
        if (!previousArc || arcs.includes(previousArc)) {
          break;
        }
        arcs.unshift(previousArc);
        approachLength += previousArc.len;
      }
      if (approachLength < 150 || reachableLength(arc, 400, 40, new Set()) < 120) {
        continue;
      }
      const nextByArc = new Map();
      const followRoute = (lane) => {
        const arc = lane.a;
        if (!nextByArc.has(arc)) {
          const index = arcs.indexOf(arc);
          nextByArc.set(arc, index >= 0 && index < arcs.length - 1 ? arcs[index + 1] : bestAdjacentArc(arc));
        }
        const following = nextByArc.get(arc);
        return following ? [following, 0] : null;
      };
      const route = [traffic.lane(arcs[0], -1)];
      const routeLength = () => route.reduce((total, path) => total + path.len, 0);
      for (let i = 1; i < arcs.length; i++) {
        const lane = traffic.lane(arcs[i], -1);
        route.push(traffic.connectLanes(route[route.length - 1], lane), lane);
      }
      let centerS = 0;
      const centerIndex = route.indexOf(traffic.lane(arc, -1));
      for (let i = 0; i < centerIndex; i++) {
        centerS += route[i].len;
      }
      centerS += route[centerIndex].len / 2;
      const leadS = max(MOTORCADE_SPACING * motorcadeLineup.length + 4, centerS - leadDistance);
      if (routeLength() < leadS + 4) {
        continue;
      }
      const convoy = motorcadeLineup.map(([model, color, bigScale, longScale, wideScale], place) => {
        const placeS = leadS - place * MOTORCADE_SPACING;
        const car = traffic.add(route[0], 0, {
          kind: model,
          colorSeed: color,
          convoyPlace: place,
          big: bigScale,
          long: longScale,
          wide: wideScale,
          halfLength: (model == 4 ? 2.75 : model == 5 || model == 7 ? 2.3 : 2.25) * bigScale * longScale,
          halfWidth: 0.95 * bigScale * wideScale + (model == 4 ? 0.05 : 0),
        });
        let s = placeS;
        let i = 0;
        for (; s > route[i].len;) {
          s -= route[i].len;
          i++;
        }
        car.route = route.slice(max(0, i - 2));
        for (let j = max(0, i - 2); j < i; j++) {
          s += route[j].len;
        }
        car.routeDistance = s;
        car.next = followRoute;
        car.convoySpeed = MOTORCADE_SPEED;
        car.speed = MOTORCADE_SPEED * 0.8;
        return car;
      });
      for (let i = cars.length - 1; i >= 0; i--) {
        if (
          convoy.some((car) => {
            const point = traffic.pos(car, car.routeDistance);
            return (
              vectorLength(point[0] - cars[i].x, point[1] - cars[i].y) < 9 ||
              ([12, 24, 36, 48].some((ahead) => {
                const point = traffic.pos(convoy[0], convoy[0].routeDistance + ahead);
                return vectorLength(point[0] - cars[i].x, point[1] - cars[i].y) < 7;
              }) &&
                vectorLength(cars[i].x - player.x, cars[i].y - player.y) > 210)
            );
          })
        ) {
          traffic.kill(i);
        }
      }
      cars.push(...convoy);
      {
        const heading = arcHeadings(arc)[0];
        let escortedCount = cars.filter(
          (car) =>
            car.convoyPlace === undefined &&
            !car.bus &&
            sin(car.yaw) * heading[0] + cos(car.yaw) * heading[1] > 0.5 &&
            (car.x - player.x) * heading[0] + (car.y - player.y) * heading[1] < -20 &&
            vectorLength(car.x - player.x, car.y - player.y) < 150,
        ).length;
        for (
          let offset = 145, attempts = 0;
          offset < leadDistance - 70 && escortedCount < 5 && attempts < 40;
          offset += 14 + random() * 7, attempts++
        ) {
          let s = leadS + offset;
          let i = 0;
          for (; i < route.length && s > route[i].len;) {
            s -= route[i++].len;
          }
          const path = route[i];
          if (!path) {
            break;
          }
          if (path.cluster || path.isConnector || s < 4 || s > path.len - 6) {
            continue;
          }
          const filler = traffic.add(traffic.lane(path.a, 0), s);
          if (!(
            vectorLength(filler.x - player.x, filler.y - player.y) < 70 ||
            cars.some((car) => vectorLength(car.x - filler.x, car.y - filler.y) < 8) ||
            env.isOnTramTrack(filler.x, filler.y)
          )) {
            filler.savedSpeedFactor = filler.speedFactor;
            filler.speedFactor *= 0.45;
            filler.speed = 6;
            cars.push(filler);
            escortedCount++;
          }
        }
      }
      motorcade = {
        convoy,
        elapsed: 0,
        stuck: 0,
      };
      isAnnounced = 0;
      return true;
    }
    return false;
  }
  const pullOverShift = (car) => {
    const lane = car.currentPath;
    if (lane.isConnector || lane.laneIndex < 0) {
      return [0, 1];
    }
    const road = lane.a.r;
    const laneOffset2 = laneOffset(road, lane.a.direction, lane.laneIndex) * lane.a.direction;
    const parkingSide2 = parkingSide(road);
    const halfWidth = road.w / 2;
    const side = road.isOneWay && laneOffset2 > 1 ? -1 : 1;
    const sideCode = side * (road.isOneWay ? -1 : -lane.a.direction);
    const hasParking = parkingSide2 == 2 || parkingSide2 == sideCode;
    const maxOffset = halfWidth - (hasParking ? 2.1 : side < 0 ? 0.5 : 0.12) - car.halfWidth;
    const laneFromCurb = road.isOneWay ? (side > 0 ? lane.laneIndex : lane.a.laneCount - 1 - lane.laneIndex) : lane.laneIndex;
    const target = max(abs(laneOffset2), maxOffset - laneFromCurb * 2.28);
    return [(target - abs(laneOffset2)) * side, target - car.halfWidth > 1.15];
  };
  const isBehindPlayer = (car) => (car.x - player.x) * sin(player.yaw) + (car.y - player.y) * cos(player.yaw) < 0;
  function stepMotorcade(dt) {
    if (!motorcade) {
      if (!env.ok()) {
        return;
      }
      if ((countdown -= dt) < 0) {
        countdown = 30;
        if (vectorLength(player.x - 900, player.y + 500) < 4600 && traffic.warm) {
          startMotorcade();
        }
      }
      return;
    }
    const convoy = (motorcade.convoy = motorcade.convoy.filter((car) => cars.includes(car)));
    motorcade.elapsed += dt;
    if (!convoy.length) {
      return dismissMotorcade();
    }
    const leader = convoy[0];
    const tail = convoy[convoy.length - 1];
    const corridor = [];
    for (const car of convoy) {
      for (
        let reach = car === tail ? -10 : 0,
          i = convoy.indexOf(car),
          maxReach = i ? max(22, min(130, vectorLength(convoy[i - 1].x - car.x, convoy[i - 1].y - car.y))) : 130;
        reach < maxReach;
        reach += 3
      ) {
        const point = traffic.pos(car, max(0, car.routeDistance + reach));
        corridor.push(point[0], point[1], point[2], reach);
      }
    }
    for (const car of cars) {
      if (car.convoyPlace !== undefined) {
        continue;
      }
      let isInCorridor = 0;
      if (abs(car.x - leader.x) < 190 && abs(car.y - leader.y) < 190) {
        const margin = car.r.w / 2 + 3;
        for (let i = 0; i < corridor.length; i += 4) {
          if (
            abs(corridor[i] - car.x) < margin &&
            abs(corridor[i + 1] - car.y) < margin &&
            abs(corridor[i + 2] - car.z) < 2.5 &&
            vectorLength(corridor[i] - car.x, corridor[i + 1] - car.y) < margin
          ) {
            isInCorridor = 1;
            break;
          }
        }
      }
      if (isInCorridor) {
        const pullOver = car.currentPath.isConnector ? null : pullOverShift(car);
        if (!car.sirenYield) {
          car.sirenYield = {
            elapsed: 0,
          };
        }
        if (car.savedSpeedFactor) {
          car.speedFactor = car.savedSpeedFactor;
          car.savedSpeedFactor = 0;
        }
        car.sirenYield.elapsed = 0;
        if (pullOver) {
          car.sirenYield.run =
            car.isJammed ||
            (!pullOver[1] && cos(car.yaw - leader.yaw) > 0.5) ||
            vectorLength(car.x - player.x, car.y - player.y) < (car.bus ? 26 : 13);
          if (car.sirenYield.run && car.speed < 1) {
            car.isJammed = 1;
          }
          if (!car.sirenYield.run) {
            car.targetShift = pullOver[0] + (motorcade.stuck > 5 && car === leader.blocker ? 0.4 : 0);
          }
        } else {
          car.sirenYield.run = 1;
        }
      } else if (car.sirenYield && (car.sirenYield.elapsed += dt) > 1.2 + car.colorSeed * 2) {
        car.sirenYield = null;
        car.targetShift = 0;
        car.isJammed = 0;
      }
    }
    motorcade.stuck = leader.speed < 0.8 ? motorcade.stuck + dt : 0;
    for (const car of convoy) {
      car.stuckTime = car.speed < 0.8 ? (car.stuckTime || 0) + dt : 0;
      const blocker = car.blocker;
      if (car.stuckTime > 1 && blocker && blocker.currentPath && blocker.convoyPlace === undefined) {
        let current = blocker;
        for (let i = 0; current && i < 14 && current.currentPath && current.convoyPlace === undefined; i++) {
          current.isJammed = 1;
          current.sirenYield = {
            elapsed: 0,
            run: 1,
          };
          const ahead = current.speed < 1 && current.blocker;
          if (ahead && ahead.currentPath && ahead.convoyPlace === undefined && cos(ahead.yaw - current.yaw) < -0.5) {
            current.targetShift = max(current.targetShift, 0.6);
          }
          current = current.speed < 1 && current.blocker;
        }
        if (car.stuckTime > 5 && vectorLength(blocker.x - player.x, blocker.y - player.y) > (isBehindPlayer(blocker) ? 40 : 170)) {
          const index = cars.indexOf(blocker);
          if (index >= 0) {
            traffic.kill(index);
          }
        }
      }
    }
    let recentGap = 0;
    for (let i = convoy.length - 1; i >= 0; i--) {
      const gap = i ? vectorLength(convoy[i].x - convoy[i - 1].x, convoy[i].y - convoy[i - 1].y) : 0;
      convoy[i].convoySpeed = MOTORCADE_SPEED * (recentGap > 27 ? max(0.15, 1 - (recentGap - 27) / 38) : gap > 24 ? 1.25 : 1);
      recentGap = max(gap, recentGap * 0.8);
    }
    let nearestDistance = 1000000000;
    let nearestCar = null;
    for (const car of convoy) {
      const distance = vectorLength(car.x - player.x, car.y - player.y);
      if (distance < nearestDistance) {
        nearestDistance = distance;
        nearestCar = car;
      }
    }
    env.siren(nearestCar, motorcade.stuck > 8 ? 1000000000 : nearestDistance);
    if (nearestDistance < 75 && !isAnnounced) {
      isAnnounced = 1;
      env.say('Кортеж. Весь город подождёт');
    }
    if (
      motorcade.elapsed > 12 &&
      (nearestDistance > 470 ||
        (motorcade.elapsed > 240 && nearestDistance > 200) ||
        (motorcade.stuck > 40 && nearestDistance > 60 && convoy.every(isBehindPlayer)) ||
        ((leader.gone || (leader.end && leader.speed < 0.5)) && nearestDistance > 150))
    ) {
      for (let i = cars.length - 1; i >= 0; i--) {
        if (cars[i].convoyPlace !== undefined) {
          traffic.kill(i);
        }
      }
      dismissMotorcade();
    }
  }
  return {
    start: startMotorcade,
    step: stepMotorcade,
    get on() {
      return motorcade && motorcade.convoy;
    },
    get wait() {
      return countdown;
    },
    set wait(seconds) {
      countdown = seconds;
    },
    lights: (uniform) => {
      if (!motorcade || !motorcade.convoy.length) {
        uniform.set(0, 1000000, 0, 1000000);
        return;
      }
      const leader = motorcade.convoy[0];
      const tail = motorcade.convoy[motorcade.convoy.length - 1];
      uniform.set(leader.x, -leader.y, tail.x, -tail.y);
    },
  };
}

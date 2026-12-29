import { clamp } from '../../../shared/math/scalar.js';
import { samplePath } from './path-geometry.js';
import { headingAtEnd } from './road-graph.js';

const { atan2, min, max, abs, random, PI } = Math;

const weightByRoadClass = [1.7, 1.5, 1, 0.3, 0.6];

/** выбирает, куда машина поедет дальше, и достраивает её маршрут */
export function createRoutePlanner({ traffic, world, graph, laneOf, connectors }) {
  const { arcOf, outArcs, junctionSetback, junctionCluster, innerCluster, isDeadEndArc } = graph;

  const isCrowded = (arc) => ((traffic.arcLoad.get(arc) || 0) * 9) / (arc.len * arc.n + 12) > 0.5;

  /** привлекательность поворота: прямо и по той же улице охотнее, из неудобной полосы и в тупик почти никогда */
  const turnWeight = (car, lane, option, turnAngle) => {
    const arc = lane.a;
    let weight = weightByRoadClass[option.r.c];
    if (abs(turnAngle) < 0.5) {
      weight *= 3.2;
    }
    if (arc.r.nm && arc.r.nm == option.r.nm) {
      weight *= 1.6;
    }
    if (isDeadEndArc(option)) {
      weight *= 0.0005;
    }
    if (turnAngle < -0.5 && lane.ln > 0) {
      weight *= 0.02;
    }
    if (turnAngle > 0.5 && lane.ln < arc.n - 1) {
      weight *= 0.02;
    }
    if (car.bus && (option.r.c > 2 || option.r.w < 8)) {
      weight *= 0.01;
    }
    if (isCrowded(option)) {
      weight *= 0.05;
    }
    return weight;
  };

  const chooseNextArc = (car, lane) => {
    const arc = lane.a;
    const options = outArcs(arc.to).filter((option) => option.e !== arc.e && !world.isRoadShut(option.r));
    const endSample = samplePath(lane, lane.len);
    let totalWeight = 0;
    let fallbackTurn = null;
    const weighted = [];
    for (const option of options) {
      const edge = option.e;
      const heading = headingAtEnd(edge, option.d > 0 ? -1 : 1);
      const hx = heading[0] * option.d;
      const hy = heading[1] * option.d;
      const turnCos = endSample[3] * hx + endSample[4] * hy;
      const turnSin = endSample[3] * hy - endSample[4] * hx;
      const turnAngle = atan2(turnSin, turnCos);
      if (turnCos < -0.86) {
        continue;
      }
      if (option.r.c == 4 && arc.r.c != 4 && random() < 0.5 && options.length > 1) {
        fallbackTurn = [option, turnAngle];
        continue;
      }
      totalWeight += turnWeight(car, lane, option, turnAngle);
      weighted.push([totalWeight, option, turnAngle]);
    }
    if (!weighted.length) {
      return fallbackTurn || (arc.r.ow || arc.len < 14 || arc.r.w < 9 ? null : [arcOf(arc.e, -arc.d), PI]);
    }
    const roll = random() * totalWeight;
    return weighted.find((entry) => entry[0] >= roll)?.slice(1) || [weighted[0][1], weighted[0][2]];
  };

  /** номер полосы на следующей дороге: поворот направо в крайнюю правую, налево в левую, прямо в ближайшую */
  const chooseLaneIndex = (lane, nextArc, turnAngle, car) => {
    if (car.cv !== undefined) {
      return -1;
    }
    if (car.bus || nextArc.n < 2 || turnAngle > 2.6 || turnAngle < -0.5) {
      return 0;
    }
    if (turnAngle > 0.5) {
      return nextArc.n - 1;
    }
    const endSample = samplePath(lane, lane.len);
    let bestOffset = 99;
    let bestLane = 0;
    for (let i = 0; i < nextArc.n; i++) {
      const startSample = samplePath(laneOf(nextArc, i), 0);
      const offset = abs((startSample[0] - endSample[0]) * endSample[4] - (startSample[1] - endSample[1]) * endSample[3]);
      if (offset < bestOffset) {
        bestOffset = offset;
        bestLane = i;
      }
    }
    if (!junctionCluster(lane.a.to)) {
      return bestLane;
    }
    const laneCount = lane.a.n;
    const currentLane = max(0, lane.ln);
    return laneCount > nextArc.n
      ? (((currentLane + 0.5) * nextArc.n) / laneCount) | 0
      : clamp(bestLane, currentLane, nextArc.n - laneCount + currentLane);
  };

  /** на составном перекрёстке выбирает следующий короткий участок внутри него */
  const chooseInnerArc = (car, lastLane, innerArc, options) => {
    const heading = headingAtEnd(innerArc.e, innerArc.d);
    const hx = heading[0] * innerArc.d;
    const hy = heading[1] * innerArc.d;
    const endSample = samplePath(lastLane, lastLane.len);
    let totalWeight = 0;
    const weighted = options.map((option) => {
      const optionHeading = headingAtEnd(option.e, option.d > 0 ? -1 : 1);
      const alignment = (hx * optionHeading[0] + hy * optionHeading[1]) * option.d;
      const turnAngle = atan2(
        (endSample[3] * optionHeading[1] - endSample[4] * optionHeading[0]) * option.d,
        (endSample[3] * optionHeading[0] + endSample[4] * optionHeading[1]) * option.d,
      );
      const isWrongLane = (turnAngle > 0.6 && lastLane.ln < lastLane.a.n - 1) || (turnAngle < -0.6 && lastLane.ln > 0);
      const weight =
        (alignment > 0.8 ? 4 : alignment > -0.5 ? 1 : 0.03) *
        ((endSample[3] * optionHeading[0] + endSample[4] * optionHeading[1]) * option.d < -0.7 ? 0.002 : 1) *
        (isDeadEndArc(option) ? 0.0005 : 1) *
        (isWrongLane ? 0.04 : 1) *
        (option.r.c == 4 ? 0.4 : 1) *
        (car.bus && option.r.c > 2 ? 0.02 : 1) *
        (isCrowded(option) ? 0.1 : 1);
      return [(totalWeight += weight), option];
    });
    const roll = random() * totalWeight;
    return weighted.find((entry) => entry[0] >= roll)[1];
  };

  /** проходит составной перекрёсток насквозь: первая дорога за ним и стоп-линии, встреченные внутри */
  const crossInnerArcs = (car, lastLane, firstArc) => {
    const carriedStops = [];
    let nextArc = firstArc;
    const cluster = junctionCluster(lastLane.a.to);
    if (!cluster || car.next) {
      return [nextArc, carriedStops];
    }
    let skippedLength = 0;
    for (; innerCluster(nextArc) === cluster && skippedLength < 40;) {
      const options = outArcs(nextArc.to).filter((option) => option.e !== nextArc.e && !world.isRoadShut(option.r));
      if (!options.length) {
        break;
      }
      const followingArc = chooseInnerArc(car, lastLane, nextArc, options);
      const lane = laneOf(nextArc, 0);
      const baseS = junctionSetback(lastLane.a.e, lastLane.a.d) + skippedLength + junctionSetback(nextArc.e, -nextArc.d);
      for (const [stopS, phase] of lane.sg) {
        carriedStops.push([baseS + stopS, phase]);
      }
      skippedLength += nextArc.len;
      nextArc = followingArc;
    }
    return [nextArc, carriedStops];
  };

  /** достраивает маршрут, пока впереди меньше horizon метров */
  return function extendRoute(car, horizon) {
    let remaining = -car.s;
    for (const path of car.rt) {
      remaining += path.len;
    }
    let guard = 0;
    for (; (remaining < horizon || (!car.next && car.rt[car.rt.length - 1].len < 25)) && guard++ < 14;) {
      const lastLane = car.rt[car.rt.length - 1];
      if (car.end) {
        break;
      }
      const choice = car.next ? car.next(lastLane) : chooseNextArc(car, lastLane);
      if (!choice) {
        car.end = 1;
        break;
      }
      let turnAngle = choice[1];
      const [nextArc, carriedStops] = crossInnerArcs(car, lastLane, choice[0]);
      if (nextArc !== choice[0]) {
        const endSample = samplePath(lastLane, lastLane.len);
        const heading = headingAtEnd(nextArc.e, nextArc.d > 0 ? -1 : 1);
        const hx = heading[0] * nextArc.d;
        const hy = heading[1] * nextArc.d;
        turnAngle = atan2(endSample[3] * hy - endSample[4] * hx, endSample[3] * hx + endSample[4] * hy);
      }
      const nextLane = laneOf(nextArc, chooseLaneIndex(lastLane, nextArc, turnAngle, car));
      const isNewConnector = !connectors.hasConnector(lastLane, nextLane);
      const connector = connectors.connectLanes(lastLane, nextLane);
      if (isNewConnector && carriedStops.length && !lastLane.sg.some(([stopS]) => lastLane.len - stopS < 26)) {
        connector.sg.push([min(0, carriedStops[0][0]), carriedStops[0][1]]);
      }
      car.rt.push(connector, nextLane);
      remaining += connector.len + nextLane.len;
    }
  };
}

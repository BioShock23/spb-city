import { cityEnabled } from '../../../shared/driving/enabled.js';
import { roadNet } from '../../../shared/driving/roads.js';
import { samplePath } from './path-geometry.js';
import { headingAtEnd } from './road-graph.js';

const { atan2, random } = Math;

/** машин на участке уже больше половины того, что он вмещает */
export const isCrowded = (traffic, arc) => ((traffic.arcLoad.get(arc) || 0) * 9) / (arc.len * arc.n + 12) > 0.5;

/** ведёт машину через перекрёсток из нескольких узлов с короткими участками между ними */
export function createClusterCrossing({ traffic, world, graph, laneOf }) {
  const { outArcs, junctionSetback, junctionCluster, innerCluster, isDeadEndArc } = graph;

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
        (isCrowded(traffic, option) ? 0.1 : 1);
      return [(totalWeight += weight), option];
    });
    const roll = random() * totalWeight;
    return weighted.find((entry) => entry[0] >= roll)[1];
  };

  /** проходит составной перекрёсток насквозь: первая дорога за ним и стоп-линии, встреченные внутри */
  return function crossInnerArcs(car, lastLane, firstArc) {
    const carriedStops = [];
    let nextArc = firstArc;
    const cluster = junctionCluster(lastLane.a.to);
    if (!cluster || car.next) {
      return [nextArc, carriedStops];
    }
    let skippedLength = 0;
    for (; innerCluster(nextArc) === cluster && skippedLength < 40;) {
      const options = outArcs(nextArc.to).filter((option) => option.e !== nextArc.e && !world.isRoadShut(option.r) && (!cityEnabled || roadNet.turn(nextArc, option)));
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
}

import { raceOffset } from './race-rules.ts';
import { vectorLength } from '../../../shared/math/vector-length.ts';
import { clamp } from '../../../shared/math/scalar.ts';
import { laneOffset } from '../lanes.ts';
import { createBusStopIndex } from './bus-stop-index.ts';
import { buildPath, offsetEdgeLine, roundCorners, samplePath } from './path-geometry.ts';
import type { SignalPost, TrafficSignals } from '../../../shared/traffic/signals.ts';
import type { TrafficState } from '../cars.ts';
import type { RoadGraph } from './road-graph.ts';
import type { City } from '../../../shared/city/decode.ts';
import type { CarPath } from './path-geometry.ts';
import type { GraphArc } from './road-nodes.ts';

const { abs } = Math;

/** сетка стоп-линий всех светофоров города */
const createStopLineGrid = (stopLines: SignalPost[]) => {
  const stopLineCellKey = (x: number, y: number) => Math.floor(x / 8) * 8191 + Math.floor(y / 8);
  const stopLineGrid = new Map<number, SignalPost[]>();
  for (const stopLine of stopLines) {
    const key = stopLineCellKey(stopLine[0], stopLine[1]);
    if (stopLineGrid.has(key)) {
      stopLineGrid.get(key)!.push(stopLine);
    } else {
      stopLineGrid.set(key, [stopLine]);
    }
  }
  return (x: number, y: number) => stopLineGrid.get(stopLineCellKey(x, y)) || [];
};

interface LanePathsParts {
  nearby?: () => City['roads'];
  traffic: TrafficState;
  graph: RoadGraph;
  signals: Pick<TrafficSignals, 'list' | 'at'>;
  city: City;
}

/** строит полосу направления: линию, стоп-линии светофоров и остановки на ней */
export function createLanePaths({ traffic, graph, signals, city, nearby }: LanePathsParts) {
  const { junctionSetback, innerCluster } = graph;
  const busStopsAlongEdge = createBusStopIndex(city);
  const stopLinesNear = createStopLineGrid(signals.list);

  /** светофоры, поставленные на саму дорогу */
  const addRoadSignals = (lane: CarPath, arc: GraphArc, trimStart: number, trimEnd: number) => {
    const edge = arc.edge;
    const pts = arc.r.points;
    const lengthUpTo = (pointIndex: number) => {
      let total = 0;
      for (let i = edge.a + 1; i <= pointIndex; i++) {
        total += vectorLength(pts[i * 2] - pts[i * 2 - 2], pts[i * 2 + 1] - pts[i * 2 - 1]);
      }
      return total;
    };
    for (const [segmentIndex, segmentOffset, directionMask, setbackForward, setbackBackward, phase] of signals.at.get(arc.r) || []) {
      if (segmentIndex < edge.a || segmentIndex >= edge.b || !(directionMask & (arc.direction > 0 ? 1 : 2))) {
        continue;
      }
      const alongEdge = lengthUpTo(segmentIndex) + segmentOffset;
      const segmentLength =
        vectorLength(pts[segmentIndex * 2 + 2] - pts[segmentIndex * 2], pts[segmentIndex * 2 + 3] - pts[segmentIndex * 2 + 1]) || 1;
      const dirX = ((pts[segmentIndex * 2 + 2] - pts[segmentIndex * 2]) / segmentLength) * arc.direction;
      const dirY = ((pts[segmentIndex * 2 + 3] - pts[segmentIndex * 2 + 1]) / segmentLength) * arc.direction;
      const setback = arc.direction > 0 ? setbackForward : setbackBackward;
      const stopX = pts[segmentIndex * 2] + dirX * arc.direction * segmentOffset - dirX * setback;
      const stopY = pts[segmentIndex * 2 + 1] + dirY * arc.direction * segmentOffset - dirY * setback;
      let stopS = arc.direction > 0 ? alongEdge - setbackForward - trimStart : edge.len - alongEdge - setbackBackward - trimEnd;
      if (stopS > 0 && stopS < lane.len) {
        for (let i = 0; i < 2; i++) {
          const sample = samplePath(lane, clamp(stopS, 0, lane.len));
          const error = (sample[0] - stopX) * dirX + (sample[1] - stopY) * dirY;
          if (abs(error) < 6) {
            stopS -= error;
          }
        }
      }
      lane.stopLines.push([stopS, phase]);
    }
  };

  /** светофоры соседних дорог, чья стоп-линия пересекает полосу */
  const addNearbySignals = (lane: CarPath) => {
    for (const laneSample of lane.samples) {
      for (let cellDx = -1; cellDx < 2; cellDx++) {
        for (let cellDy = -1; cellDy < 2; cellDy++) {
          for (const stopLine of stopLinesNear(laneSample[0] + cellDx * 8, laneSample[1] + cellDy * 8)) {
            const ahead = (stopLine[0] - laneSample[0]) * stopLine[3] + (stopLine[1] - laneSample[1]) * stopLine[4];
            if (
              ahead < 0 ||
              ahead > 1.35 ||
              laneSample[3] * stopLine[3] + laneSample[4] * stopLine[4] < 0.85 ||
              abs((laneSample[0] - stopLine[0]) * stopLine[4] - (laneSample[1] - stopLine[1]) * stopLine[3]) > stopLine[5] ||
              abs(laneSample[2] - stopLine[2]) > 2
            ) {
              continue;
            }
            const stopS = (lane.len * lane.samples.indexOf(laneSample)) / (lane.samples.length - 1) + ahead;
            if (!lane.stopLines.some(([existingS]) => abs(existingS - stopS) < 3)) {
              lane.stopLines.push([stopS, stopLine[6]]);
            }
          }
        }
      }
    }
  };

  const addBusStops = (lane: CarPath, arc: GraphArc, trimStart: number, trimEnd: number) => {
    const edge = arc.edge;
    for (const busStopAlong of busStopsAlongEdge(edge, arc.direction)) {
      const busStopS = arc.direction > 0 ? busStopAlong - trimStart : edge.len - busStopAlong - trimEnd;
      if (busStopS > 16 && busStopS < lane.len - 3) {
        lane.busStops.push(busStopS);
      }
    }
  };

  const buildLane = (arc: GraphArc, laneIndex: number) => {
    const edge = arc.edge;
    const trimStart = junctionSetback(edge, -1);
    const trimEnd = junctionSetback(edge, 1);
    const offset = laneIndex < 0 ? 0 : laneOffset(arc.r, arc.direction, laneIndex);
    const line = offsetEdgeLine(edge, trimStart, edge.len - trimEnd,
      traffic.race && nearby ? raceOffset(arc,laneIndex,offset,nearby) : offset);
    if (arc.direction < 0) {
      line.reverse();
    }
    const lane = buildPath(traffic.nextPathId++, roundCorners(line), {
      a: arc,
      laneIndex,
      cluster: innerCluster(arc) || null,
    });
    lane.stopLines = [];
    addRoadSignals(lane, arc, trimStart, trimEnd);
    if (!lane.cluster) {
      addNearbySignals(lane);
    }
    lane.busStops = [];
    if (arc.r.roadClass && arc.r.roadClass < 3 && !lane.cluster && laneIndex == 0 && lane.len > 30) {
      addBusStops(lane, arc, trimStart, trimEnd);
    }
    return lane;
  };

  /** полоса направления по номеру от края, -1 означает середину проезжей части */
  return (arc: GraphArc, laneIndex: number) => (arc.lanes[laneIndex] ??= buildLane(arc, laneIndex));
}

import { vectorLength } from '../../../shared/math/vector-length.ts';
import { bezierLine, buildPath, connectorSpeedLimits, minTurnRadius, samplePath } from './path-geometry.ts';
import type { CarPath } from './path-geometry.ts';
import type { TrafficState } from '../cars.ts';
import type { RoadGraph } from './road-graph.ts';

const { atan2, min, max, abs } = Math;

const TIGHT_TURN_RADIUS = 5;

const handleFactors = [0.36, 0.5, 0.7, 0.95];

const connectorKey = (fromLane: CarPath, toLane: CarPath) => fromLane.id * 1048576 + toLane.id;

/** дуга поворота между двумя точками: если выходит слишком круто, перебирает более длинные рычаги */
const fitTurnLine = (start: number[], end: number[], crossSine: number, dotCos: number) => {
  const startDir = [start[3], start[4]];
  const endDir = [end[3], end[4]];
  const dx = end[0] - start[0];
  const dy = end[1] - start[1];
  const chord = vectorLength(dx, dy);
  let startHandle = chord * 0.36;
  let endHandle = startHandle;
  if (dotCos < -0.93) {
    startHandle = endHandle = max(4, chord) * 1.25;
  } else if (abs(crossSine) > 0.2) {
    const startReach = (dx * endDir[1] - dy * endDir[0]) / crossSine;
    const endReach = (dx * startDir[1] - dy * startDir[0]) / crossSine;
    if (startReach > 0.5 && endReach > 0.5) {
      startHandle = min(startReach * 0.6, chord);
      endHandle = min(endReach * 0.6, chord);
    } else {
      startHandle = endHandle = chord * 0.45;
    }
  }
  let line = bezierLine(start, startDir, end, endDir, startHandle, endHandle);
  let bestRadius = minTurnRadius(line);
  if (bestRadius < TIGHT_TURN_RADIUS) {
    for (const startFactor of handleFactors) {
      for (const endFactor of handleFactors) {
        const candidate = bezierLine(start, startDir, end, endDir, chord * startFactor, chord * endFactor);
        const radius = minTurnRadius(candidate);
        if (radius > bestRadius * 1.05) {
          bestRadius = radius;
          line = candidate;
        }
      }
    }
  }
  return [line, bestRadius] as const;
};

export type Connectors = ReturnType<typeof createConnectors>;

/** пути через перекрёсток с полосы на полосу, каждый строится один раз */
export function createConnectors({ traffic, graph }: { traffic: TrafficState; graph: RoadGraph }) {
  const connectors = new Map<number, CarPath>();
  const connectLanes = (fromLane: CarPath, toLane: CarPath) => {
    const key = connectorKey(fromLane, toLane);
    let connector = connectors.get(key);
    if (connector) {
      return connector;
    }
    const start = samplePath(fromLane, fromLane.len);
    const end = samplePath(toLane, 0);
    const crossSine = start[3] * end[4] - start[4] * end[3];
    const dotCos = start[3] * end[3] + start[4] * end[4];
    const [line, radius] = fitTurnLine(start, end, crossSine, dotCos);
    connector = buildPath(traffic.nextPathId++, line, {
      isConnector: 1,
      cluster: graph.junctionCluster(fromLane.a.to),
      a: toLane.a,
      laneIndex: toLane.laneIndex,
      fromLane,
      turn: atan2(crossSine, dotCos),
      stopLines: [],
      busStops: [],
    });
    connector!.speedLimits = connectorSpeedLimits(connector!);
    connector!.turnRadius = radius;
    connectors.set(key, connector!);
    return connector!;
  };
  return {
    connectLanes,
    hasConnector: (fromLane: CarPath, toLane: CarPath) => connectors.has(connectorKey(fromLane, toLane)),
  };
}

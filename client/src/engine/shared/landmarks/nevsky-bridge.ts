import { vectorLength } from '../math/vector-length.ts';
import { clamp01, lerp } from '../math/scalar.ts';
import type { City } from '../city/decode.ts';
import type { Road } from '../city/decode/roads-and-water.ts';
import type { Vec2 } from '../math/vec3.ts';

const nevskyBridgeOrigin = [4750.5, -1373.75];

export const nevskyBridgeAxis = [0.92674, 0.3757];

const BRIDGE_RAMP_LENGTH = 174;

const BRIDGE_RAMP_EASE = 50;

const BRIDGE_RAMP_SLOPE = 0.03826;

export const bridgeHeightAtStart = BRIDGE_RAMP_SLOPE * (BRIDGE_RAMP_LENGTH - BRIDGE_RAMP_EASE / 2);

export const bridgeFarEndU = -629.6;

export const BRIDGE_PIER_STEP = 48.43;

export const bridgeFirstPierU = -52;

export const toBridgeLocal = (x: number, y: number): Vec2 => {
  x -= nevskyBridgeOrigin[0];
  y -= nevskyBridgeOrigin[1];
  return [x * nevskyBridgeAxis[0] + y * nevskyBridgeAxis[1], y * nevskyBridgeAxis[0] - x * nevskyBridgeAxis[1]];
};

export const fromBridgeLocal = (u: number, v: number): Vec2 => [
  nevskyBridgeOrigin[0] + nevskyBridgeAxis[0] * u - nevskyBridgeAxis[1] * v,
  nevskyBridgeOrigin[1] + nevskyBridgeAxis[1] * u + nevskyBridgeAxis[0] * v,
];

export const bridgeDeckHeight = (u: number) =>
  u >= BRIDGE_RAMP_LENGTH
    ? 0
    : u > 0
      ? BRIDGE_RAMP_LENGTH - u < BRIDGE_RAMP_EASE
        ? (BRIDGE_RAMP_SLOPE * (BRIDGE_RAMP_LENGTH - u) ** 2) / 2 / BRIDGE_RAMP_EASE
        : BRIDGE_RAMP_SLOPE * (BRIDGE_RAMP_LENGTH - u - BRIDGE_RAMP_EASE / 2)
      : 9 - (9 - bridgeHeightAtStart) * Math.exp((u * BRIDGE_RAMP_SLOPE) / (9 - bridgeHeightAtStart));

export const bridgeDeckWidth = (u: number) =>
  u > 0 ? lerp(17.5, 16.85, u / 181) : u > -363.5 ? lerp(17.5, 17.6, -u / 363.5) : lerp(17.6, 16.4, clamp01((-u - 363.5) / 266));

export const bridgeSideShift = (u: number) => (u > 0 ? 0 : u > -363.4 ? (u / 363.4) * 0.8 : -0.8 - 0.5 * clamp01((-u - 363.4) / 266));

export const bridgePierStations = [
  bridgeFirstPierU,
  ...Array.from(
    {
      length: 11,
    },
    (unused, i) => bridgeFarEndU + BRIDGE_PIER_STEP * (11 - i),
  ),
];

export const bridgeRampFootprint = [
  [-58, -9],
  [172, -9],
  [172, 26.4],
  [-58, 26.4],
]
  .map((corner) => fromBridgeLocal(...(corner as Vec2)))
  .flat();

export const bridgeStairStations = [14, 30.6, 33.8];

const bridgeApproachRoads: [roadClass: number, lanes: number, street: string, coords: number[]][] = [
  [4, 2, 'Заневский проспект', [4713, -1320, 4733.3, -1313.8, 4806.3, -1291.4, 4900.7, -1262.4]],
  [
    4,
    2,
    'Заневский проспект',
    [4900.7, -1262.4, 4905, -1261.3, 4910.6, -1262, 4915.6, -1265.2, 4918.6, -1270, 4919.5, -1276, 4918, -1284, 4912.25, -1290],
  ],
  [
    4,
    1,
    'Заневский проспект',
    [4933, -1344, 4940.2, -1340, 4946, -1336.2, 4951.2, -1332.2, 4955.2, -1328.4, 4985, -1297.8, 4997.2, -1284.6, 5005.5, -1272],
  ],
  [4, 2, 'Малоохтинский проспект', [4659.75, -1175, 4673, -1128, 4677.75, -1112]],
];

/** подъезды, высоты и настилы дорог моста */
export function addBridgeRoads(city: City) {
  const roads = city.roads;
  const isVertexAt = (road: Road, index: number, x: number, y: number) => vectorLength(road.points[index] - x, road.points[index + 1] - y) < 1.2;
  const unused = [];
  let nextIndex = roads.length;
  const snapToRoadVertex = (x: number, y: number) => {
    for (const road of roads) {
      if (road.roadClass < 5 && Math.abs(road.points[0] - x) < 700 && Math.abs(road.points[1] - y) < 700) {
        for (let i = 0; i < road.points.length; i += 2) {
          if (isVertexAt(road, i, x, y)) {
            return [road.points[i], road.points[i + 1]];
          }
        }
      }
    }
    return [x, y];
  };
  for (const [roadClass, lanes, streetName, coords] of bridgeApproachRoads) {
    const points = new Float32Array(coords);
    const last = points.length - 2;
    points.set(snapToRoadVertex(points[0], points[1]), 0);
    points.set(snapToRoadVertex(points[last], points[last + 1]), last);
    if (
      !roads.some(
        (road) =>
          road.isOneWay &&
          isVertexAt(road, 0, points[0], points[1]) &&
          isVertexAt(road, road.points.length - 2, points[last], points[last + 1]),
      )
    ) {
      roads.push({
        roadClass,
        isBridge: false,
        isOneWay: true,
        isOverWater: false,
        w: lanes > 1 ? 7.5 : 5.5,
        laneCount: lanes,
        nameIndex: city.names.indexOf(streetName) + 1,
        points,
        z: null,
        index: nextIndex++,
      });
    }
  }
  const densifyAndLift = (road: Road, stepAt: (u: number) => number, heightAt: (u: number) => number) => {
    const points = road.points;
    const densePoints: number[] = [];
    const heights: number[] = [];
    for (let i = 0; i < points.length; i += 2) {
      const x = points[i];
      const y = points[i + 1];
      densePoints.push(x, y);
      heights.push(heightAt(toBridgeLocal(x, y)[0]));
      if (i + 3 > points.length) {
        break;
      }
      const nextX = points[i + 2];
      const nextY = points[i + 3];
      const steps = Math.ceil(vectorLength(nextX - x, nextY - y) / stepAt((toBridgeLocal(x, y)[0] + toBridgeLocal(nextX, nextY)[0]) / 2));
      for (let k = 1; k < steps; k++) {
        const x2 = lerp(x, nextX, k / steps);
        const y2 = lerp(y, nextY, k / steps);
        densePoints.push(x2, y2);
        heights.push(heightAt(toBridgeLocal(x2, y2)[0]));
      }
    }
    road.points = new Float32Array(densePoints);
    road.z = new Float32Array(heights);
  };
  const rampHeight = (u: number) => Math.min(bridgeDeckHeight(u), 9 * (1 - Math.exp(-Math.max(0, u - bridgeFarEndU) * 0.00764)));
  for (const road of roads) {
    const points = road.points;
    const last = points.length - 2;
    if (points[0] < 4100 || points[0] > 5000 || points[1] < -1700 || points[1] > -1200) {
      continue;
    }
    const [startU, startV] = toBridgeLocal(points[0], points[1]);
    const [endU, endV] = toBridgeLocal(points[last], points[last + 1]);
    if (road.roadClass == 6 && road.isBridge && startU > 10 && startU < 60 && startV > -15 && startV < 32) {
      road.own = 1;
      continue;
    }
    if (!(Math.abs(endU - startU) < 20 || Math.abs(endV - startV) > 6)) {
      if (road.isBridge && road.isOverWater && Math.max(startU, endU) < 8 && startV > -14 && startV < 30) {
        if (road.roadClass < 3) {
          road.in = startV > 8 ? 2 : 1;
          densifyAndLift(road, (u: number) => (u > -110 ? 2.6 : 15), rampHeight);
        } else {
          road.own = 1;
          for (let i = 0; i <= last; i += 2) {
            road.z![i / 2] = rampHeight(toBridgeLocal(points[i], points[i + 1])[0]);
          }
        }
      } else if (
        !road.isBridge &&
        road.roadClass == 1 &&
        Math.min(startU, endU) > -3 &&
        Math.max(startU, endU) < 185 &&
        Math.min(startU, endU) < 3 &&
        startV > -3 &&
        startV < 21
      ) {
        road.in = startV > 8 ? 2 : 1;
        densifyAndLift(road, () => 6, bridgeDeckHeight);
      }
    }
  }
  const addDeck = (width: number, stations: number[][]) =>
    roads.push({
      roadClass: 6,
      isBridge: true,
      isOneWay: false,
      isOverWater: false,
      w: width,
      laneCount: 0,
      nameIndex: 0,
      points: new Float32Array(stations.flatMap((station) => fromBridgeLocal(station[0], station[1]))),
      z: new Float32Array(stations.map((station) => station[2])),
      index: nextIndex++,
      own: 1,
    });
  const profileLine = (fromU: number, toU: number, sideAt: (u: number) => number) => {
    const line: number[][] = [];
    for (let u = fromU; u <= toU + 0.1; u += 6) {
      line.push([u, sideAt(u), bridgeDeckHeight(u)]);
    }
    return line;
  };
  addDeck(
    3.1,
    profileLine(0, 168, () => -7.05),
  );
  addDeck(
    3.1,
    profileLine(0, 168, (u: number) => bridgeDeckWidth(u) + 7.05),
  );
  addDeck(
    6.4,
    profileLine(0, 174, (u: number) => (bridgeDeckWidth(u) + bridgeSideShift(u)) / 2),
  );
  {
    const line: number[][] = [];
    for (let u = bridgeFarEndU + 1; u <= 0.1; u += u > -100 ? 3 : 15) {
      line.push([Math.min(0, u), (bridgeDeckWidth(u) + bridgeSideShift(u)) / 2, rampHeight(u)]);
    }
    line.push([0, 8.75, bridgeDeckHeight(0)]);
    addDeck(6.4, line);
  }
  for (const side of [-10.6, 28.1]) {
    addDeck(2.4, [
      [bridgeStairStations[2] - 1.3, side, bridgeDeckHeight(32)],
      [bridgeStairStations[1], side, bridgeDeckHeight(32)],
      [bridgeStairStations[0], side, 0],
    ]);
  }
}

import { vectorLength } from '../../shared/math/vector-length.js';
import { hash01 } from '../../shared/city/grid.js';
import { laneOffset, lanesPerDirection } from './lanes.js';
import { trafficLightState } from './signals.js';
import { MAX_CARS, carWeight, createSpawnSampler, crowdFactor } from './density.js';
import { clamp } from '../../shared/math/scalar.js';

const CAR_RADIUS = 430;

const carSpeedByClass = [16, 13, 10.5, 7.5, 9];

const { sin: sin, cos: cos, atan2, min: min, max: max, abs: abs, random, sqrt: sqrt, PI: PI } = Math;

const wrapAngle = (angle) => atan2(sin(angle), cos(angle));

export const nodeKey = (x, y) => Math.round(x * 4) * 200003 + Math.round(y * 4);

/** симуляция машин: полосы, перекрёстки, светофоры, обгоны, спавн */
export function createCarTraffic(env) {
  const { C: city, SG: signals, nodeIx: nodeIndex, cars, pl: player } = env;
  let nextId = 1;
  let nextPathId = 1;
  let simTime = 0;
  let resetTime = 0;
  let spawnField = null;
  const sampleSpawnField = createSpawnSampler(CAR_RADIUS - 20, (road) => carWeight(env.C, road), 190);
  let isWarm = 0;
  const roadEdges = (road) => {
    if (road.ed) {
      return road.ed;
    }
    const pts = road.p;
    const pointCount = pts.length / 2;
    const edges = (road.ed = []);
    let startIndex = 0;
    let edgeLength = 0;
    for (let i = 1; i < pointCount; i++) {
      edgeLength += vectorLength(pts[i * 2] - pts[i * 2 - 2], pts[i * 2 + 1] - pts[i * 2 - 1]);
      if (!(i < pointCount - 1 && (nodeIndex.get(nodeKey(pts[i * 2], pts[i * 2 + 1])) || []).length < 2)) {
        if (edgeLength > 0.02) {
          edges.push({
            r: road,
            a: startIndex,
            b: i,
            len: edgeLength,
            arc: {},
          });
        }
        startIndex = i;
        edgeLength = 0;
      }
    }
    return edges;
  };
  const arcOf = (edge, direction) =>
    (edge.arc[direction] ??= (() => {
      const road = edge.r;
      const pts = road.p;
      const fromIndex = direction > 0 ? edge.a : edge.b;
      const toIndex = direction > 0 ? edge.b : edge.a;
      return {
        e: edge,
        r: road,
        d: direction,
        len: edge.len,
        n: lanesPerDirection(road),
        from: nodeAt(pts[fromIndex * 2], pts[fromIndex * 2 + 1]),
        to: nodeAt(pts[toIndex * 2], pts[toIndex * 2 + 1]),
        L: [],
        id: nextId++,
      };
    })());
  const nodes = new Map();
  const nodeAt = (x, y) => {
    const key = nodeKey(x, y);
    let node = nodes.get(key);
    if (!node) {
      node = {
        k: key,
        x,
        y,
        out: null,
      };
      nodes.set(key, node);
    }
    return node;
  };
  const nodeStubs = (node) => {
    if (node.st) {
      return node.st;
    }
    const stubs = (node.st = []);
    const seen = new Set();
    for (const [road, pointIndex] of nodeIndex.get(node.k) || []) {
      if (!(road.c > 4 || road.p.length < 4)) {
        for (const edge of roadEdges(road)) {
          if (edge.a == pointIndex && !seen.has(edge.a + edge.r.i * 10000 + 0.1)) {
            seen.add(edge.a + edge.r.i * 10000 + 0.1);
            stubs.push([edge, 1]);
          }
          if (edge.b == pointIndex && !seen.has(edge.a + edge.r.i * 10000 + 0.2)) {
            seen.add(edge.a + edge.r.i * 10000 + 0.2);
            stubs.push([edge, -1]);
          }
        }
      }
    }
    node.deg = stubs.length;
    return stubs;
  };
  const outArcs = (node) =>
    node.out ||
    (node.out = nodeStubs(node)
      .filter(([edge, direction]) => direction > 0 || !edge.r.ow)
      .map(([edge, direction]) => arcOf(edge, direction)));
  const inArcs = (node) =>
    node.ins ||
    (node.ins = nodeStubs(node)
      .filter(([edge, direction]) => direction < 0 || !edge.r.ow)
      .map(([edge, direction]) => arcOf(edge, -direction)));
  const headingAtEnd = (edge, direction) => {
    const pts = edge.r.p;
    const endIndex = direction > 0 ? edge.b : edge.a;
    const prevIndex = direction > 0 ? edge.b - 1 : edge.a + 1;
    const dx = (pts[endIndex * 2] - pts[prevIndex * 2]) * direction;
    const dy = (pts[endIndex * 2 + 1] - pts[prevIndex * 2 + 1]) * direction;
    const span = vectorLength(dx, dy) || 1;
    return [dx / span, dy / span];
  };
  const junctionSetback = (edge, direction) => {
    const cacheKey = direction > 0 ? 't1' : 't0';
    if (edge[cacheKey] !== undefined) {
      return edge[cacheKey];
    }
    const pts = edge.r.p;
    const endIndex = direction > 0 ? edge.b : edge.a;
    const node = nodeAt(pts[endIndex * 2], pts[endIndex * 2 + 1]);
    const stubs = nodeStubs(node);
    const heading = headingAtEnd(edge, direction);
    let setback = stubs.length < 2 ? 1 : 4;
    if (stubs.length > 2) {
      setback = 5;
    }
    for (const [otherEdge, otherDirection] of stubs) {
      if (otherEdge === edge) {
        continue;
      }
      if (stubs.length == 2 && abs(otherEdge.r.w - edge.r.w) > 2) {
        setback = max(setback, 11);
      }
      const otherHeading = headingAtEnd(otherEdge, otherDirection > 0 ? -1 : 1);
      const crossSine = abs(heading[0] * otherHeading[1] - heading[1] * otherHeading[0]);
      if (crossSine > 0.35) {
        setback = max(setback, min(17, otherEdge.r.w / 2 / max(0.6, crossSine) + (stubs.length > 2 ? 4.2 : 2.5)));
      }
    }
    return (edge[cacheKey] = min(setback, edge.len * 0.42));
  };
  const junctionCluster = (node) => {
    if (node.cl !== undefined) {
      return node.cl;
    }
    nodeStubs(node);
    if (node.deg < 3) {
      return (node.cl = null);
    }
    const cluster = (node.cl = {
      id: nextId++,
      x: node.x,
      y: node.y,
      in: new Set(),
      n: 1,
    });
    const stack = [[node, 0]];
    const visited = new Set([node]);
    for (; stack.length;) {
      const [current, travelled] = stack.pop();
      for (const [edge] of nodeStubs(current)) {
        if (travelled + edge.len > 26) {
          continue;
        }
        const pts = edge.r.p;
        for (const endIndex of [edge.a, edge.b]) {
          const neighbor = nodeAt(pts[endIndex * 2], pts[endIndex * 2 + 1]);
          if (!(visited.has(neighbor) || neighbor.cl !== undefined || vectorLength(neighbor.x - node.x, neighbor.y - node.y) > 46)) {
            visited.add(neighbor);
            nodeStubs(neighbor);
            if (neighbor.deg < 3) {
              if (neighbor.deg < 2) {
                continue;
              }
              stack.push([neighbor, travelled + edge.len]);
              continue;
            }
            neighbor.cl = cluster;
            cluster.n++;
            stack.push([neighbor, 0]);
          }
        }
      }
    }
    return cluster;
  };
  const innerCluster = (arc) =>
    (arc.inn ??=
      (arc.len < 27 && junctionCluster(arc.from) && junctionCluster(arc.from) === junctionCluster(arc.to)
        ? junctionCluster(arc.from)
        : null) || 0);
  const buildPath = (points, extra) => {
    const pointCount = points.length;
    const packed = new Float64Array(pointCount * 4);
    let along = 0;
    for (let i = 0; i < pointCount; i++) {
      if (i) {
        along += vectorLength(points[i][0] - points[i - 1][0], points[i][1] - points[i - 1][1]);
      }
      packed.set([points[i][0], points[i][1], points[i][2] || 0, along], i * 4);
    }
    const path = {
      id: nextPathId++,
      q: packed,
      n: pointCount,
      len: max(along, 0.01),
      lim: [],
      ...extra,
    };
    for (let i = 1; i < pointCount - 1; i++) {
      const headingIn = atan2(packed[i * 4] - packed[i * 4 - 4], packed[i * 4 + 1] - packed[i * 4 - 3]);
      const headingOut = atan2(packed[i * 4 + 4] - packed[i * 4], packed[i * 4 + 5] - packed[i * 4 + 1]);
      const bend = abs(wrapAngle(headingOut - headingIn));
      const halfSpan = max(0.4, (packed[i * 4 + 7] - packed[i * 4 - 1]) / 2);
      if (bend > 0.02 && !extra.con && halfSpan / bend < 110) {
        path.lim.push([packed[i * 4 + 3], max(2.2, sqrt((2.3 * halfSpan) / bend))]);
      }
    }
    const sampleCount = max(1, Math.ceil(path.len / 1.3));
    path.sm = [];
    for (let i = 0; i <= sampleCount; i++) {
      path.sm.push(samplePath(path, (path.len * i) / sampleCount));
    }
    return path;
  };
  const samplePath = (path, s, out = [0, 0, 0, 0, 0]) => {
    const packed = path.q;
    let low = 0;
    let high = path.n - 1;
    for (; high - low > 1;) {
      const middle = (low + high) >> 1;
      if (packed[middle * 4 + 3] <= s) {
        low = middle;
      } else {
        high = middle;
      }
    }
    const span = packed[high * 4 + 3] - packed[low * 4 + 3] || 1;
    const t = (s - packed[low * 4 + 3]) / span;
    const dx = packed[high * 4] - packed[low * 4];
    const dy = packed[high * 4 + 1] - packed[low * 4 + 1];
    const segmentLength = vectorLength(dx, dy) || 1;
    out[0] = packed[low * 4] + dx * t;
    out[1] = packed[low * 4 + 1] + dy * t;
    out[2] = packed[low * 4 + 2] + (packed[high * 4 + 2] - packed[low * 4 + 2]) * clamp(t, 0, 1);
    out[3] = dx / segmentLength;
    out[4] = dy / segmentLength;
    return out;
  };
  const offsetEdgeLine = (edge, startS, endS, lateralOffset) => {
    const pts = edge.r.p;
    const heights = edge.r.z;
    const line = [];
    let along = 0;
    const cumulative = [0];
    for (let i = edge.a + 1; i <= edge.b; i++) {
      cumulative.push((along += vectorLength(pts[i * 2] - pts[i * 2 - 2], pts[i * 2 + 1] - pts[i * 2 - 1])));
    }
    const pointAt = (s) => {
      let i = 1;
      for (; i < cumulative.length - 1 && cumulative[i] < s;) {
        i++;
      }
      const t = (s - cumulative[i - 1]) / (cumulative[i] - cumulative[i - 1] || 1);
      const index = edge.a + i - 1;
      return [
        pts[index * 2] + (pts[index * 2 + 2] - pts[index * 2]) * t,
        pts[index * 2 + 1] + (pts[index * 2 + 3] - pts[index * 2 + 1]) * t,
        heights ? heights[index] + (heights[index + 1] - heights[index]) * t : 0,
      ];
    };
    line.push(pointAt(startS));
    for (let i = 1; i < cumulative.length - 1; i++) {
      if (cumulative[i] > startS + 0.6 && cumulative[i] < endS - 0.6) {
        line.push(pointAt(cumulative[i]));
      }
    }
    line.push(pointAt(endS));
    const pointCount = line.length;
    const normals = [];
    for (let i = 0; i < pointCount - 1; i++) {
      const dx = line[i + 1][0] - line[i][0];
      const dy = line[i + 1][1] - line[i][1];
      const span = vectorLength(dx, dy) || 1;
      normals.push([-dy / span, dx / span]);
    }
    return line.map((point, i) => {
      const normalBefore = normals[max(0, i - 1)];
      const normalAfter = normals[min(pointCount - 2, i)];
      let nx = normalBefore[0] + normalAfter[0];
      let ny = normalBefore[1] + normalAfter[1];
      const normalLength = vectorLength(nx, ny) || 1;
      nx /= normalLength;
      ny /= normalLength;
      const miter = min(1.6, 1 / max(0.3, nx * normalBefore[0] + ny * normalBefore[1]));
      return [point[0] + nx * lateralOffset * miter, point[1] + ny * lateralOffset * miter, point[2]];
    });
  };
  const busStopGrid = new Map();
  const busStopCellKey = (x, y) => Math.floor(x / 30) * 4099 + Math.floor(y / 30);
  for (const poi of city.N) {
    if (poi[0] == 2) {
      const key = busStopCellKey(poi[1], poi[2]);
      if (busStopGrid.has(key)) {
        busStopGrid.get(key).push(poi);
      } else {
        busStopGrid.set(key, [poi]);
      }
    }
  }
  const busStopsAlongEdge = (edge, direction) => {
    const pts = edge.r.p;
    const stops = [];
    const seen = new Set();
    let along = 0;
    for (let i = edge.a; i < edge.b; i++) {
      const ax = pts[i * 2];
      const ay = pts[i * 2 + 1];
      const dx = pts[i * 2 + 2] - ax;
      const dy = pts[i * 2 + 3] - ay;
      const segmentLength = vectorLength(dx, dy) || 1;
      for (let step = 0; step <= segmentLength + 15; step += 15) {
        for (let cellDx = -1; cellDx < 2; cellDx++) {
          for (let cellDy = -1; cellDy < 2; cellDy++) {
            for (const stop of busStopGrid.get(
              busStopCellKey(ax + (dx / segmentLength) * step + cellDx * 30, ay + (dy / segmentLength) * step + cellDy * 30),
            ) || []) {
              if (seen.has(stop)) {
                continue;
              }
              const relX = stop[1] - ax;
              const relY = stop[2] - ay;
              const alongSegment = (relX * dx + relY * dy) / segmentLength;
              const sideOffset = ((relX * dy - relY * dx) / segmentLength) * direction;
              if (alongSegment >= 0 && alongSegment < segmentLength && sideOffset > edge.r.w / 2 - 2 && sideOffset < edge.r.w / 2 + 8) {
                seen.add(stop);
                if (!stops.some((existing) => abs(existing - along - alongSegment) < 30)) {
                  stops.push(along + alongSegment);
                }
              }
            }
          }
        }
      }
      along += segmentLength;
    }
    return stops;
  };
  const roundCorners = (line) => {
    const pointCount = line.length;
    const rounded = [line[0]];
    for (let i = 1; i < pointCount - 1; i++) {
      const previous = line[i - 1];
      const corner = line[i];
      const following = line[i + 1];
      const lengthIn = vectorLength(corner[0] - previous[0], corner[1] - previous[1]);
      const lengthOut = vectorLength(following[0] - corner[0], following[1] - corner[1]);
      const bend = abs(
        wrapAngle(atan2(following[0] - corner[0], following[1] - corner[1]) - atan2(corner[0] - previous[0], corner[1] - previous[1])),
      );
      if (bend < 0.03 || lengthIn < 0.5 || lengthOut < 0.5) {
        rounded.push(corner);
        continue;
      }
      const cut = min(3 + bend * 9, 2 / max(0.05, sin(bend / 2)), lengthIn * 0.48, lengthOut * 0.48);
      const steps = min(8, 2 + Math.ceil(bend * 7));
      const curveStart = [0, 1, 2].map((axis) => corner[axis] + ((previous[axis] - corner[axis]) * cut) / lengthIn);
      const curveEnd = [0, 1, 2].map((axis) => corner[axis] + ((following[axis] - corner[axis]) * cut) / lengthOut);
      for (let i = 0; i <= steps; i++) {
        const t = i / steps;
        const rest = 1 - t;
        rounded.push([0, 1, 2].map((axis) => curveStart[axis] * rest * rest + 2 * corner[axis] * rest * t + curveEnd[axis] * t * t));
      }
    }
    rounded.push(line[pointCount - 1]);
    return rounded;
  };
  const stopLineCellKey = (x, y) => Math.floor(x / 8) * 8191 + Math.floor(y / 8);
  const stopLineGrid = new Map();
  for (const stopLine of signals.list) {
    const key = stopLineCellKey(stopLine[0], stopLine[1]);
    if (stopLineGrid.has(key)) {
      stopLineGrid.get(key).push(stopLine);
    } else {
      stopLineGrid.set(key, [stopLine]);
    }
  }
  const laneOf = (arc, laneIndex) =>
    (arc.L[laneIndex] ??= (() => {
      const edge = arc.e;
      const trimStart = junctionSetback(edge, -1);
      const trimEnd = junctionSetback(edge, 1);
      const line = offsetEdgeLine(edge, trimStart, edge.len - trimEnd, laneIndex < 0 ? 0 : laneOffset(arc.r, arc.d, laneIndex));
      if (arc.d < 0) {
        line.reverse();
      }
      const lane = buildPath(roundCorners(line), {
        a: arc,
        ln: laneIndex,
        cl: innerCluster(arc) || null,
      });
      lane.sg = [];
      const pts = arc.r.p;
      const lengthUpTo = (pointIndex) => {
        let total = 0;
        for (let i = edge.a + 1; i <= pointIndex; i++) {
          total += vectorLength(pts[i * 2] - pts[i * 2 - 2], pts[i * 2 + 1] - pts[i * 2 - 1]);
        }
        return total;
      };
      for (const [segmentIndex, segmentOffset, directionMask, setbackForward, setbackBackward, phase] of signals.at.get(arc.r) || []) {
        if (segmentIndex < edge.a || segmentIndex >= edge.b || !(directionMask & (arc.d > 0 ? 1 : 2))) {
          continue;
        }
        const alongEdge = lengthUpTo(segmentIndex) + segmentOffset;
        const segmentLength =
          vectorLength(pts[segmentIndex * 2 + 2] - pts[segmentIndex * 2], pts[segmentIndex * 2 + 3] - pts[segmentIndex * 2 + 1]) || 1;
        const dirX = ((pts[segmentIndex * 2 + 2] - pts[segmentIndex * 2]) / segmentLength) * arc.d;
        const dirY = ((pts[segmentIndex * 2 + 3] - pts[segmentIndex * 2 + 1]) / segmentLength) * arc.d;
        const setback = arc.d > 0 ? setbackForward : setbackBackward;
        const stopX = pts[segmentIndex * 2] + dirX * arc.d * segmentOffset - dirX * setback;
        const stopY = pts[segmentIndex * 2 + 1] + dirY * arc.d * segmentOffset - dirY * setback;
        let stopS = arc.d > 0 ? alongEdge - setbackForward - trimStart : edge.len - alongEdge - setbackBackward - trimEnd;
        if (stopS > 0 && stopS < lane.len) {
          for (let i = 0; i < 2; i++) {
            const sample = samplePath(lane, clamp(stopS, 0, lane.len));
            const error = (sample[0] - stopX) * dirX + (sample[1] - stopY) * dirY;
            if (abs(error) < 6) {
              stopS -= error;
            }
          }
        }
        lane.sg.push([stopS, phase]);
      }
      if (!lane.cl) {
        for (const laneSample of lane.sm) {
          for (let cellDx = -1; cellDx < 2; cellDx++) {
            for (let cellDy = -1; cellDy < 2; cellDy++) {
              for (const stopLine of stopLineGrid.get(stopLineCellKey(laneSample[0] + cellDx * 8, laneSample[1] + cellDy * 8)) || []) {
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
                const stopS = (lane.len * lane.sm.indexOf(laneSample)) / (lane.sm.length - 1) + ahead;
                if (!lane.sg.some(([existingS]) => abs(existingS - stopS) < 3)) {
                  lane.sg.push([stopS, stopLine[6]]);
                }
              }
            }
          }
        }
      }
      lane.st = [];
      if (arc.r.c && arc.r.c < 3 && !lane.cl && laneIndex == 0 && lane.len > 30) {
        for (const busStopAlong of busStopsAlongEdge(edge, arc.d)) {
          const busStopS = arc.d > 0 ? busStopAlong - trimStart : edge.len - busStopAlong - trimEnd;
          if (busStopS > 16 && busStopS < lane.len - 3) {
            lane.st.push(busStopS);
          }
        }
      }
      return lane;
    })());
  const bezierLine = (start, startDir, end, endDir, startHandle, endHandle) => {
    const chord = vectorLength(end[0] - start[0], end[1] - start[1]);
    const steps = max(3, Math.ceil((chord + startHandle + endHandle) * 0.8));
    const line = [];
    for (let i = 0; i <= steps; i++) {
      const t = i / steps;
      const rest = 1 - t;
      const b0 = rest * rest * rest;
      const b1 = 3 * rest * rest * t;
      const b2 = 3 * rest * t * t;
      const b3 = t * t * t;
      line.push([
        start[0] * b0 + (start[0] + startDir[0] * startHandle) * b1 + (end[0] - endDir[0] * endHandle) * b2 + end[0] * b3,
        start[1] * b0 + (start[1] + startDir[1] * startHandle) * b1 + (end[1] - endDir[1] * endHandle) * b2 + end[1] * b3,
        start[2] + (end[2] - start[2]) * t,
      ]);
    }
    return line;
  };
  const connectors = new Map();
  const connectLanes = (fromLane, toLane) => {
    const key = fromLane.id * 1048576 + toLane.id;
    let connector = connectors.get(key);
    if (connector) {
      return connector;
    }
    const start = samplePath(fromLane, fromLane.len);
    const end = samplePath(toLane, 0);
    const startDir = [start[3], start[4]];
    const endDir = [end[3], end[4]];
    const dx = end[0] - start[0];
    const dy = end[1] - start[1];
    const chord = vectorLength(dx, dy);
    const crossSine = startDir[0] * endDir[1] - startDir[1] * endDir[0];
    const dotCos = startDir[0] * endDir[0] + startDir[1] * endDir[1];
    let line;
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
    const minTurnRadius = (line) => {
      let radius = 1000;
      for (let i = 1; i < line.length - 1; i++) {
        const lengthIn = vectorLength(line[i][0] - line[i - 1][0], line[i][1] - line[i - 1][1]);
        const lengthOut = vectorLength(line[i + 1][0] - line[i][0], line[i + 1][1] - line[i][1]);
        const bend = abs(
          wrapAngle(
            atan2(line[i + 1][0] - line[i][0], line[i + 1][1] - line[i][1]) -
              atan2(line[i][0] - line[i - 1][0], line[i][1] - line[i - 1][1]),
          ),
        );
        if (bend > 0.001) {
          radius = min(radius, (lengthIn + lengthOut) / 2 / bend);
        }
      }
      return radius;
    };
    line = bezierLine(start, startDir, end, endDir, startHandle, endHandle);
    let bestRadius = minTurnRadius(line);
    if (bestRadius < 5) {
      for (const startFactor of [0.36, 0.5, 0.7, 0.95]) {
        for (const endFactor of [0.36, 0.5, 0.7, 0.95]) {
          const candidate = bezierLine(start, startDir, end, endDir, chord * startFactor, chord * endFactor);
          const radius = minTurnRadius(candidate);
          if (radius > bestRadius * 1.05) {
            bestRadius = radius;
            line = candidate;
          }
        }
      }
    }
    connector = buildPath(line, {
      con: 1,
      cl: junctionCluster(fromLane.a.to),
      a: toLane.a,
      ln: toLane.ln,
      pa: fromLane,
      turn: atan2(crossSine, dotCos),
      sg: [],
      st: [],
    });
    {
      const packed = connector.q;
      const speedLimits = [];
      for (let i = 1; i < connector.n - 1; i++) {
        const bend = abs(
          wrapAngle(
            atan2(packed[i * 4 + 4] - packed[i * 4], packed[i * 4 + 5] - packed[i * 4 + 1]) -
              atan2(packed[i * 4] - packed[i * 4 - 4], packed[i * 4 + 1] - packed[i * 4 - 3]),
          ),
        );
        const speedLimit = clamp(sqrt((2.3 * (packed[i * 4 + 7] - packed[i * 4 - 1])) / 2 / max(0.001, bend)), 2, 16);
        if (speedLimit < 14) {
          speedLimits.push([packed[i * 4 + 3], speedLimit]);
        }
      }
      speedLimits.sort((first, second) => first[1] - second[1]);
      for (const limit of speedLimits) {
        if (!connector.lim.some((kept) => limit[1] * limit[1] > kept[1] * kept[1] + 2.4 * abs(limit[0] - kept[0]) - 1)) {
          connector.lim.push(limit);
        }
      }
    }
    connector.R = bestRadius;
    connectors.set(key, connector);
    return connector;
  };
  const isDeadEndArc = (arc, depth = 7) => {
    if (arc.dd !== undefined) {
      return arc.dd;
    }
    if (depth < 1) {
      return false;
    }
    const heading = headingAtEnd(arc.e, arc.d);
    const isDeadEnd = outArcs(arc.to).every((following) => {
      if (following.e === arc.e) {
        return 1;
      }
      const followingHeading = headingAtEnd(following.e, following.d > 0 ? -1 : 1);
      return (
        (heading[0] * followingHeading[0] + heading[1] * followingHeading[1]) * arc.d * following.d < -0.86 ||
        isDeadEndArc(following, depth - 1)
      );
    });
    if (isDeadEnd || depth > 6) {
      arc.dd = isDeadEnd;
    }
    return isDeadEnd;
  };
  const arcLoad = new Map();
  const chooseNextArc = (car, lane) => {
    const arc = lane.a;
    const options = outArcs(arc.to).filter((option) => option.e !== arc.e && !env.shut(option.r));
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
      let weight = [1.7, 1.5, 1, 0.3, 0.6][option.r.c];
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
      if (((arcLoad.get(option) || 0) * 9) / (option.len * option.n + 12) > 0.5) {
        weight *= 0.05;
      }
      totalWeight += weight;
      weighted.push([totalWeight, option, turnAngle]);
    }
    if (!weighted.length) {
      return fallbackTurn || (arc.r.ow || arc.len < 14 || arc.r.w < 9 ? null : [arcOf(arc.e, -arc.d), PI]);
    }
    const roll = random() * totalWeight;
    return weighted.find((entry) => entry[0] >= roll)?.slice(1) || [weighted[0][1], weighted[0][2]];
  };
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
  const extendRoute = (car, horizon) => {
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
      let skippedLength = 0;
      let nextArc = choice[0];
      const carriedStops = [];
      const cluster = junctionCluster(lastLane.a.to);
      if (cluster && !car.next) {
        for (; innerCluster(nextArc) === cluster && skippedLength < 40;) {
          const options = outArcs(nextArc.to).filter((option) => option.e !== nextArc.e && !env.shut(option.r));
          if (!options.length) {
            break;
          }
          const heading = headingAtEnd(nextArc.e, nextArc.d);
          const hx = heading[0] * nextArc.d;
          const hy = heading[1] * nextArc.d;
          const endSample = samplePath(lastLane, lastLane.len);
          let totalWeight = 0;
          const weighted = options.map((option) => {
            const optionHeading = headingAtEnd(option.e, option.d > 0 ? -1 : 1);
            const alignment = (hx * optionHeading[0] + hy * optionHeading[1]) * option.d;
            const weight =
              (alignment > 0.8 ? 4 : alignment > -0.5 ? 1 : 0.03) *
              ((endSample[3] * optionHeading[0] + endSample[4] * optionHeading[1]) * option.d < -0.7 ? 0.002 : 1) *
              (isDeadEndArc(option) ? 0.0005 : 1) *
              ((angle) => ((angle > 0.6 && lastLane.ln < lastLane.a.n - 1) || (angle < -0.6 && lastLane.ln > 0) ? 0.04 : 1))(
                atan2(
                  (endSample[3] * optionHeading[1] - endSample[4] * optionHeading[0]) * option.d,
                  (endSample[3] * optionHeading[0] + endSample[4] * optionHeading[1]) * option.d,
                ),
              ) *
              (option.r.c == 4 ? 0.4 : 1) *
              (car.bus && option.r.c > 2 ? 0.02 : 1) *
              (((arcLoad.get(option) || 0) * 9) / (option.len * option.n + 12) > 0.5 ? 0.1 : 1);
            return [(totalWeight += weight), option];
          });
          const roll = random() * totalWeight;
          {
            const lane = laneOf(nextArc, 0);
            const baseS = junctionSetback(lastLane.a.e, lastLane.a.d) + skippedLength + junctionSetback(nextArc.e, -nextArc.d);
            for (const [stopS, phase] of lane.sg) {
              carriedStops.push([baseS + stopS, phase]);
            }
          }
          skippedLength += nextArc.len;
          nextArc = weighted.find((entry) => entry[0] >= roll)[1];
        }
      }
      if (nextArc !== choice[0]) {
        const endSample = samplePath(lastLane, lastLane.len);
        const heading = headingAtEnd(nextArc.e, nextArc.d > 0 ? -1 : 1);
        const hx = heading[0] * nextArc.d;
        const hy = heading[1] * nextArc.d;
        turnAngle = atan2(endSample[3] * hy - endSample[4] * hx, endSample[3] * hx + endSample[4] * hy);
      }
      const nextLane = laneOf(nextArc, chooseLaneIndex(lastLane, nextArc, turnAngle, car));
      const isNewConnector = !connectors.has(lastLane.id * 1048576 + nextLane.id);
      const connector = connectLanes(lastLane, nextLane);
      if (isNewConnector && carriedStops.length && !lastLane.sg.some(([stopS]) => lastLane.len - stopS < 26)) {
        connector.sg.push([min(0, carriedStops[0][0]), carriedStops[0][1]]);
      }
      car.rt.push(connector, nextLane);
      remaining += connector.len + nextLane.len;
    }
  };
  const routePoint = (car, s, out) => {
    let i = 0;
    const route = car.rt;
    for (; i < route.length - 1 && s > route[i].len;) {
      s -= route[i].len;
      i++;
    }
    return samplePath(route[i], s, out);
  };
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
  const halfLengthByModel = [2.25, 2.25, 2.05, 2.8, 2.8, 2.25, 2.2, 2.25, 2.33, 2.05, 2.25, 2.05, 3.3, 3.3];
  halfLengthByModel[26] = 2.45;
  halfLengthByModel[27] = 2.8;
  halfLengthByModel[28] = 2.2;
  halfLengthByModel[29] = 2.37;
  halfLengthByModel[30] = 1.88;
  const addCar = (lane, s, options = {}) => {
    const colorSeed = options.c ?? random();
    const car = {
      c: colorSeed,
      rt: [lane],
      s,
      gr: [],
      v: -0,
      ac: -0,
      bus: -0,
      hl: 2.25,
      wd: 0.95,
      sh: -0,
      shT: -0,
      shv: -0,
      z: -0,
      ws: -0,
      wq: -0,
      yaw: -0,
      x: -0,
      y: -0,
      cp: lane,
      at: s,
      dir: lane.a.d,
      r: lane.a.r,
      vk: 0.86 + colorSeed * 0.28,
      id: nextId++,
      k: undefined,
      pt: -0,
      bd: undefined,
      bk: null,
      bb: undefined,
      bq: undefined,
      ob: undefined,
      obt: -0,
      q: undefined,
      why: undefined,
      ph: -0,
      rd: 0,
      a0: NaN,
      nv: -0,
      arc: undefined,
      ln: 0,
      tk: 0,
      bs: undefined,
      dw: -0,
      dx: 0,
      last: undefined,
      zb: -0,
      mel: -0,
      hk: -0,
      cv: undefined,
      vm: -0,
      vf: -0,
      yl: undefined,
      jam: undefined,
      end: undefined,
      gone: undefined,
      big: undefined,
      long: undefined,
      wide: undefined,
      next: undefined,
      pv: NaN,
      pw: NaN,
      fa: -0,
      fw: -0,
      sw: undefined,
      bc: -0,
      bt: undefined,
      st: 0,
      brk: -0,
      tt: -0,
      sg: 0,
      wx: -0,
      wy: -0,
      rl: -0,
      tb: undefined,
      ...options,
    };
    car.k ??= env.kind(colorSeed);
    if (!options.hl) {
      car.hl = car.bus ? 5.8 : halfLengthByModel[car.k];
    }
    if (car.bus) {
      car.wd = 1.27;
    } else if (car.k == 3 || car.k == 4 || car.k == 6 || car.k == 27) {
      car.wd = 1.02;
    } else if (car.k == 12 || car.k == 13) {
      car.wd = 1.12;
    }
    placeCar(car);
    return car;
  };
  const frontSample = [0, 0, 0, 0, 0];
  const rearSample = [0, 0, 0, 0, 0];
  const placeCar = (car, dt) => {
    const halfWheelbase = car.bus ? 2.9 : 1.35;
    const front = routePoint(car, car.s + halfWheelbase, frontSample);
    const rear = routePoint(car, car.s - halfWheelbase, rearSample);
    let frontShift = car.sh;
    let rearShift = car.sh;
    if (car.bs) {
      frontShift += busStopShift(car, car.s + halfWheelbase);
      rearShift += busStopShift(car, car.s - halfWheelbase);
    }
    if (car.shv) {
      const skew = clamp(car.shv / max(car.v, 1.2), -0.35, 0.35) * halfWheelbase;
      frontShift += skew;
      rearShift -= skew;
    }
    const frontX = front[0] + front[4] * frontShift;
    const frontY = front[1] - front[3] * frontShift;
    const rearX = rear[0] + rear[4] * rearShift;
    const rearY = rear[1] - rear[3] * rearShift;
    car.x = (frontX + rearX) / 2;
    car.y = (frontY + rearY) / 2;
    car.yaw = atan2(frontX - rearX, frontY - rearY);
    car.z = (front[2] + rear[2]) / 2;
    car.pt = atan2(front[2] - rear[2], 2 * halfWheelbase);
  };
  const smoothStep = (t) => t * t * (3 - 2 * t);
  const busStopShift = (car, s) => {
    const fromStop = s - car.bs.o;
    return car.bs.k * smoothStep(clamp(fromStop < 0 ? 1 + (fromStop + 6) / 15 : 1 - (fromStop - 7) / 15, 0, 1));
  };
  const isVisible = (x, y, distance) => {
    const dx = x - player.x;
    const dy = y - player.y;
    return dx * sin(player.yaw) + dy * cos(player.yaw) > distance * 0.4 || (player.y3 > 60 && distance < 260);
  };
  const trySpawnCar = () => {
    const pick = spawnField.pick();
    if (!pick) {
      return 0;
    }
    const [road, segmentIndex, , x, y] = pick;
    if (env.shut(road) || road.c > 3) {
      return 0;
    }
    const distance = vectorLength(x - player.x, y - player.y);
    if (distance < (isWarm ? (isVisible(x, y, distance) ? 300 : 75) : 5)) {
      return 0;
    }
    const edge = roadEdges(road).find((candidate) => segmentIndex >= candidate.a && segmentIndex < candidate.b);
    if (!edge || edge.len < 16) {
      return 0;
    }
    let arc = arcOf(edge, road.ow || random() < 0.5 ? 1 : -1);
    if (isDeadEndArc(arc) && (road.ow || ((arc = arcOf(edge, -arc.d)), isDeadEndArc(arc)))) {
      return 0;
    }
    let laneIndex = (random() * arc.n) | 0;
    const isNewBus = road.c && road.c < 3 && road.w > 8 && random() < 0.11;
    if (isNewBus) {
      laneIndex = 0;
    }
    const lane = laneOf(arc, laneIndex);
    if (lane.cl || lane.len < 8 || cars.some((other) => other.cv !== undefined && vectorLength(other.x - x, other.y - y) < 40)) {
      return 0;
    }
    let bestDistance = 1000000000;
    let s = 0;
    for (let i = 0; i < lane.sm.length; i++) {
      const sample = lane.sm[i];
      const distance = vectorLength(sample[0] - x, sample[1] - y);
      if (distance < bestDistance) {
        bestDistance = distance;
        s = (i / (lane.sm.length - 1)) * lane.len;
      }
    }
    s = clamp(s, 2.5, lane.len - 3);
    const spot = samplePath(lane, s);
    for (const other of cars) {
      if (
        vectorLength(other.x - spot[0], other.y - spot[1]) < (isNewBus && other.bus ? 19 : isNewBus || other.bus ? 15 : 9) &&
        abs(other.z - spot[2]) < 3
      ) {
        return 0;
      }
    }
    for (const tram of env.TR()) {
      if (
        tram.sec &&
        tram.sec.some((section) => {
          const dx = section[0] - spot[0];
          const dy = section[1] - spot[1];
          const ahead = dx * spot[3] + dy * spot[4];
          return vectorLength(dx, dy) < 13 || (ahead > 0 && ahead < 45 && abs(dx * spot[4] - dy * spot[3]) < 3);
        })
      ) {
        return 0;
      }
    }
    const aheadInLane = (x, y) => {
      const dx = x - spot[0];
      const dy = y - spot[1];
      return abs(dx * spot[4] - dy * spot[3]) < 3 ? dx * spot[3] + dy * spot[4] : 1000;
    };
    for (const parked of env.still) {
      if (parked.on !== 0 && abs(aheadInLane(parked.x, parked.y) - 14) < 22) {
        return 0;
      }
    }
    for (const other of cars) {
      const gap = aheadInLane(other.x, other.y);
      if (gap < 0 && gap > -(10 + other.hl + other.v * 2.6) && sin(other.yaw) * spot[3] + cos(other.yaw) * spot[4] > 0.6) {
        return 0;
      }
    }
    const colorSeed = random();
    const options = {
      c: colorSeed,
    };
    if (isNewBus) {
      options.bus = 3.5;
    } else {
      const modelRoll = random();
      if (road.c && road.c < 3 && modelRoll < 0.035) {
        options.k = 4;
        options.c = colorSeed < 0.6 ? 0.05 : 0.97;
      } else if (road.c && road.c < 4 && modelRoll < 0.05) {
        options.k = 12;
        options.c = 0.7 + colorSeed * 0.2;
      } else if (modelRoll > 0.985) {
        options.k = 5 + ((random() * 3) | 0);
        options.c = 0.3 * colorSeed;
      }
    }
    const car = addCar(lane, s, options);
    car.v = min(carSpeedByClass[road.c] * 0.75, sqrt(4 * max(0, lane.len - s - 4)));
    for (const [stopS] of lane.sg) {
      if (stopS > s) {
        car.v = min(car.v, sqrt(4 * max(0, stopS - s - car.hl - 1)));
      }
    }
    for (const other of cars) {
      if (other.cp === lane && other.at > s) {
        car.v = min(car.v, sqrt(other.v * other.v + 4 * max(0, other.at - s - other.hl - car.hl - 2)));
      }
    }
    cars.push(car);
    return 1;
  };
  const findBusStop = (car) => {
    let base = 0;
    for (const path of car.rt) {
      for (const stopS of path.st || []) {
        const ahead = base + stopS - car.s - car.hl;
        const stopId = path.id + stopS / 10000;
        if (ahead > 6 && ahead < 70 && car.last !== stopId && (car.bus || hash01(stopS * 9, car.id) < 0.4)) {
          car.bs = {
            o: base + stopS - car.hl,
            k: clamp(path.a.r.w / 2 - 1.55 - abs(laneOffset(path.a.r, path.a.d, 0)), 0, 2.1),
            id: stopId,
          };
          car.dw = 0;
          return;
        }
      }
      base += path.len;
    }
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
  const crosswalkGrid = new Map();
  const crosswalkCellKey = (x, y) => Math.floor(x / 16) * 8191 + Math.floor(y / 16);
  {
    const trafficLights = city.N.filter((poi) => poi[0] == 1);
    const lightGrid = new Map();
    for (const light of trafficLights) {
      lightGrid.set(crosswalkCellKey(light[1], light[2]), [...(lightGrid.get(crosswalkCellKey(light[1], light[2])) || []), light]);
    }
    for (const poi of city.N) {
      if (poi[0] != 3) {
        continue;
      }
      let isSignalled = 0;
      for (let cellDx = -2; cellDx < 3 && !isSignalled; cellDx++) {
        for (let cellDy = -2; cellDy < 3 && !isSignalled; cellDy++) {
          for (const light of lightGrid.get(crosswalkCellKey(poi[1] + cellDx * 16, poi[2] + cellDy * 16)) || []) {
            if (vectorLength(light[1] - poi[1], light[2] - poi[2]) < 30) {
              isSignalled = 1;
            }
          }
        }
      }
      if (isSignalled) {
        continue;
      }
      const key = crosswalkCellKey(poi[1], poi[2]);
      if (crosswalkGrid.has(key)) {
        crosswalkGrid.get(key).push(poi);
      } else {
        crosswalkGrid.set(key, [poi]);
      }
    }
  }
  const isNearCrosswalk = (x, y) => {
    for (let cellDx = -1; cellDx < 2; cellDx++) {
      for (let cellDy = -1; cellDy < 2; cellDy++) {
        for (const crosswalk of crosswalkGrid.get(crosswalkCellKey(x + cellDx * 16, y + cellDy * 16)) || []) {
          if (vectorLength(crosswalk[1] - x, crosswalk[2] - y) < 9) {
            return 1;
          }
        }
      }
    }
    return 0;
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
    if (cache.T !== simTime) {
      cache.T = simTime;
      for (let i = 0; i < coordCount; i += 2) {
        const point = trams.at(tram, max(0, tram.s + lookaheadSteps[i / 2]));
        cache.P[i] = point[0];
        cache.P[i + 1] = point[1];
      }
    }
    return cache.P;
  };
  const followAccel = (car, freeAccel, maxAccel, gap, leaderSpeed, minGap, headway) => {
    const desiredGap = minGap + max(0, car.v * headway + (car.v * (car.v - leaderSpeed)) / 5.2);
    return min(freeAccel, maxAccel * (1 - (desiredGap / max(0.35, gap)) ** 2));
  };
  const stopAccel = (car, freeAccel, maxAccel, distance, minGap) =>
    distance < 48 ? (distance < 0.25 ? -5 : followAccel(car, freeAccel, maxAccel, distance, 0, minGap, 0.35)) : 99;
  let frameCount = 0;
  const parkedBodies = new WeakMap();
  const probeSample = [0, 0, 0, 0, 0];
  const nearBodies = [];
  const nearWalkers = [];
  const collectNearby = (car, bodies, walkers, bystanders, connector, range) => {
    const foundBodies = nearBodies;
    const foundWalkers = nearWalkers;
    foundBodies.length = 0;
    foundWalkers.length = 0;
    const rangeSq = (range + 9) ** 2;
    const hx = sin(car.yaw);
    const hy = cos(car.yaw);
    const minAhead = (car.cp.con && abs(car.cp.turn) > 1) || (connector && connector.con && abs(connector.turn) > 1) ? -99 : -car.hl - 1.5;
    for (const body of bodies) {
      if (body.o === car || abs(body.z - car.z) > 2.4) {
        continue;
      }
      const dx = body.x - car.x;
      const dy = body.y - car.y;
      if (
        dx * dx + dy * dy < rangeSq + (body.h > 3 ? 60 : 0) &&
        dx * hx + dy * hy > minAhead - body.h &&
        !(
          car.ws > 2 &&
          body.o.bk === car &&
          body.o.ws > 2 &&
          (cos(body.yaw - car.yaw) < -0.5
            ? car.ws > 5 && car.id < body.o.id && abs(dx * hy - dy * hx) > 1.5
            : car.why != 'red' && dx * hx + dy * hy < 0)
        )
      ) {
        foundBodies.push(body);
      }
    }
    for (const walker of walkers) {
      const dx = walker[0] - car.x;
      const dy = walker[1] - car.y;
      if (dx * dx + dy * dy < rangeSq && abs(walker[4] - car.z) < 2) {
        foundWalkers.push(walker);
      }
    }
    if (car.cp.con || car.cp.len - car.at < range) {
      for (const walker of bystanders) {
        const dx = walker[0] - car.x;
        const dy = walker[1] - car.y;
        if (dx * dx + dy * dy < 190 && abs(walker[6] - car.z) < 2) {
          foundWalkers.push(walker);
        }
      }
    }
  };
  const accelForObstacles = (car, accel, freeAccel, maxAccel, range, connector, isMotorcade) => {
    const bodies = nearBodies;
    const walkers = nearWalkers;
    if (bodies.length || walkers.length) {
      let nearestBodyGap = 1000000000;
      let walkerGap = 1000000000;
      for (let reach = car.hl * 0.75; reach < range + car.hl; reach += 1.2) {
        const sample = routePoint(car, car.s + reach, probeSample);
        let shift = car.sh;
        if (car.ob && car.v > 0.3) {
          shift += clamp(car.shT - car.sh, -0.17 * (reach - car.hl * 0.75), 0.17 * (reach - car.hl * 0.75));
        }
        if (car.bs) {
          shift += busStopShift(car, car.s + reach);
        }
        const px = sample[0] + sample[4] * shift;
        const py = sample[1] - sample[3] * shift;
        for (let i = bodies.length - 1; i >= 0; i--) {
          const body = bodies[i];
          const broadRadius = body.h + car.wd + body.w + 1.1;
          if (abs(body.x - px) > broadRadius || abs(body.y - py) > broadRadius) {
            continue;
          }
          const otherPath = body.o.cp;
          const otherConnector = otherPath && (otherPath.con ? otherPath : body.o.rt[body.o.rt.indexOf(otherPath) + 1]);
          const isMergingAhead =
            !isMotorcade &&
            otherConnector &&
            connector &&
            (otherConnector === otherPath || (body.v > 2 && !connector.cl)) &&
            otherConnector.con &&
            otherConnector !== connector &&
            otherConnector.a === connector.a &&
            otherConnector.ln === connector.ln &&
            otherConnector.len - (otherConnector === otherPath ? body.o.at : body.o.at - otherPath.len) <
              connector.len - (connector === car.cp ? car.at : car.at - car.cp.len) + (body.o.id < car.id ? 2 : -2) &&
            cos(body.yaw - car.yaw) > 0.5;
          const clearance = car.wd + body.w + (isMotorcade ? -0.04 : isMergingAhead ? 1.1 : 0.16 + 0.5 * abs(sin(body.yaw - car.yaw)));
          if (!(abs(body.x - px) > body.h + clearance || abs(body.y - py) > body.h + clearance)) {
            for (let k = 0; k < body.L.length; k += 2) {
              const dx = body.L[k] - px;
              const dy = body.L[k + 1] - py;
              if (dx * dx + dy * dy >= clearance * clearance) {
                continue;
              }
              const alongOffset = dx * sample[3] + dy * sample[4];
              if (reach < car.hl + 0.5 && alongOffset < 0.3 && isMergingAhead && body.v > 2 && !connector.cl) {
                accel = min(accel, (body.v - 1.5 - car.v) * 1.5);
              }
              if (
                (reach < car.hl + 0.5 && alongOffset < 0.3) ||
                (body.gh && (isMotorcade || cos(body.yaw - atan2(sample[3], sample[4])) > 0.75 || reach - car.hl < (car.v * car.v) / 12))
              ) {
                continue;
              }
              const gap = reach + max(0, alongOffset) - body.w - car.hl;
              const headingCos = cos(body.yaw - atan2(sample[3], sample[4]));
              const leaderSpeed = max(0, (body.v || 0) * headingCos);
              if (!(body.o.cv === undefined && headingCos < -0.3 && body.v > 0.5 && gap > 12 && !isMotorcade)) {
                const limit = followAccel(
                  car,
                  freeAccel,
                  maxAccel,
                  gap,
                  leaderSpeed,
                  isMotorcade && body.o.cv !== undefined ? 4.5 : 1.9,
                  isMotorcade ? 0.32 : 1.15,
                );
                if (limit < accel) {
                  accel = limit;
                  car.bk = body.o;
                  car.bb = body;
                }
              }
              nearestBodyGap = min(nearestBodyGap, gap);
              bodies.splice(i, 1);
              break;
            }
          }
        }
        for (const walker of walkers) {
          for (let i = walker[5] ? 2 : 0; i < 3; i++) {
            const predictTime = walkerPredictTimes[i];
            const dx = walker[0] + walker[2] * predictTime - px;
            const dy = walker[1] + walker[3] * predictTime - py;
            if (dx * dx + dy * dy < (car.wd + (walker[5] == 3 ? 0.25 : 0.85)) ** 2) {
              if (walker[5] == 2) {
                if (isMotorcade || car.v * car.v > 6.4 * (reach - car.hl - 1.6) + 1) {
                  break;
                }
                car.zb = simTime;
              }
              walkerGap = min(walkerGap, reach - car.hl - 0.6);
              break;
            }
          }
        }
        if (!bodies.length && !walkers.length) {
          break;
        }
      }
      if (walkerGap < 100000000) {
        accel = min(accel, stopAccel(car, freeAccel, maxAccel, walkerGap, 1.4));
        car.ph = 1;
      } else {
        car.ph = 0;
      }
    } else {
      car.ph = 0;
    }
    return accel;
  };
  const driveCar = (car, dt, weather, time, bodies, walkers, bystanders, tramDoorZones) => {
    const isMotorcade = car.cv !== undefined;
    const maxAccel = isMotorcade ? 3.4 : car.bus ? 1.7 : 2.3;
    const desiredSpeed = isMotorcade
      ? car.vm * (car.cv ? 1.2 : 1)
      : min(99, carSpeedByClass[car.r.c] * car.vk * (car.yl && car.yl.run ? 1.5 : 1)) * (weather.win > 0.5 ? 0.82 : 1);
    const freeAccel = max(-2, maxAccel * (1 - (car.v / max(0.1, desiredSpeed)) ** 4));
    let accel = freeAccel;
    const range = min(48, 8 + car.v * 1.4 + (car.v * car.v) / 4.4);
    if ((frameCount + car.id) & 1 && !isMotorcade && car.a0 === car.a0) {
      accel = car.a0;
    } else {
      car.bk = null;
      {
        let base = -car.s;
        for (const path of car.rt) {
          for (let i = 0; i < path.lim.length; i++) {
            const limitS = path.lim[i][0];
            const limitSpeed = path.lim[i][1];
            const gap = path.con ? base + limitS - 1.5 : base + limitS - 3;
            if (!(gap < (path.con ? -3.5 : -6))) {
              if (car.v > limitSpeed) {
                const decel = (car.v * car.v - limitSpeed * limitSpeed) / (2 * max(0.5, gap));
                if (gap <= 0) {
                  accel = min(accel, -2.6);
                } else if (decel > 1.3) {
                  accel = min(accel, -decel);
                }
              } else if (gap <= 0) {
                accel = min(accel, (limitSpeed - car.v) * 1.6);
              }
            }
          }
          base += path.len;
          if (base > range) {
            break;
          }
        }
      }
      const connector = car.cp.con ? car.cp : car.rt[car.rt.indexOf(car.cp) + 1];
      collectNearby(car, bodies, walkers, bystanders, connector, range);
      const bodies2 = nearBodies;
      const walkers2 = nearWalkers;
      if (bodies2.length || walkers2.length) {
        accel = accelForObstacles(car, accel, freeAccel, maxAccel, range, connector, isMotorcade);
      } else {
        car.ph = 0;
      }
      if (!isMotorcade && (car.ob || (car.bk && car.v < 9))) {
        planDetour(car);
      }
      for (const zone of tramDoorZones) {
        const dx = car.x - zone[0];
        const dy = car.y - zone[1];
        const along = dx * zone[2] + dy * zone[3];
        const side = dx * zone[3] - dy * zone[2];
        if (
          side > 1.4 &&
          side < 9 &&
          along < -car.hl &&
          along > -car.hl - 26 &&
          sin(car.yaw) * zone[2] + cos(car.yaw) * zone[3] > 0.7 &&
          !isMotorcade
        ) {
          const gap = -along - car.hl;
          if (car.v * car.v < 2 * 5.5 * gap || gap < 3) {
            accel = min(accel, stopAccel(car, freeAccel, maxAccel, gap, 0.6));
          }
        }
      }
      car.rd = 0;
      if (car.end) {
        let remaining = -car.s - car.hl;
        for (const path of car.rt) {
          remaining += path.len;
        }
        accel = min(accel, stopAccel(car, freeAccel, maxAccel, remaining - 0.6, 0.5));
      }
      if (isMotorcade) {
        const junction = car.q;
        if (junction && car.why == 'busy' && car.v * car.v < 14 * max(0.3, junction.d)) {
          accel = min(accel, stopAccel(car, freeAccel, maxAccel, junction.d - 0.4, 0.5));
        }
      } else {
        const junction = car.q;
        if (junction) {
          const stopDistance = junction.sig && junction.line < junction.d ? junction.line : junction.d - 0.4;
          if (junction.red && stopDistance > 7 && car.v > 3) {
            const secondsToGreen = (((junction.ph0 ?? 0) - ((time / 30) % 1) + 2.56) % 1) * 30;
            const glideSpeed = max(3, stopDistance / max(1, secondsToGreen));
            if (car.v > glideSpeed) {
              accel = min(accel, max(-1.7, (glideSpeed - car.v) * 0.6 - 0.3));
            }
          }
          if (car.v * car.v < 2 * 7.5 * max(0.3, stopDistance) || car.v < 2) {
            accel = min(accel, stopAccel(car, freeAccel, maxAccel, stopDistance, 0.5));
            if (stopDistance < 14) {
              car.rd = junction.red;
            }
          } else if (junction.red || junction.d > 0) {
            accel = min(accel, -6.5);
          }
        }
        let base = -car.s - car.hl;
        for (const path of car.rt) {
          for (let i = 0; i < path.sg.length; i++) {
            const stopS = path.sg[i][0];
            const phase = path.sg[i][1];
            const gap = base + stopS;
            if (car.jam || gap < -0.6 || gap > 45 || (junction && gap >= junction.line - 0.1)) {
              continue;
            }
            const lightState = trafficLightState(time, phase);
            const grant = lightState != 2 && car.gr.find((grant) => grant.Z.includes(path) || grant.st === path);
            if (grant) {
              if (
                gap < (car.v < 1 ? -0.3 : 0.5) ||
                car.v * car.v > max(1, 2 * 4.1 * gap) ||
                grant.Z.includes(car.cp) ||
                (car.gr.some((grant) => grant.Z.includes(car.cp)) && stopS < car.hl * 2 + 3)
              ) {
                continue;
              }
              car.gr = car.gr.filter((grant2) => {
                if (grant2.Z !== grant.Z) {
                  return 1;
                }
                grant2.cl.in.delete(car);
              });
              accel = min(accel, stopAccel(car, freeAccel, maxAccel, gap, 0.5));
              continue;
            }
            if (lightState != 2 && car.v * car.v < 2 * (lightState ? 4.2 : 7) * max(0.1, gap)) {
              accel = min(accel, stopAccel(car, freeAccel, maxAccel, gap, 0.5));
              if (gap < 14) {
                car.rd = 1;
              }
            }
          }
          base += path.len;
          if (base > 50) {
            break;
          }
        }
      }
      if ((car.bus || car.k == 4) && !isMotorcade && (car.bs || findBusStop(car), car.bs)) {
        const toBusStop = car.bs.o - car.s;
        if (car.dw === 0) {
          if (toBusStop < 0.9 && car.v < 0.25) {
            car.dw = car.bus ? 7 + car.c * 4 : 3 + car.c * 2;
          } else if (toBusStop > -1) {
            accel = min(accel, stopAccel(car, freeAccel, maxAccel, toBusStop + 0.35, 0.3));
          }
        } else if (car.dw > 0) {
          accel = -3;
          car.dw -= dt * (isMotorcade ? 1 : 2);
          if (car.dw <= 0) {
            if (
              (car.dx = (car.dx || 0) + 1) < 5 &&
              cars.some((other) => {
                if (other === car || other.v < 1.5) {
                  return 0;
                }
                const dx = other.x - car.x;
                const dy = other.y - car.y;
                const ahead = dx * sin(car.yaw) + dy * cos(car.yaw);
                const side = dx * cos(car.yaw) - dy * sin(car.yaw);
                return ahead < car.hl && ahead > -22 && side < 1 && side > -3.6 && cos(other.yaw - car.yaw) > 0.7;
              })
            ) {
              car.dw = 1.2;
            } else {
              car.dw = -1;
              car.dx = 0;
            }
          }
        }
        if (toBusStop < -24 || (car.dw == 0 && toBusStop < -2)) {
          car.last = car.bs.id;
          car.bs = null;
        }
      }
      if (car.yl) {
        accel = min(accel, sirenYieldAccel(car, dt));
      }
      car.a0 = accel;
    }
    if (car.mel > 0) {
      car.mel -= dt;
      accel = min(accel, car.v > (isMotorcade ? 6 : 2) ? -4.2 : -0.1);
    }
    accel = clamp(accel, -7.5, 2.4);
    car.ac += clamp(accel - car.ac, -26 * dt, (car.ac < 0 ? 14 : 4) * dt);
    if (accel < -3) {
      car.ac = min(car.ac, accel * 0.8);
    }
    car.v += car.ac * dt;
    if (car.v < 0.02 && accel <= 0.05) {
      car.v = 0;
      car.ac = min(0, car.ac);
    }
    car.v = max(0, car.v);
    car.nv = car.v;
  };
  function tick(dt) {
    simTime += dt;
    frameCount++;
    const weather = env.cur();
    const time = env.time();
    const roads = env.roads();
    arcLoad.clear();
    for (const car of cars) {
      car.tk = simTime;
    }
    for (const car of cars) {
      if (car.arc) {
        arcLoad.set(car.arc, (arcLoad.get(car.arc) || 0) + 1 + car.bus * 0.4);
      }
    }
    spawnField = sampleSpawnField(dt, roads, player.x, player.y);
    const wantedCars = spawnField ? min(MAX_CARS, spawnField.total * crowdFactor('car', weather) * env.k()) | 0 : 0;
    traffic.want = wantedCars;
    if (env.pre) {
      env.pre(dt);
    }
    if (spawnField) {
      const startedAt = performance.now();
      let carCount = cars.length;
      let attempts = isWarm ? 4 : 60;
      if (simTime - resetTime > 0.3 || !city.tram.length) {
        for (; carCount < wantedCars && attempts-- && performance.now() - startedAt < 1.5;) {
          carCount += trySpawnCar();
        }
      }
      if (carCount >= wantedCars * 0.8 || simTime - resetTime > 3) {
        isWarm = 1;
      }
      if (!cars.length && wantedCars) {
        isWarm = 0;
      }
    }
    const trams = env.TR();
    const bodies = [];
    const makeBody = (owner, x, y, yaw, halfLength, halfWidth, body) => {
      const hx = sin(yaw);
      const hy = cos(yaw);
      const circleCount = Math.ceil(halfLength / 1.35);
      const spacing = ((halfLength - halfWidth) / max(1, circleCount - 1)) * 2;
      if (!body || body.L.length != circleCount * 2) {
        body = {
          o: owner,
          x,
          y,
          z: 0,
          yaw,
          v: 0,
          L: new Array(circleCount * 2).fill(0),
          w: halfWidth,
          h: halfLength,
          gh: 0,
        };
      }
      const points = body.L;
      for (let i = 0; i < circleCount; i++) {
        const offset = circleCount > 1 ? -(halfLength - halfWidth) + spacing * i : 0;
        points[i * 2] = x + hx * offset;
        points[i * 2 + 1] = y + hy * offset;
      }
      body.o = owner;
      body.x = x;
      body.y = y;
      body.z = owner.z || 0;
      body.yaw = yaw;
      body.v = owner.v;
      body.w = halfWidth;
      body.h = halfLength;
      return body;
    };
    for (const car of cars) {
      bodies.push((car.bd = makeBody(car, car.x, car.y, car.yaw, car.hl, car.wd, car.bd)));
    }
    for (const parked of env.still) {
      if (parked.on !== 0) {
        let body = parkedBodies.get(parked);
        if (!body || body.x !== parked.x || body.y !== parked.y || body.yaw !== parked.yaw || body.z !== (parked.z || 0)) {
          parkedBodies.set(
            parked,
            (body = makeBody(
              {
                v: 0,
                z: parked.z || 0,
                still: 1,
              },
              parked.x,
              parked.y,
              parked.yaw,
              2.3,
              1,
            )),
          );
        }
        bodies.push(body);
      }
    }
    {
      const playerCar = env.my && env.my();
      if (playerCar) {
        bodies.push(
          makeBody(
            {
              v: abs(playerCar.v),
              z: playerCar.g || 0,
              still: 1,
            },
            playerCar.x,
            playerCar.y,
            playerCar.a,
            2.3,
            0.98,
          ),
        );
      }
    }
    for (const tram of trams) {
      if (tram.sec) {
        for (const section of tram.sec) {
          bodies.push(
            makeBody(
              {
                v: tram.v,
                z: tram.z || 0,
                tram,
              },
              section[0],
              section[1],
              section[2],
              6.6,
              1.28,
            ),
          );
        }
      }
    }
    for (const tram of trams) {
      if (tram.sec && tram.v > 1 && tram.d < 450) {
        for (const seconds of [0.8, 1.6]) {
          const s = tram.s + tram.v * seconds;
          const point = trams.at(tram, s);
          const behind = trams.at(tram, s - 2);
          const ghost = makeBody(
            {
              v: tram.v,
              z: tram.z || 0,
              tram,
            },
            point[0],
            point[1],
            atan2(point[0] - behind[0], point[1] - behind[1]),
            1.3,
            1.28,
          );
          ghost.gh = 1;
          bodies.push(ghost);
        }
      }
    }
    const walkers = [];
    const bystanders = [];
    for (const man of env.men) {
      if (man.or) {
        const record = man.pr_ || (man.pr_ = [0, 0, 0, 0, 0]);
        record[0] = man.x;
        record[1] = man.y;
        record[2] = sin(man.yaw || 0) * man.v;
        record[3] = cos(man.yaw || 0) * man.v;
        record[4] = man.z || 0;
        walkers.push(record);
      } else if (man.wt > 0.5) {
        const hx = sin(man.yaw || 0);
        const hy = cos(man.yaw || 0);
        if (man.zx !== man.x) {
          man.zx = man.x;
          man.zz = isNearCrosswalk(man.x + hx * 4, man.y + hy * 4);
        }
        if (man.zz) {
          for (const distance of [2.4, 4.8, 7.2]) {
            walkers.push([man.x + hx * distance, man.y + hy * distance, 0, 0, man.z || 0, 2]);
          }
        }
      } else {
        const record = man.pq_ || (man.pq_ = [0, 0, 0, 0, 0, 3]);
        record[0] = man.x;
        record[1] = man.y;
        record[6] = man.z || 0;
        bystanders.push(record);
      }
    }
    const crowd = env.TC();
    if (crowd) {
      for (const person of crowd.TP) {
        if (person.st == 'go' || person.st == 'off') {
          walkers.push([person.x, person.y, 0, 0, person.z || 0]);
        }
      }
    }
    if (env.walk()) {
      walkers.push([player.x, player.y, 0, 0, (player.g || 0) - 0.15, 1]);
    }
    const tramDoorZones = trams
      .filter((tram) => tram.sec && (tram.dr > 0.02 || (tram.wait > 0 && tram.v < 2 && !tram.no)) && tram.d < 260)
      .map((tram) => {
        const [x, y, yaw] = tram.sec[1];
        const hx = sin(yaw);
        const hy = cos(yaw);
        return [x - hx * 7, y - hy * 7, hx, hy];
      });
    if (frameCount & 1) {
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
            if (other.tk !== simTime) {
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
      driveCar(car, dt, weather, time, bodies, walkers, bystanders, tramDoorZones);
    }
    for (const car of cars) {
      car.s += car.v * dt;
      if (car.sh !== car.shT || car.shv) {
        const maxStep = max(car.v * 0.2, car.yl ? 0.25 : 0.12) * dt;
        const step = clamp(car.shT - car.sh, -maxStep, maxStep);
        car.sh += step;
        car.shv += (step / dt - car.shv) * min(1, dt * 2.5);
        if (!step && abs(car.shv) < 0.01) {
          car.shv = 0;
        }
      }
      for (; car.rt.length > 1 && car.s - car.hl - 5 > car.rt[0].len;) {
        car.s -= car.rt[0].len;
        if (car.bs) {
          car.bs.o -= car.rt[0].len;
        }
        car.rt.shift();
      }
      {
        let along = car.s;
        let i = 0;
        for (; i < car.rt.length - 1 && along > car.rt[i].len;) {
          along -= car.rt[i].len;
          i++;
        }
        const path = car.rt[i];
        car.cp = path;
        car.at = along;
        car.r = path.a.r;
        car.arc = path.a;
        car.dir = path.a.d;
        car.ln = path.ln;
        if (car.end && i == car.rt.length - 1 && along > path.len - car.hl - 1) {
          car.s -= along - (path.len - car.hl - 1);
          car.v = 0;
          car.gone = 1;
        }
      }
      placeCar(car, dt);
      if (car.v < 0.3) {
        car.ws += dt;
        if (car.q) {
          car.wq += dt;
        }
      } else if (car.v > 2) {
        car.ws = 0;
        car.wq = 0;
      }
    }
    let surplus = cars.length - wantedCars - (cars.some((car) => car.cv !== undefined) ? 10 : 3);
    for (let i = cars.length - 1; i >= 0; i--) {
      const car = cars[i];
      const distance = vectorLength(car.x - player.x, car.y - player.y);
      const isUnseen = distance > 330 || (distance > 45 && !isVisible(car.x, car.y, distance));
      if (
        car.cv === undefined &&
        (distance > CAR_RADIUS + 45 ||
          env.shut(car.r) ||
          (isUnseen && (car.gone || car.ws > (car.rd ? 70 : 32) || (surplus > 0 && random() < dt))))
      ) {
        surplus--;
        removeCar(i);
      }
    }
  }
  const currentPath = (car) => car.cp || car.rt[0];
  const removeCar = (index) => {
    const car = cars[index];
    for (const grant of car.gr) {
      grant.cl.in.delete(car);
    }
    cars.splice(index, 1);
  };
  const planDetour = (car) => {
    if (car.ob) {
      const obstacle = car.ob;
      const dx = obstacle.x - car.x;
      const dy = obstacle.y - car.y;
      const ahead = dx * sin(car.yaw) + dy * cos(car.yaw);
      const isStill = obstacle.o.still || obstacle.o.dw > 0 || (obstacle.o.v || 0) < 0.4;
      if (obstacle.o.bd) {
        car.ob = obstacle.o.bd;
      }
      if (
        car.yl ||
        car.cp.con ||
        ahead < -(obstacle.h + car.hl + 0.6) ||
        (!isStill && ahead > obstacle.h + car.hl + 1) ||
        ((car.obt += 0.07) > 25 && car.v < 0.3)
      ) {
        car.ob = null;
        if (!car.yl || car.yl.run) {
          car.shT = 0;
        }
      }
      return;
    }
    const blockerBody = car.bb;
    if (
      !blockerBody ||
      blockerBody.o !== car.bk ||
      car.yl ||
      car.bs ||
      car.cp.con ||
      car.cp.ln < 0 ||
      blockerBody.v > 0.15 ||
      !(blockerBody.o.still || blockerBody.o.dw > 0)
    ) {
      return;
    }
    const lane = car.cp;
    const road = car.r;
    const dx = blockerBody.x - car.x;
    const dy = blockerBody.y - car.y;
    const ahead = dx * sin(car.yaw) + dy * cos(car.yaw);
    if (
      ahead < 0 ||
      ahead > 45 ||
      lane.len - car.at < ahead + blockerBody.h + car.hl + 5 ||
      (car.q && car.q.line < ahead + blockerBody.h + car.hl + 3)
    ) {
      return;
    }
    const sample = routePoint(car, car.s + ahead);
    const side = (blockerBody.x - sample[0]) * sample[4] - (blockerBody.y - sample[1]) * sample[3];
    const shift = side - blockerBody.w - car.wd - 0.35;
    if (shift > -0.25 || shift < -3.4) {
      return;
    }
    const laneOffset2 = -laneOffset(road, car.dir, lane.ln) * car.dir;
    const leftEdge = road.ow ? -road.w / 2 + 0.4 : 0;
    const crossesCenter = laneOffset2 + shift - car.wd < leftEdge;
    if (!(road.ow && crossesCenter) && !(crossesCenter && laneOffset2 + shift - car.wd < -road.w / 2 + 1.2)) {
      for (const other of cars) {
        if (other === car || other === blockerBody.o) {
          continue;
        }
        const dx = other.x - car.x;
        const dy = other.y - car.y;
        const ahead2 = dx * sample[3] + dy * sample[4];
        const side = dx * sample[4] - dy * sample[3];
        if (sin(other.yaw) * sample[3] + cos(other.yaw) * sample[4] < -0.3) {
          if (crossesCenter && ahead2 > -6 && ahead2 < ahead + 30 + other.v * 7 && side > -7 && side < 2) {
            return;
          }
        } else if (
          side < -0.9 &&
          side > shift - other.wd - car.wd - 0.3 &&
          ahead2 > -12 - max(0, other.v - car.v) * 3 &&
          ahead2 < ahead + blockerBody.h + car.hl + 4
        ) {
          return;
        }
      }
      for (const tram of env.TR()) {
        if (
          tram.sec &&
          tram.sec.some((section) => {
            const dx = section[0] - car.x;
            const dy = section[1] - car.y;
            const ahead2 = dx * sample[3] + dy * sample[4];
            const side = dx * sample[4] - dy * sample[3];
            return ahead2 > -30 && ahead2 < ahead + 45 && side < 0 && side > shift - 2.4;
          })
        ) {
          return;
        }
      }
      car.ob = blockerBody;
      car.obt = 0;
      car.shT = shift;
    }
  };
  const sirenYieldAccel = (car, dt) => {
    if (
      car.yl.run ||
      car.cp.cl ||
      car.gr.some((grant) => car.rt.indexOf(grant.Z[0]) <= car.rt.indexOf(car.cp) + 1 && car.cp.len - car.at < car.hl + 3)
    ) {
      return 99;
    }
    if (car.gr.length) {
      for (const grant of car.gr) {
        grant.cl.in.delete(car);
      }
      car.gr = [];
    }
    return abs(car.shT - car.sh) > 0.15 ? (3.2 - car.v) * 1.4 : -2.6;
  };
  const tramBlockDistance = (tram) => {
    const range = min(46, 9 + tram.v * 1.2 + (tram.v * tram.v) / 2.6);
    const clearDistance = 1000000000;
    const trams = env.TR();
    const nearCars = cars.filter(
      (car) => vectorLength(car.x - tram.x, car.y - tram.y) < range + 9 && car.bd && abs(car.z - (tram.z || 0)) < 2.4,
    );
    const motorcadePoints = [];
    for (const car of cars) {
      if (car.cv !== undefined && vectorLength(car.x - tram.x, car.y - tram.y) < 110) {
        for (let reach = -car.hl; reach < 30 + car.v * 2.2; reach += 2.5) {
          const point = routePoint(car, max(0, car.s + reach));
          if (vectorLength(point[0] - tram.x, point[1] - tram.y) < range + 9) {
            motorcadePoints.push(point);
          }
        }
      }
    }
    const futurePoints = [];
    for (const car of nearCars) {
      if (car.v > 1) {
        for (const seconds of [0.5, 1, 1.6]) {
          const ahead = car.hl + car.v * seconds;
          if (car.q && ahead > car.q.d + car.hl) {
            break;
          }
          futurePoints.push(routePoint(car, car.s + ahead));
        }
      }
    }
    if (!nearCars.length && !motorcadePoints.length) {
      return clearDistance;
    }
    for (let distance = 1; distance < range; distance += 1.6) {
      const tramPoint = trams.at(tram, tram.s + distance);
      for (const point of futurePoints) {
        const dx = point[0] - tramPoint[0];
        const dy = point[1] - tramPoint[1];
        if (dx * dx + dy * dy < 4.4) {
          return distance - 3;
        }
      }
      if (distance > 4 + (tram.v * tram.v) / 5) {
        for (const point of motorcadePoints) {
          const dx = point[0] - tramPoint[0];
          const dy = point[1] - tramPoint[1];
          if (dx * dx + dy * dy < 6.2 && abs(point[3] * tram.hx + point[4] * tram.hy) < 0.85) {
            return distance - 1.5;
          }
        }
      }
      for (const car of nearCars) {
        for (let i = 0; i < car.bd.L.length; i += 2) {
          const dx = car.bd.L[i] - tramPoint[0];
          const dy = car.bd.L[i + 1] - tramPoint[1];
          if (dx * dx + dy * dy < (1.48 + car.wd) ** 2) {
            return distance - car.wd;
          }
        }
      }
    }
    return clearDistance;
  };
  const isSpotFree = (x, y) => !cars.some((car) => vectorLength(car.x - x, car.y - y) < 9 + car.bus);
  const resetTraffic = () => {
    for (const node of nodes.values()) {
      if (node.cl) {
        node.cl.in.clear();
      }
    }
    isWarm = 0;
    spawnField = null;
    sampleSpawnField.reset();
    resetTime = simTime;
  };
  let lastCount = 0;
  const traffic = {
    want: 0,
    step(dt) {
      if (lastCount && !cars.length) {
        resetTraffic();
      }
      for (let remaining = dt; remaining > 0.0001; remaining -= 0.034) {
        tick(min(remaining, 0.034));
      }
      lastCount = cars.length;
    },
    reset: resetTraffic,
    block: tramBlockDistance,
    free: isSpotFree,
    edges: roadEdges,
    ins: inArcs,
    arcOf,
    lane: laneOf,
    con: connectLanes,
    outs: outArcs,
    add: addCar,
    clus: junctionCluster,
    headAt: headingAtEnd,
    pos: routePoint,
    at: samplePath,
    kill: removeCar,
    curOf: currentPath,
    get warm() {
      return isWarm;
    },
    get T() {
      return simTime;
    },
  };
  return traffic;
}

import { vectorLength } from '../../../shared/math/vector-length.ts';
import { clamp } from '../../../shared/math/scalar.ts';
import type { Cluster, GraphArc, GraphEdge } from './road-nodes.ts';
import type { Flag } from '../../../shared/math/scalar.ts';

const { sin, cos, atan2, min, max, abs, sqrt } = Math;

/** стоп-линия на пути: расстояние от начала и фаза светофора */
export type StopLine = [distance: number, phase: number];

/** путь машины: полоса дороги или поворот на перекрёстке */
export interface CarPath {
  id: number;
  /** точки плотно: x, y, высота, расстояние от начала */
  packedPoints: Float64Array;
  pointCount: number;
  len: number;
  /** расстояние и скорость на изгибах */
  speedLimits: number[][];
  /** отсчёты через 1,3 м: x, y, высота, направление */
  samples: number[][];
  stopLines: StopLine[];
  busStops: number[];
  /** направление дороги, у поворота то, куда он ведёт */
  a: GraphArc;
  /** -1: середина проезжей части */
  laneIndex: number;
  cluster: Cluster | null;
  isConnector?: Flag;
  /** откуда ведёт поворот */
  fromLane?: CarPath;
  /** угол поворота */
  turn?: number;
  turnRadius?: number;
}

const wrapAngle = (angle: number) => atan2(sin(angle), cos(angle));

/** излом ломаной в средней из трёх точек, радианы без знака */
const bendAt = (previous: number[], corner: number[], following: number[]) =>
  abs(wrapAngle(atan2(following[0] - corner[0], following[1] - corner[1]) - atan2(corner[0] - previous[0], corner[1] - previous[1])));

/** точка пути на расстоянии s от начала: x, y, высота, направление */
export const samplePath = (path: CarPath, s: number, out = [0, 0, 0, 0, 0]) => {
  const packed = path.packedPoints;
  let low = 0;
  let high = path.pointCount - 1;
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

/**
 * Строит путь машины: полосу или поворот на перекрёстке.
 * packedPoints: точки плотно, по четыре числа (x, y, высота, расстояние от начала), len: длина;
 * speedLimits: [расстояние, скорость] на изгибах, samples: отсчёты через 1,3 м для проверки пересечений;
 * остальное даёт extra: направление и полоса дороги, перекрёсток, стоп-линии, остановки, turn угол поворота.
 */
export const buildPath = (id: number, points: number[][], extra: Partial<CarPath> & Pick<CarPath, 'a' | 'laneIndex' | 'cluster'>) => {
  const pointCount = points.length;
  const packed = new Float64Array(pointCount * 4);
  let along = 0;
  for (let i = 0; i < pointCount; i++) {
    if (i) {
      along += vectorLength(points[i][0] - points[i - 1][0], points[i][1] - points[i - 1][1]);
    }
    packed.set([points[i][0], points[i][1], points[i][2] || 0, along], i * 4);
  }
  const path: CarPath = {
    id,
    packedPoints: packed,
    pointCount,
    len: max(along, 0.01),
    speedLimits: [],
    ...extra,
  } as CarPath;
  for (let i = 1; i < pointCount - 1; i++) {
    const headingIn = atan2(packed[i * 4] - packed[i * 4 - 4], packed[i * 4 + 1] - packed[i * 4 - 3]);
    const headingOut = atan2(packed[i * 4 + 4] - packed[i * 4], packed[i * 4 + 5] - packed[i * 4 + 1]);
    const bend = abs(wrapAngle(headingOut - headingIn));
    const halfSpan = max(0.4, (packed[i * 4 + 7] - packed[i * 4 - 1]) / 2);
    if (bend > 0.02 && !extra.isConnector && halfSpan / bend < 110) {
      path.speedLimits.push([packed[i * 4 + 3], max(2.2, sqrt((2.3 * halfSpan) / bend))]);
    }
  }
  const sampleCount = max(1, Math.ceil(path.len / 1.3));
  path.samples = [];
  for (let i = 0; i <= sampleCount; i++) {
    path.samples.push(samplePath(path, (path.len * i) / sampleCount));
  }
  return path;
};

/** линия вдоль участка дороги, сдвинутая от оси вбок */
export const offsetEdgeLine = (edge: GraphEdge, startS: number, endS: number, lateralOffset: number) => {
  const pts = edge.r.points;
  const heights = edge.r.z;
  const line = [];
  let along = 0;
  const cumulative = [0];
  for (let i = edge.a + 1; i <= edge.b; i++) {
    cumulative.push((along += vectorLength(pts[i * 2] - pts[i * 2 - 2], pts[i * 2 + 1] - pts[i * 2 - 1])));
  }
  const pointAt = (s: number) => {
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
  const normals: number[][] = [];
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

/** скругляет изломы полосы, чтобы машина поворачивала плавно */
export const roundCorners = (line: number[][]) => {
  const pointCount = line.length;
  const rounded = [line[0]];
  for (let i = 1; i < pointCount - 1; i++) {
    const previous = line[i - 1];
    const corner = line[i];
    const following = line[i + 1];
    const lengthIn = vectorLength(corner[0] - previous[0], corner[1] - previous[1]);
    const lengthOut = vectorLength(following[0] - corner[0], following[1] - corner[1]);
    const bend = bendAt(previous, corner, following);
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

export const bezierLine = (start: number[], startDir: number[], end: number[], endDir: number[], startHandle: number, endHandle: number) => {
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

/** самый крутой изгиб линии, метры радиуса */
export const minTurnRadius = (line: number[][]) => {
  let radius = 1000;
  for (let i = 1; i < line.length - 1; i++) {
    const lengthIn = vectorLength(line[i][0] - line[i - 1][0], line[i][1] - line[i - 1][1]);
    const lengthOut = vectorLength(line[i + 1][0] - line[i][0], line[i + 1][1] - line[i][1]);
    const bend = bendAt(line[i - 1], line[i], line[i + 1]);
    if (bend > 0.001) {
      radius = min(radius, (lengthIn + lengthOut) / 2 / bend);
    }
  }
  return radius;
};

/** ограничения скорости на повороте перекрёстка: оставлены только те, что не перекрыты более строгими соседями */
export const connectorSpeedLimits = (connector: CarPath) => {
  const packed = connector.packedPoints;
  const speedLimits = [];
  for (let i = 1; i < connector.pointCount - 1; i++) {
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
  const kept: number[][] = [];
  for (const limit of speedLimits) {
    if (!kept.some((other) => limit[1] * limit[1] > other[1] * other[1] + 2.4 * abs(limit[0] - other[0]) - 1)) {
      kept.push(limit);
    }
  }
  return kept;
};

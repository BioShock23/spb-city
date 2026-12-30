import { clamp } from '../shared/math.ts';
import type { Lens, Reticle } from './aim.ts';

/** след пули в мире */
export interface Tracer {
  from: number[];
  to: number[];
  age: number;
}

/** вспышка у ствола */
interface Flash {
  center: number[];
  size: number;
  turn: number;
  strength: number;
}

export const TRACER_LIFE = 0.12;
const TRACER_SPEED = 420;
const TRACER_START = 6;
const NEAREST = 0.05;

const SQUARE = [[-1, -1], [1, -1], [1, 1], [-1, 1]];
const TRIANGLES = [[0, -1, -1], [1, 1, -1], [2, 1, 1], [0, -1, -1], [2, 1, 1], [3, -1, 1]];
const FLASH_PETALS = [[1, 0.35], [0.35, 1], [0.6, 0.6]];

const quad = (corners: number[][], color: number[]) => TRIANGLES.flatMap(([i, u, v]) => [...corners[i], ...color, u, v]);

const project = ([x, y, z]: number[], lens: number[]) => [x * lens[0], y * lens[1], -z * 1.002 - 0.02, -z];

export const flashQuads = ({ center, size, turn, strength }: Flash, lens: number[]) =>
  FLASH_PETALS.flatMap(([width, height], i) => {
    const angle = turn + i * 0.5;
    const [s, c] = [Math.sin(angle), Math.cos(angle)];
    const corners = SQUARE.map(([u, v]) => [u * width, v * height]).map(([x, y]) =>
      project([center[0] + (x * c - y * s) * size, center[1] + (x * s + y * c) * size, center[2]], lens));
    return quad(corners, i === 2 ? [1, 0.95, 0.75, strength] : [1, 0.6, 0.2, strength]);
  });

export const reticleQuad = (at: number[], { size, dot, ring }: Reticle, lens: number[]) =>
  quad(SQUARE.map(([u, v]) => project([at[0] + u * size, at[1] + v * size, at[2]], lens)), [dot, ring, 0, 1]);

/** mark: сдвиг метки от середины окуляра. etched: сетка с делениями, иначе светящаяся точка. */
export const lensQuad = (at: number[], { radius, etched, mark, open }: Lens & { mark: number[]; open: number }, lens: number[]) =>
  quad(SQUARE.map(([u, v]) => project([at[0] + u * radius, at[1] + v * radius, at[2]], lens)), [mark[0] / radius, mark[1] / radius, open, etched ? 1 : 0]);

const acrossLine = (start: number[], end: number[], aspect: number) => {
  const line = [(end[0] / end[3] - start[0] / start[3]) * aspect, end[1] / end[3] - start[1] / start[3]];
  const length = Math.hypot(...line) || 1;
  return ([, , , depth]: number[]) => {
    const width = Math.max(0.004, 0.012 / depth) * depth;
    return [(-line[1] / length / aspect) * width, (line[0] / length) * width];
  };
};

/** Летящий след пули. toClip переводит точку мира в координаты экрана. */
export const tracerQuads = ({ from, to, age }: Tracer, toClip: (point: number[]) => number[], aspect: number) => {
  const delta = to.map((value: number, i: number) => value - from[i]);
  const length = Math.hypot(...delta);
  const head = Math.min(1, (age * TRACER_SPEED + TRACER_START) / length);
  const tail = clamp(((age - 0.035) * 60) / length, 0, head * 0.98);
  const [start, end] = [tail, head].map((part) => toClip(from.map((value: number, i: number) => value + delta[i] * part)));
  if (start[3] < NEAREST || end[3] < NEAREST) return [];
  const across = acrossLine(start, end, aspect);
  const edge = (point: number[], sign: number) => {
    const side = across(point);
    return [point[0] + side[0] * sign, point[1] + side[1] * sign, 0, point[3]];
  };
  return quad([edge(start, -1), edge(end, -1), edge(end, 1), edge(start, 1)], [1, 0.8, 0.45, 1 - age / TRACER_LIFE]);
};

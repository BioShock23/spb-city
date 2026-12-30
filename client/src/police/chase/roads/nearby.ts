import { clamp } from '../../../shared/math.ts';
import type { Vec2 } from '../../../engine/shared/math/vec3.ts';
import type { RoadPart } from './graph.ts';

const CELL = 24;

const cellKey = (column: number, row: number) => column * 100003 + row;

/** ближайшее место на оси участка; at метров от его начала, outside: сколько до края проезжей части */
export interface RoadSpot {
  part: RoadPart;
  at: number;
  place: Vec2;
  away: number;
  outside: number;
}

const cellsAlong = (part: RoadPart, axis: number) => {
  const [from, to] = [part.from[axis], part.to[axis]];
  const spare = part.width * 0.5;
  return [Math.floor((Math.min(from, to) - spare) / CELL), Math.floor((Math.max(from, to) + spare) / CELL)];
};

const sortIntoCells = (parts: RoadPart[]) => {
  const cells = new Map<number, RoadPart[]>();
  for (const part of parts) {
    const [left, right] = cellsAlong(part, 0);
    const [low, high] = cellsAlong(part, 1);
    for (let column = left; column <= right; column++) for (let row = low; row <= high; row++) {
      const key = cellKey(column, row);
      if (!cells.has(key)) cells.set(key, []);
      cells.get(key)!.push(part);
    }
  }
  return cells;
};

const project = (part: RoadPart, x: number, y: number): RoadSpot => {
  const [dx, dy] = [x - part.from[0], y - part.from[1]];
  const at = clamp(dx * part.along[0] + dy * part.along[1], 0, part.length);
  const place: Vec2 = [part.from[0] + part.along[0] * at, part.from[1] + part.along[1] * at];
  const away = Math.hypot(x - place[0], y - place[1]);
  return { part, at, place, away, outside: away - part.half };
};

/** Ищет участок, до проезжей части которого ближе всего. reach: на сколько клеток смотреть вокруг. */
export const createNearest = (parts: RoadPart[]) => {
  const cells = sortIntoCells(parts);
  return (x: number, y: number, reach = 1): RoadSpot | null => {
    const [column, row] = [Math.floor(x / CELL), Math.floor(y / CELL)];
    let best: RoadSpot | null = null;
    for (let i = -reach; i <= reach; i++) for (let j = -reach; j <= reach; j++) for (const part of cells.get(cellKey(column + i, row + j)) ?? []) {
      const found = project(part, x, y);
      if (!best || found.outside < best.outside) best = found;
    }
    return best;
  };
};

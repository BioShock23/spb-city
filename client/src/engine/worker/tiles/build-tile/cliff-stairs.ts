import { climbOf, isOnCliff } from '../../../shared/city/cliffs.ts';
import { getHills, heightOfLevel, levelFor } from '../../../shared/city/hills.ts';
import { TILE_SIZE } from '../../../shared/city/grid.ts';
import { lerp } from '../../../shared/math/scalar.ts';
import { vectorLength } from '../../../shared/math/vector-length.ts';
import { standOnLevel } from '../../geometry/house-levels.ts';
import type { CliffStair } from '../../../shared/city/cliffs.ts';
import type { TileMeshBuilder } from '../tile-geometry.ts';
import type { Vec3 } from '../../../shared/math/vec3.ts';

const GRANITE: Vec3 = [156, 132, 124];
const SIDE_GRANITE: Vec3 = [132, 112, 106];
const STONE = 9;
const RISE = 0.18;
const SIDE_WIDTH = 0.5;
const SIDE_HEIGHT = 0.8;

type Point = readonly [along: number, across: number, height: number];

/** Лестницы на обрыве. Высоты настоящие, поэтому каждая вершина встаёт на свою ступень рельефа с поправкой. */
export const addCliffStairs = (mesh: TileMeshBuilder, originX: number, originY: number) => {
  for (const { stair, low, high } of getHills()?.cliffs.stairs ?? []) {
    const [x, y] = stair.from;
    if (x < originX || y < originY || x >= originX + TILE_SIZE || y >= originY + TILE_SIZE) continue;
    buildStair(mesh, stair, low, high, originX, originY);
  }
  standOnLevel(0);
};

const buildStair = (mesh: TileMeshBuilder, stair: CliffStair, foot: number, top: number, originX: number, originY: number) => {
  const { from, to, halfWidth } = stair;
  const length = vectorLength(to[0] - from[0], to[1] - from[1]);
  const [cos, sin] = [(to[0] - from[0]) / length, (to[1] - from[1]) / length];
  const quad = (points: [Point, Point, Point, Point], normal: Point, color: Vec3) => {
    const corners = points.map(([along, across, height]) => {
      const level = levelFor(height);
      standOnLevel(level);
      const x = from[0] + along * cos - across * sin - originX;
      const y = from[1] + along * sin + across * cos - originY;
      return mesh.addVertex(x, height - heightOfLevel(level), -y, STONE, normal[0] * cos - normal[1] * sin, normal[2], -(normal[0] * sin + normal[1] * cos), ...color);
    }) as [number, number, number, number];
    mesh.quad(...corners);
  };
  const heightAt = (along: number) => lerp(foot, top, climbOf(stair, along / length));

  // плита у подножия закрывает неровный край вырезанной земли
  quad([[-0.7, halfWidth, foot + 0.03], [-0.7, -halfWidth, foot + 0.03], [0, -halfWidth, foot + 0.03], [0, halfWidth, foot + 0.03]], [0, 0, 1], GRANITE);
  const steps = Math.round((top - foot) / RISE);
  let start = 0;
  let below = foot;
  for (let i = 1; i <= steps; i++) {
    const height = lerp(foot, top, i / steps);
    let end = start;
    while (end < length && heightAt(end) < height - 1e-4) end += 0.02;
    if (i === steps) end = length + 0.4;
    else if (Math.abs((i / steps) * stair.flights - Math.round((i / steps) * stair.flights)) < stair.flights / steps / 2) end = Math.min(length, Math.round((i / steps) * stair.flights) * (length / stair.flights));
    quad([[start, halfWidth, below], [start, -halfWidth, below], [start, -halfWidth, height], [start, halfWidth, height]], [-1, 0, 0], SIDE_GRANITE);
    quad([[start, halfWidth, height], [start, -halfWidth, height], [end, -halfWidth, height], [end, halfWidth, height]], [0, 0, 1], GRANITE);
    start = end;
    below = height;
  }

  const parts = 24;
  for (const side of [-1, 1]) {
    const inner = side * halfWidth;
    const outer = side * (halfWidth + SIDE_WIDTH);
    for (let i = 0; i < parts; i++) {
      const [a, b] = [(i / parts) * length, ((i + 1) / parts) * length];
      const [topA, topB] = [heightAt(a) + SIDE_HEIGHT, heightAt(b) + SIDE_HEIGHT];
      const face = (across: number, normal: Point) => {
        const ends: [Point, Point, Point, Point] = [[a, across, foot - 1], [b, across, foot - 1], [b, across, topB], [a, across, topA]];
        quad(normal[1] > 0 ? [ends[1], ends[0], ends[3], ends[2]] : ends, normal, SIDE_GRANITE);
      };
      face(outer, [0, side, 0]);
      face(inner, [0, -side, 0]);
      const lid: [Point, Point, Point, Point] = [[a, inner, topA], [a, outer, topA], [b, outer, topB], [b, inner, topB]];
      quad(side < 0 ? lid : [lid[1], lid[0], lid[3], lid[2]], [0, 0, 1], GRANITE);
    }
    const [low, high] = [foot - 1, foot + SIDE_HEIGHT];
    const [left, right] = [Math.max(inner, outer), Math.min(inner, outer)];
    quad([[0, left, low], [0, right, low], [0, right, high], [0, left, high]], [-1, 0, 0], SIDE_GRANITE);
  }
};

/** Убирает то, что попало на стену обрыва. Запись: x, потом z под номером depth. */
export const keepOffCliffs = (items: number[], size: number, depth: number, originX: number, originY: number) => {
  if (!getHills()) return items;
  const kept: number[] = [];
  for (let i = 0; i < items.length; i += size) if (!isOnCliff(originX + items[i]!, originY - items[i + depth]!)) kept.push(...items.slice(i, i + size));
  return kept;
};

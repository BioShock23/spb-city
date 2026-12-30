import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { before, test } from 'node:test';

globalThis.__SPB_PLACE__ = 'izhevsk';
const { CLIFFS, cliffWalls, planCliffs } = await import('../../src/engine/shared/city/cliffs.ts');
const { getHills, hillAt, readHills } = await import('../../src/engine/shared/city/hills.ts');
const { TileMeshBuilder } = await import('../../src/engine/worker/tiles/tile-geometry.ts');

const read = (name: string) => readFileSync(new URL(`../../data/${name}`, import.meta.url));

type Point = readonly [x: number, y: number];

const side = (a: Point, b: Point, p: Point) => (b[0] - a[0]) * (p[1] - a[1]) - (b[1] - a[1]) * (p[0] - a[0]);

/** сколько стен пересекает прямой путь */
const wallsBetween = (from: Point, to: Point) => {
  const { outlines, sides } = cliffWalls();
  return [...outlines, ...sides].filter(([x1, y1, x2, y2]) => {
    const [a, b]: [Point, Point] = [[x1, y1], [x2, y2]];
    return side(a, b, from) > 0 !== side(a, b, to) > 0 && side(from, to, a) > 0 !== side(from, to, b) > 0;
  }).length;
};

before(() => readHills(new Uint8Array(Buffer.concat([read('izhevsk.bin'), read('izhevsk-hills.bin')]))));

test('HillAt_AcrossCliff_RisesSteeply', () => {
  // Arrange
  const [bottom, top]: [Point, Point] = [[45354, -100], [45366, -100]];

  // Act
  const rise = hillAt(...top) - hillAt(...bottom);

  // Assert
  assert.ok(rise > 18, `подъём ${rise}`);
});

test('CliffWalls_PathOutsideStairs_IsBlocked', () => {
  // Arrange
  const rows = [380, 300, 120, 60, 40, -40, -150, -230, -300, -450, -600];

  // Act
  const open = rows.filter((y) => wallsBetween([45250, y], [45470, y]) === 0);

  // Assert
  assert.deepEqual(open, []);
});

test('CliffWalls_PathAlongEveryStair_IsFree', () => {
  // Arrange
  const stairs = CLIFFS.flatMap((cliff) => cliff.stairs);

  // Act
  const blocked = stairs.filter(({ from, to }) => wallsBetween([from[0] - 2, from[1]], [to[0] + 2, to[1]]) > 0);

  // Assert
  assert.deepEqual(blocked, []);
});

test('CliffWalls_StepOffStairSideways_IsBlocked', () => {
  // Arrange
  const middles = planCliffs().stairs.map(([a, , c]) => [(a![0] + c![0]) / 2, (a![1] + c![1]) / 2] as const);

  // Act
  const open = middles.filter(([x, y]) => wallsBetween([x, y], [x, y + 12]) === 0 || wallsBetween([x, y], [x, y - 12]) === 0);

  // Assert
  assert.deepEqual(open, []);
});

test('Stairs_BothEnds_MeetTheGround', () => {
  // Arrange
  const ends = getHills()!.cliffs.stairs.flatMap(({ stair, low, high }) => [{ point: stair.from, height: low }, { point: stair.to, height: high }]);

  // Act
  const gaps = ends.map(({ point, height }) => Math.abs(hillAt(...point) - height));

  // Assert
  assert.ok(Math.max(...gaps) < 1, `${gaps}`);
});

test('Drape_GroundOnCliff_FollowsTheWallClosely', () => {
  // Arrange
  const [originX, originY] = [45000, -500];
  const ground = new TileMeshBuilder();
  const corner = (x: number, y: number) => ground.addVertex(x, 0, -y, 12, 0, 1, 0, 1, 1, 1);
  ground.quad(corner(0, 0), corner(500, 0), corner(500, 500), corner(0, 500));

  // Act
  ground.drape(12, originX, originY);

  // Assert
  const placeOf = (i: number): Point => [originX + ground.positions[i * 4]! / 20, originY - ground.positions[i * 4 + 2]! / 20];
  let worst = 0;
  for (let i = 0; i < ground.indices.count; i += 3) {
    const corners = [0, 1, 2].map((k) => placeOf(ground.indices.a[i + k]!));
    const center = [0, 1].map((k) => corners.reduce((sum, point) => sum + point[k]!, 0) / 3) as [number, number];
    worst = Math.max(worst, Math.abs(hillAt(...center) - corners.reduce((sum, point) => sum + hillAt(point[0], point[1]), 0) / 3));
  }
  assert.ok(worst < 1.5, `земля отстаёт от склона на ${worst} м`);
});

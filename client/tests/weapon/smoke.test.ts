import assert from 'node:assert/strict';
import { beforeEach, test } from 'node:test';

import { matchesGolden } from '../support/golden.ts';
import { loadSmoke } from '../support/subjects/smoke.ts';
import { createWorld } from '../support/world.ts';
import type { Puff, Wisp } from '../../src/weapon/smoke/simulation.ts';

type Smoke = typeof import('../../src/weapon/smoke.ts');

let createSmoke: Smoke['createSmoke'], wispQuads: Smoke['wispQuads'], puffQuads: Smoke['puffQuads'];

beforeEach(async () => {
  createWorld();
  ({ createSmoke, wispQuads, puffQuads } = await loadSmoke());
});

const MUZZLE = [0, 1.5, -1];
const FORWARD = [0, 0, -1];
const COLOR = [0.5, 0.5, 0.5];
const VIEW = { toClip: ([x, y, z]: number[]) => [x, y, 0, -z], zoom: 2, aspect: 1.5 };
const near = (actual: number, expected: number) => assert.ok(Math.abs(actual - expected) < 1e-9, `${actual} != ${expected}`);
const run = (smoke: ReturnType<typeof createSmoke>, frames: number, dt = 0.02) => {
  for (let i = 0; i < frames; i++) smoke.step(dt, MUZZLE, FORWARD);
};
const wisp = (x: number, { trail = 0, age = 0.5, z = -2 } = {}) => ({ at: [x, 0, z], age, strength: 1, trail, mark: 1 }) as Wisp;
const vertices = (data: number[]) => Array.from({ length: data.length / 10 }, (_, i) => data.slice(i * 10, i * 10 + 10));

test('Shot_Once_HeatsBarrelAndThrowsPuffs', () => {
  // Arrange
  const smoke = createSmoke();

  // Act
  smoke.shot(MUZZLE, FORWARD, { heat: 0.4, puffs: 3 });

  // Assert
  assert.equal(smoke.state.heat, 0.4);
  assert.equal(smoke.state.puffs.length, 3);
  assert.ok(smoke.state.puffs.every(({ speed, age }) => speed[2] < 0 && age === 0));
});

test('Shot_Repeated_HeatStopsAtOne', () => {
  // Arrange
  const smoke = createSmoke();

  // Act
  for (let i = 0; i < 5; i++) smoke.shot(MUZZLE, FORWARD, { heat: 0.4, puffs: 0 });

  // Assert
  assert.equal(smoke.state.heat, 1);
});

test('Shot_OverPuffLimit_DropsOldestPuffs', () => {
  // Arrange
  const smoke = createSmoke();
  smoke.shot(MUZZLE, FORWARD, { heat: 0, puffs: 58 });
  const tenth = smoke.state.puffs[9];

  // Act
  smoke.shot(MUZZLE, FORWARD, { heat: 0, puffs: 9 });

  // Assert
  assert.equal(smoke.state.puffs.length, 60);
  assert.equal(smoke.state.puffs[2], tenth);
});

test('Step_HotBarrel_CoolsAndTrailsWisps', () => {
  // Arrange
  const smoke = createSmoke();
  smoke.shot(MUZZLE, FORWARD, { heat: 1, puffs: 0 });

  // Act
  run(smoke, 25);

  // Assert
  near(smoke.state.heat, 0.8);
  assert.equal(smoke.state.wisps.length, 25);
});

test('Step_ShorterThanWispInterval_EmitsEverySecondFrame', () => {
  // Arrange
  const smoke = createSmoke();
  smoke.shot(MUZZLE, FORWARD, { heat: 1, puffs: 0 });

  // Act
  run(smoke, 20, 1 / 60);

  // Assert
  assert.equal(smoke.state.wisps.length, 10);
});

test('Step_ColdBarrel_BreaksTrailWithoutWisps', () => {
  // Arrange
  const smoke = createSmoke();

  // Act
  run(smoke, 3);

  // Assert
  assert.equal(smoke.state.wisps.length, 0);
  assert.equal(smoke.state.trail, 3);
  assert.equal(smoke.state.heat, 0);
});

for (const [heat, count] of [[0.02, 0], [0.05, 1]] as const)
  test(`Step_BarrelHeat${heat}_Emits${count}Wisps`, () => {
    // Arrange
    const smoke = createSmoke();
    smoke.shot(MUZZLE, FORWARD, { heat, puffs: 0 });

    // Act
    run(smoke, 1);

    // Assert
    assert.equal(smoke.state.wisps.length, count);
  });

test('Step_Long_OldWispsAndPuffsDisappear', () => {
  // Arrange
  const smoke = createSmoke();
  smoke.shot(MUZZLE, FORWARD, { heat: 0.3, puffs: 5 });
  run(smoke, 5);

  // Act
  run(smoke, 160);

  // Assert
  assert.deepEqual([smoke.state.wisps.length, smoke.state.puffs.length], [0, 0]);
});

test('Step_AfterVolley_DriftsAsBefore', () => {
  // Arrange
  const smoke = createSmoke();
  smoke.shot(MUZZLE, FORWARD, { heat: 0.9, puffs: 9 });
  const snapshots = [];

  // Act
  for (let i = 0; i < 4; i++) {
    run(smoke, 12);
    smoke.shot(MUZZLE, FORWARD, { heat: 0.16, puffs: 1 });
    snapshots.push(structuredClone({ heat: smoke.state.heat, puffs: smoke.state.puffs.slice(-4), wisps: smoke.state.wisps.filter((_, at: number) => at % 6 === 0) }));
  }

  // Assert
  matchesGolden('weapon/smoke-drift', snapshots);
});

test('Cool_HotSmoke_StopsHeatButKeepsSmoke', () => {
  // Arrange
  const smoke = createSmoke();
  smoke.shot(MUZZLE, FORWARD, { heat: 1, puffs: 3 });
  run(smoke, 2);
  const trail = smoke.state.trail;

  // Act
  smoke.cool();

  // Assert
  assert.deepEqual([smoke.state.heat, smoke.state.trail, smoke.state.wisps.length, smoke.state.puffs.length], [0, trail + 1, 2, 3]);
});

test('Clear_HotSmoke_RemovesEverything', () => {
  // Arrange
  const smoke = createSmoke();
  smoke.shot(MUZZLE, FORWARD, { heat: 1, puffs: 3 });
  run(smoke, 2);
  const trail = smoke.state.trail;

  // Act
  smoke.clear();

  // Assert
  assert.deepEqual([smoke.state.heat, smoke.state.trail, smoke.state.wisps.length, smoke.state.puffs.length], [0, trail + 1, 0, 0]);
});

test('WispQuads_SameTrail_JoinsNeighboursWithTriangles', () => {
  // Arrange
  const wisps = [wisp(0), wisp(0.1), wisp(0.2)];

  // Act
  const data = wispQuads(wisps, VIEW, COLOR);

  // Assert
  assert.equal(data.length, 2 * 6 * 10);
});

test('WispQuads_TrailBreak_LeavesGap', () => {
  // Arrange
  const wisps = [wisp(0), wisp(0.1), wisp(0.2, { trail: 1 }), wisp(0.3, { trail: 1 })];

  // Act
  const data = wispQuads(wisps, VIEW, COLOR);

  // Assert
  assert.equal(data.length, 2 * 6 * 10);
});

test('WispQuads_PointBehindCamera_SkipsItsSegments', () => {
  // Arrange
  const wisps = [wisp(0), wisp(0.1), wisp(0.2, { z: -0.05 })];

  // Act
  const data = wispQuads(wisps, VIEW, COLOR);

  // Assert
  assert.equal(data.length, 6 * 10);
});

test('WispQuads_FirstPointBehindCamera_SkipsItsSegment', () => {
  // Arrange
  const wisps = [wisp(0, { z: -0.05 }), wisp(0.1), wisp(0.2)];

  // Act
  const data = wispQuads(wisps, VIEW, COLOR);

  // Assert
  assert.equal(data.length, 6 * 10);
});

test('WispQuads_NoWisps_GivesNothing', () => {
  // Arrange
  const wisps: Wisp[] = [];

  // Act
  const data = wispQuads(wisps, VIEW, COLOR);

  // Assert
  assert.deepEqual(data, []);
});

test('WispQuads_Aging_FadeOut', () => {
  // Arrange
  const alphaAt = (age: number) => vertices(wispQuads([wisp(0, { age }), wisp(0.1, { age })], VIEW, COLOR))[0][7];

  // Act
  const [born, young, old, dead] = [0, 0.1, 1.5, 2].map(alphaAt);

  // Assert
  assert.equal(born, 0);
  assert.ok(young > old && old > 0);
  assert.equal(dead, 0);
});

test('WispQuads_CurvedTrail_BuildsAsBefore', () => {
  // Arrange
  const wisps = Array.from({ length: 14 }, (_, i) => ({
    at: [Math.sin(i), i * 0.1, -2 - (i % 3) * 0.2], age: i * 0.1, strength: 0.8, trail: i < 11 ? 0 : 1, mark: i * 0.02,
  }) as Wisp);

  // Act
  const data = wispQuads(wisps, VIEW, COLOR);

  // Assert
  matchesGolden('weapon/smoke-wisp-quads', data);
});

test('WispQuads_OverlappingPoints_KeepFiniteNumbers', () => {
  // Arrange
  const wisps = [wisp(0), wisp(0)];

  // Act
  const data = wispQuads(wisps, VIEW, COLOR);

  // Assert
  assert.equal(data.length, 60);
  assert.ok(data.every(Number.isFinite));
});

test('PuffQuads_VisibleAndHidden_DrawsOnlyVisible', () => {
  // Arrange
  const puff = { at: [0, 0, -2], age: 0.1, life: 0.5, size: 0.04, seed: 3 } as Puff;

  // Act
  const data = puffQuads([puff, { ...puff, at: [0, 0, -0.04] }], VIEW, COLOR);

  // Assert
  assert.equal(data.length, 6 * 10);
});

test('PuffQuads_SeveralAges_BuildsAsBefore', () => {
  // Arrange
  const puffs = [0, 0.015, 0.2, 0.45].map((age, i) => ({ at: [i * 0.1, 0.2, -2], age, life: 0.5, size: 0.04, seed: i * 7 }) as Puff);

  // Act
  const data = puffQuads(puffs, VIEW, COLOR);

  // Assert
  matchesGolden('weapon/smoke-puff-quads', data);
});

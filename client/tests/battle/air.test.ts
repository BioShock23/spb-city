import assert from 'node:assert/strict';
import { test } from 'node:test';

import { createCanopyShape, createLines, wingPoint } from '../../src/battle/air/canopy-model.ts';
import { bankOf, createGliders } from '../../src/battle/air/gliders.ts';
import { hearPlane, hearWind } from '../../src/battle/air/loudness.ts';
import { createPlaneShape } from '../../src/battle/air/plane-model.ts';
import type { Flyer, Wing } from '../../src/battle/air/gliders.ts';

const flyer = (changes: Partial<Flyer> = {}): Flyer => ({ id: 2, mode: 'glide', x: 0, y: 0, height: 100, yaw: 0, vx: 0, vy: 10, spin: 0, ...changes });
const settle = (gliders: ReturnType<typeof createGliders>, flyers: Flyer[], seconds: number) => {
  let wings: Wing[] = [];
  for (let time = 0; time < seconds; time += 0.05) wings = gliders.step(flyers, 0.05);
  return wings;
};
const isSound = ({ position, normal, look, index }: ReturnType<typeof createPlaneShape>) =>
  [position, normal, look].every((values) => values.every(Number.isFinite)) && Math.max(...index) < position.length / 3 && position.length / 3 < 65536;

test('Shapes_PlaneAndCanopy_HaveFiniteVerticesAndIndexesInRange', () => {
  // Act
  const answers = [createPlaneShape(), createCanopyShape()].map(isSound);

  // Assert
  assert.deepEqual(answers, [true, true]);
});

test('WingPoint_FromCenterToTips_ArcIsSymmetricAndTipsHangLower', () => {
  // Act
  const [left, center, right] = [-1, 0, 1].map((span) => wingPoint(span, 0.5));

  // Assert
  assert.ok(Math.abs(left[0] + right[0]) < 1e-9 && Math.abs(left[1] - right[1]) < 1e-9);
  assert.ok(center[1] - right[1] > 1);
});

test('CreateLines_EveryLineAboveFork_StartsWhereSomeLowerLineEnds', () => {
  // Arrange
  const lines = createLines();
  const knots = new Set(lines.filter(([, , low]) => low === 0).map(([, to]) => to.join()));

  // Act
  const loose = lines.filter(([from, , low]) => low > 0 && !knots.has(from.join()));

  // Assert
  assert.equal(loose.length, 0);
});

test('Step_JumpedFromPlane_CanopyOpensInAboutSecond', () => {
  // Arrange
  const gliders = createGliders();
  settle(gliders, [flyer({ mode: 'plane' })], 0.1);

  // Act
  const [[early], [late]] = [settle(gliders, [flyer()], 0.2), settle(gliders, [flyer()], 1.5)];

  // Assert
  assert.ok(early.open < 0.4);
  assert.equal(late.open, 1);
});

test('Step_GliderFirstSeenInTheAir_IsAlreadyOpen', () => {
  // Act
  const [wing] = createGliders().step([flyer()], 0.05);

  // Assert
  assert.equal(wing.open, 1);
});

test('Step_AfterLanding_CanopyFoldsBehindAndDisappears', () => {
  // Arrange
  const gliders = createGliders();
  settle(gliders, [flyer()], 0.5);
  const landed = [flyer({ mode: 'walk' })];

  // Act
  const [[folding], gone] = [settle(gliders, landed, 0.5), settle(gliders, landed, 2)];

  // Assert
  assert.ok(folding.open < 1 && folding.y < 0 && !folding.flying);
  assert.deepEqual(gone, []);
});

test('Step_LooksAside_CanopyKeepsDirectionOfFlight', () => {
  // Act
  const [wing] = settle(createGliders(), [flyer({ yaw: 2 })], 1);

  // Assert
  assert.ok(Math.abs(wing.heading) < 1e-9);
});

test('BankOf_TurnsRightAndLeft_LeansIntoTurnWithinLimit', () => {
  // Act
  const [right, left, wild] = [bankOf({ spin: 0.5 }), bankOf({ spin: -0.5 }), bankOf({ spin: 50 })];

  // Assert
  assert.ok(right > 0 && left === -right && wild < 1);
});

test('HearPlane_FartherAndToTheRight_IsQuieterDullerAndOnTheRight', () => {
  // Arrange
  const listener = { x: 0, y: 0, height: 0, yaw: 0 };
  const at = (x: number) => hearPlane({ x, y: 0, height: 100 }, listener);

  // Act
  const [near, far, gone] = [at(10), at(600), at(5000)];

  // Assert
  assert.ok(near.level > far.level * 3 && near.tone > far.tone && far.pan > 0.3);
  assert.equal(gone.level, 0);
});

test('HearWind_FasterFlight_IsLouder', () => {
  // Act
  const [slow, fast, opening] = [hearWind({ speed: 8 }), hearWind({ speed: 18 }), hearWind({ speed: 8, canopy: 0.2 })];

  // Assert
  assert.ok(fast.level > slow.level && opening.flap > slow.flap);
});

test('Gliders_FlyerFolds_WingDisappearsAndOpensAgain', () => {
  // Arrange
  const gliders = createGliders();
  settle(gliders, [flyer()], 0.5);

  // Act
  const folded = settle(gliders, [flyer({ mode: 'fall' })], 1);
  const [opened] = settle(gliders, [flyer()], 2);

  // Assert
  assert.deepEqual(folded, []);
  assert.equal(opened.open, 1);
});

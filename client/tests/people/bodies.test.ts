import assert from 'node:assert/strict';
import { test } from 'node:test';

import { createMan, createScene, createStreet, NORTH } from '../support/life-street.ts';
import type { Walker } from '../../src/engine/page/people/walkers/kit.ts';

const LONG_STEP = 0.5;

const knockDown = async (man: Walker, overrides?: object) => {
  const street = await createStreet({ people: [man], ...overrides });
  street.shootDown(man);
  return street;
};

for (const [name, props, seconds, stays] of [
  ['InViewUnderNinetySeconds', { y: 10 }, 89, true],
  ['InViewOverNinetySeconds', { y: 10 }, 91, false],
  ['BehindPlayerUnderFortySeconds', { y: -10 }, 39, true],
  ['BehindPlayerOverFortySeconds', { y: -10 }, 41, false],
  ['JustInsideViewDistance', { y: 44 }, 41, true],
  ['BeyondViewDistance', { y: 46 }, 41, false],
  ['AtEdgeOfView', { x: 20, y: 10 }, 41, true],
  ['OutsideEdgeOfView', { x: 26, y: 10 }, 41, false],
] as const)
  test(`Step_Body${name}_${stays ? 'Stays' : 'Disappears'}`, async () => {
    // Arrange
    const man = createMan(props);
    const street = await knockDown(man);

    // Act
    street.advance(seconds, LONG_STEP);

    // Assert
    assert.equal(street.people.fallen.has(man), stays);
    assert.equal(Boolean(man.isHidden), !stays);
  });

test('Step_PlayerTurnsAwayFromOldBody_BodyDisappears', async () => {
  // Arrange
  const man = createMan();
  const street = await knockDown(man);
  street.advance(41, LONG_STEP);

  // Act
  street.game.player.yaw = Math.PI;
  street.advance(1);

  // Assert
  assert.equal(man.isHidden, true);
});

test('Step_WalkerDisappears_NeverReturnsToRoute', async () => {
  // Arrange
  const walker = createMan({ y: -10 });
  const street = await knockDown(walker);

  // Act
  street.advance(41, LONG_STEP);

  // Assert
  assert.equal((walker.leader as Walker).isRemoved, true);
});

test('Step_BodyDisappeared_IsNoLongerHit', async () => {
  // Arrange
  const man = createMan({ y: -10 });
  const street = await knockDown(man);
  street.advance(41, LONG_STEP);

  // Act
  const found = street.people.trace([0, 0.3, 15], NORTH, 50);

  // Assert
  assert.equal(found, null);
});

test('Step_TwentyBodies_KeepsAll', async () => {
  // Arrange
  const men = Array.from({ length: 20 }, (_, i) => createMan({ x: i * 2, y: 40 }));
  const street = await createStreet({ people: men });

  // Act
  for (const man of men) street.shootDown(man);
  street.advance(1);

  // Assert
  assert.equal(street.people.fallen.size, 20);
});

test('Step_TwentyFirstBody_RemovesOldest', async () => {
  // Arrange
  const men = Array.from({ length: 21 }, (_, i) => createMan({ x: i * 2, y: 40 }));
  const street = await createStreet({ people: men });

  // Act
  for (const man of men) street.shootDown(man);
  street.advance(1);

  // Assert
  assert.deepEqual(men.map((man) => Boolean(man.isHidden)), men.map((_, i) => i === 0));
});

test('Step_BodyLeftCrowd_IsForgottenButNotHidden', async () => {
  // Arrange
  const man = createMan();
  const street = await knockDown(man);
  street.advance(1);

  // Act
  street.crowd = [];
  street.advance(0.1);

  // Assert
  assert.equal(street.people.fallen.size, 0);
  assert.equal(man.isHidden, undefined);
});

test('Step_OldBodyOfScene_IsBuriedAndNotHit', async () => {
  // Arrange
  const scene = createScene();
  const [man] = scene.stage.people;
  const street = await createStreet({ scenes: [scene] });
  street.shoot([0, 1.5, 0], NORTH);

  // Act
  street.advance(91, LONG_STEP);

  // Assert
  assert.equal(man.currentPose.dy, -5);
  assert.equal(street.people.trace([0, 0.2, 0], NORTH, 50), null);
  assert.equal(street.people.trace([0, 1.5, 0], NORTH, 50), null);
});

test('Step_SceneUnloaded_ForgetsItsBody', async () => {
  // Arrange
  const street = await createStreet({ scenes: [createScene()] });
  street.shoot([0, 1.5, 0], NORTH);
  street.advance(1);

  // Act
  street.game.sceneManager.entries = [];
  street.advance(0.1);

  // Assert
  assert.equal(street.people.fallen.size, 0);
});

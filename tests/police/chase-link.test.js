import assert from 'node:assert/strict';
import { test } from 'node:test';

import { startPolice } from '../../src/police/index.js';
import { createTown } from '../support/police-town.js';
import { createWorld } from '../support/world.js';

const start = () => {
  const { clock, document } = createWorld();
  const { game, weapon, health } = createTown();
  const calls = [];
  const chase = { units: [], active: false, lights() {} };
  for (const name of ['dismiss', 'hold', 'step']) chase[name] = () => void calls.push(name);
  let given = null;
  const createChase = (links) => {
    given = links;
    return chase;
  };
  const police = startPolice(game, { weapon, health, createChase });
  return { clock, document, health, chase, calls, police, given };
};

test('StartPolice_WithChase_GivesItWantedAndSight', () => {
  // Act
  const { given, police, chase } = start();

  // Assert
  assert.equal(given.wanted.state, police.state);
  assert.equal(given.sees({ x: 0, y: 5 }, 1.6), true);
  assert.equal(given.sees({ x: 0, y: 100 }, 1.6), false);
  assert.equal(given.sees({ x: 0, y: 100 }, 1.6, 120), true);
  assert.equal(given.onScreen({ x: 0, y: 5 }, 0), true);
  assert.equal(police.lights, chase.lights);
});

test('Frame_Playing_StepsChase', () => {
  // Arrange
  const { clock, calls } = start();

  // Act
  clock.frame();

  // Assert
  assert.deepEqual(calls, ['step']);
});

test('Frame_MenuOpen_HoldsChase', () => {
  // Arrange
  const { clock, calls, document } = start();
  document.body.classList.add('menu');

  // Act
  clock.frame();

  // Assert
  assert.deepEqual(calls, ['hold']);
});

test('Death_OnlyChaseActive_DismissesChase', () => {
  // Arrange
  const { clock, calls, health, chase } = start();
  chase.active = true;
  health.state.dead = 0.5;

  // Act
  clock.frame();

  // Assert
  assert.deepEqual(calls, ['dismiss', 'step']);
});

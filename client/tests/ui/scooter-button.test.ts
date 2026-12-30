import assert from 'node:assert/strict';
import { test } from 'node:test';

import { createDisplay } from '../../src/ui/touch/display.ts';
import { createWorld } from '../support/world.ts';
import type { TouchButtons } from '../../src/ui/touch/buttons.ts';

test('Display_OnScooter_HidesSightAndTurnsCrouchIntoHopOff', () => {
  // Arrange
  createWorld();
  const buttons = Object.fromEntries(['fire', 'sight', 'load', 'low', 'swap', 'hbr', 'view'].map((id) => [id, document.createElement('button')])) as unknown as TouchButtons;
  const weapon = { state: { name: 'rifle', aiming: false }, weapons: { rifle: { capacity: 20 } }, icons: { rifle: '' }, owned: () => ['rifle'] };
  const display = createDisplay(buttons, weapon as unknown as Parameters<typeof createDisplay>[1]);
  const show = (stance: 'ride' | 'stand') => {
    display({ usable: true, armed: true, rounds: { loaded: 20, reserve: 40 }, footwork: { able: true, stance } });
    return [buttons.sight.classList.contains('on'), buttons.low.getAttribute('aria-label'), buttons.low.classList.contains('held')];
  };

  // Act
  const [riding, walking] = [show('ride'), show('stand')];

  // Assert
  assert.deepEqual([riding, walking], [[false, 'Сойти с самоката', false], [true, 'Присесть', false]]);
});

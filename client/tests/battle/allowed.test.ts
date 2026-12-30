import assert from 'node:assert/strict';
import { test } from 'node:test';

import { isAllowed } from '../../src/battle/allowed.ts';
import { actionOfKey, keepAllowedHints } from '../../src/engine/page/ui/controls/actions.ts';

const isKeyAllowed = (code: string, mode: string) => {
  const action = actionOfKey(code, mode);
  return !action || isAllowed(action, mode);
};

for (const [mode, codes] of [
  ['walk', ['KeyF', 'KeyB', 'KeyK', 'KeyG', 'KeyT', 'KeyR', 'KeyU', 'KeyN', 'KeyY', 'KeyL', 'Backspace', 'Slash', 'Enter']],
  ['car', ['KeyF', 'KeyB', 'KeyK', 'Backspace', 'KeyT']],
  ['plane', ['KeyZ', 'KeyG', 'KeyF', 'KeyK']],
  ['glide', ['KeyZ', 'KeyG', 'KeyF', 'KeyK']],
] as [mode: string, codes: string[]][])
  test(`Press_CityKeysIn_${mode}_DoNothing`, () => {
    // Act
    const working = codes.filter((code: string) => isKeyAllowed(code, mode));

    // Assert
    assert.deepEqual(working, []);
  });

for (const [mode, codes] of [
  ['walk', ['KeyZ', 'KeyM', 'KeyV', 'KeyO', 'KeyH', 'KeyW', 'KeyQ', 'KeyE', 'KeyC', 'Space']],
  ['car', ['KeyZ', 'KeyG', 'KeyM', 'KeyL', 'KeyC', 'KeyQ']],
  ['roof', ['KeyG', 'KeyE', 'KeyM']],
  ['glide', ['KeyM', 'KeyE', 'Space']],
] as [mode: string, codes: string[]][])
  test(`Press_BattleKeysIn_${mode}_Work`, () => {
    // Act
    const broken = codes.filter((code: string) => !isKeyAllowed(code, mode));

    // Assert
    assert.deepEqual(broken, []);
  });

for (const action of ['metro', 'colonnade', 'jump', 'search', 'return', 'finds', 'events', 'vehicle', 'toString'])
  test(`Ask_${action}_IsForbidden`, () => {
    // Act
    const allowed = isAllowed(action);

    // Assert
    assert.equal(allowed, false);
  });

test('Filter_HintInBattle_DropsForbiddenKeysOnly', () => {
  // Arrange
  const hint = 'WASD — идти, F — взлететь, K — на крышу, M — карта';

  // Act
  const kept = keepAllowedHints(hint, 'walk', isAllowed);

  // Assert
  assert.equal(kept, 'WASD — идти, M — карта');
});

test('Filter_HintInCity_KeepsItWhole', () => {
  // Arrange
  const hint = 'WASD — идти, мышь — смотреть. Когда откроются двери, заходи в вагон';

  // Act
  const kept = keepAllowedHints(hint, 'sub', () => true);

  // Assert
  assert.equal(kept, hint);
});

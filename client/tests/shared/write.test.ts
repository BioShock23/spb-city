import assert from 'node:assert/strict';
import { test } from 'node:test';

import { switchClass, write } from '../../src/shared/write.ts';

const createTarget = (value: string) => {
  const writes: string[] = [];
  return {
    writes,
    get text() {
      return value;
    },
    set text(next: string) {
      writes.push(next);
      value = next;
    },
  };
};

test('Write_SameValue_LeavesTargetAlone', () => {
  // Arrange
  const target = createTarget('Невский');

  // Act
  write(target, 'text', 'Невский');

  // Assert
  assert.deepEqual(target.writes, []);
});

test('Write_NewValue_ReachesTarget', () => {
  // Arrange
  const target = createTarget('Невский');

  // Act
  write(target, 'text', 'Литейный');

  // Assert
  assert.deepEqual(target.writes, ['Литейный']);
});

test('SwitchClass_RepeatedState_TogglesOnlyOnChange', () => {
  // Arrange
  const names = new Set<string>();
  const toggled: boolean[] = [];
  const classList = {
    contains: (name: string) => names.has(name),
    toggle: (name: string, on: boolean) => {
      toggled.push(on);
      if (on) names.add(name);
      else names.delete(name);
    },
  };
  const element = { classList } as unknown as Element;

  // Act
  for (const on of [false, true, true, false, false]) switchClass(element, 'low', on);

  // Assert
  assert.deepEqual(toggled, [true, false]);
});

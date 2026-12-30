import assert from 'node:assert/strict';
import { test } from 'node:test';

import { createLifeBars } from '../../src/police/life-bars.ts';
import { createGame } from '../support/game.ts';
import { createWorld } from '../support/world.ts';

type BarOwner = Parameters<ReturnType<typeof createLifeBars>['show']>[0][number];

type Case = [name: string, cops: BarOwner[], sees: (() => boolean) | undefined, bars: string[]];

const cop = (extra?: Partial<BarOwner>) => ({ id: 1, mode: 'walk', health: 60, x: 0, y: 10, height: 0, ...extra });

const show = (cops: BarOwner[], sees = () => true) => {
  const { document } = createWorld();
  createLifeBars(createGame(), sees).show(cops, 1000);
  return [...document.querySelectorAll<HTMLElement>('#coplife i')].filter((bar) => !bar.hidden).map((bar) => bar.style.getPropertyValue('--left'));
};

for (const [name, cops, sees, expected] of [
  ['Wounded', [cop()], undefined, ['60%']],
  ['Whole', [cop({ health: 100 })], undefined, []],
  ['Fallen', [cop({ health: 0 })], undefined, []],
  ['BehindPlayer', [cop({ y: -10 })], undefined, []],
  ['BehindHouse', [cop()], () => false, []],
  ['Car', [cop({ mode: 'car' })], undefined, []],
  ['TwoWounded', [cop({ y: 30, health: 20 }), cop({ id: 2 })], undefined, ['60%', '20%']],
] as Case[])
  test(`Show_${name}_DrawsBars${expected.length}`, () => {
    // Arrange
    // Act
    const bars = show(cops, sees);

    // Assert
    assert.deepEqual(bars, expected);
  });

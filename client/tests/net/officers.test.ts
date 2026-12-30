import assert from 'node:assert/strict';
import { test } from 'node:test';

import { createOfficers } from '../../src/net/officers.ts';
import { createGame } from '../support/game.ts';
import { stepScenes } from '../support/police-scenes.ts';
import { createWorld } from '../support/world.ts';
import type { Officers } from '../../src/net/officers.ts';
import type { Motion, Officer } from '../../src/net/protocol.ts';
import type { GameDouble } from '../support/game.ts';
import type { ForeignCar } from '../../src/car/crash.ts';

interface Stand {
  game: GameDouble;
  now: number;
  killed: number;
  sirens: number;
  officers: Officers;
  send: (officers: Officer[]) => void;
  run: (seconds: number) => void;
}

const OWNER = 7;
const officer = (number: number, at: number, extra = {}, health = 100): Officer => ({
  number, health, motion: { at, mode: 'walk', weapon: 'pistol', x: 5, y: 10, height: 0, yaw: 0, pitch: 0, vx: 0, vy: 0, spin: 0, ...extra } as Motion,
});

const createStand = () => {
  createWorld();
  const game = createGame({ sceneManager: { entries: [] }, still: [] });
  const stand = { game, now: 1000, killed: 0, sirens: 0 } as Stand;
  (game.citySound as unknown as { siren?: () => void }).siren = () => stand.sirens++;
  stand.officers = createOfficers(game, { onKill: () => stand.killed++, local: () => stand.now });
  stand.send = (list: Officer[]) => stand.officers.receive({ id: OWNER, officers: list });
  stand.run = (seconds: number) => {
    for (let i = 0; i < seconds * 20; i++) {
      stand.now += 50;
      stepScenes(game);
      stand.officers.step(stand.now, 0.05);
    }
  };
  return stand;
};

test('Receive_FootOfficer_IsSeenAndCanBeShot', () => {
  // Arrange
  const { officers, send, run } = createStand();

  // Act
  send([officer(3, 1000)]);
  run(0.5);

  // Assert
  assert.deepEqual(officers.targets().map(({ kind, id, officer: number, x, z }) => [kind, id, number, x, z]), [['player', OWNER, 3, 5, -10]]);
  assert.equal(officers.place(OWNER, 3)!.x, 5);
  assert.ok(officers.muzzle(OWNER, 3));
});

test('Receive_OfficerLiesDown_IsNoLongerTarget', () => {
  // Arrange
  const { officers, send, run } = createStand();
  send([officer(3, 1000)]);
  run(0.2);

  // Act
  send([officer(3, 1200, {}, 0)]);
  run(0.5);

  // Assert
  assert.deepEqual(officers.targets(), []);
  assert.ok(officers.place(OWNER, 3));
});

test('Receive_PoliceCar_StandsAmongCarsWithSiren', () => {
  // Arrange
  const stand = createStand();

  // Act
  stand.send([officer(20, 1000, { mode: 'car' })]);
  stand.run(0.5);

  // Assert
  assert.equal(stand.game.still.length, 1);
  assert.ok([5, 7].includes(stand.game.still[0].kind!) && (stand.game.still[0] as ForeignCar).remote);
  assert.ok(stand.sirens > 0);
  assert.deepEqual(stand.officers.targets(), []);
});

for (const [name, leave] of [
  ['EmptyList', ({ send }: Stand) => send([])],
  ['OwnerLeft', ({ officers }: Stand) => officers.forget(OWNER)],
  ['ConnectionLost', ({ officers }: Stand) => officers.clear()],
  ['LongSilence', ({ run }: Stand) => run(2)],
] as const)
  test(`Receive_${name}_RemovesPolice`, () => {
    // Arrange
    const stand = createStand();
    stand.send([officer(3, 1000), officer(20, 1000, { mode: 'car' })]);
    stand.run(0.3);

    // Act
    leave(stand);
    stand.run(0.1);

    // Assert
    assert.deepEqual([stand.officers.targets(), stand.game.still], [[], []]);
  });

for (const [name, hit, killed] of [['OwnShot', true, 1], ['SomebodyElsesShot', false, 0]] as const)
  test(`Receive_OfficerDiesAfter${name}_CountsKills${killed}`, () => {
    // Arrange
    const stand = createStand();
    stand.send([officer(3, 1000)]);

    // Act
    if (hit) stand.officers.hit(OWNER, 3);
    stand.send([officer(3, 1100, {}, 0)]);
    stand.send([officer(3, 1200, {}, 0)]);

    // Assert
    assert.equal(stand.killed, killed);
  });

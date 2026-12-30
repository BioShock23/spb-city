import assert from 'node:assert/strict';
import { test } from 'node:test';

import { createPoliceStand } from '../support/police-stand.ts';
import type { PoliceShot } from '../../src/net/fight.ts';
import type { Rival } from '../../src/net/peers.ts';

const RIVAL = 5;

/** Полицейский стоит в 15 метрах от своего игрока, а другой игрок в розыске в away метрах от полицейского. */
const meet = async ({ away = 8, wall = false, wanted = true } = {}) => {
  const [rivals, shots] = [[], []] as [Rival[], PoliceShot[]];
  const stand = await createPoliceStand({ onShot: (shot) => shots.push(shot), rivals: () => rivals });
  stand.attack('person');
  stand.runUntil(() => stand.alive().length > 0);
  const [cop] = stand.alive();
  stand.standOff(cop, 15);
  if (wall) stand.town.walls.push({ left: cop.x + 3, right: cop.x + 4, low: cop.y - 40, high: cop.y + 40 });
  if (wanted) rivals.push({ id: RIVAL, x: cop.x + away, y: cop.y, eyes: 1.72, speed: 0 } as Rival);
  return { ...stand, cop, rivals, targets: () => shots.filter(({ number }) => number === cop.number).map(({ rival }) => rival) };
};

for (const [name, options, expected] of [
  ['Near', {}, RIVAL],
  ['FartherThanSuspect', { away: 22 }, undefined],
  ['BehindWall', { wall: true }, undefined],
  ['NotWanted', { wanted: false }, undefined],
] as [string, { away?: number; wall?: boolean; wanted?: boolean }, number | undefined][])
  test(`Fight_Rival${name}_CopShootsAt${expected ? 'Rival' : 'Suspect'}`, async () => {
    // Arrange
    const { run, targets } = await meet(options);

    // Act
    run(6);

    // Assert
    assert.ok(targets().length > 0);
    assert.ok(targets().every((target) => target === expected));
  });

test('Fight_RivalLosesStars_CopReturnsToSuspect', async () => {
  // Arrange
  const { run, targets, rivals } = await meet();
  run(5);
  const before = targets().length;

  // Act
  rivals.length = 0;
  run(5);

  // Assert
  assert.ok(targets().length > before);
  assert.ok(targets().slice(before).every((target) => target === undefined));
});

test('Fight_SuspectIsNoLongerWanted_CopStillShootsAtRival', async () => {
  // Arrange
  const { run, targets, police } = await meet();
  Object.assign(police.state, { points: 0, level: 0, unseen: 0, spot: null });

  // Act
  run(6);

  // Assert
  assert.ok(targets().includes(RIVAL));
});

test('Fight_SuspectAndRivalSideBySide_CopsShareThem', async () => {
  // Arrange
  const [rivals, targets] = [[], new Set()] as [Rival[], Set<number | null | undefined>];
  const stand = await createPoliceStand({ rivals: () => rivals, onShot: ({ rival }) => targets.add(rival) });
  stand.wantedLevel(3);
  stand.runUntil(() => stand.alive().filter(({ aiming }) => aiming).length > 1);
  rivals.push({ id: RIVAL, x: stand.player.x + 1, y: stand.player.y, eyes: 1.72, speed: 0 } as Rival);

  // Act
  stand.run(6);

  // Assert
  assert.deepEqual(targets, new Set([undefined, RIVAL]));
});

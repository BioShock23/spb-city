import assert from 'node:assert/strict';
import { test } from 'node:test';

import { CHARACTERS, characterOf } from '../../src/battle/bots/characters.ts';
import { createChance } from '../../src/battle/bots/chance.ts';
import { mustMove } from '../../src/battle/bots/goals.ts';
import { createGun, pull } from '../../src/battle/bots/gun.ts';
import { fall, glide, jumpMoment } from '../../src/battle/bots/landing.ts';
import { hitChance } from '../../src/battle/bots/marksmanship.ts';
import { isInView, spotTarget } from '../../src/battle/bots/senses.ts';
import { WEAPONS } from '../../src/weapon/catalog.ts';
import { createRandom } from '../support/world.ts';
import type { Character } from '../../src/battle/bots/characters.ts';
import type { WeaponName } from '../../src/weapon/catalog.ts';

const chance = () => createChance(createRandom(3));
const flight = { x: -600, y: 0, vx: 45, vy: 0, since: 0, until: 27_000, height: 320 };
const openGround = { sees: () => true };

for (const weapon of Object.keys(WEAPONS) as WeaponName[])
  test(`Pull_Holding${weapon}_NeverFasterThanWeaponAllows`, () => {
    // Arrange
    const gun = createGun(weapon);
    const luck = chance();
    const shots: number[] = [];

    // Act
    for (let now = 0; now < 60_000; now += 5) if (pull(gun, now, luck)) shots.push(now);

    // Assert
    const gaps = shots.slice(1).map((at, i) => at - shots[i]);
    assert.ok(shots.length > 5);
    assert.ok(Math.min(...gaps) >= WEAPONS[weapon].interval * 1000);
  });

test('HitChance_FartherFasterOrFreshHumanTarget_IsLower', () => {
  // Arrange
  const calm = { weapon: 'rifle' as WeaponName, skill: 1, distance: 15, speed: 0, pace: 0, aimed: 5000, human: true };

  // Act
  const [near, far, running, fresh] = [{}, { distance: 60 }, { speed: 5.6 }, { aimed: 0 }].map((changes) => hitChance({ ...calm, ...changes }));

  // Assert
  assert.ok(near > far && near > running && near > fresh);
  assert.ok(near < 0.5);
});

test('JumpMoment_ManySpots_StaysInsideFlightAndDiffers', () => {
  // Arrange
  const luck = chance();
  const spots = Array.from({ length: 50 }, () => luck.inside({ x: 0, y: 0, radius: 600 }));

  // Act
  const moments = spots.map((spot) => jumpMoment(flight, spot, luck));

  // Assert
  assert.ok(moments.every((at) => at > flight.since && at < flight.until));
  assert.ok(Math.max(...moments) - Math.min(...moments) > 10_000);
});

for (const [title, away] of [['UnderPlane', 60], ['FarAside', 300]] as const)
  test(`Fall_Spot${title}_LandsThereInHalfAMinuteWithCanopyOpenAboveRoofs`, () => {
    // Arrange
    const bot = { x: 0, y: 0, height: 320, yaw: 1 };
    const spot = { x: away, y: 0 };
    let seconds = 0;

    // Act
    while (!fall(bot, spot, 0.15, 0.9, 0.05)) seconds += 0.05;
    const opened = bot.height;
    while (!glide(bot, spot, 0.15, 0.05)) seconds += 0.05;

    // Assert
    assert.ok(opened > 40 && opened < 250, `${opened}`);
    assert.ok(seconds < 30, `${seconds}`);
    assert.ok(Math.hypot(bot.x - spot.x, bot.y - spot.y) < 4);
  });

test('Glide_FromPlaneHeight_LandsNearChosenSpotInBelievableTime', () => {
  // Arrange
  const bot = { x: 0, y: 0, height: 320, yaw: 1 };
  const spot = { x: 260, y: 180 };
  let seconds = 0;

  // Act
  while (!glide(bot, spot, 0.15, 0.05) && seconds < 200) seconds += 0.05;

  // Assert
  assert.ok(Math.hypot(bot.x - spot.x, bot.y - spot.y) < 4);
  assert.ok(seconds > 20 && seconds < 90);
  assert.equal(bot.height, 0.15);
});

test('SpotTarget_NearestIsBehind_ChoosesTheOneInView', () => {
  // Arrange
  const bot = { id: 1, x: 0, y: 0, height: 0, yaw: 0, target: 0 };
  const behind = { id: 2, mode: 'walk', x: 0, y: -20, height: 0 };
  const ahead = { id: 3, mode: 'walk', x: 0, y: 40, height: 0 };

  // Act
  const seen = spotTarget(bot, [behind, ahead], { ground: openGround, hunters: () => 0 });

  // Assert
  assert.equal(seen, ahead);
  assert.equal(isInView(bot, behind), false);
});

test('SpotTarget_PassengerOrHighGlider_IsIgnored', () => {
  // Arrange
  const bot = { id: 1, x: 0, y: 0, height: 0, yaw: 0, target: 0 };
  const flying = [{ id: 2, mode: 'plane', x: 0, y: 10, height: 0 }, { id: 3, mode: 'glide', x: 0, y: 10, height: 80 }];

  // Act
  const seen = spotTarget(bot, flying, { ground: openGround, hunters: () => 0 });

  // Assert
  assert.equal(seen, null);
});

test('MustMove_CircleIsClosing_CarefulLeavesBeforeBold', () => {
  // Arrange
  const zone = { to: { x: 0, y: 0, radius: 100 }, until: 100_000 };
  const leavesAt = (character: Character): number => {
    for (let now = 0; ; now += 500) if (mustMove({ x: 300, y: 0, character }, zone, null, now)) return now;
  };

  // Act
  const [careful, bold] = [CHARACTERS.careful, CHARACTERS.bold].map(leavesAt);

  // Assert
  assert.ok(careful < bold && bold < 60_000);
});

test('CharacterOf_ManyNumbers_GivesEveryCharacterAndAlwaysTheSame', () => {
  // Arrange
  const numbers = Array.from({ length: 60 }, (_, i) => i + 1);

  // Act
  const characters = numbers.map(characterOf);

  // Assert
  assert.equal(new Set(characters).size, Object.keys(CHARACTERS).length);
  assert.deepEqual(numbers.map(characterOf), characters);
});

import assert from 'node:assert/strict';
import { beforeEach, test } from 'node:test';

import type { CrowdPerson, Walker } from '../../src/engine/page/people/walkers/kit.ts';
import type { Appearance } from '../../src/engine/page/people/crowd/create-crowd/appearance.ts';
import type { PedestrianType } from '../../src/engine/page/people/crowd/pedestrian-types.ts';
import type { Stance } from '../../src/engine/page/people/crowd/create-crowd/stance.ts';

globalThis.location = { search: '' } as Location;
const { accessoryOptionIds } = await import('../../src/engine/page/people/accessories.ts');
const { describePerson } = await import('../../src/engine/page/people/crowd/create-crowd/appearance.ts');
const { makeCompanions } = await import('../../src/engine/page/people/crowd/create-crowd/companions.ts');
const { chooseStance } = await import('../../src/engine/page/people/crowd/create-crowd/stance.ts');
const { pedestrianTypeByName } = await import('../../src/engine/page/people/crowd/kit.ts');
const { pedestrianTypes } = await import('../../src/engine/page/people/crowd/pedestrian-types.ts');

const daylight = () => 0;
const has = (mask: number, part: keyof typeof accessoryOptionIds) => Boolean(mask & (1 << accessoryOptionIds[part]));

beforeEach(() => pedestrianTypes.forEach((type: PedestrianType, index: number) => (pedestrianTypeByName[type.typeName] = index)));

for (const [name, person, winter, expected] of [
  ['Summer_KeepsLook', { seed: 0.12 }, 0, ['lady', 49152, 208, 'wf', 's']],
  ['Winter_AddsWarmClothes', { seed: 0.12 }, 1, ['lady', 57348, 20672, 'wf', 's']],
  ['Sitting_LeavesBigThings', { seed: 0.47, sit: 1 }, 0, ['lady', 49280, 208, 'phone', 'sPhone']],
  ['OnIce_IsFisherWithoutRod', { seed: 0.8, ice: 1 }, 1, ['fisher', 8192, 4416, 'w', 'fish']],
  ['Short_IsKid', { seed: 0.35, heightScale: 0.7 }, 0, ['kid', 0, 1164, 'run', 's']],
] as [string, object, number, unknown[]][])
  test(`DescribePerson_${name}`, () => {
    // Arrange
    const walker = { heightScale: 1, ...person };

    // Act
    const look = describePerson(walker as CrowdPerson, winter, daylight);

    // Assert
    const { typeName } = pedestrianTypes[look.typeIndex];
    assert.deepEqual([typeName, look.partMask, look.cut, look.walkClip, look.standClip], expected);
  });

test('ChooseStance_InRain_OpensUmbrella', () => {
  // Arrange
  const person = { seed: 0.02, walkAmount: 1 };
  const stance = {} as Stance;

  // Act
  chooseStance(person as CrowdPerson, { walkClip: 'w', standClip: 's', partMask: 0 } as Appearance, 0, 1, stance);

  // Assert
  assert.deepEqual([stance.walkClip, stance.standClip, has(stance.partMask, 'umbrella')], ['umb', 'sUmb', true]);
});

test('ChooseStance_HoldingChildInRain_KeepsHandInsteadOfUmbrella', () => {
  // Arrange
  const person = { seed: 0.02, walkAmount: 1, hand: 1, isWithChild: 1 };
  const stance = {} as Stance;

  // Act
  chooseStance(person as CrowdPerson, { walkClip: 'w', standClip: 's', partMask: 0 } as Appearance, 0, 1, stance);

  // Assert
  assert.deepEqual([stance.walkClip, stance.standClip, has(stance.partMask, 'umbrella')], ['hL1', 'sL1', false]);
});

for (const [name, roll, count] of [
  ['LowestRoll_BringsChild', 0.01, 1],
  ['LowRoll_BringsPartner', 0.1, 1],
  ['MiddleRoll_BringsTwoFriends', 0.35, 2],
  ['HighRoll_WalksAlone', 0.41, 0],
] as [string, number, number][])
  test(`MakeCompanions_${name}`, () => {
    // Arrange
    const leader: { heightScale: number; walkSpeed: number; mate?: unknown } = { heightScale: 1, walkSpeed: 1 };

    // Act
    const companions = makeCompanions(leader as Walker, () => roll);

    // Assert
    assert.equal(companions.length, count);
    assert.equal(leader.mate, companions[0]);
    assert.equal(Boolean(companions[0]?.kid), roll < 0.05);
  });

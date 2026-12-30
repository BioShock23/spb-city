import assert from 'node:assert/strict';
import { test } from 'node:test';

import { createPoliceStand } from '../support/police-stand.ts';

/** below: где на странице стоят звёзды */
type ModesStand = Awaited<ReturnType<typeof createPoliceStand>> & { bottom: number; measured: number; below: () => string };

/** Игра с выбором режима #mm: bottom = где кончается панель, measured = сколько раз её мерили. */
const standWithModes = async ({ touch = true, bottom = 120 } = {}) => {
  const stand = await createPoliceStand({ touch, html: '<div id="mm"></div>' }) as ModesStand;
  const modes = Object.assign(stand, { bottom, measured: 0 });
  stand.document.getElementById('mm')!.getBoundingClientRect = () => {
    modes.measured++;
    return { bottom: modes.bottom } as DOMRect;
  };
  stand.below = () => stand.document.body.style.getPropertyValue('--below');
  return stand;
};

test('StarsPlace_WantedOnPhone_IsUnderModeButtons', async () => {
  // Arrange
  const stand = await standWithModes({ bottom: 151.6 });
  stand.attack('person');

  // Act
  stand.run(0.02);

  // Assert
  assert.equal(stand.below(), '152px');
});

test('StarsPlace_NoWantedOnPhone_IsNotMeasured', async () => {
  // Arrange
  const stand = await standWithModes();

  // Act
  stand.run(2);

  // Assert
  assert.equal(stand.measured, 0);
  assert.equal(stand.below(), '');
});

test('StarsPlace_WantedOnComputer_IsNotMeasured', async () => {
  // Arrange
  const stand = await standWithModes({ touch: false });
  stand.attack('person');

  // Act
  stand.run(2);

  // Assert
  assert.equal(stand.measured, 0);
  assert.equal(stand.below(), '');
});

test('StarsPlace_ModeButtonsHiddenFromStart_IsNotSet', async () => {
  // Arrange
  const stand = await standWithModes({ bottom: 0 });
  stand.attack('person');

  // Act
  stand.run(1);

  // Assert
  assert.ok(stand.measured > 0);
  assert.equal(stand.below(), '');
});

test('StarsPlace_ModeButtonsBecomeHidden_KeepsLastPlace', async () => {
  // Arrange
  const stand = await standWithModes({ bottom: 120 });
  stand.attack('person');
  stand.run(0.1);

  // Act
  stand.bottom = 0;
  stand.run(1);

  // Assert
  assert.equal(stand.below(), '120px');
});

test('StarsPlace_LongWanted_IsMeasuredAboutThreeTimesPerSecond', async () => {
  // Arrange
  const stand = await standWithModes();
  stand.attack('person');

  // Act
  stand.run(3);

  // Assert
  assert.ok(stand.measured >= 9 && stand.measured <= 11, `${stand.measured}`);
});

test('StarsPlace_ModeButtonsMove_FollowsWithinThirdOfSecond', async () => {
  // Arrange
  const stand = await standWithModes({ bottom: 120 });
  stand.attack('person');
  stand.run(0.1);

  // Act
  stand.bottom = 80;
  stand.run(0.1);
  const early = stand.below();
  stand.run(0.25);

  // Assert
  assert.equal(early, '120px');
  assert.equal(stand.below(), '80px');
});

import { test } from 'node:test';

import { matchesGolden } from '../support/golden.ts';
import { createDesktop, createPhone } from '../support/life-page.ts';

const page = () => ({ head: document.head.innerHTML, body: document.body.innerHTML });

test('Start_Menu_PageAndStylesAsBefore', async () => {
  // Arrange
  const hint = 'W A S D — идти, Space — прыжок, F — лететь';

  // Act
  await createDesktop({ hint });

  // Assert
  matchesGolden('ui/menu-page', page());
});

test('Start_Touch_PageAndStylesAsBefore', async () => {
  // Act
  await createPhone();

  // Assert
  matchesGolden('ui/touch-page', page());
});

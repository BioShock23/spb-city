import assert from 'node:assert/strict';
import { test } from 'node:test';

import { createMeter } from '../../src/ui/meter.ts';
import { createDesktop } from '../support/life-page.ts';

test('Show_PartIsLeft_TellsItToEyesAndToReader', async () => {
  // Arrange
  await createDesktop();
  const { element, show } = createMeter({ id: 'hp', label: 'Здоровье', icon: '', color: '#fff' });

  // Act
  show(0.427, true);

  // Assert
  assert.ok(element.classList.contains('on'));
  assert.equal(element.style.getPropertyValue('--left'), '0.427');
  assert.equal(element.getAttribute('aria-valuenow'), '43');
});

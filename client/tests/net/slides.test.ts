// @ts-nocheck
import assert from 'node:assert/strict';
import { test } from 'node:test';

import { createSlides } from '../../src/net/slides.ts';

const slider = (id: number, x: number, y: number, extra?) => ({ id, x, y, stance: 'slide', dead: 0, ...extra });
const listen = () => {
  const heard = [];
  return { heard, hear: createSlides({ player: { x: 0, y: 0, yaw: 0 } }, (...sound) => heard.push(sound)) };
};

test('Hear_SlideLasts_SoundsOnceAndAgainNextTime', () => {
  // Arrange
  const { heard, hear } = listen();

  // Act
  hear([slider(2, 3, 0)]);
  hear([slider(2, 4, 0)]);
  hear([slider(2, 5, 0, { stance: 'crouch' })]);
  hear([slider(2, 5, 0)]);

  // Assert
  assert.equal(heard.length, 2);
});

test('Hear_PlaceOfSlide_SetsLoudnessAndSide', () => {
  // Arrange
  const { heard, hear } = listen();

  // Act
  hear([slider(2, 3, 0), slider(3, -20, 0), slider(4, 90, 0), slider(5, 2, 0, { dead: 1 })]);

  // Assert
  const [[near, right], [far, left], ...others] = heard;
  assert.ok(near > 0.8 && far < 0.2);
  assert.deepEqual([right, left, others], [0.8, -0.8, []]);
});

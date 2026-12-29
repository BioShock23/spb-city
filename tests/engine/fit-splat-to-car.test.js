import assert from 'node:assert/strict';
import { test } from 'node:test';

import { fitSplatToCar } from '../../src/engine/page/props/loose-bodies/create-loose-props/fit-splat-to-car.js';

/** борт кузова справа: снизу выступает на 0.95 м, к высоте 1.5 м сужается до 0.7 м */
const createSide = () => ({
  attributes: { position: { array: new Float32Array([0.95, 0, -2, 0.95, 0, 2, 0.7, 1.5, 2, 0.7, 1.5, -2]) } },
  index: { array: new Uint16Array([0, 1, 2, 0, 2, 3]) },
});

const round = (splat) => Object.fromEntries(Object.entries(splat).map(([key, value]) => [key, Number(value.toFixed(4))]));

test('FitSplatToCar_HitOnSlopedSide_LiesOnSurfaceAndTakesItsSlope', () => {
  // Arrange
  const splat = { forwardOffset: 0.5, sideOffset: -1.3, heightOffset: 0.9, forwardNormal: 0, sideNormal: -1, upNormal: 0 };

  // Act
  fitSplatToCar(splat, createSide());

  // Assert
  assert.deepEqual(round(splat), { forwardOffset: 0.5, sideOffset: -0.8317, heightOffset: 0.9, forwardNormal: 0, sideNormal: -1, upNormal: 0.1667 });
});

test('FitSplatToCar_HitBelowBody_RisesToBodyBottom', () => {
  // Arrange
  const splat = { forwardOffset: 0.5, sideOffset: -1.3, heightOffset: 0.1, forwardNormal: 0, sideNormal: -1, upNormal: 0 };

  // Act
  fitSplatToCar(splat, createSide());

  // Assert
  assert.equal(splat.heightOffset, 0.45);
});

test('FitSplatToCar_HitPastBody_StaysWhereItWas', () => {
  // Arrange
  const splat = { forwardOffset: 3, sideOffset: -1.3, heightOffset: 0.9, forwardNormal: 0, sideNormal: -1, upNormal: 0 };

  // Act
  fitSplatToCar(splat, createSide());

  // Assert
  assert.deepEqual(splat, { forwardOffset: 3, sideOffset: -1.3, heightOffset: 0.9, forwardNormal: 0, sideNormal: -1, upNormal: 0 });
});

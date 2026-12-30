import assert from 'node:assert/strict';
import { test } from 'node:test';

import type { ClothContext } from '../../src/engine/page/props/cloth.ts';
import { createMountSearch } from '../../src/engine/page/props/cloth/mounts.ts';

const BANNER = 12;
const LAUNDRY = 11;

/** улица вдоль оси y: стены домов на x = -6 и x = 8, высота домов в четвертях метра */
const createStreet = (heights: number[]): ClothContext => ({
  tileOf: () => 0,
  segs: () => [
    [-6, -20, -6, 20],
    [8, -20, 8, 20],
  ],
  city: {
    buildings: {
      firstInTile: [0],
      countInTile: [2],
      baseHeightQuarters: [0, 0],
      firstRing: [0, 1],
      ring: [0, 4, 8],
      pointX: [-16, -6, -6, -16, 8, 18, 18, 8],
      pointY: [-20, -20, 20, 20, -20, -20, 20, 20],
      heightQuarters: heights,
    },
  },
}) as unknown as ClothContext;

test('FindMount_BannerBetweenTallHouses_ReturnsBothWalls', () => {
  // Arrange
  const findMount = createMountSearch(createStreet([60, 48]));

  // Act
  const mount = findMount(BANNER, 1, 3, 0);

  // Assert
  assert.deepEqual(mount, [8, 3, -6, 3, 7.4]);
});

test('FindMount_OneHouseIsLow_ReturnsNull', () => {
  // Arrange
  const findMount = createMountSearch(createStreet([60, 35]));

  // Act
  const mount = findMount(BANNER, 1, 3, 0);

  // Assert
  assert.equal(mount, null);
});

test('FindMount_BannerAlongStreet_ReturnsNull', () => {
  // Arrange
  const findMount = createMountSearch(createStreet([60, 48]));

  // Act
  const mount = findMount(BANNER, 1, 3, Math.PI / 2);

  // Assert
  assert.equal(mount, null);
});

test('FindMount_LaundryWithoutWalls_StandsOnItsPoles', () => {
  // Arrange
  const findMount = createMountSearch(createStreet([0, 0]));

  // Act
  const mount = findMount(LAUNDRY, 1, 3, 0.5);

  // Assert
  assert.deepEqual(mount, [1, 3, 0.5]);
});

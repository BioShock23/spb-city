import assert from 'node:assert/strict';
import { test } from 'node:test';

import { formatAddress } from '../../src/engine/page/boot/startup/caption-text.ts';
import { tilesAlongRoad } from '../../src/engine/page/boot/startup/road-tiles.ts';

for (const [name, points, expected] of [
  ['LongSegment_ListsEveryTileAndNeighboursWithinMargin', [0, 0, 900, 0], [2240, 2239, 2175, 2241, 2176]],
  ['ZeroLengthSegment_StillListsItsTile', [10, 10, 10, 10], [2240, 2239, 2175]],
] as [string, number[], number[]][])
  test(`Index_Road_${name}`, () => {
    // Act
    const tileIndexes = tilesAlongRoad(points);

    // Assert
    assert.deepEqual([...tileIndexes], expected);
  });

for (const [name, placeName, addressParts, expected] of [
  ['SameStreetAsAbove_KeepsOnlyHouse', 'Невский проспект', ['Невский проспект, 28лит. А', 'Дом книги'], 'дом 28 лит. А · Дом книги'],
  ['OtherStreet_KeepsFullAddress', 'Литейный проспект', ['улица Пестеля, 7', ''], 'улица Пестеля, 7'],
  ['UnknownStreet_KeepsFullAddress', undefined, ['Садовая улица, 3'], 'Садовая улица, 3'],
  ['NoAddress_IsEmpty', undefined, '', ''],
] as [string, string | undefined, string[] | string, string][])
  test(`Format_Address_${name}`, () => {
    // Act
    const line = formatAddress(placeName, addressParts as string[] | '');

    // Assert
    assert.equal(line, expected);
  });

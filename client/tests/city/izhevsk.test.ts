import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';

import { buildCityFile, describeBuilding, describeRoad } from '../../scripts/city/city-file.ts';
import { readOsm } from '../../scripts/city/osm.ts';
import type { Vec2 } from '../../src/engine/shared/math/vec3.ts';

globalThis.__SPB_PLACE__ = 'izhevsk';
const { choosePlace } = await import('../../src/engine/shared/city/place.ts');
const { decodeCity } = await import('../../src/engine/shared/city/decode.ts');
const { CITY_MIN_X, CITY_MIN_Y, TILE_COLUMNS, TILE_ROWS, TILE_SIZE, tileIndexAt } = await import('../../src/engine/shared/city/grid.ts');

const GRID = { minX: CITY_MIN_X, minY: CITY_MIN_Y, size: TILE_SIZE, columns: TILE_COLUMNS, rows: TILE_ROWS };
const [X, Y] = [46100, 100];

/** Карта в метрах: каждая фигура задана углами относительно одной точки. */
const createMap = (...figures: { tags: Record<string, string>; corners: Vec2[]; isLine?: boolean }[]) => {
  let id = 1;
  const elements = figures.flatMap(({ tags, corners, isLine }) => {
    const nodes = corners.map(([lon, lat]) => ({ type: 'node' as const, id: id++, lon, lat }));
    const ids = nodes.map((node) => node.id);
    return [...nodes, { type: 'way' as const, id: id++, tags, nodes: isLine ? ids : [...ids, ids[0]!] }];
  });
  return readOsm(elements, (x, y) => [X + x, Y + y]);
};
const box = (x: number, y: number, width: number, height: number): Vec2[] => [[x, y], [x, y + height], [x + width, y + height], [x + width, y]];

test('BuildCityFile_HouseRoadAndPond_AreReadBackByTheGame', () => {
  // Arrange
  const map = createMap(
    { tags: { building: 'apartments', 'building:levels': '9', 'addr:street': 'Пушкинская улица', 'addr:housenumber': '7' }, corners: box(0, 0, 60, 12) },
    { tags: { highway: 'primary', name: 'Пушкинская улица', lanes: '4' }, corners: [[-50, -20], [100, -20], [200, -30]], isLine: true },
    { tags: { natural: 'water' }, corners: box(380, 40, 60, 60) },
  );

  // Act
  const city = decodeCity(buildCityFile(map, GRID).file, true);

  // Assert
  const { buildings, roads: [road] } = city;
  assert.deepEqual([buildings.count, buildings.heightQuarters[0]! / 4, buildings.pointX[0]! >= X], [1, 26.25, true]);
  assert.equal(`${city.names[buildings.street[0]! - 1]}, ${city.nums[buildings.houseNumberIndex[0]!]}`, 'Пушкинская улица, 7');
  assert.deepEqual([road!.roadClass, road!.laneCount, [...road!.points]], [1, 4, [X - 50, Y - 20, X + 100, Y - 20, X + 200, Y - 30]]);
  assert.equal([...city.waterByTile.values()].flat().length, 2, 'пруд лежит на двух плитках');
});

test('BuildCityFile_BridgeOverRoad_RisesInTheMiddleAndLandsAtTheEnds', () => {
  // Arrange
  const map = createMap({ tags: { highway: 'primary', bridge: 'yes' }, corners: [[0, 0], [200, 0]], isLine: true });

  // Act
  const [road] = decodeCity(buildCityFile(map, GRID).file, true).roads;

  // Assert
  const heights = [...road!.z!];
  assert.deepEqual([heights[0], heights.at(-1), Math.max(...heights).toFixed(1)], [0, 0, '5.6']);
});

for (const [name, tags, area, around, style, levels] of [
  ['PrivateHouse', { building: 'yes' }, 90, 38, 9, null],
  ['LongUntaggedBlock', { building: 'yes' }, 960, 184, 2, 5],
  ['RowOfGarages', { building: 'yes' }, 300, 112, 7, 1],
  ['Tower', { building: 'apartments', 'building:levels': '17' }, 500, 90, 3, 17],
] as const)
  test(`DescribeBuilding_${name}_LooksRight`, () => {
    // Arrange
    // Act
    const house = describeBuilding(tags as Record<string, string>, area, 5, { around });

    // Assert
    assert.equal(house.style, style);
    if (levels) assert.equal(house.levels, levels);
  });

test('DescribeRoad_RoundaboutAndYard_OneWayAndWithoutLanes', () => {
  // Arrange
  // Act
  const [round, yard] = [describeRoad({ highway: 'primary', junction: 'roundabout' }), describeRoad({ highway: 'residential' })];

  // Assert
  assert.deepEqual([round.isOneWay, yard.isOneWay, yard.lanes], [true, false, 0]);
});

test('IzhevskFile_WholeCity_LiesInsideItsGridFarFromPetersburg', () => {
  // Arrange
  const bytes = new Uint8Array(readFileSync(new URL('../../data/izhevsk.bin', import.meta.url)));

  // Act
  const { buildings, roads, names } = decodeCity(bytes, true);

  // Assert
  assert.ok(buildings.count > 50_000 && roads.length > 5000);
  assert.ok(names.includes('Пушкинская улица') && names.includes('Удмуртская улица'));
  assert.ok(buildings.pointX.every((x, i) => tileIndexAt(x, buildings.pointY[i]!) >= 0));
  assert.ok(Math.min(...roads.map(({ points }) => points[0]!)) > 30_000);
});

for (const [name, search, expected] of [
  ['CityInLink', '?city=izhevsk', 'izhevsk'],
  ['NoCity', '?server=', 'spb'],
  ['UnknownCity', '?city=atlantis', 'spb'],
  ['Battle', '?city=izhevsk&battle', 'spb'],
  ['Bench', '?city=izhevsk&bench', 'spb'],
] as const)
  test(`ChoosePlace_${name}_Opens${expected}`, () => {
    // Arrange
    const address = { search };

    // Act
    const place = choosePlace(address);

    // Assert
    assert.equal(place, expected);
  });

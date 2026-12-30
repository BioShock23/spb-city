import assert from 'node:assert/strict';
import { test } from 'node:test';

import { layoutByStation, metroLines } from '../../src/engine/page/traffic/metro-data.ts';
import { actionLabel, hudText } from '../../src/engine/page/traffic/metro-ride/captions.ts';
import { transfersFrom } from '../../src/engine/page/traffic/metro-ride/route.ts';
import { canStandInTrain, canStandOnStation } from '../../src/engine/page/traffic/metro-ride/walkable.ts';

const createMetroAt = (name: string, lineIndex: number, place = {}) => ({
  name,
  lineIndex,
  stationIndex: metroLines[lineIndex].indexOf(name),
  lineDirection: 1,
  layout: (layoutByStation as Record<string, string>)[name] ?? 'col',
  trackShift: 0,
  out: 0,
  in: 0,
  x: 0,
  z: 0,
  trains: [{ phase: 'open' }, { phase: 'go' }],
  transfers: transfersFrom(name, lineIndex),
  ...place,
});

test('CanStandOnStation_PylonStation_StopsAtPylonsBenchesAndPlatformEdge', () => {
  // Arrange
  const metro = createMetroAt('Невский проспект', 1);
  const places: Record<string, [number, number]> = { hall: [0, 0], pylon: [5, -57], passage: [5, -54], bench: [3.86, -45], edge: [9.3, 0], escalator: [2.6, 80], rail: [1.3, 80] };

  // Act
  const free = Object.keys(places).filter((place) => canStandOnStation(metro, ...places[place]));

  // Assert
  assert.deepEqual(free, ['hall', 'passage', 'escalator']);
});

test('CanStandInTrain_Doorway_IsFreeOnlyWhileDoorsAreOpen', () => {
  // Arrange
  const doorway: [number, number] = [9.8, 2.75];

  // Act
  const [open, closed] = [
    { phase: 'open', doorOpenness: 1 },
    { phase: 'go', doorOpenness: 0 },
  ].map((train) => canStandInTrain(...doorway, train));

  // Assert
  assert.deepEqual([open, closed], [true, false]);
});

test('TransfersFrom_StationNameOnTwoLines_LeadsToOtherLine', () => {
  // Arrange
  const name = 'Технологический институт';

  // Act
  const transfers = [transfersFrom(name, 0), transfersFrom(name, 1), transfersFrom('Сенная площадь', 1), transfersFrom('Автово', 0)];

  // Assert
  assert.deepEqual(transfers, [[[name, 1]], [[name, 0]], [['Садовая', 4], ['Спасская', 3]], []]);
});

test('ActionLabel_FarEndOfHall_OffersNearestTransfer', () => {
  // Arrange
  const right = createMetroAt('Сенная площадь', 1, { x: 2, z: -50 });
  const left = { ...right, x: -2 };
  const center = { ...right, z: 0 };

  // Act
  const labels = [right, left, center].map(actionLabel);

  // Assert
  assert.deepEqual(labels, ['Перейти на станцию «Спасская»', 'Перейти на станцию «Садовая»', 'Выйти на улицу']);
});

test('HudText_RidingFromTerminus_NamesNextStationAndDirection', () => {
  // Arrange
  const metro = createMetroAt('Девяткино', 0, { in: -1 });

  // Act
  const text = hudText(metro);

  // Assert
  assert.deepEqual(text, ['Следующая «Гражданский проспект»', 'Поезд до станции «Проспект Ветеранов»']);
});

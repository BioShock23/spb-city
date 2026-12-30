import assert from 'node:assert/strict';
import { beforeEach, test } from 'node:test';

import type { PlayerMode } from '../../src/engine/page/player/placement.ts';
import { createCarDelivery, isBesideCar } from '../../src/engine/page/player/car-drive/delivery.ts';

const FRAME = 0.5;

let car: { x: number; y: number } | null;
let isReady: boolean;
let hasRoad: boolean;
let deliveries: number;
let step: ReturnType<typeof createCarDelivery>;

const goTo = (x: number, mode: PlayerMode = 'walk') => step(FRAME, { mode, x, y: 0 });

beforeEach(() => {
  [car, isReady, hasRoad, deliveries] = [null, true, true, 0];
  step = createCarDelivery({
    getParkedCar: () => car,
    isReady: () => isReady,
    parkNear: ({ x, y }) => hasRoad && Boolean((car = { x: x + 8, y })),
    onDelivered: () => deliveries++,
  });
});

test('Step_GameStarts_PutsCarNearPlayer', () => {
  // Act
  goTo(0);

  // Assert
  assert.deepEqual([car!.x, deliveries], [8, 1]);
});

test('Step_PlayerWalksFarAway_LeavesCarWhereItWas', () => {
  // Arrange
  goTo(0);

  // Act
  for (let x = 5; x <= 500; x += 5) goTo(x);

  // Assert
  assert.deepEqual([car!.x, deliveries], [8, 1]);
});

test('Step_PlayerJumpsAcrossCity_BringsCar', () => {
  // Arrange
  goTo(0);

  // Act
  goTo(2000);

  // Assert
  assert.equal(car!.x, 2008);
});

test('Step_PlayerJumpsWithinSameStreet_LeavesCar', () => {
  // Arrange
  goTo(0);

  // Act
  goTo(40);

  // Assert
  assert.equal(car!.x, 8);
});

for (const mode of ['fly', 'boat', 'tram', 'sub', 'roof'] as PlayerMode[])
  test(`Step_PlayerArrivesBy_${mode}_BringsCarOnlyOnStreet`, () => {
    // Arrange
    goTo(0);

    // Act
    for (let x = 0; x <= 400; x += 10) goTo(x, mode);
    const during = car!.x;
    goTo(400);

    // Assert
    assert.deepEqual([during, car!.x], [8, 408]);
  });

test('Step_CityIsStillLoading_WaitsAndThenBringsCar', () => {
  // Arrange
  isReady = false;
  for (let i = 0; i < 50; i++) goTo(0);
  const during = car;

  // Act
  isReady = true;
  goTo(0);

  // Assert
  assert.deepEqual([during, car!.x], [null, 8]);
});

test('Step_NoRoadNearby_StopsSearchingUntilNextArrival', () => {
  // Arrange
  hasRoad = false;
  for (let i = 0; i < 50; i++) goTo(0);
  hasRoad = true;

  // Act
  goTo(0);
  const during = car;
  goTo(1000);

  // Assert
  assert.deepEqual([during, car!.x], [null, 1008]);
});

for (const [name, x, y, g, expected] of [
  ['AtDoor', 1.6, 0.3, 0.15, true],
  ['BehindTrunk', 0, -3, 0.15, true],
  ['AcrossSidewalk', 4, 0, 0.15, false],
  ['OnBridgeAbove', 1.6, 0, 6, false],
] as [string, number, number, number, boolean][])
  test(`IsBesideCar_${name}_Returns${expected}`, () => {
    // Act
    const beside = isBesideCar({ x: 0, y: 0, z: 0, yaw: 0 }, { x, y, g });

    // Assert
    assert.equal(beside, expected);
  });

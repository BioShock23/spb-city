import assert from 'node:assert/strict';
import { test } from 'node:test';

import { createChaseStand } from '../../support/police-chase-stand.ts';
import { road } from '../../support/police-roads-map.ts';
import type { Rival } from '../../../src/net/peers.ts';

type StandOptions = NonNullable<Parameters<typeof createChaseStand>[0]>;

const RIVAL = 5;
const STREET = [road(Array.from({ length: 41 }, (_, i) => [0, -1000 + i * 100]))];

/** Свой игрок стоит, одна полицейская машина рядом с ним, а другой игрок едет в away метрах от неё. */
const meet = async ({ away = 20, speed = 10, mode = 'car', cars = 1, ...options }: { away?: number; speed?: number; mode?: Rival['mode']; cars?: number } & StandOptions = {}) => {
  const driver = { id: RIVAL, mode, x: 0, y: 0, yaw: 0, eyes: 1.35, vx: 0, vy: speed, speed };
  const rivals: Rival[] = [];
  const stand = await createChaseStand({ roads: STREET, speed: 0, level: 2, rivals: () => rivals, ...options });
  stand.runUntil(() => stand.bodies().length === cars);
  stand.bodies().forEach((body, i: number) => Object.assign(body, { x: 2, y: 60 + i * 12, yaw: 0, vx: 0, vy: 0, w: 0 }));
  const units = [...stand.chase.units];
  Object.assign(driver, { y: 60 + away });
  rivals.push(driver);
  const ride = (seconds: number, each: () => void = () => {}) => stand.run(seconds, () => {
    driver.y += driver.vy / 60;
    each();
  });
  const distance = (body: { x: number; y: number }) => Math.hypot(body.x - driver.x, body.y - driver.y);
  return { stand, driver, rivals, ride, distance, targets: () => units.map(({ rival }) => rival) };
};

test('Chase_WantedDriverNearby_CarCatchesHim', async () => {
  // Arrange
  const { stand, ride, distance } = await meet();
  const [body] = stand.bodies();
  let nearest = Infinity;

  // Act
  ride(12, () => (nearest = Math.min(nearest, distance(body))));

  // Assert
  assert.ok(nearest < 5.5, `${nearest}`);
});

for (const [name, options] of [
  ['OnFoot', { mode: 'walk', speed: 0 }],
  ['FarAway', { away: 200 }],
  ['BehindHouses', { seesRival: () => false }],
] as [string, NonNullable<Parameters<typeof meet>[0]>][])
  test(`Chase_WantedPlayer${name}_CarStaysWithSuspect`, async () => {
    // Arrange
    const { ride, targets } = await meet(options);

    // Act
    ride(2);

    // Assert
    assert.deepEqual(targets(), [null]);
  });

test('Chase_DriverHidesBehindHouses_CarSoonGivesUp', async () => {
  // Arrange
  let visible = true;
  const { ride, targets } = await meet({ seesRival: () => visible });
  ride(1);
  visible = false;

  // Act
  ride(2);
  const soon = targets();
  ride(4);

  // Assert
  assert.deepEqual([soon, targets()], [[RIVAL], [null]]);
});

test('Chase_DriverLosesStars_CarReturnsToSuspect', async () => {
  // Arrange
  const { ride, targets, rivals } = await meet();
  ride(1);
  const before = targets();

  // Act
  rivals.length = 0;
  ride(1);

  // Assert
  assert.deepEqual([before, targets()], [[RIVAL], [null]]);
});

test('Chase_TwoCarsAndTwoDrivers_CarsSplit', async () => {
  // Arrange
  const { stand, ride, targets } = await meet({ cars: 2 });
  Object.assign(stand.car, { y: 60, speed: 10 });

  // Act
  ride(3);

  // Assert
  assert.deepEqual(new Set(targets()), new Set([RIVAL, null]));
});

test('Chase_SuspectIsNoLongerWanted_CarStillChasesDriverWithSiren', async () => {
  // Arrange
  const { stand, ride, targets } = await meet();
  ride(1);
  stand.state.level = 0;
  stand.sirens.length = 0;

  // Act
  ride(4);

  // Assert
  assert.deepEqual(targets(), [RIVAL]);
  assert.ok(stand.sirens.length > 0);
});

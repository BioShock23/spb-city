import assert from 'node:assert/strict';
import { test } from 'node:test';

import { createChaseStand } from '../../support/police-chase-stand.ts';
import { createGrid, road } from '../../support/police-roads-map.ts';
import type { Road } from '../../../src/engine/shared/city/decode/roads-and-water.ts';

type Stand = Awaited<ReturnType<typeof createChaseStand>>;

type StandOptions = NonNullable<Parameters<typeof createChaseStand>[0]>;

type Body = ReturnType<Stand['bodies']>[number];

/** машина в момент появления; ahead: сколько метров впереди игрока */
interface Arrival {
  time: number;
  body: Body;
  away: number;
  ahead: number;
}

/** Каждая новая машина в момент появления и как она стояла относительно игрока. */
const watchArrivals = (stand: Stand, seconds: number, move = stand.circle) => {
  const [known, arrivals] = [new Set(), []] as [Set<Body>, Arrival[]];
  move(seconds, (time) => {
    for (const body of stand.bodies()) {
      if (known.has(body)) continue;
      known.add(body);
      const { x, y, yaw } = stand.player;
      const ahead = (body.x - x) * Math.sin(yaw) + (body.y - y) * Math.cos(yaw);
      arrivals.push({ time, body: { ...body, bodySway: [...body.bodySway] }, away: stand.away(body), ahead });
    }
  });
  return arrivals;
};

for (const [level, count] of [[1, 2], [2, 2], [3, 3], [4, 4], [5, 5]])
  test(`Arrival_With${level}Stars_Brings${count}Cars`, async () => {
    // Arrange
    const stand = await createChaseStand({ level });
    let most = 0;

    // Act
    stand.circle(25, () => (most = Math.max(most, stand.bodies().length)));

    // Assert
    assert.equal(most, count);
  });

test('Arrival_PlayerDrivesWanted_FirstCarComesAfterSecondAndHalf', async () => {
  // Arrange
  const stand = await createChaseStand();

  // Act
  const [first] = watchArrivals(stand, 4);

  // Assert
  assert.ok(first.time > 1.45 && first.time < 2.2, `${first.time}`);
});

test('Arrival_NextCars_ComeOneByOne', async () => {
  // Arrange
  const stand = await createChaseStand({ level: 5 });

  // Act
  const arrivals = watchArrivals(stand, 20);

  // Assert
  assert.equal(arrivals.length, 5);
  for (let i = 1; i < 5; i++) assert.ok(arrivals[i].time - arrivals[i - 1].time > 0.95, `${arrivals.map(({ time }) => time)}`);
});

for (const [name, change] of [
  ['NoStars', { level: 0 }],
  ['PlayerWalks', { mode: 'walk' }],
  ['PlayerInSubway', { mode: 'sub' }],
  ['NoRoads', { roads: [] }],
  ['RoadsAreClosed', { shut: () => true }],
  ['RoadsNarrowerThanFourMeters', { roads: createGrid({ width: 3.9 }) }],
  ['NoGround', { ground: () => null }],
  ['InsideHouses', { isInsideBuilding: () => true }],
  ['RoadShorterThanSpawnDistance', { roads: [road([[0, 0], [0, 40]])], speed: 0 }],
] as [string, StandOptions][])
  test(`Arrival_${name}_NobodyComes`, async () => {
    // Arrange
    const stand = await createChaseStand(change);

    // Act
    const arrivals = watchArrivals(stand, 8, stand.run);

    // Assert
    assert.equal(arrivals.length, 0);
    assert.equal(stand.chase.active, false);
    assert.deepEqual([stand.crash.bodies, stand.game.still], [[], []]);
  });

test('Arrival_RoadFourMetersWide_IsWideEnough', async () => {
  // Arrange
  const stand = await createChaseStand({ roads: createGrid({ width: 4 }) });

  // Act
  const arrivals = watchArrivals(stand, 5);

  // Assert
  assert.ok(arrivals.length > 0);
});

test('Arrival_SomeRoadsClosed_CarsComeOnlyOnOpenOnes', async () => {
  // Arrange
  const roads = createGrid();
  const closed = new Set(roads.filter(({ points: p }) => p[1] === p[3] && p[1] !== 0));
  const stand = await createChaseStand({ level: 5, roads, shut: (street: Road) => closed.has(street) });

  // Act
  const arrivals = watchArrivals(stand, 15, stand.run);

  // Assert
  assert.ok(arrivals.length >= 2);
  for (const { body } of arrivals) assert.ok(Math.abs(body.y) < 5 || Math.abs(body.x - Math.round(body.x / 80) * 80) < 5, `${[body.x, body.y]}`);
});

test('Arrival_RoadsArriveLater_CarsUseNewRoads', async () => {
  // Arrange
  let roads: Road[] = [];
  const stand = await createChaseStand({ roads: createGrid() });
  stand.game.roads = () => roads;
  stand.run(3);
  const before = stand.bodies().length;

  // Act
  roads = createGrid();
  stand.run(3);

  // Assert
  assert.equal(before, 0);
  assert.ok(stand.bodies().length > 0);
});

test('Arrival_RoadsUnchanged_GraphIsNotRebuilt', async () => {
  // Arrange
  const stand = await createChaseStand();
  stand.run(1);
  const graph = stand.chase.roads;

  // Act
  stand.run(2);

  // Assert
  assert.equal(stand.chase.roads, graph);
});

test('Arrival_ManyDrives_CarsAppearFarOnRoadAndFacePlayerRoute', async () => {
  for (let seed = 1; seed <= 6; seed++) {
    // Arrange
    const stand = await createChaseStand({ level: 5, seed });

    // Act
    const arrivals = watchArrivals(stand, 12);

    // Assert
    for (const { body, away } of arrivals) {
      assert.ok(away > 54 && away < 235, `${away}`);
      assert.ok(stand.offRoad(body) < -1, `${stand.offRoad(body)}`);
    }
  }
});

test('Arrival_NewCar_DrivesOnRightSideTowardPlayer', async () => {
  // Arrange
  const roads = [road([[0, -300], [0, -200], [0, -100], [0, 0], [0, 100], [0, 200], [0, 300]])];
  const stand = await createChaseStand({ roads, level: 3 });

  // Act
  const arrivals = watchArrivals(stand, 8, stand.run);

  // Assert
  assert.ok(arrivals.length >= 2);
  for (const { body, ahead } of arrivals) {
    const north = Math.cos(body.yaw);
    assert.equal(Math.sign(north), -Math.sign(ahead));
    assert.ok(body.x * north > 2, `${body.x} ${north}`);
  }
});

test('Arrival_DrivingPlayer_FirstCarIsBehindSecondAhead', async () => {
  for (let seed = 1; seed <= 6; seed++) {
    // Arrange
    const stand = await createChaseStand({ seed, speed: 10 });

    // Act
    const [first, second] = watchArrivals(stand, 8, stand.run);

    // Assert
    assert.ok(first.ahead < 0 && second.ahead > 0, `${[seed, first.ahead, second.ahead]}`);
  }
});

test('Arrival_FarByRoadButCloseBehindHouses_NobodyComes', async () => {
  // Arrange
  const stand = await createChaseStand({ level: 5, speed: 0, roads: [road([[0, 0], [0, 45], [30, 45], [30, 0]])] });

  // Act
  const arrivals = watchArrivals(stand, 8, stand.run);

  // Assert
  assert.equal(arrivals.length, 0);
});

test('Arrival_PlaceOnScreen_IsNotUsedNearPlayer', async () => {
  // Arrange
  const stand = await createChaseStand({ level: 5, speed: 0, onScreen: ({ x }) => x > -20 });

  // Act
  const arrivals = watchArrivals(stand, 15);

  // Assert
  assert.equal(arrivals.length, 5);
  for (const { body, away } of arrivals) assert.ok(body.x <= -19 || away > 168, `${[body.x, away]}`);
});

test('Arrival_EverythingOnScreen_CarsComeOnlyFromFarAway', async () => {
  // Arrange
  const stand = await createChaseStand({ level: 5, speed: 0, onScreen: () => true, roads: [road([[-190, 10], [190, 10]])] });

  // Act
  const arrivals = watchArrivals(stand, 60);

  // Assert
  assert.ok(arrivals.length > 0);
  for (const { away } of arrivals) assert.ok(away > 168, `${away}`);
});

for (const [name, vehicle, gap] of [['Car', {}, 8], ['Bus', { bus: true }, 11]] as [string, { bus?: boolean }, number][])
  test(`Arrival_${name}OnRoad_NewCarKeepsDistanceFromIt`, async () => {
    for (let seed = 1; seed <= 4; seed++) {
      // Arrange
      const cars = Array.from({ length: 16 }, (_, i) => ({ x: 2.5, y: -290 + i * 36, ...vehicle }));
      const stand = await createChaseStand({ level: 5, seed, speed: 0, cars, roads: [road([[0, -300], [0, -100], [0, 0], [0, 100], [0, 300]])] });

      // Act
      const arrivals = watchArrivals(stand, 8, stand.run);

      // Assert
      assert.ok(arrivals.length > 0);
      for (const { body } of arrivals) for (const car of cars) assert.ok(Math.hypot(car.x - body.x, car.y - body.y) > gap - 0.6, `${Math.hypot(car.x - body.x, car.y - body.y)}`);
    }
  });

test('Arrival_StreetFullOfParkedCars_NobodyComes', async () => {
  // Arrange
  const still = Array.from({ length: 100 }, (_, i) => ({ on: 1, x: 2.5, y: -300 + i * 6 }));
  const stand = await createChaseStand({ still, speed: 0, roads: [road([[0, -300], [0, -100], [0, 100], [0, 300]])] });

  // Act
  const arrivals = watchArrivals(stand, 8, stand.run);

  // Assert
  assert.equal(arrivals.length, 0);
});

test('Arrival_ParkedCarsAlreadyRemoved_DoNotBlockStreet', async () => {
  // Arrange
  const still = Array.from({ length: 100 }, (_, i) => ({ on: 0, x: 2.5, y: -300 + i * 6 }));
  const stand = await createChaseStand({ still, speed: 0, roads: [road([[0, -300], [0, -100], [0, 100], [0, 300]])] });

  // Act
  const arrivals = watchArrivals(stand, 8, stand.run);

  // Assert
  assert.ok(arrivals.length > 0);
});

test('Arrival_NewCar_IsLitPoliceCarAlreadyMoving', async () => {
  // Arrange
  const stand = await createChaseStand({ level: 5, ground: () => 2 });

  // Act
  const arrivals = watchArrivals(stand, 15);

  // Assert
  const models = new Map([[5, 0.9], [7, 0.8]]);
  for (const { body } of arrivals) {
    assert.deepEqual([body.on, body.lit, body.damage, body.smoke, body.awake, body.body, body.mass, body.big], [1, 1, 0, 0, true, true, 1.15, 1.03]);
    assert.equal(body.colorSeed, models.get(body.kind));
    assert.ok(Math.abs(body.z - 1.85) < 1e-9);
    assert.ok(Math.abs(Math.hypot(body.vx, body.vy) - 15) < 1.5, `${Math.hypot(body.vx, body.vy)}`);
  }
});

test('Arrival_PlayerOnBridge_GroundIsSearchedFromItsHeight', async () => {
  // Arrange
  const heights: number[] = [];
  const stand = await createChaseStand({ ground: (x: number, y: number, height: number) => heights.push(height) && 6 });
  stand.car.g = 6;

  // Act
  watchArrivals(stand, 4);

  // Assert
  assert.ok(heights.length > 0 && heights.every((height) => height === 7.5));
});

test('Arrival_NewCar_IsKnownToCrashesAndParkedCars', async () => {
  // Arrange
  const stand = await createChaseStand();

  // Act
  watchArrivals(stand, 8);

  // Assert
  assert.equal(stand.chase.active, true);
  assert.deepEqual(stand.crash.bodies, stand.bodies());
  assert.deepEqual(stand.game.still, stand.bodies());
});

test('Arrival_PlayerNotSeenForFiveSeconds_NoMoreCarsComeToChase', async () => {
  // Arrange
  const stand = await createChaseStand({ level: 5, visible: () => false });
  stand.runUntil(() => stand.bodies().length === 1);
  stand.state.unseen = 4.1;

  // Act
  const arrivals = watchArrivals(stand, 3);

  // Assert
  assert.equal(arrivals.length, 1);
});

for (const [unseen, comes] of [[6, true], [9.1, false]] as [number, boolean][])
  test(`Arrival_NoCarsYetAndNotSeenFor${unseen}Seconds_${comes ? 'StillComes' : 'NobodyComes'}`, async () => {
    // Arrange
    const stand = await createChaseStand({ visible: () => false });
    stand.state.unseen = unseen;

    // Act
    const arrivals = watchArrivals(stand, 2.4);

    // Assert
    assert.equal(arrivals.length > 0, comes);
  });

test('Arrival_PlayerLeftCar_NewCarsStopComing', async () => {
  // Arrange
  const stand = await createChaseStand({ level: 5 });
  stand.runUntil(() => stand.bodies().length === 1);
  stand.getOut();

  // Act
  stand.run(6);

  // Assert
  assert.equal(stand.bodies().length, 1);
});

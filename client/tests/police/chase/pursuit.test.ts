import assert from 'node:assert/strict';
import { test } from 'node:test';

import { matchesGolden } from '../../support/golden.ts';
import { createChaseStand } from '../../support/police-chase-stand.ts';
import { road } from '../../support/police-roads-map.ts';

type Stand = Awaited<ReturnType<typeof createChaseStand>>;

type StandOptions = NonNullable<Parameters<typeof createChaseStand>[0]>;

type Body = ReturnType<Stand['bodies']>[number];

const LONG_STREET = [road(Array.from({ length: 41 }, (_, i) => [0, -1000 + i * 100]))];
const TOUCHING = 5.2;

/** Одна машина, стоящая в нужном месте и готовая гнаться. */
const standWithCar = async (place: Partial<Body>, options: StandOptions = {}) => {
  const stand = await createChaseStand(options);
  stand.runUntil(() => stand.bodies().length === 1);
  const [body] = stand.bodies();
  Object.assign(body, { vx: 0, vy: 0, w: 0, yaw: 0, ...place });
  return { stand, body };
};

const across = (body: Body) => Math.abs(Math.sin(body.yaw));

const record = (stand: Stand, body: Body, seconds: number) => {
  const frames: number[][] = [];
  stand.run(seconds, (time: number) => {
    if (Math.round(time * 60) % 12 === 0) frames.push([body.x, body.y, body.yaw, stand.speed(body), stand.player.y].map((value) => Number(value.toFixed(3))));
  });
  return frames;
};

test('Pursuit_LongRideAroundBlock_MatchesRecording', async () => {
  // Arrange
  const stand = await createChaseStand({ level: 4, seed: 7 });
  const frames: number[][][] = [];

  // Act
  stand.circle(45, (time: number) => {
    if (Math.round(time * 60) % 45 === 0) frames.push(stand.bodies().map(({ x, y, yaw, vx, vy, w, bodySway: sw }) => [x, y, yaw, vx, vy, w, sw[1], sw[3]].map((value) => Number(value.toFixed(3)))));
  });

  // Assert
  matchesGolden('police/pursuit', frames);
});

test('Pursuit_ManyRides_CarsStayOnRoads', async () => {
  for (let seed = 1; seed <= 4; seed++) {
    // Arrange
    const stand = await createChaseStand({ level: 5, seed });
    let farthest = -Infinity;

    // Act
    stand.circle(30, () => (farthest = Math.max(farthest, ...stand.bodies().map(stand.offRoad))));

    // Assert
    assert.ok(farthest < 0, `${farthest}`);
  }
});

test('Pursuit_CarFarBehindDrivingPlayer_CatchesUp', async () => {
  // Arrange
  const { stand, body } = await standWithCar({ x: 2, y: -80 }, { roads: LONG_STREET, speed: 15 });

  // Act
  stand.run(18);

  // Assert
  assert.ok(stand.away(body) < 40, `${stand.away(body)}`);
});

for (const [level, speed] of [[1, 25.5], [3, 30.5], [5, 35.5]])
  test(`Pursuit_With${level}StarsAndSlowPlayer_SpeedIsAtMost${speed}`, async () => {
    // Arrange
    const { stand, body } = await standWithCar({ x: 2, y: -220 }, { level, roads: LONG_STREET, speed: 0 });
    let fastest = 0;

    // Act
    stand.run(8, () => (fastest = Math.max(fastest, stand.away(body) > 60 ? stand.speed(body) : 0)));

    // Assert
    assert.ok(Math.abs(fastest - speed) < 0.2, `${fastest}`);
  });

test('Pursuit_FastPlayer_CarIsFasterThanPlayer', async () => {
  // Arrange
  const { stand, body } = await standWithCar({ x: 2, y: -140 }, { roads: LONG_STREET, speed: 30 });

  // Act
  stand.run(8);

  // Assert
  assert.ok(Math.abs(stand.speed(body) - 35.6) < 0.2, `${stand.speed(body)}`);
});

test('Pursuit_VeryFastPlayer_CarSpeedHasLimit', async () => {
  // Arrange
  const { stand, body } = await standWithCar({ x: 2, y: -140, vy: 40 }, { roads: LONG_STREET, speed: 42 });
  let fastest = 0;

  // Act
  stand.run(5, () => (fastest = Math.max(fastest, stand.speed(body))));

  // Assert
  assert.ok(fastest > 43 && fastest < 44.05, `${fastest}`);
});

test('Pursuit_FacingAway_TurnsAroundAndComes', async () => {
  // Arrange
  const { stand, body } = await standWithCar({ x: 2, y: -100, yaw: Math.PI }, { roads: LONG_STREET, speed: 0 });

  // Act
  const time = stand.runUntil(() => stand.away(body) < 30, 30);

  // Assert
  assert.ok(time > 5, `${time}`);
  assert.ok(Math.cos(body.yaw) > 0.8);
});

test('Ram_CarBehindPlayer_HitsHimFasterThanHeDrives', async () => {
  // Arrange
  const { stand, body } = await standWithCar({ x: 0, y: -10, vy: 15 }, { roads: LONG_STREET, speed: 15 });
  Object.assign(stand.car, { y: 15 });

  // Act
  stand.runUntil(() => stand.away(body) < TOUCHING, 10);

  // Assert
  assert.ok(stand.speed(body) > 18, `${stand.speed(body)}`);
});

test('Ram_AfterContact_CarFallsBackThenHitsAgain', async () => {
  // Arrange
  const { stand, body } = await standWithCar({ x: 0, y: 0, vy: 15 }, { roads: LONG_STREET, speed: 15 });
  Object.assign(stand.car, { y: 15 });
  stand.runUntil(() => stand.away(body) < TOUCHING, 10);

  // Act
  let slowest = Infinity;
  stand.run(1.8, () => (slowest = Math.min(slowest, stand.speed(body))));
  const again = stand.runUntil(() => stand.speed(body) > 17, 10);

  // Assert
  assert.ok(slowest < 13, `${slowest}`);
  assert.ok(again < 6, `${again}`);
});

test('Ram_CarMeetsPlayer_ComesNoFasterThanSixteen', async () => {
  // Arrange
  const { stand, body } = await standWithCar({ x: 0, y: 37, yaw: Math.PI, vy: -14 }, { roads: LONG_STREET, speed: 4 });
  Object.assign(stand.car, { y: 0 });
  let fastest = 0;

  // Act
  stand.runUntil(() => {
    fastest = Math.max(fastest, stand.speed(body));
    return stand.away(body) < TOUCHING;
  }, 5);

  // Assert
  assert.ok(Math.abs(fastest - 16) < 0.3, `${fastest}`);
});

test('Ram_ContactWithDriftingPlayer_MatchesRecording', async () => {
  // Arrange
  const { stand, body } = await standWithCar({ x: 3, y: 0, vy: 15 }, { roads: LONG_STREET, speed: 15 });
  Object.assign(stand.car, { x: -3, y: 22, a: 0.03 });

  // Act
  const frames = record(stand, body, 8);

  // Assert
  matchesGolden('police/ram', frames);
});

test('Ram_JustTouchedPlayer_CarSlowsBelowHisSpeed', async () => {
  // Arrange
  const { stand, body } = await standWithCar({ x: 0, y: -40, vy: 15 }, { roads: LONG_STREET, speed: 15 });
  stand.run(1);
  Object.assign(body, { x: 0, y: stand.car.y - 5.3, yaw: 0, vx: 0, vy: 18, w: 0 });

  // Act
  stand.run(0.8);

  // Assert
  assert.ok(stand.speed(body) < 14, `${stand.speed(body)}`);
  assert.ok(body.y < stand.player.y);
});

test('Ram_PlayerOnNextStreet_CarGoesAroundByRoad', async () => {
  // Arrange
  const { stand, body } = await standWithCar({ x: 0, y: 0 }, { speed: 0, roads: [road([[0, -200], [0, 0], [0, 40], [30, 40], [30, 0]])] });
  Object.assign(stand.car, { x: 30, y: 2 });
  let farthest = 0;

  // Act
  stand.runUntil(() => {
    farthest = Math.max(farthest, body.y);
    return stand.away(body) < TOUCHING;
  }, 13);

  // Assert
  assert.ok(farthest > 32, `${farthest}`);
});

const WIDE_STREET = [road(LONG_STREET[0].points as unknown as number[][], { width: 20 })];

/** Вторая машина появилась впереди игрока; она стоит в 45 м носом к нему. Остальные не мешают. */
const standWithCarAhead = async (seed: number) => {
  const stand = await createChaseStand({ seed, roads: WIDE_STREET, speed: 10 });
  stand.runUntil(() => stand.bodies().length === 2);
  const [behind, body] = stand.bodies();
  Object.assign(behind, { y: stand.player.y - 200, vx: 0, vy: 0 });
  Object.assign(body, { x: -3, y: stand.player.y + 45, yaw: Math.PI, vx: 0, vy: 0, w: 0 });
  return { stand, body };
};

const standsAcross = (stand: Stand, body: Body) => stand.speed(body) < 0.3 && across(body) > 0.97;

/** Первая из машин впереди, которая решила перекрыть дорогу. */
const createBlock = async () => {
  for (let seed = 1; seed <= 20; seed++) {
    const { stand, body } = await standWithCarAhead(seed);
    stand.run(3);
    if (standsAcross(stand, body)) return { stand, body };
  }
  throw new Error('Никто не перекрыл дорогу');
};

test('Block_CarsAheadOfPlayer_AboutHalfStopAcrossRoad', async () => {
  // Arrange
  let blocked = 0;

  // Act
  for (let seed = 1; seed <= 30; seed++) {
    const { stand, body } = await standWithCarAhead(seed);
    stand.run(3);
    if (standsAcross(stand, body)) blocked++;
  }

  // Assert
  assert.ok(blocked >= 9 && blocked <= 24, `${blocked}`);
});

test('Block_PlayerDrivesPast_CarStartsChasing', async () => {
  // Arrange
  const { stand, body } = await createBlock();
  stand.runUntil(() => stand.player.y > body.y + 5, 10);
  const from = body.y;

  // Act
  stand.run(8);

  // Assert
  assert.ok(body.y > from + 20, `${body.y - from}`);
});

test('Block_PlayerStops_CarComesToHim', async () => {
  // Arrange
  const { stand, body } = await createBlock();
  stand.stop();
  let nearest = Infinity;

  // Act
  stand.run(8, () => (nearest = Math.min(nearest, stand.away(body))));

  // Assert
  assert.ok(nearest < TOUCHING, `${nearest}`);
});

for (const [name, yaw, side] of [['TurnedWest', Math.PI * 1.2, -1], ['TurnedEast', Math.PI * 0.8, 1]] as [string, number, number][])
  test(`Block_CarAlready${name}_TurnsAcrossByShorterWay`, async () => {
    // Arrange
    const { stand, body } = await createBlock();
    Object.assign(body, { x: 0, y: stand.player.y + 45, yaw, vx: 0, vy: 0, w: 0 });

    // Act
    stand.run(3);

    // Assert
    assert.ok(Math.sin(body.yaw) * side > 0.97, `${Math.sin(body.yaw)}`);
  });

test('Block_CarComesFromFar_MatchesRecording', async () => {
  // Arrange
  const { stand, body } = await createBlock();
  Object.assign(body, { x: -3, y: stand.player.y + 80, yaw: Math.PI * 1.1, vx: 0, vy: 0, w: 0 });

  // Act
  const frames = record(stand, body, 12);

  // Assert
  matchesGolden('police/block', frames);
});

test('OnFoot_PlayerGotOut_CarStopsNearbyAndStays', async () => {
  // Arrange
  const { stand, body } = await standWithCar({ x: 2, y: -90 }, { roads: LONG_STREET, speed: 0 });
  stand.getOut(0, 10);

  // Act
  stand.run(12);

  // Assert
  assert.ok(stand.away(body) > 12 && stand.away(body) < 16, `${stand.away(body)}`);
  assert.ok(stand.speed(body) < 0.3, `${stand.speed(body)}`);
});

test('OnFoot_PlayerRunsAway_CarFollowsAgain', async () => {
  // Arrange
  const { stand, body } = await standWithCar({ x: 2, y: -40 }, { roads: LONG_STREET, speed: 0 });
  stand.getOut(0, 10);
  stand.run(6);

  // Act
  stand.getOut(0, 60);
  stand.run(8);

  // Assert
  assert.ok(stand.away(body) > 12 && stand.away(body) < 16, `${stand.away(body)}`);
});

test('OffRoad_PlayerDroveIntoYard_CarWaitsOnRoadNearby', async () => {
  // Arrange
  const { stand, body } = await standWithCar({ x: 2, y: -90 }, { roads: LONG_STREET, speed: 0 });
  Object.assign(stand.car, { x: 45, y: 10 });

  // Act
  stand.run(12);

  // Assert
  assert.ok(stand.offRoad(body) < 0);
  assert.ok(body.y > -3 && body.y < 11, `${body.y}`);
  assert.ok(stand.speed(body) < 0.3, `${stand.speed(body)}`);
});

test('OffRoad_SeveralCars_QueueUpWithGaps', async () => {
  // Arrange
  const stand = await createChaseStand({ level: 5, roads: LONG_STREET, speed: 0 });
  stand.runUntil(() => stand.bodies().length === 3);
  stand.bodies().forEach((body, i: number) => Object.assign(body, { x: 2, y: -60 - i * 12, yaw: 0, vx: 0, vy: 0, w: 0 }));
  const queue = stand.bodies();
  Object.assign(stand.car, { x: 45, y: 10 });

  // Act
  stand.run(12);

  // Assert
  const places = queue.map(({ y }) => y).sort((a: number, b: number) => b - a);
  assert.ok(places[0] - places[1] > 5 && places[1] - places[2] > 5, `${places}`);
});

const pass = async (change: StandOptions) => {
  const { stand, body } = await standWithCar({ x: 2.5, y: -90, vy: 10 }, { roads: LONG_STREET, speed: 0, ...change });
  let gap = Infinity;
  stand.run(6, () => (gap = Math.min(gap, Math.hypot(body.x - 2.5, body.y + 40))));
  return { gap, body };
};

for (const [name, change] of [
  ['TrafficCar', { cars: [{ x: 2.5, y: -40 }] }],
  ['Bus', { cars: [{ x: 2.5, y: -40, bus: true }] }],
  ['ParkedCar', { still: [{ on: 1, x: 2.5, y: -40 }] }],
  ['Tram', { trams: [{ sections: [[2.5, -40, 0]] }] }],
] as [string, StandOptions][])
  test(`Dodge_${name}InLane_CarGoesAroundIt`, async () => {
    // Arrange
    const obstacle = change;

    // Act
    const { gap, body } = await pass(obstacle);

    // Assert
    assert.ok(gap > 1.6, `${gap}`);
    assert.ok(body.y > -40, `${body.y}`);
  });

test('Dodge_BusInLane_CarPassesFartherThanFromCar', async () => {
  // Arrange
  const [x, y] = [2.5, -40];

  // Act
  const [car, bus] = [await pass({ cars: [{ x, y }] }), await pass({ cars: [{ x, y, bus: true }] })];

  // Assert
  assert.ok(bus.gap > car.gap + 0.2, `${[car.gap, bus.gap]}`);
});

for (const [name, change] of [
  ['RemovedParkedCar', { still: [{ on: 0, x: 2.5, y: -40 }] }],
  ['TramWithoutSections', { trams: [{}] }],
  ['NothingInLane', {}],
] as [string, StandOptions][])
  test(`Dodge_${name}_CarKeepsLane`, async () => {
    // Arrange
    const obstacle = change;

    // Act
    const { gap } = await pass(obstacle);

    // Assert
    assert.ok(gap < 0.6, `${gap}`);
  });

test('Stuck_CarHeldByWall_BacksUpAfterSecondThenTriesForward', async () => {
  // Arrange
  const { stand, body } = await standWithCar({ x: 2, y: -90 }, { roads: LONG_STREET, speed: 0 });
  let held = true;
  let back = null as number | null;
  let forward = null as number | null;

  // Act
  stand.run(6, (time) => {
    if (held && back === null) {
      if (stand.forward(body) < -0.05) back = time;
      else Object.assign(body, { vx: 0, vy: 0, w: 0 });
      return;
    }
    held = false;
    if (forward === null && stand.forward(body) > 0) forward = time;
  });

  // Assert
  assert.ok(back! > 0.85 && back! < 1.1, `${back}`);
  assert.ok(forward! - back! > 1.1 && forward! - back! < 2.4, `${forward! - back!}`);
});

test('Stuck_CarWaitsForWalkingPlayer_DoesNotBackUp', async () => {
  // Arrange
  const { stand, body } = await standWithCar({ x: 2, y: -4 }, { roads: LONG_STREET, speed: 0 });
  stand.getOut(0, 10);
  let slowest = 0;

  // Act
  stand.run(6, () => (slowest = Math.min(slowest, stand.forward(body))));

  // Assert
  assert.ok(slowest > -0.5, `${slowest}`);
});

test('Body_AccelerationAndTurn_TiltsCar', async () => {
  // Arrange
  const { stand, body } = await standWithCar({ x: 2, y: -90 }, { roads: LONG_STREET, speed: 0 });

  // Act
  stand.run(0.5);
  const started = body.bodySway[1];
  Object.assign(body, { vy: 40, bodySway: [0, 0, 0, 0, 0, 0] });
  stand.run(0.3);

  // Assert
  assert.ok(started < -0.1, `${started}`);
  assert.ok(body.bodySway[1] > 0.1, `${body.bodySway[1]}`);
});

test('Hidden_JustLostSight_CarStillFollowsPlayer', async () => {
  // Arrange
  let visible = true;
  const { stand, body } = await standWithCar({ x: 2, y: -110 }, { roads: LONG_STREET, speed: 0, visible: () => visible });
  stand.state.spot = { x: 0, y: -400, height: 0 };
  visible = false;
  stand.state.unseen = 0;

  // Act
  stand.run(1.2);

  // Assert
  assert.ok(body.y > -109, `${body.y}`);
});

test('Hidden_ForTwoSeconds_CarGoesToLastSeenPlace', async () => {
  // Arrange
  const { stand, body } = await standWithCar({ x: 2, y: -90 }, { roads: LONG_STREET, speed: 0, visible: () => false });
  Object.assign(stand.car, { y: 150 });
  stand.state.spot = { x: 0, y: -30, height: 0 };

  // Act
  stand.run(4.5, () => (stand.state.unseen = 2));

  // Assert
  assert.ok(Math.abs(body.y + 30) < 25, `${body.y}`);
});

test('Hidden_ForLong_CarSearchesSlowlyInDifferentPlaces', async () => {
  // Arrange
  const { stand, body } = await standWithCar({ x: 2, y: -90 }, { speed: 0, visible: () => false, onScreen: () => true });
  Object.assign(stand.car, { y: 60 });
  stand.state.spot = { x: 0, y: 0, height: 0 };
  stand.run(4, () => (stand.state.unseen = 6));
  const [places, speeds] = [[], []] as [number[][], number[]];

  // Act
  stand.run(40, (time: number) => {
    stand.state.unseen = 6;
    speeds.push(stand.speed(body));
    if (Math.round(time * 60) % 300 === 0) places.push([body.x, body.y]);
  });

  // Assert
  assert.ok(Math.max(...speeds) < 13.2, `${Math.max(...speeds)}`);
  const width = Math.max(...places.map(([x]) => x)) - Math.min(...places.map(([x]) => x));
  const height = Math.max(...places.map(([, y]) => y)) - Math.min(...places.map(([, y]) => y));
  assert.ok(Math.hypot(width, height) > 60, `${[width, height]}`);
});

test('Hidden_FoundAgain_CarReturnsToPlayer', async () => {
  // Arrange
  let visible = false;
  const { stand, body } = await standWithCar({ x: 2, y: -90 }, { speed: 0, visible: () => visible, onScreen: () => true });
  stand.run(12, () => (stand.state.unseen = 6));

  // Act
  visible = true;
  stand.state.unseen = 0;
  stand.run(25);

  // Assert
  assert.ok(stand.away(body) < 15, `${stand.away(body)}`);
});

test('Escaped_NoStars_VisibleCarDrivesAwayCalmly', async () => {
  // Arrange
  const { stand, body } = await standWithCar({ x: 2, y: -30 }, { speed: 0, onScreen: () => true });
  stand.run(1);
  stand.state.level = 0;
  stand.run(3);
  const speeds: number[] = [];

  // Act
  stand.run(20, () => speeds.push(stand.speed(body)));

  // Assert
  assert.ok(stand.bodies().includes(body));
  assert.ok(Math.max(...speeds) < 9.05, `${Math.max(...speeds)}`);
  assert.ok(Math.max(...speeds) > 5);
});

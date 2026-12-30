import assert from 'node:assert/strict';
import { test } from 'node:test';

import { createChaseStand } from '../../support/police-chase-stand.ts';
import { road } from '../../support/police-roads-map.ts';
import type { Wreck } from '../../../src/car/wrecks.ts';
import type { StandingCar } from '../../../src/engine/page/traffic/cars/car-record.ts';

type StandOptions = NonNullable<Parameters<typeof createChaseStand>[0]>;

type Setup = Awaited<ReturnType<typeof standWithCars>>;

type Body = Setup['bodies'][number];

const FRAME = 1 / 60;
const LONG_STREET = [road(Array.from({ length: 41 }, (_, i) => [0, -1000 + i * 100]))];

/** Игрок стоит, вокруг него count машин; рядом чужая разбитая и чужая припаркованная. */
const standWithCars = async (count: number, options: StandOptions = {}) => {
  const stand = await createChaseStand({ level: 5, speed: 0, ...options });
  const [wreck, parked] = [{ x: 900, y: 900, vx: 0, vy: 0, w: 0, yaw: 0 }, { on: 1, x: 900, y: 950 }] as [Wreck, StandingCar];
  stand.crash.bodies.push(wreck);
  stand.game.still.push(parked);
  stand.runUntil(() => stand.bodies().length === count);
  stand.state.level = options.level ?? 1;
  return { stand, bodies: stand.bodies(), wreck, parked };
};

const put = (body: Body, x: number, y: number) => Object.assign(body, { x, y, vx: 0, vy: 0, w: 0 });

const assertGone = ({ stand, wreck, parked }: Setup, body: Body) => {
  assert.ok(!stand.bodies().includes(body));
  assert.deepEqual(stand.crash.bodies.filter((one) => !stand.bodies().includes(one)), [wreck]);
  assert.deepEqual(stand.game.still.filter((one) => !stand.bodies().includes(one as Wreck)), [parked]);
  assert.equal(body.body, false);
};

const assertStays = ({ stand }: Setup, body: Body) => {
  assert.ok(stand.bodies().includes(body));
  assert.ok(stand.crash.bodies.includes(body) && stand.game.still.includes(body));
  assert.equal(body.body, true);
};

test('Wreck_StrongHit_CarStaysOnRoadWithoutLightsAndDriver', async () => {
  // Arrange
  const { stand, bodies: [body] } = await standWithCars(1);
  body.damage = 17.5;

  // Act
  stand.run(FRAME);
  const speed = [body.vx, body.vy];
  stand.run(1);

  // Assert
  assert.ok(!stand.bodies().includes(body));
  assert.ok(stand.crash.bodies.includes(body) && stand.game.still.includes(body));
  assert.deepEqual([body.lit, body.grip, body.body], [0, 1, true]);
  assert.deepEqual([body.vx, body.vy], speed);
});

test('Wreck_WeakerHit_CarKeepsChasing', async () => {
  // Arrange
  const setup = await standWithCars(1);
  const [body] = setup.bodies;
  body.damage = 17;

  // Act
  setup.stand.run(0.5);

  // Assert
  assertStays(setup, body);
});

for (const [level, delay] of [[1, 6.2], [5, 3]])
  test(`Wreck_With${level}Stars_NextCarComesAfter${delay}Seconds`, async () => {
    // Arrange
    const { stand, bodies } = await standWithCars(1, { level });
    stand.state.level = level;
    bodies[0].damage = 30;
    stand.run(FRAME);

    // Act
    const time = stand.runUntil(() => stand.bodies().length > 0, 12);

    // Assert
    assert.ok(time > delay - 0.1 && time < delay + 1.5, `${time}`);
  });

test('Removed_CrashForgotCar_ChaseForgetsItToo', async () => {
  // Arrange
  const { stand, bodies: [body], wreck } = await standWithCars(1);
  stand.crash.bodies.splice(stand.crash.bodies.indexOf(body), 1);
  stand.game.still.splice(stand.game.still.indexOf(body), 1);
  body.body = false;

  // Act
  stand.run(FRAME);

  // Assert
  assert.ok(!stand.bodies().includes(body));
  assert.deepEqual(stand.crash.bodies, [wreck]);
});

for (const [name, y, { visible = true, onScreen = false }, state, stays] of [
  ['VeryFar', 285, {}, {}, false],
  ['FarButInRange', 260, {}, {}, true],
  ['VeryFarEvenOnScreen', 285, { onScreen: true }, {}, false],
  ['FarAndNotSeenForLong', 190, { visible: false }, { unseen: 4.5 }, false],
  ['MiddleAndNotSeenForLong', 160, { visible: false }, { unseen: 4.5 }, true],
  ['FarAndNotSeenForLongButOnScreen', 190, { visible: false, onScreen: true }, { unseen: 4.5 }, true],
  ['VeryFarNotSeenForLongAndOnScreen', 230, { visible: false, onScreen: true }, { unseen: 4.5 }, false],
  ['NoStarsBehindCorner', 75, {}, { level: 0 }, false],
  ['NoStarsButClose', 60, {}, { level: 0 }, true],
  ['NoStarsButOnScreen', 75, { onScreen: true }, { level: 0 }, true],
] as [string, number, { visible?: boolean; onScreen?: boolean }, object, boolean][])
  test(`Farewell_${name}_Car${stays ? 'Stays' : 'IsRemovedWithoutTraces'}`, async () => {
    // Arrange
    let watched = false;
    const setup = await standWithCars(1, { roads: LONG_STREET, visible: () => visible, onScreen: () => watched });
    const { stand, bodies: [body] } = setup;
    watched = onScreen;
    put(body, 2, y);
    Object.assign(stand.state, state);

    // Act
    stand.run(FRAME);

    // Assert
    if (stays) assertStays(setup, body);
    else assertGone(setup, body);
  });

test('Dismiss_SeveralCars_RemovesAllAndNothingElse', async () => {
  // Arrange
  const setup = await standWithCars(3);
  const { stand, bodies, wreck, parked } = setup;

  // Act
  stand.chase.dismiss();

  // Assert
  assert.equal(stand.chase.active, false);
  assert.deepEqual([stand.crash.bodies, stand.game.still], [[wreck], [parked]]);
  assert.ok(bodies.every((body) => body.body === false));
});

test('Dismiss_CarNoLongerAmongParked_KeepsOthersParked', async () => {
  // Arrange
  const { stand, bodies: [body], parked } = await standWithCars(1);
  stand.game.still.splice(stand.game.still.indexOf(body), 1);

  // Act
  stand.chase.dismiss();

  // Assert
  assert.deepEqual(stand.game.still, [parked]);
});

test('Dismiss_ThenStillWanted_CarsComeAgainAfterPause', async () => {
  // Arrange
  const { stand } = await standWithCars(1);
  stand.chase.dismiss();

  // Act
  const time = stand.runUntil(() => stand.chase.active, 5);

  // Assert
  assert.ok(time > 1.4 && time < 2.5, `${time}`);
});

test('Hold_CarsMoving_StandWhilePausedAndContinueWithSameSpeed', async () => {
  // Arrange
  const { stand, bodies } = await standWithCars(2);
  bodies.forEach((body, i: number) => Object.assign(body, { w: 0.2 + i }));
  const before = bodies.map(({ vx, vy, w }) => ({ vx, vy, w }));

  // Act
  for (let i = 0; i < 5; i++) stand.chase.hold();
  const paused = bodies.map(({ vx, vy, w }) => [vx, vy, w]);
  stand.chase.step(1e-9);

  // Assert
  assert.deepEqual(paused, [[0, 0, 0], [0, 0, 0]]);
  bodies.forEach((body, i: number) => {
    for (const name of ['vx', 'vy', 'w'] as const) assert.ok(Math.abs(body[name] - before[i][name]) < 1e-6, `${name}: ${body[name]} вместо ${before[i][name]}`);
  });
});

test('Hold_SecondPause_RemembersNewSpeed', async () => {
  // Arrange
  const { stand, bodies: [body] } = await standWithCars(1);
  stand.chase.hold();
  stand.run(1);
  const speed = stand.speed(body);

  // Act
  stand.chase.hold();
  stand.chase.step(1e-9);

  // Assert
  assert.ok(speed > 1);
  assert.ok(Math.abs(stand.speed(body) - speed) < 1e-6);
});

test('Hold_NoCars_DoesNothing', async () => {
  // Arrange
  const stand = await createChaseStand();

  // Act
  stand.chase.hold();

  // Assert
  assert.equal(stand.chase.active, false);
});

test('Look_PlayerVisible_ReportsWhereHeIs', async () => {
  // Arrange
  const { stand } = await standWithCars(1);
  stand.player.g = 3;
  stand.state.unseen = 3;
  stand.spots.length = 0;

  // Act
  stand.run(0.4);

  // Assert
  assert.ok(stand.spots.length > 0);
  assert.deepEqual(stand.spots[0], { x: 0, y: 10, height: 3 });
});

test('Look_FromCar_LooksFromRoofUpToHundredTenMeters', async () => {
  // Arrange
  const { stand } = await standWithCars(1, { ground: () => 2 });
  stand.looks.length = 0;

  // Act
  stand.run(0.9);

  // Assert
  assert.ok(stand.looks.length >= 2 && stand.looks.length <= 4, `${stand.looks.length}`);
  assert.ok(stand.looks.every(({ height, reach }) => Math.abs(height - 3.75) < 1e-9 && reach === 110));
});

for (const [name, place, change, noticed] of [
  ['HiddenFar', [2, -40], {}, false],
  ['HiddenButVeryClose', [2, 0], {}, true],
  ['VeryCloseInSubway', [2, 0], { mode: 'sub' }, false],
] as [string, [number, number], object, boolean][])
  test(`Look_Player${name}_${noticed ? 'IsNoticed' : 'IsNotNoticed'}`, async () => {
    // Arrange
    const { stand, bodies: [body] } = await standWithCars(1, { visible: () => false });
    put(body, ...place);
    Object.assign(stand.game, change);
    stand.spots.length = 0;

    // Act
    stand.run(0.4);

    // Assert
    assert.equal(stand.spots.length > 0, noticed);
  });

test('Look_NoStars_NobodyLooks', async () => {
  // Arrange
  const { stand, bodies: [body] } = await standWithCars(1);
  put(body, 2, 0);
  stand.state.level = 0;
  stand.spots.length = 0;

  // Act
  stand.run(0.4);

  // Assert
  assert.equal(stand.spots.length, 0);
});

test('Siren_SeveralCars_SoundsFromNearest', async () => {
  // Arrange
  const { stand, bodies: [far, near] } = await standWithCars(2, { roads: LONG_STREET });
  put(far, 2, 110);
  put(near, 2, -40);
  stand.sirens.length = 0;

  // Act
  stand.run(0.13);

  // Assert
  assert.equal(stand.sirens.length, 1);
  assert.ok(Math.abs(stand.sirens[0].distance - 68) < 1, `${stand.sirens[0].distance}`);
});

for (const [name, place, yaw, side] of [
  ['OnRight', [40, 10], 0, 0.8],
  ['OnLeft', [-40, 10], 0, -0.8],
  ['BehindWhenPlayerTurned', [-40, 10], Math.PI / 2, 0],
  ['OnLeftWhenPlayerTurned', [0, 50], Math.PI / 2, -0.8],
] as [string, [number, number], number, number][])
  test(`Siren_Car${name}_IsHeardFromThatSide`, async () => {
    // Arrange
    const { stand, bodies: [body] } = await standWithCars(1, { roads: [road([[-300, 10], [-100, 10], [0, 10], [100, 10], [300, 10]]), road([[0, 10], [0, 300]])] });
    put(body, ...place);
    Object.assign(stand.car, { a: yaw });
    stand.player.yaw = yaw;
    stand.sirens.length = 0;

    // Act
    stand.run(0.13);

    // Assert
    assert.ok(Math.abs(stand.sirens[0].side - side) < 0.06, `${stand.sirens[0].side}`);
  });

test('Siren_WhileChasing_IsUpdatedEightTimesPerSecond', async () => {
  // Arrange
  const { stand } = await standWithCars(1);
  stand.sirens.length = 0;

  // Act
  stand.run(2);

  // Assert
  assert.ok(stand.sirens.length >= 14 && stand.sirens.length <= 17, `${stand.sirens.length}`);
});

test('Siren_NoStars_IsSilent', async () => {
  // Arrange
  const { stand, bodies: [body] } = await standWithCars(1);
  put(body, 2, -20);
  stand.state.level = 0;
  stand.sirens.length = 0;

  // Act
  stand.run(1);

  // Assert
  assert.ok(stand.chase.active);
  assert.equal(stand.sirens.length, 0);
});

const readLights = (stand: Setup['stand']) => {
  const calls: number[][] = [];
  stand.chase.lights({ set: (...values: number[]) => calls.push(values) });
  return calls;
};

test('Lights_SeveralCars_ShineFromTwoNearest', async () => {
  // Arrange
  const { stand, bodies: [far, near, middle] } = await standWithCars(3);
  put(far, 5, 200);
  put(near, 1, 20);
  put(middle, 2, -50);

  // Act
  const calls = readLights(stand);

  // Assert
  assert.deepEqual(calls, [[1, -20, 2, 50]]);
});

test('Lights_OneCar_ShinesTwiceFromSamePlace', async () => {
  // Arrange
  const { stand, bodies: [body] } = await standWithCars(1);
  put(body, 3, 40);

  // Act
  const calls = readLights(stand);

  // Assert
  assert.deepEqual(calls, [[3, -40, 3, -40]]);
});

test('Lights_NoStars_LeavesLightsToGame', async () => {
  // Arrange
  const { stand } = await standWithCars(1);
  stand.state.level = 0;

  // Act
  const calls = readLights(stand);

  // Assert
  assert.deepEqual(calls, []);
});

test('Lights_NoCars_LeavesLightsToGame', async () => {
  // Arrange
  const stand = await createChaseStand();

  // Act
  const calls = readLights(stand);

  // Assert
  assert.deepEqual(calls, []);
});

for (const [name, onScreen, stays] of [['OutOfSight', false, false], ['OnScreen', true, true]] as [string, boolean, boolean][])
  test(`Idle_CarStandsLong${name}_${stays ? 'Stays' : 'IsRemoved'}`, async () => {
    // Arrange
    let watched = false;
    const setup = await standWithCars(1, { roads: LONG_STREET, onScreen: () => watched });
    const { stand, bodies: [body] } = setup;
    watched = onScreen;
    put(body, 2, -50);

    // Act
    stand.run(6, () => put(body, 2, -50));

    // Assert
    if (stays) assertStays(setup, body);
    else assertGone(setup, body);
  });

test('Idle_CarStandsLongNearPlayer_Stays', async () => {
  // Arrange
  const setup = await standWithCars(1, { roads: LONG_STREET });
  const { stand, bodies: [body] } = setup;
  put(body, 2, -20);

  // Act
  stand.run(6, () => put(body, 2, -20));

  // Assert
  assertStays(setup, body);
});

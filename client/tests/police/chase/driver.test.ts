import assert from 'node:assert/strict';
import { test } from 'node:test';

import { loadPoliceDriver } from '../../support/subjects/police-driver.ts';
import { createWorld } from '../../support/world.ts';
import type { Order } from '../../../src/police/chase/driver.ts';

type Driver = typeof import('../../../src/police/chase/driver.ts');

type Body = Parameters<Driver['drive']>[0];

const DT = 1 / 60;
const NORTH = 0;
const EAST = Math.PI / 2;

const loadDriver = () => {
  createWorld();
  return loadPoliceDriver();
};

const path = (...places: number[][]) => places.map((place) => ({ place }));
const car = (extra = {}) => ({ x: 0, y: 0, yaw: NORTH, vx: 0, vy: 0, w: 0, ...extra });
const close = (actual: number, expected: number, gap = 1e-9) => assert.ok(Math.abs(actual - expected) <= gap, `${actual} вместо ${expected}`);

/** Едет к цели заданное время и возвращает машину. */
const ride = ({ drive }: Pick<Driver, 'drive'>, body: Body, order: Order, seconds: number, each: (body: Body) => unknown = () => {}) => {
  for (let i = 0; i < Math.round(seconds / DT); i++) {
    const { vx, vy, w } = drive(body, order, DT);
    Object.assign(body, { vx, vy, w, x: body.x + vx * DT, y: body.y + vy * DT, yaw: body.yaw + w * DT });
    each(body);
  }
  return body;
};

test('Speeds_CarFacingEast_SplitsForwardAndSideways', async () => {
  // Arrange
  const { speeds } = await loadDriver();

  // Act
  const { along, across } = speeds(car({ yaw: EAST, vx: 10, vy: 3 }));

  // Assert
  close(along, 10);
  close(across, -3);
});

test('WalkPath_WithinFirstPart_StopsThere', async () => {
  // Arrange
  const { walkPath } = await loadDriver();

  // Act
  const { place, way } = walkPath(path([0, 0], [0, 10], [10, 10]), 4);

  // Assert
  assert.deepEqual([place, way], [[0, 4], [0, 1]]);
});

test('WalkPath_AroundCorner_ContinuesOnNextPart', async () => {
  // Arrange
  const { walkPath } = await loadDriver();

  // Act
  const { place, way } = walkPath(path([0, 0], [0, 10], [10, 10]), 13);

  // Assert
  assert.deepEqual([place, way], [[3, 10], [1, 0]]);
});

test('WalkPath_LongerThanPath_StopsAtEnd', async () => {
  // Arrange
  const { walkPath } = await loadDriver();

  // Act
  const { place } = walkPath(path([0, 0], [0, 10], [10, 10]), 50);

  // Assert
  assert.deepEqual(place, [10, 10]);
});

test('WalkPath_RepeatedPoint_SkipsIt', async () => {
  // Arrange
  const { walkPath } = await loadDriver();

  // Act
  const { place } = walkPath(path([0, 0], [0, 0], [0, 10]), 4);

  // Assert
  assert.deepEqual(place, [0, 4]);
});

test('WalkPath_OnlyOnePlace_StaysThere', async () => {
  // Arrange
  const { walkPath } = await loadDriver();

  // Act
  const { place } = walkPath(path([3, 4]), 5);

  // Assert
  assert.deepEqual(place, [3, 4]);
});

test('CornerSpeed_StraightRoad_IsNotLimited', async () => {
  // Arrange
  const { cornerSpeed } = await loadDriver();

  // Act
  const speed = cornerSpeed(path([0, 0], [0, 50], [5, 100]));

  // Assert
  assert.equal(speed, Infinity);
});

test('CornerSpeed_SharpCornerNear_IsSlowest', async () => {
  // Arrange
  const { cornerSpeed } = await loadDriver();

  // Act
  const speed = cornerSpeed(path([0, 0], [0, 4], [50, 4]));

  // Assert
  close(speed, 7.5);
});

test('CornerSpeed_SameCornerFarther_AllowsFaster', async () => {
  // Arrange
  const { cornerSpeed } = await loadDriver();

  // Act
  const speed = cornerSpeed(path([0, 0], [0, 45], [50, 45]));

  // Assert
  close(speed, Math.sqrt(7.5 ** 2 + 2 * 6 * 40));
});

test('CornerSpeed_GentleCorner_IsFasterThanSharp', async () => {
  // Arrange
  const { cornerSpeed } = await loadDriver();
  const bend = (turn: number) => path([0, 0], [0, 4], [50 * Math.sin(turn), 4 + 50 * Math.cos(turn)]);

  // Act
  const [gentle, middle, sharp] = [0.35, 0.8, 1.5].map((turn) => cornerSpeed(bend(turn)));

  // Assert
  assert.ok(gentle > middle && middle > sharp, `${[gentle, middle, sharp]}`);
  assert.ok(gentle < 21 && gentle > 16);
});

test('CornerSpeed_HalfSharpCorner_IsCloserToSlowSpeed', async () => {
  // Arrange
  const { cornerSpeed } = await loadDriver();

  // Act
  const speed = cornerSpeed(path([0, 0], [0, 4], [50 * Math.sin(0.9), 4 + 50 * Math.cos(0.9)]));

  // Assert
  close(speed, 21 - 13.5 * Math.SQRT1_2);
});

test('CornerSpeed_SlowCornerBehindFastOne_TakesLowestLimit', async () => {
  // Arrange
  const { cornerSpeed } = await loadDriver();

  // Act
  const [gentle, both] = [cornerSpeed(path([0, 0], [0, 5], [3, 10])), cornerSpeed(path([0, 0], [0, 5], [3, 10], [20, -5]))];

  // Assert
  assert.ok(both < gentle - 3, `${[gentle, both]}`);
});

const AHEAD = path([0, 0], [0, 60]);

test('Dodge_FreeRoad_KeepsWishedLane', async () => {
  // Arrange
  const { dodge } = await loadDriver();

  // Act
  const offset = dodge(AHEAD, [], 30, 3, 2.4, 2.4);

  // Assert
  close(offset, 2.4, 0.3);
});

test('Dodge_WishOutsideRoom_StaysInRoom', async () => {
  // Arrange
  const { dodge } = await loadDriver();

  // Act
  const offset = dodge(AHEAD, [], 30, 2, 9, 9);

  // Assert
  assert.ok(offset > 1 && offset <= 2.01, `${offset}`);
});

test('Dodge_CarInLane_PassesOnOtherSide', async () => {
  // Arrange
  const { dodge } = await loadDriver();

  // Act
  const offset = dodge(AHEAD, [{ x: 2, y: 20, size: 1 }], 30, 3, 2, 2);

  // Assert
  assert.ok(2 - offset >= 1.9, `${offset}`);
});

test('Dodge_BiggerObstacle_PassesFarther', async () => {
  // Arrange
  const { dodge } = await loadDriver();
  const pass = (size: number) => dodge(AHEAD, [{ x: 2, y: 5, size }], 30, 5, 2, 2);

  // Act
  const [car, bus] = [pass(1), pass(2.4)];

  // Assert
  assert.ok(Math.abs(bus - 2) > Math.abs(car - 2), `${[car, bus]}`);
});

for (const [name, obstacle] of [
  ['Behind', { x: 2, y: -10, size: 1 }],
  ['BeyondReach', { x: 2, y: 45, size: 1 }],
  ['FarAside', { x: 14, y: 20, size: 1 }],
])
  test(`Dodge_Obstacle${name}_IsIgnored`, async () => {
    // Arrange
    const { dodge } = await loadDriver();

    // Act
    const [withIt, without] = [dodge(AHEAD, [obstacle], 30, 3, 2, 2), dodge(AHEAD, [], 30, 3, 2, 2)];

    // Assert
    assert.equal(withIt, without);
  });

test('Dodge_ObstacleAroundCorner_IsMeasuredAlongPath', async () => {
  // Arrange
  const { dodge } = await loadDriver();
  const points = path([0, 0], [0, 20], [40, 20]);

  // Act
  const [seen, free] = [dodge(points, [{ x: 20, y: 18, size: 1 }], 60, 3, 2, 2), dodge(points, [], 60, 3, 2, 2)];

  // Assert
  assert.ok(free - seen > 1.5, `${[free, seen]}`);
});

test('Dodge_BothSidesEqual_StaysOnCurrentSide', async () => {
  // Arrange
  const { dodge } = await loadDriver();
  const middle = [{ x: 0, y: 15, size: 1 }];

  // Act
  const [right, left] = [dodge(AHEAD, middle, 30, 4, 0, 3), dodge(AHEAD, middle, 30, 4, 0, -3)];

  // Assert
  assert.ok(right > 1.5 && left < -1.5, `${[right, left]}`);
});

test('Follow_StandingCarWithOffset_AimsToRightOfPath', async () => {
  // Arrange
  const { follow } = await loadDriver();

  // Act
  const { aim, speed } = follow(car(), AHEAD, 2, 20);

  // Assert
  assert.deepEqual(aim, [2, 6]);
  assert.equal(speed, 20);
});

test('Follow_FasterCar_LooksFartherUpToLimit', async () => {
  // Arrange
  const { follow } = await loadDriver();
  const aimAt = (vy: number) => follow(car({ vy }), AHEAD, 0, 20).aim[1];

  // Act
  const [middle, fast] = [aimAt(20), aimAt(60)];

  // Assert
  close(middle, 13.5);
  close(fast, 22);
});

test('Follow_CornerAhead_LowersSpeed', async () => {
  // Arrange
  const { follow } = await loadDriver();

  // Act
  const { speed } = follow(car(), path([0, 0], [0, 4], [50, 4]), 0, 30);

  // Assert
  close(speed, 7.5);
});

test('Drive_FromStandstill_GainsSpeedSmoothly', async () => {
  // Arrange
  const driver = await loadDriver();

  // Act
  const body = ride(driver, car(), { aim: [0, 1000], speed: 20 }, 1);

  // Assert
  close(body.vy, 7.5, 0.01);
  close(body.vx, 0);
});

test('Drive_LongEnough_HoldsOrderedSpeed', async () => {
  // Arrange
  const driver = await loadDriver();

  // Act
  const body = ride(driver, car(), { aim: [0, 1000], speed: 20 }, 6);

  // Assert
  close(body.vy, 20, 1e-6);
});

test('Drive_AtHighSpeed_GainsLess', async () => {
  // Arrange
  const { drive } = await loadDriver();

  // Act
  const { vy } = drive(car({ vy: 45 }), { aim: [0, 1000], speed: 60 }, 0.1);

  // Assert
  close(vy, 45 + 7.5 * 0.5 * 0.1);
});

test('Drive_TooFast_BrakesHarderThanAccelerates', async () => {
  // Arrange
  const { drive } = await loadDriver();

  // Act
  const { vy, push } = drive(car({ vy: 20 }), { aim: [0, 1000], speed: 5 }, 0.1);

  // Assert
  close(vy, 18.9);
  close(push, -11);
});

test('Drive_AimToRight_TurnsRightAndArrives', async () => {
  // Arrange
  const driver = await loadDriver();
  let nearest = Infinity;

  // Act
  const body = ride(driver, car(), { aim: [25, 25], speed: 10 }, 5, ({ x, y }) => (nearest = Math.min(nearest, Math.hypot(x - 25, y - 25))));

  // Assert
  assert.ok(nearest < 1.5, `${nearest}`);
  assert.ok(body.yaw > 0.5);
});

test('Drive_AimToLeft_MirrorsRightTurn', async () => {
  // Arrange
  const driver = await loadDriver();

  // Act
  const [right, left] = [ride(driver, car(), { aim: [25, 25], speed: 10 }, 2), ride(driver, car(), { aim: [-25, 25], speed: 10 }, 2)];

  // Assert
  close(left.x, -right.x);
  close(left.y, right.y);
  close(left.yaw, -right.yaw);
});

test('Drive_SharpTurnAtSpeed_SlowsDownFirst', async () => {
  // Arrange
  const { drive } = await loadDriver();

  // Act
  const [sharp, gentle] = [drive(car({ vy: 12 }), { aim: [50, 0], speed: 20 }, 0.1), drive(car({ vy: 12 }), { aim: [50, 50], speed: 20 }, 0.1)];

  // Assert
  assert.ok(sharp.push < 0);
  assert.ok(gentle.push > 0);
});

test('Drive_StandingStill_DoesNotSpinInPlace', async () => {
  // Arrange
  const { drive } = await loadDriver();

  // Act
  const { w } = drive(car(), { aim: [50, 0], speed: 0 }, DT);

  // Assert
  close(w, 0);
});

test('Drive_FullLock_TurnRadiusIsNotTighterThanCarAllows', async () => {
  // Arrange
  const driver = await loadDriver();
  const tightest = { radius: Infinity };

  // Act
  ride(driver, car({ vy: 5 }), { aim: [0, -1000], speed: 5 }, 2, ({ vx, vy, w }) => (tightest.radius = Math.min(tightest.radius, Math.hypot(vx, vy) / Math.abs(w || 1e-9))));

  // Assert
  assert.ok(tightest.radius > 4.3 && tightest.radius < 4.8, `${tightest.radius}`);
});

test('Drive_FastTurn_IsLimitedByGrip', async () => {
  // Arrange
  const { drive } = await loadDriver();

  // Act
  const { lean } = drive(car({ vy: 30 }), { aim: [30, 30], speed: 30 }, DT);

  // Assert
  assert.ok(lean > 10 && lean <= 11.001, `${lean}`);
});

test('Drive_SidewaysSlide_FadesOut', async () => {
  // Arrange
  const driver = await loadDriver();

  // Act
  const body = ride(driver, car({ vx: 8, vy: 10 }), { aim: [0, 1000], speed: 10 }, 1);

  // Assert
  assert.ok(Math.abs(driver.speeds(body).across) < 0.2, `${driver.speeds(body).across}`);
});

test('Drive_Back_ReversesUpToLowSpeed', async () => {
  // Arrange
  const driver = await loadDriver();

  // Act
  const body = ride(driver, car(), { aim: [0, 100], speed: 20, back: true }, 2);

  // Assert
  close(driver.speeds(body).along, -4.5, 1e-6);
  assert.ok(body.y < -4);
});

test('Drive_BackWithAimToRight_TurnsNoseToAim', async () => {
  // Arrange
  const driver = await loadDriver();

  // Act
  const body = ride(driver, car(), { aim: [100, 20], speed: 20, back: true }, 1.5);

  // Assert
  assert.ok(body.yaw > 0.5, `${body.yaw}`);
});

test('Drive_BackWhileMovingForward_BrakesFirst', async () => {
  // Arrange
  const { drive } = await loadDriver();

  // Act
  const { vy } = drive(car({ vy: 10 }), { aim: [0, 100], speed: 20, back: true }, 0.1);

  // Assert
  close(vy, 8.9);
});

test('Drive_BackWhileMovingSlowlyForward_StillBrakesHard', async () => {
  // Arrange
  const { drive } = await loadDriver();

  // Act
  const { vy } = drive(car({ vy: 3 }), { aim: [0, 100], speed: 20, back: true }, 0.1);

  // Assert
  close(vy, 1.9);
});

test('Drive_WithOrderedYaw_TurnsToItInsteadOfAim', async () => {
  // Arrange
  const driver = await loadDriver();

  // Act
  const body = ride(driver, car({ vy: 5 }), { aim: [-100, 0], speed: 5, yaw: EAST }, 3);

  // Assert
  close(body.yaw, EAST, 0.15);
});

/** Дорога вдоль оси y: машине доступно 4 м в каждую сторону. */
const street = (x: number, y: number) => ({ place: [0, y], away: Math.abs(x), outside: Math.abs(x) - 4 });

test('KeepOnRoad_CarOnRoad_ChangesNothing', async () => {
  // Arrange
  const { keepOnRoad } = await loadDriver();

  // Act
  const change = keepOnRoad(car({ x: 3, vy: 10 }), street, DT);

  // Assert
  assert.equal(change, null);
});

test('KeepOnRoad_NoRoadAround_ChangesNothing', async () => {
  // Arrange
  const { keepOnRoad } = await loadDriver();

  // Act
  const change = keepOnRoad(car({ x: 300 }), () => null, DT);

  // Assert
  assert.equal(change, null);
});

test('KeepOnRoad_CarSlidesOut_IsPulledBackKeepingForwardSpeed', async () => {
  // Arrange
  const { keepOnRoad } = await loadDriver();

  // Act
  const { vx, vy } = keepOnRoad(car({ x: 4.2, vx: 3, vy: 10 }), street, DT);

  // Assert
  close(vx, -(4.2 + 3 * DT - 4) * 6, 1e-9);
  close(vy, 10);
});

test('KeepOnRoad_FarOutside_PullSpeedIsLimited', async () => {
  // Arrange
  const { keepOnRoad } = await loadDriver();

  // Act
  const { vx } = keepOnRoad(car({ x: 12 }), street, DT);

  // Assert
  close(vx, -5);
});

test('KeepOnRoad_AlreadyReturningFast_IsNotPushedMore', async () => {
  // Arrange
  const { keepOnRoad } = await loadDriver();

  // Act
  const { vx } = keepOnRoad(car({ x: 5, vx: -8 }), street, DT);

  // Assert
  close(vx, -8);
});

test('KeepOnRoad_NoseOutside_TurnsNoseBack', async () => {
  // Arrange
  const { keepOnRoad } = await loadDriver();

  // Act
  const { w } = keepOnRoad(car({ x: 3.5, yaw: 0.6, vx: 2, vy: 3 }), street, DT);

  // Assert
  assert.ok(w < 0, `${w}`);
});

test('KeepOnRoad_TailOutside_TurnsOtherWay', async () => {
  // Arrange
  const { keepOnRoad } = await loadDriver();

  // Act
  const { w } = keepOnRoad(car({ x: 3.5, yaw: -0.6 }), street, DT);

  // Assert
  assert.ok(w > 0, `${w}`);
});

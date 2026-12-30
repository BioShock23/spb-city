import assert from 'node:assert/strict';
import { test } from 'node:test';

import { matchesGolden } from '../support/golden.ts';
import { createMan, createStreet } from '../support/life-street.ts';
import type { Walker } from '../../src/engine/page/people/walkers/kit.ts';

const createCar = (props = {}) => ({ x: 0, y: 0, a: 0, speed: 10, sideSpeed: 0, ...props });
const onRoad = (men: Walker[], car = createCar(), overrides = {}) => createStreet({ people: men, car, mode: 'car', ...overrides });
const reach = (pace: number) => 3.45 + pace * 1.7;

test('Drive_AtMan_HeLeavesCarPath', async () => {
  // Arrange
  const man = createMan({ x: 0.3, y: 25 });
  const street = await onRoad([man]);
  let closest = Infinity;

  // Act
  street.drive(4, () => {
    if (Math.abs(man.y - street.car!.y) < 2.45) closest = Math.min(closest, Math.abs(man.x - street.car!.x));
  });

  // Assert
  assert.ok(closest > 1.2 && closest < 4, `прошла в ${closest} м`);
});

for (const [name, x] of [['Right', 0.3], ['Left', -0.3]] as const)
  test(`Drive_ManSlightly${name}OfCourse_Runs${name}`, async () => {
    // Arrange
    const man = createMan({ x, y: 15 });
    const street = await onRoad([man]);

    // Act
    street.drive(2);

    // Assert
    assert.equal(Math.sign(man.x), Math.sign(x));
    assert.ok(Math.abs(man.x) > 1.2);
  });

test('Drive_NearestSideBlocked_ManRunsOther', async () => {
  // Arrange
  const man = createMan({ x: 0.3, y: 15 });
  const street = await onRoad([man], createCar(), { isInsideBuilding: (x: number) => x > 1 });

  // Act
  street.drive(2);

  // Assert
  assert.ok(man.x < -1.2);
});

test('Drive_NearestSideIsWater_ManRunsOther', async () => {
  // Arrange
  const man = createMan({ x: 0.3, y: 15 });
  const street = await onRoad([man], createCar(), { ground: (x: number) => (x > 1 ? null : 0) });

  // Act
  street.drive(2);

  // Assert
  assert.ok(man.x < -1.2);
});

test('Drive_BothSidesBlocked_ManDoesNotEnterWalls', async () => {
  // Arrange
  const man = createMan({ x: 0.3, y: 15 });
  const street = await onRoad([man], createCar(), { isInsideBuilding: (x: number) => Math.abs(x) > 0.5 });

  // Act
  street.drive(2);

  // Assert
  assert.ok(Math.abs(man.x) <= 0.5);
});

test('Drive_AtMan_MovesHimAsBefore', async () => {
  // Arrange
  const men = [createMan({ x: 0.3, y: 25 }), createMan({ x: -1, y: 32, yaw: 2 }), createMan({ x: 1.2, y: 40, yaw: -1 })];
  const street = await onRoad(men, createCar({ a: 0.02 }));
  const path: unknown[] = [];

  // Act
  street.drive(5, () => path.push(men.map(({ x, y, yaw, appearance: pk }) => [x, y, yaw, pk!.walkClip])));

  // Assert
  matchesGolden('people/dodging', path.filter((_, i) => i % 5 === 0));
});

test('Drive_Diagonally_ManRunsAcrossCourse', async () => {
  // Arrange
  const man = createMan({ x: 10.3, y: 9.7 });
  const street = await onRoad([man], createCar({ a: Math.PI / 4 }));

  // Act
  street.drive(2);

  // Assert
  assert.ok(man.x > 11.2 && man.y < 8.8, `${man.x} ${man.y}`);
});

for (const [name, distance, notices] of [['Inside', -0.6, true], ['Outside', 0.1, false]] as const)
  test(`Drive_Man${name}NoticeDistance_${notices ? 'Reacts' : 'KeepsWalking'}`, async () => {
    // Arrange
    const man = createMan({ x: 0.3, y: reach(10) + distance, kid: true });
    const street = await onRoad([man]);

    // Act
    street.advance(1 / 30);

    // Assert
    assert.equal(man.act?.clip, notices ? 'fear' : undefined);
  });

for (const [x, reacts] of [[1.5, true], [1.7, false]] as const)
  test(`Drive_ManAside${x}Metres_${reacts ? 'Reacts' : 'KeepsWalking'}`, async () => {
    // Arrange
    const child = createMan({ x, y: 10, kid: true });
    const street = await onRoad([child]);

    // Act
    street.advance(1 / 30);

    // Assert
    assert.equal(Boolean(child.act), reacts);
  });

test('Drive_LeaderOfGroupAside_ReactsEarlier', async () => {
  // Arrange
  const leader = createMan({ x: 2.2, y: 10, kid: true });
  const companion = createMan({ x: 0, y: 10, kid: true, leader });
  const street = await onRoad([leader, companion]);

  // Act
  street.advance(1 / 30);

  // Assert
  assert.equal(leader.act?.clip, 'fear');
  assert.equal(companion.act, undefined);
});

for (const [y, notices] of [[59, true], [61, false]] as const)
  test(`Drive_VeryFastAtManAt${y}Metres_${notices ? 'Reacts' : 'KeepsWalking'}`, async () => {
    // Arrange
    const child = createMan({ y, kid: true });
    const street = await onRoad([child], createCar({ speed: 50 }));

    // Act
    street.advance(1 / 30);

    // Assert
    assert.equal(Boolean(child.act), notices);
  });

test('Drive_Adult_ReactsWithDelay', async () => {
  // Arrange
  const man = createMan({ x: 0.3, y: 10 });
  const street = await onRoad([man]);

  // Act
  street.advance(0.06, 0.02);
  const early = man.act;
  street.advance(0.46, 0.02);

  // Assert
  assert.equal(early, undefined);
  assert.equal(man.act!.clip, 'fear');
});

for (const [name, car, y] of [['Reversing', { speed: -10 }, -10], ['SlidingSideways', { a: -Math.PI / 2, speed: 0, sideSpeed: 10 }, 10]] as const)
  test(`Drive_${name}CarAtMan_Reacts`, async () => {
    // Arrange
    const child = createMan({ y, kid: true });
    const street = await onRoad([child], createCar(car));

    // Act
    street.advance(1 / 30);

    // Assert
    assert.equal(child.act?.clip, 'fear');
  });

test('Drive_AwayFromMan_HeKeepsWalking', async () => {
  // Arrange
  const child = createMan({ y: -10, kid: true });
  const street = await onRoad([child]);

  // Act
  street.advance(1 / 30);

  // Assert
  assert.equal(child.act, undefined);
});

for (const [name, props] of [['Sitting', { sit: true }], ['Hidden', { isHidden: true }]] as const)
  test(`Drive_At${name}Man_LeavesHimInPlace`, async () => {
    // Arrange
    const man = createMan({ x: 0.3, y: 10, ...props });
    const street = await onRoad([man]);

    // Act
    street.drive(2);

    // Assert
    assert.deepEqual([man.x, man.y], [0.3, 10]);
  });

test('Drive_AtLyingMan_LeavesHimInPlace', async () => {
  // Arrange
  const man = createMan({ x: 0.3, y: 10 });
  const street = await onRoad([man]);
  street.shootDown(man);

  // Act
  street.drive(2);

  // Assert
  assert.deepEqual([man.x, man.y], [0.3, 10]);
});

test('Drive_CarPassed_ManReturnsToOwnGait', async () => {
  // Arrange
  const man = createMan({ x: 0.3, y: 20 });
  const street = await onRoad([man]);
  const gaits = new Set();

  // Act
  street.drive(5, () => gaits.add(man.appearance!.walkClip));

  // Assert
  assert.ok(gaits.has('run'));
  assert.equal(man.appearance!.walkClip, 'walk');
});

test('Drive_ManDodgedAside_StandsScaredWhileCarPasses', async () => {
  // Arrange
  const man = createMan({ x: 1.5, y: 25, kid: true });
  const street = await onRoad([man]);

  // Act
  street.drive(1.9);
  const { x } = man;
  street.advance(1 / 30);

  // Assert
  assert.ok(Math.abs(man.x - x) < 0.01);
  assert.ok(man.act!.endsAt > street.game.sharedUniforms.uTime.value);
});

test('Mode_PlayerLeavesCar_ManStopsDodging', async () => {
  // Arrange
  const man = createMan({ x: 0.3, y: 20, kid: true });
  const street = await onRoad([man]);
  street.drive(0.7);
  const during = man.appearance!.walkClip;

  // Act
  street.game.mode = 'walk';
  street.advance(0.1);
  const { x } = man;
  street.advance(1);

  // Assert
  assert.deepEqual([during, man.appearance!.walkClip], ['run', 'walk']);
  assert.equal(man.x, x);
});

test('Panic_DuringDodge_RestoresOriginalGaitLater', async () => {
  // Arrange
  const man = createMan({ x: 0.3, y: 20, kid: true });
  const street = await onRoad([man]);
  street.drive(0.7);

  // Act
  street.people.panic([0, 0, -10]);
  street.game.mode = 'walk';
  street.advance(1);
  const during = man.appearance!.walkClip;
  street.advance(16);

  // Assert
  assert.deepEqual([during, man.appearance!.walkClip], ['run', 'walk']);
});

test('Drive_DodgingManLeavesCrowd_GetsOwnGaitBack', async () => {
  // Arrange
  const man = createMan({ x: 0.3, y: 20, kid: true });
  const street = await onRoad([man]);
  street.drive(0.7);

  // Act
  street.crowd = [];
  street.advance(1 / 30);

  // Assert
  assert.equal(man.appearance!.walkClip, 'walk');
});

test('Park_OnMan_PushesHimOutOfCar', async () => {
  // Arrange
  const man = createMan({ x: 0.5, y: 1 });
  const street = await onRoad([man], createCar({ speed: 0 }));

  // Act
  street.advance(3);

  // Assert
  assert.ok(man.x > 1.19 && man.x < 1.3, `${man.x}`);
  assert.ok(man.y > 1);
});

for (const [name, props] of [['Beside', { x: 1.3, y: 0 }], ['InFront', { x: 0, y: 2.5 }]] as const)
  test(`Park_Man${name}_DoesNotMoveHim`, async () => {
    // Arrange
    const man = createMan(props);
    const street = await onRoad([man], createCar({ speed: 0.4 }));

    // Act
    street.advance(1);

    // Assert
    assert.deepEqual([man.x, man.y], [props.x, props.y]);
  });

test('Step_GamePaused_DoesNotMoveMan', async () => {
  // Arrange
  const man = createMan({ x: 0.5, y: 1 });
  const street = await onRoad([man], createCar({ speed: 0 }));
  street.people.step();
  const { x, y } = man;

  // Act
  street.people.step();

  // Assert
  assert.deepEqual([man.x, man.y], [x, y]);
});

test('Step_LongFreeze_MovesManByShortStepOnly', async () => {
  // Arrange
  const man = createMan({ x: 0.5, y: 1 });
  const street = await onRoad([man], createCar({ speed: 0 }));

  // Act
  street.advance(5, 5);

  // Assert
  assert.ok(Math.abs(man.x - 0.63) < 1e-6, `${man.x}`);
});

for (const [name, wall, axis] of [
  ['North', (x: number, y: number) => y < 9.5 || x < 9.5, 'x'],
  ['East', (x: number, y: number) => x > 10.5 || y > 10.5, 'y'],
] as const)
  test(`Drive_WallAcrossEscapeTo${name}_ManSlidesAlongIt`, async () => {
    // Arrange
    const man = createMan({ x: 10.3, y: 9.7 });
    const street = await onRoad([man], createCar({ a: Math.PI / 4 }), { isInsideBuilding: wall });
    const before = man[axis];

    // Act
    street.drive(1.5);

    // Assert
    assert.ok(Math.abs(man[axis] - before) > 1, `${man.x} ${man.y}`);
    assert.equal(wall(man.x, man.y), false);
  });

test('Drive_SlowCarAtMan_HeStepsAsideWithoutRush', async () => {
  // Arrange
  const man = createMan({ x: 0.3, y: 4, kid: true });
  const street = await onRoad([man], createCar({ speed: 1 }));
  let fastest = 0;
  let { x } = man;

  // Act
  street.drive(2, () => {
    fastest = Math.max(fastest, (man.x - x) * 30);
    x = man.x;
  });

  // Assert
  assert.ok(fastest > 1.9 && fastest < 2.2, `${fastest}`);
});

test('Drive_AtManWithBusyHands_KeepsHisGait', async () => {
  // Arrange
  const man = createMan({ x: 0.3, y: 20, kid: true, appearance: { h: 1, walkClip: 'umbrella', busy: true } });
  const street = await onRoad([man]);

  // Act
  street.drive(0.7);

  // Assert
  assert.ok(man.x > 1);
  assert.equal(man.appearance!.walkClip, 'umbrella');
});

test('Drive_AtMan_KeepsHimActiveForEngine', async () => {
  // Arrange
  const man = createMan({ x: 0.3, y: 20, kid: true });
  const street = await onRoad([man]);

  // Act
  street.drive(0.5);

  // Assert
  assert.ok(man.lookAtPlayerUntil! > street.game.sharedUniforms.uTime.value + 1.4);
});

test('Hit_DodgingMan_GetsOwnGaitBack', async () => {
  // Arrange
  const man = createMan({ x: 0.3, y: 20 });
  const street = await onRoad([man]);
  street.drive(1.2);
  const during = man.appearance!.walkClip;

  // Act
  street.shootDown(man);

  // Assert
  assert.deepEqual([during, man.appearance!.walkClip], ['run', 'walk']);
});

import assert from 'node:assert/strict';
import { test } from 'node:test';

import type { FlightControls, FlightStart, FlightState, FlightWorld } from '../../src/engine/page/player/glide/flight.ts';
import type { Surface } from '../../src/engine/page/player/solid-top.ts';
import { createFlight } from '../../src/engine/page/player/glide/flight.ts';
import { bankForLook, sinkFor, trimFor } from '../../src/engine/page/player/glide/steering.ts';

const DT = 1 / 60;
const field: FlightWorld = { surfaceAt: () => ({ height: 0, kind: 'ground' }) };
const river: FlightWorld = { surfaceAt: () => ({ height: -1.5, kind: 'water' }) };
/** квартал от улицы у на север: дом высотой height с y от from до to */
const houseAcross = ({ height, from, to, kind = 'roof' }: { height: number; from: number; to: number; kind?: Surface['kind'] }): FlightWorld => ({
  surfaceAt: (x: number, y: number) => (y > from && y < to ? { height, kind } : { height: 0, kind: 'ground' }),
});
const canyon: FlightWorld = { surfaceAt: (x: number) => (Math.abs(x) > 7 ? { height: 25, kind: 'roof' } : { height: 0, kind: 'ground' }) };

const start = (world: FlightWorld, place: Partial<FlightStart> = {}) => createFlight({ x: 0, y: 0, height: 320, yaw: 0, ...place }, world);

interface PathPoint extends FlightState {
  time: number;
  landed: ReturnType<ReturnType<typeof createFlight>['step']>['landed'];
}

/** летит, пока не сядет или не выйдет время; держит взгляд так же, как режим */
const fly = (flight: ReturnType<typeof createFlight>, { turn = 0, pitch = 0, look = null, seconds = 200 }: { turn?: number; pitch?: number; look?: number | null; seconds?: number } = {}) => {
  const path: PathPoint[] = [];
  let view = flight.state.course;
  for (let time = 0; time < seconds; time += DT) {
    const { turned, landed } = flight.step(DT, { turn, pitch, look: look ?? view });
    view += turned;
    path.push({ ...flight.state, time, landed });
    if (landed) break;
  }
  return path;
};

for (const [name, pitch] of [['HandsOff', 0], ['Diving', 1], ['Braking', -1]] as [string, number][])
  test(`Fly_${name}From320_CrossesHalfKilometreInUnderAMinute`, () => {
    // Act
    const path = fly(start(field), { pitch });

    // Assert
    const { time, y, landed } = path.at(-1)!;
    assert.equal(landed, 'ground');
    assert.ok(time > 28 && time < 64, `время ${time}`);
    assert.ok(y > 480 && y < 750, `дальность ${y}`);
  });

test('Fly_AnyControls_KeepsSpeedAndSinkInLimits', () => {
  for (const controls of [{ pitch: 1 }, { pitch: -1 }, { turn: 1, pitch: 1 }, { turn: -1, pitch: -1 }]) {
    // Act
    const cruise = fly(start(field), controls).filter(({ time, above }) => time > 4 && above > 12);

    // Assert
    for (const { speed, sink } of cruise) assert.ok(speed > 10 && speed <= 24.5 && sink > 3.5 && sink <= 11.2, `${speed} ${sink}`);
  }
});

test('Step_FirstSecond_FallsUntilCanopyOpens', () => {
  // Act
  const path = fly(start(field), { seconds: 1.2 });

  // Assert
  const canopyAt = (time: number) => path.find((point) => point.time >= time)!.canopy;
  assert.equal(canopyAt(0.2), 0);
  assert.equal(canopyAt(1.05), 1);
  assert.ok(320 - path.at(-1)!.height > 3);
});

test('Step_TurnRight_BanksGraduallyAndCarriesView', () => {
  // Arrange
  const flight = start(field);
  fly(flight, { seconds: 2 });
  const { x, course } = flight.state;

  // Act
  const early = fly(flight, { turn: 1, seconds: 0.1 }).at(-1)!.bank;
  const late = fly(flight, { turn: 1, seconds: 1.4 }).at(-1)!.bank;

  // Assert
  assert.ok(early > 0 && early < 0.25);
  assert.ok(late > 0.5 && late <= 0.7);
  assert.ok(flight.state.course > course + 0.5 && flight.state.x > x);
});

test('Fly_OpenedInFallFromRoof_LandsSoftlyEvenFromLowHeight', () => {
  for (const height of [5, 12, 25]) {
    // Act
    const path = fly(start(field, { height, speed: 7, sink: 12, opening: 0.4 }));

    // Assert
    const { landed, sink, time } = path.at(-1)!;
    assert.equal(landed, 'ground');
    assert.ok(sink < 3 && time > 0.8, `${height}: ${sink} ${time}`);
  }
});

/** падает без купола и раскрывает его на высоте openAt */
const dive = (world: FlightWorld, { openAt = -1, height = 320, ...controls }: { openAt?: number; height?: number } & Partial<FlightControls> = {}) => {
  const flight = start(world, { height, isOpen: false, opening: 0.4 });
  const path: PathPoint[] = [];
  while (path.at(-1)?.landed == null && path.length < 6000) {
    if (path.length && flight.state.above <= openAt) flight.open();
    const { landed } = flight.step(DT, { turn: 0, pitch: 0, look: 0, ...controls });
    path.push({ ...flight.state, time: path.length * DT, landed });
  }
  return path;
};

test('Fall_WithoutCanopy_ReachesGroundInTenSecondsAndHitsHard', () => {
  // Act
  const { time, sink, canopy } = dive(field).at(-1)!;

  // Assert
  assert.ok(time < 10 && sink > 40 && canopy === 0, `${time} ${sink}`);
});

test('Fall_CanopyOpenedNearGround_SavesFromThirtyMetresButNotFromTen', () => {
  // Act
  const [inTime, late] = [30, 10].map((openAt) => dive(field, { openAt }).at(-1)!.sink);

  // Assert
  assert.ok(inTime < 3 && late > 20, `${inTime} ${late}`);
});

test('Fall_ClosedInFlight_FallsFasterAndOpensAgain', () => {
  // Arrange
  const flight = start(field);
  const underCanopy = fly(flight, { seconds: 4 }).at(-1)!.sink;

  // Act
  flight.close();
  const falling = fly(flight, { seconds: 2 }).at(-1)!;
  flight.open();
  const again = fly(flight, { seconds: 4 }).at(-1)!;

  // Assert
  assert.equal(falling.canopy, 0);
  assert.ok(falling.sink > underCanopy * 2 && again.sink < 9);
  assert.equal(again.canopy, 1);
});

test('Fall_KeysHeld_CarriesBodyThatWay', () => {
  // Act
  const [ahead, back, right, left] = [{ pitch: 1 }, { pitch: -1 }, { turn: 1 }, { turn: -1 }].map((controls) => dive(field, controls).at(-1)!);

  // Assert
  assert.ok(ahead.y > 350 && back.y < -80, `${ahead.y} ${back.y}`);
  assert.ok(right.x > 180 && left.x < -180, `${right.x} ${left.x}`);
});

test('Fall_ForwardLookingAside_FliesWhereLooking', () => {
  // Act
  const { x, y, course } = dive(field, { pitch: 1, look: Math.PI / 2 }).at(-1)!;

  // Assert
  assert.ok(x > 350 && Math.abs(y) < 40, `${x} ${y}`);
  assert.ok(Math.abs(course - Math.PI / 2) < 0.05);
});

test('Fall_ForwardLookingDown_FallsFasterButNotSoFar', () => {
  // Act
  const [level, down] = [-0.2, -1.4].map((gaze) => dive(field, { pitch: 1, gaze }).at(-1)!);

  // Assert
  assert.ok(down.time < level.time - 2 && down.y < level.y / 2, `${down.time} ${level.time}`);
});

test('Fall_LookTurnedWithoutKeys_DoesNotChangeFlight', () => {
  // Arrange
  const flight = start(field, { isOpen: false });

  // Act
  for (let i = 0; i < 60; i++) flight.step(DT, { turn: 0, pitch: 0, look: Math.PI / 2 });

  // Assert
  assert.ok(flight.state.y > 10 && Math.abs(flight.state.x) < 1);
});

test('Fall_FlyingAsideOpensCanopy_DriftFadesAndLandsSoftly', () => {
  // Act
  const path = dive(field, { turn: 1, openAt: 100 });

  // Assert
  const steps = path.slice(1).map(({ x }, i) => Math.abs(x - path[i].x));
  assert.ok(Math.max(...steps) < 0.6);
  assert.ok(Math.hypot(...path.at(-1)!.drift) < 0.5 && path.at(-1)!.sink < 3);
});

test('Fall_OverSight_OpensByItselfAndLandsBehind', () => {
  // Act
  const path = dive(houseAcross({ height: 40, from: 20, to: 120, kind: 'sight' }), { height: 200, look: 0 });

  // Assert
  assert.ok(path.every(({ y, height }) => y < 20 || y > 120 || height > 40));
  assert.ok(path.at(-1)!.landed && path.at(-1)!.isOpen);
});

test('Step_KeysReleased_LevelsOut', () => {
  // Arrange
  const flight = start(field);
  fly(flight, { turn: -1, seconds: 4 });

  // Act
  const { bank } = fly(flight, { seconds: 3 }).at(-1)!;

  // Assert
  assert.ok(Math.abs(bank) < 0.03);
});

test('Step_LookAside_LeadsCourseToLookWithoutSwinging', () => {
  // Arrange
  const flight = start(field);
  fly(flight, { seconds: 2 });

  // Act
  const path = fly(flight, { look: 0.9, seconds: 8 });

  // Assert
  assert.ok(Math.abs(path.at(-1)!.course - 0.9) < 0.05);
  assert.ok(Math.max(...path.map(({ course }) => course)) < 1.05);
});

test('BankForLook_LookingBack_KeepsCourse', () => {
  assert.ok(bankForLook(0.5, 0) > 0.1);
  assert.equal(bankForLook(Math.PI, 0), 0);
});

test('SinkFor_BrakingAfterDive_LiftsCanopy', () => {
  // Arrange
  const braking = trimFor(-1);

  // Act
  const [afterDive, settled] = [24, braking.speed].map((speed) => sinkFor(braking, speed, 0));

  // Assert
  assert.ok(afterDive < settled);
});

test('Land_Diving_TouchesSoftly', () => {
  // Act
  const { sink, speed, height, landed } = fly(start(field), { pitch: 1 }).at(-1)!;

  // Assert
  assert.deepEqual([landed, height], ['ground', 0]);
  assert.ok(sink < 1.6, `снижение ${sink}`);
  assert.ok(speed < 11, `скорость ${speed}`);
});

test('Land_OnRiver_TellsWater', () => {
  assert.equal(fly(start(river, { height: 30 })).at(-1)!.landed, 'water');
});

test('Land_FromAboveHouse_SitsOnRoof', () => {
  // Act
  const { landed, height } = fly(start(houseAcross({ height: 20, from: -500, to: 500 }), { height: 60 })).at(-1)!;

  // Assert
  assert.deepEqual([landed, height], ['roof', 20]);
});

test('Step_HouseAhead_NeverEntersIt', () => {
  for (const yaw of [0, 0.3, -0.7, 1.2]) {
    // Act
    const path = fly(start(houseAcross({ height: 60, from: 100, to: 400 }), { height: 55, yaw }), { pitch: 1 });

    // Assert
    assert.ok(path.every(({ y, height }) => y <= 100 || height >= 58), `курс ${yaw}`);
    assert.equal(path.at(-1)!.landed, 'ground');
  }
});

test('Step_HouseFarAhead_TurnsAwayBeforeTouching', () => {
  // Act
  const path = fly(start(houseAcross({ height: 200, from: 150, to: 900 }), { height: 190, yaw: 0.35 }), { seconds: 14 });

  // Assert
  assert.ok(Math.max(...path.map(({ y }) => y)) < 149);
  assert.ok(path.at(-1)!.speed > 11);
});

test('Step_AlongNarrowStreet_ReachesGround', () => {
  // Act
  const path = fly(start(canyon, { height: 24, yaw: 0.6 }));

  // Assert
  assert.ok(path.every(({ x }) => Math.abs(x) <= 7));
  assert.equal(path.at(-1)!.landed, 'ground');
});

test('Step_AboveSight_PassesOverAndLandsBehind', () => {
  // Arrange
  const cathedral = houseAcross({ height: 40, from: 20, to: 100, kind: 'sight' });

  // Act
  const path = fly(start(cathedral, { height: 60 }));

  // Assert
  assert.ok(path.filter(({ y }) => y > 22 && y < 98).every(({ height }) => height > 40));
  assert.equal(path.at(-1)!.landed, 'ground');
  assert.ok(path.at(-1)!.y > 100);
});

test('Step_TileStillLoading_WaitsAboveIt', () => {
  // Arrange
  let kind: Surface['kind'] = 'loading';
  const flight = start({ surfaceAt: () => ({ height: 0, kind }) }, { height: 50 });

  // Act
  const waiting = fly(flight, { seconds: 20 }).at(-1)!;
  kind = 'ground';
  const { landed } = fly(flight).at(-1)!;

  // Assert
  assert.ok(waiting.height > 30 && !waiting.landed);
  assert.equal(landed, 'ground');
});

test('Step_TrappedBetweenTowersOfSight_LeavesItAndLands', () => {
  // Arrange
  const courtOfTowers = {
    surfaceAt: (x: number, y: number): Surface => {
      const far = Math.max(Math.abs(x), Math.abs(y));
      return far < 10 ? { height: 30, kind: 'sight' } : far < 24 ? { height: 50, kind: 'sight' } : { height: 0, kind: 'ground' };
    },
  };

  // Act
  const path = fly(start(courtOfTowers, { height: 45 }), { seconds: 90 });

  // Assert
  assert.equal(path.at(-1)!.landed, 'ground');
  assert.ok(path.every(({ x, y, height }) => height >= courtOfTowers.surfaceAt(x, y).height));
});

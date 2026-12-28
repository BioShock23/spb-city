import assert from 'node:assert/strict';
import { beforeEach, test } from 'node:test';

import { createCar, FRAME, pedals, ride } from '../support/car-driver.js';
import { matchesGolden } from '../support/golden.js';
import { loadDrive } from '../support/subjects/car-drive.js';
import { createWorld } from '../support/world.js';

const { abs, hypot, max } = Math;

let constants;
let drive;
let car;

beforeEach(async () => {
  createWorld();
  constants = await loadDrive();
  drive = constants.createDrive();
  car = createCar();
});

const SCENARIOS = {
  acceleration: [[22, { throttle: 1 }], [4, {}]],
  braking: [[6, { throttle: 1 }], [4, { brake: 1 }]],
  'light-throttle': [[5, { throttle: 0.4 }]],
  'handbrake-turn': [[5, { throttle: 1 }], [1.2, { steering: 0.8, handbrake: true }], [2, { throttle: 1, steering: -0.5 }]],
  slalom: [[4, { throttle: 1 }], [1, { throttle: 0.5, steering: 1 }], [1, { throttle: 0.5, steering: -1 }], [1, { brake: 0.6, steering: 1 }]],
  reverse: [[4, { throttle: 1, reverse: true }], [2, { throttle: 1, reverse: true, steering: 1 }], [1, { throttle: 1, reverse: true, steering: 1, handbrake: true }], [2, { brake: 1, reverse: true }], [2, { throttle: 1 }]],
  wet: [[4, { throttle: 1, grip: 0.55 }], [1.5, { throttle: 1, steering: 1, grip: 0.55 }], [3, { brake: 1, grip: 0.55 }]],
  uphill: [[6, { throttle: 1, slope: 0.12 }], [4, { slope: 0.12 }]],
  downhill: [[6, { slope: -0.2 }]],
  'brake-to-reverse': [[3, { throttle: 1 }], [6, { brake: 1 }], [2, { throttle: 1 }]],
};

for (const [name, parts] of Object.entries(SCENARIOS))
  test(`Step_${name}_MovesCarAsBefore`, () => {
    // Arrange
    const path = [];
    let frame = 0;
    const note = () => {
      if (frame++ % 12) return;
      const { events, ...state } = drive.state;
      path.push([car.v, car.vl, car.w, car.a, car.st, car.ax, car.lat, car.thr, car.rpm, car.ge, car.gt, car.brk, ...Object.values(state)]);
    };

    // Act
    for (const [seconds, input] of parts) ride(drive, car, seconds, input, note);

    // Assert
    matchesGolden(`car/drive-${name}`, { path, events: drive.state.events });
  });

test('Step_SharpTurnAtTopSpeed_LeansBodyAsBefore', () => {
  // Arrange
  car.v = 50;
  const path = [];

  // Act
  ride(drive, car, 2, { steering: 1 }, () => path.push([car.v, car.vl, car.w, drive.state.roll, drive.state.pitch]));

  // Assert
  matchesGolden('car/drive-top-speed-turn', path.filter((_, i) => i % 6 === 0));
});

test('Constants_Exported_DescribeEngineAndWheel', () => {
  // Act
  const { REDLINE, IDLE, WHEEL_RADIUS } = constants;

  // Assert
  assert.deepEqual([REDLINE, IDLE, WHEEL_RADIUS], [6800, 900, 0.33]);
});

test('Step_FullThrottle_ShiftsUpThroughAllGearsInOrder', () => {
  // Act
  ride(drive, car, 30, { throttle: 1 });

  // Assert
  assert.deepEqual(drive.state.events.map(({ kind, from, to }) => [kind, from, to]), [['up', 1, 2], ['up', 2, 3], ['up', 3, 4], ['up', 4, 5]]);
});

test('Step_FullThrottle_KeepsRpmBetweenIdleAndRedline', () => {
  // Arrange
  const rpms = [];

  // Act
  ride(drive, car, 30, { throttle: 1 }, () => rpms.push(car.rpm));

  // Assert
  assert.ok(Math.min(...rpms) >= constants.IDLE && max(...rpms) <= constants.REDLINE);
});

test('Step_FullThrottle_ShiftReportsRpmAndThrottleOfThatMoment', () => {
  // Act
  ride(drive, car, 10, { throttle: 1 });

  // Assert
  const [{ rpm, throttle }] = drive.state.events;
  assert.ok(rpm > 5000 && throttle > 0.99);
});

test('Step_SlowingDownInTopGear_ShiftsDownToFirst', () => {
  // Arrange
  ride(drive, car, 30, { throttle: 1 });
  drive.state.events.length = 0;

  // Act
  ride(drive, car, 5, { brake: 0.5 });

  // Assert
  assert.deepEqual(drive.state.events.map(({ kind, to }) => [kind, to]), [['down', 4], ['down', 3], ['down', 2], ['down', 1]]);
});

test('Step_DuringShift_CountsShiftTimeDown', () => {
  // Arrange
  const times = [];
  ride(drive, car, 10, { throttle: 1 }, () => {
    if (drive.state.events.length === 1) times.push(car.gt);
  });

  // Act
  const shift = times.slice(0, 15);

  // Assert
  assert.ok(shift[0] > 0.24 && shift[0] <= 0.28 && shift.every((time, i) => !i || time <= shift[i - 1]));
});

test('Step_IntoReverse_DrivesBackwardsWithoutReportingShift', () => {
  // Act
  ride(drive, car, 2, { throttle: 1, reverse: true });

  // Assert
  assert.ok(car.v < -2);
  assert.deepEqual([car.ge, drive.state.events], [-1, []]);
});

test('Step_FromReverseToForward_ReturnsToFirstGearWithoutReportingShift', () => {
  // Arrange
  ride(drive, car, 1, { throttle: 1, reverse: true });

  // Act
  ride(drive, car, 2, { throttle: 1 });

  // Assert
  assert.ok(car.v > 0);
  assert.deepEqual([car.ge, drive.state.events], [1, []]);
});

test('Step_RollingBackWithoutPedals_StaysInReverse', () => {
  // Arrange
  ride(drive, car, 3, { throttle: 1, reverse: true });
  const gears = new Set();

  // Act
  ride(drive, car, 1, { reverse: true }, () => gears.add(car.ge));

  // Assert
  assert.ok(car.v < -3);
  assert.deepEqual([...gears], [-1]);
});

test('Step_BrakePedalWhileReversing_SlowsDown', () => {
  // Arrange
  ride(drive, car, 3, { throttle: 1, reverse: true });
  const before = car.v;

  // Act
  ride(drive, car, 0.5, { brake: 1, reverse: true });

  // Assert
  assert.ok(before < -5 && car.v > before + 2);
});

test('Step_StandingWithoutPedals_DoesNotTremble', () => {
  // Arrange
  const speeds = [];

  // Act
  ride(drive, car, 10, {}, () => speeds.push(hypot(car.v, car.vl, car.w)));

  // Assert
  assert.equal(max(...speeds), 0);
  assert.equal(car.a, 0);
});

test('Step_StandingWithoutPedals_KeepsBodyLevel', () => {
  // Act
  ride(drive, car, 5, {});

  // Assert
  assert.ok(hypot(drive.state.pitch, drive.state.roll) < 0.01);
});

test('Step_StandingOnGentleSlope_HoldsCar', () => {
  // Act
  ride(drive, car, 5, { slope: 0.13 });

  // Assert
  assert.equal(car.v, 0);
});

test('Step_StandingOnSteepUphill_RollsBack', () => {
  // Act
  ride(drive, car, 5, { slope: 0.3 });

  // Assert
  assert.ok(car.v < -0.5);
});

test('Step_AlmostStoppedWithThrottle_DoesNotSnapToZero', () => {
  // Arrange
  car.v = 0.1;

  // Act
  drive.step(car, FRAME, pedals({ throttle: 0.5 }));

  // Assert
  assert.notEqual(car.v, 0);
});

test('Step_FullBrakeFrom100_StopsWithinReasonableDistance', () => {
  // Arrange
  car.v = 27.8;
  let distance = 0;

  // Act
  ride(drive, car, 6, { brake: 1 }, () => (distance += max(0, car.v) * FRAME));

  // Assert
  assert.ok(distance > 25 && distance < 90, String(distance));
});

test('Step_WetRoad_BrakesLongerThanDry', () => {
  // Arrange
  const distance = (grip) => {
    const other = createCar({ v: 20 });
    let passed = 0;
    ride(constants.createDrive(), other, 5, { brake: 1, grip }, () => (passed += max(0, other.v) * FRAME));
    return passed;
  };

  // Act
  const [dry, wet] = [distance(1), distance(0.5)];

  // Assert
  assert.ok(wet > dry * 1.2);
});

test('Step_SteerRight_TurnsRight', () => {
  // Arrange
  car.v = 10;

  // Act
  ride(drive, car, 1, { steering: 1 });

  // Assert
  assert.ok(car.st > 0 && car.w > 0 && car.a > 0);
});

test('Step_SteerLeft_MirrorsSteerRight', () => {
  // Arrange
  const [right, left] = [createCar({ v: 12 }), createCar({ v: 12 })];

  // Act
  ride(constants.createDrive(), right, 1, { steering: 0.7 });
  ride(constants.createDrive(), left, 1, { steering: -0.7 });

  // Assert
  assert.ok(abs(right.a + left.a) < 1e-9 && abs(right.v - left.v) < 1e-9);
});

test('Step_HigherSpeed_SteersWheelsLess', () => {
  // Arrange
  const [slow, fast] = [createCar({ v: 5 }), createCar({ v: 35 })];

  // Act
  ride(constants.createDrive(), slow, 1, { steering: 1, throttle: 0.3 });
  ride(constants.createDrive(), fast, 1, { steering: 1, throttle: 0.3 });

  // Assert
  assert.ok(fast.st < slow.st * 0.4);
});

test('Step_HandbrakeInTurn_SlidesMoreThanWithout', () => {
  // Arrange
  const slip = (handbrake) => {
    const other = constants.createDrive();
    let most = 0;
    ride(other, createCar({ v: 18 }), 1, { steering: 1, handbrake }, () => (most = max(most, other.state.slipRear)));
    return most;
  };

  // Act
  const [gripping, sliding] = [slip(false), slip(true)];

  // Assert
  assert.ok(sliding > 0.3 && sliding > gripping);
});

test('Step_BelowThreeMetersPerSecond_ReportsNoSlipAngle', () => {
  // Arrange
  Object.assign(car, { v: 2.5, vl: 2 });

  // Act
  drive.step(car, FRAME, pedals());

  // Assert
  assert.equal(drive.state.angle, 0);
});

test('Step_DriftingForward_ReportsSlipAngle', () => {
  // Arrange
  Object.assign(car, { v: 10, vl: 5 });

  // Act
  drive.step(car, FRAME, pedals());

  // Assert
  assert.ok(abs(drive.state.angle - Math.atan2(car.vl, car.v)) < 1e-12 && drive.state.angle > 0.3);
});

for (const [name, input, expected] of [['LightBrake', { brake: 0.05 }, 0], ['Brake', { brake: 0.2 }, 1], ['Handbrake', { handbrake: true }, 1]])
  test(`Step_${name}_SetsBrakeLightTo${expected}`, () => {
    // Act
    drive.step(car, FRAME, pedals(input));

    // Assert
    assert.equal(car.brk, expected);
  });

for (const dt of [0, -1, NaN])
  test(`Step_TimeStep${dt}_ChangesNothing`, () => {
    // Arrange
    car.v = 10;
    const before = { ...car };

    // Act
    drive.step(car, dt, pedals({ throttle: 1 }));

    // Assert
    assert.deepEqual(car, before);
  });

test('Step_DifferentFrameRates_GiveCloseSpeed', () => {
  // Arrange
  const speedAt = (rate) => {
    const [other, own] = [constants.createDrive(), createCar()];
    for (let i = 0; i < rate * 5; i++) other.step(own, 1 / rate, pedals({ throttle: 1 }));
    return own.v;
  };

  // Act
  const [slow, fast] = [speedAt(30), speedAt(144)];

  // Assert
  assert.ok(abs(slow - fast) < 0.3);
});

test('Reset_AfterDrift_ClearsStateAndEvents', () => {
  // Arrange
  ride(drive, car, 6, { throttle: 1 });
  ride(drive, car, 1, { steering: 1, handbrake: true });

  // Act
  drive.reset();

  // Assert
  assert.deepEqual({ ...drive.state }, { slipRear: 0, slipFront: 0, spin: 0, angle: 0, pitch: 0, roll: 0, events: [] });
});

test('Reset_AfterDrive_NextRideMatchesFreshCar', () => {
  // Arrange
  ride(drive, car, 6, { throttle: 1, steering: 0.3 });
  const [again, fresh] = [createCar(), createCar()];

  // Act
  drive.reset();
  ride(drive, again, 3, { throttle: 1 });
  ride(constants.createDrive(), fresh, 3, { throttle: 1 });

  // Assert
  assert.deepEqual(again, fresh);
});

test('CreateDrive_TwoCars_DoNotShareState', () => {
  // Arrange
  const other = constants.createDrive();

  // Act
  ride(drive, car, 6, { throttle: 1 });

  // Assert
  assert.deepEqual([other.state.events.length, other.state.pitch], [0, 0]);
});

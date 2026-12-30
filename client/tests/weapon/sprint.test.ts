import assert from 'node:assert/strict';
import { beforeEach, test } from 'node:test';

import { matchesGolden } from '../support/golden.ts';
import { loadSprint } from '../support/subjects/sprint.ts';
import { createWorld } from '../support/world.ts';
import type { WorldClock } from '../support/world.ts';

let createSprint: typeof import('../../src/weapon/sprint.ts').createSprint, cadence: (speed: number) => number, clock: WorldClock, sprint: ReturnType<typeof createSprint>;

beforeEach(async () => {
  ({ clock } = createWorld());
  ({ createSprint, cadence } = await loadSprint());
  sprint = createSprint();
});

const down = (code = 'ShiftLeft', repeat = false) => dispatchEvent(new KeyboardEvent('keydown', { code, repeat }));
const up = (code = 'ShiftLeft') => dispatchEvent(new KeyboardEvent('keyup', { code }));
const tapThenHold = (gap = 100, code = 'ShiftLeft') => {
  down(code);
  up(code);
  clock.frame(gap);
  down(code);
};
const run = (seconds: number, { speed = 11, forward = 1, reloading = false, wanted = true } = {}) => {
  for (let i = 0; i < seconds * 60; i++) {
    clock.frame();
    sprint.ask(wanted, forward, false);
    sprint.step(1 / 60, { speed, reloading });
  }
};
const isTactical = (forward = 1) => {
  sprint.ask(true, forward, false);
  return sprint.boost() > 1;
};
const near = (actual: number, expected: number, slack = 0.01) => assert.ok(Math.abs(actual - expected) < slack, `${actual} != ${expected}`);

for (const [speed, expected] of [[0, 0], [2, 3.5], [4.2, 7.35], [11, 10.75]] as const)
  test(`Cadence_Speed${speed}_WidensStrideAboveWalk`, () => {
    // Arrange
    const walked = speed;

    // Act
    const pace = cadence(walked);

    // Assert
    near(pace, expected, 1e-9);
  });

test('Ask_WantedAndFree_AllowsRunning', () => {
  // Arrange
  const wanted = 1;

  // Act
  const running = sprint.ask(wanted, 1, false);

  // Assert
  assert.equal(running, true);
});

test('Ask_NotWanted_DoesNotRun', () => {
  // Arrange
  const wanted = undefined;

  // Act
  const running = sprint.ask(wanted, 1, false);

  // Assert
  assert.equal(running, false);
});

test('Ask_Busy_BlocksRunning', () => {
  // Arrange
  const busy = true;

  // Act
  const running = sprint.ask(true, 1, busy);

  // Assert
  assert.equal(running, false);
});

for (const [seconds, expected] of [[0.34, false], [0.37, true]] as const)
  test(`Ask_${seconds}SecondsAfterInterrupt_Runs${expected}`, () => {
    // Arrange
    sprint.interrupt();
    sprint.step(seconds, { speed: 0, reloading: false });

    // Act
    const running = sprint.ask(true, 1, false);

    // Assert
    assert.equal(running, expected);
  });

for (const code of ['ShiftLeft', 'ShiftRight'])
  test(`Boost_DoubleTap${code}_IsTactical`, () => {
    // Arrange
    tapThenHold(100, code);

    // Act
    const tactical = isTactical();

    // Assert
    assert.equal(tactical, true);
    assert.equal(sprint.boost(), 1.2);
  });

test('Boost_SinglePress_IsOrdinaryRun', () => {
  // Arrange
  down();

  // Act
  const tactical = isTactical();

  // Assert
  assert.equal(tactical, false);
  assert.equal(sprint.boost(), 1);
});

for (const [gap, expected] of [[319, true], [320, false]] as const)
  test(`Boost_SecondPressAfter${gap}ms_Tactical${expected}`, () => {
    // Arrange
    tapThenHold(gap);

    // Act
    const tactical = isTactical();

    // Assert
    assert.equal(tactical, expected);
  });

test('Boost_QuickPressAfterLongHold_IsTactical', () => {
  // Arrange
  down();
  clock.frame(2000);
  up();
  clock.frame(100);
  down();

  // Act
  const tactical = isTactical();

  // Assert
  assert.equal(tactical, true);
});

test('Boost_KeyAutoRepeat_IsNotDoubleTap', () => {
  // Arrange
  down();
  clock.frame(50);
  down('ShiftLeft', true);

  // Act
  const tactical = isTactical();

  // Assert
  assert.equal(tactical, false);
});

test('Boost_OtherKeyTappedTwice_IsNotTactical', () => {
  // Arrange
  tapThenHold(100, 'KeyW');

  // Act
  const tactical = isTactical();

  // Assert
  assert.equal(tactical, false);
});

test('Boost_MovingBackwards_IsNotTactical', () => {
  // Arrange
  tapThenHold();

  // Act
  const tactical = isTactical(0);

  // Assert
  assert.equal(tactical, false);
});

test('Boost_NotWantingToRun_IsNotTactical', () => {
  // Arrange
  tapThenHold();

  // Act
  sprint.ask(false, 1, false);

  // Assert
  assert.equal(sprint.boost(), 1);
});

test('Boost_AllShiftsReleased_ForgetsDoubleTap', () => {
  // Arrange
  tapThenHold();
  up();
  clock.frame(500);
  down();

  // Act
  const tactical = isTactical();

  // Assert
  assert.equal(tactical, false);
});

test('Boost_OneOfTwoShiftsReleased_KeepsDoubleTap', () => {
  // Arrange
  tapThenHold();
  down('ShiftRight');
  up('ShiftLeft');

  // Act
  const tactical = isTactical();

  // Assert
  assert.equal(tactical, true);
});

test('Boost_WindowLosesFocus_ForgetsDoubleTap', () => {
  // Arrange
  tapThenHold();

  // Act
  dispatchEvent(new Event('blur'));

  // Assert
  assert.equal(isTactical(), false);
});

test('Boost_AfterInterrupt_NeedsNewDoubleTap', () => {
  // Arrange
  tapThenHold();
  sprint.interrupt();

  // Act
  run(1);

  // Assert
  assert.equal(sprint.boost(), 1);
});

test('Step_Running_CarriesGunAcross', () => {
  // Arrange
  down();

  // Act
  run(2);

  // Assert
  near(sprint.carry, 1);
  near(sprint.raise, 0);
  assert.equal(sprint.ready, false);
});

test('Step_TacticalSprint_RaisesGun', () => {
  // Arrange
  tapThenHold();

  // Act
  run(2);

  // Assert
  near(sprint.carry, 1);
  near(sprint.raise, 1);
  assert.equal(sprint.ready, false);
});

for (const [reason, motion] of [['SlowSpeed', { speed: 5 }], ['Reloading', { reloading: true }], ['NotAsked', { wanted: false }]] as const)
  test(`Step_${reason}_KeepsGunReady`, () => {
    // Arrange
    down();

    // Act
    run(1, motion);

    // Assert
    assert.equal(sprint.carry, 0);
    assert.equal(sprint.ready, true);
  });

test('Step_JustAboveMovingSpeed_Carries', () => {
  // Arrange
  down();

  // Act
  run(2, { speed: 5.1 });

  // Assert
  near(sprint.carry, 1);
});

for (const [age, moves] of [[149, true], [150, false]] as const)
  test(`Step_AskedAgo${age}ms_Carries${moves}`, () => {
    // Arrange
    sprint.ask(true, 1, false);
    clock.frame(age);

    // Act
    sprint.step(0.05, { speed: 11, reloading: false });

    // Assert
    assert.equal(sprint.carry > 0, moves);
  });

test('Step_InterruptedWhileRunning_ReturnsGunAndReportsReady', () => {
  // Arrange
  down();
  run(2);

  // Act
  sprint.interrupt();
  run(0.3);

  // Assert
  assert.equal(sprint.ready, true);
});

test('Step_RunThenTacticalThenStop_MovesAsBefore', () => {
  // Arrange
  const path: unknown[] = [];
  const record = (frames: number, motion?: Parameters<typeof run>[1]) => {
    for (let i = 0; i < frames; i++) {
      run(1 / 60, motion);
      path.push([sprint.carry, sprint.raise, sprint.ready]);
    }
  };
  down();

  // Act
  record(30);
  up();
  clock.frame(100);
  down();
  record(40);
  record(40, { speed: 0 });

  // Assert
  matchesGolden('weapon/sprint-follow', path);
});

test('Place_AtRest_KeepsHipPose', () => {
  // Arrange
  const hip = { at: [0.1, -0.1, -0.4], turn: [0, 0.05, 0] };

  // Act
  const pose = sprint.place('rifle', hip, 1.3);

  // Assert
  assert.deepEqual(pose, hip);
  assert.deepEqual(sprint.look(1.3).map(Math.abs), [0, 0, 0]);
});

for (const name of ['pistol', 'rifle', 'shotgun'] as const)
  for (const tactical of [false, true])
    test(`Place_${name}${tactical ? 'Tactical' : 'Running'}_SwaysAsBefore`, () => {
      // Arrange
      const hip = { at: [0.1, -0.1, -0.4], turn: [0, 0.05, 0] };
      if (tactical) tapThenHold();
      else down();
      run(2);

      // Act
      const poses = [0, 0.7, 2, 4.5].map((phase) => ({ gun: sprint.place(name, hip, phase), look: sprint.look(phase) }));

      // Assert
      matchesGolden(`weapon/sprint-place-${name}-${tactical ? 'tactical' : 'run'}`, poses);
    });

test('Hand_Phases_SwingsFreeHandAsBefore', () => {
  // Arrange
  const phases = [0, 0.7, Math.PI / 2, 4.5];

  // Act
  const hands = phases.map((phase) => sprint.hand(phase));

  // Assert
  matchesGolden('weapon/sprint-hand', hands);
});

for (const [name, start, expected] of [['Holding', down, 7], ['DoubleTap', tapThenHold, 8.5]] as const)
  test(`Boost_BattleShift${name}_IsSlowerThanInCity`, () => {
    // Arrange
    sprint = createSprint({ battle: true });
    start();

    // Act
    sprint.ask(true, 1, false);

    // Assert
    near(sprint.boost() * 11, expected, 1e-9);
  });

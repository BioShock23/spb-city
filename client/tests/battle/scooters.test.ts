import assert from 'node:assert/strict';
import { beforeEach, test } from 'node:test';

import { createScooters } from '../../src/battle/scooters/scooters.ts';
import type { Park, Scooter, ServerMessage } from '../../src/net/protocol.ts';

const OWN = 7;
const OTHER = 9;
const PLACE = { x: 1, y: 2, height: 0.15, yaw: 0 };
const LEFT = { x: 50, y: 60, height: 0.2, yaw: 1 };

let sent: unknown[][];
let said: string[];
let riding: boolean;
let able: boolean;
let time: number;
let scooters: ReturnType<typeof createScooters>;

const scooter = (number: number, driver = 0, charge = 100, place: Park = PLACE): Scooter => ({ place: { number, driver, ...place }, charge });
const tell = (...list: Scooter[]) => scooters.receive({ type: 'scooters', scooters: list });
const freeNumbers = () => scooters.free().map(({ number }) => number);

beforeEach(() => {
  [sent, said, riding, able, time] = [[], [], false, true, 0];
  scooters = createScooters({
    rider: { mount: () => (riding = able), dismount: () => (riding = false), riding: () => riding },
    place: () => LEFT,
    send: { mount: (number) => sent.push(['mount', number]), dismount: (place) => sent.push(['dismount', place]) },
    say: (text) => said.push(text),
    now: () => time,
  });
  scooters.receive({ type: 'welcome', id: OWN } as ServerMessage);
  tell(scooter(1), scooter(2), scooter(3, OTHER));
});

test('Mount_FreeScooter_RidesAtOnceAndAsksServer', () => {
  // Act
  const mounted = scooters.mount(1);

  // Assert
  assert.deepEqual([mounted, riding, sent], [true, true, [['mount', 1]]]);
  assert.deepEqual([scooters.own, freeNumbers(), scooters.taken()], [{ number: 1, charge: 100 }, [2], [{ number: 3, rider: OTHER }]]);
});

test('Mount_LegsBusy_AsksNothing', () => {
  // Arrange
  able = false;

  // Act
  const mounted = scooters.mount(1);

  // Assert
  assert.deepEqual([mounted, sent, scooters.own], [false, [], null]);
});

test('Receive_AnotherScooterBeforeAnswer_KeepsRiding', () => {
  // Arrange
  scooters.mount(1);

  // Act
  tell(scooter(2, OTHER));

  // Assert
  assert.deepEqual([riding, said], [true, []]);
});

test('Receive_GivenToAnother_HopsOffAndSaysWhy', () => {
  // Arrange
  scooters.mount(1);

  // Act
  tell(scooter(1, OTHER));

  // Assert
  assert.deepEqual([riding, scooters.own, said, sent.length], [false, null, ['Самокат уже заняли'], 1]);
});

test('Leave_AfterRide_LeavesScooterHereWithSpentCharge', () => {
  // Arrange
  scooters.mount(1);
  tell(scooter(1, OWN));
  scooters.step(30);

  // Act
  scooters.leave();
  const [mountedAgain, left] = [scooters.mount(1), scooters.free().find(({ number }) => number === 1)];
  tell(scooter(1, 0, 71, LEFT));

  // Assert
  assert.deepEqual([riding, mountedAgain, sent.at(-1)], [false, false, ['dismount', LEFT]]);
  assert.deepEqual(left, { number: 1, charge: 70, ...LEFT });
  assert.equal(scooters.mount(1), true);
});

test('Step_ChargeIsOver_HopsOff', () => {
  // Arrange
  scooters.mount(1);
  tell(scooter(1, OWN));

  // Act
  scooters.step(99);
  const before = riding;
  scooters.step(2);

  // Assert
  assert.deepEqual([before, riding, said, sent.at(-1)], [true, false, ['Самокат разрядился'], ['dismount', LEFT]]);
});

test('Step_LegsLeftScooter_TellsServer', () => {
  // Arrange
  scooters.mount(1);
  tell(scooter(1, OWN));
  riding = false;

  // Act
  scooters.step(0);

  // Assert
  assert.deepEqual([scooters.own, sent.at(-1)], [null, ['dismount', LEFT]]);
});

test('Step_ServerIsSilent_HopsOffInThreeSeconds', () => {
  // Arrange
  scooters.mount(1);

  // Act
  time = 3100;
  scooters.step(0);

  // Assert
  assert.deepEqual([riding, said, sent.at(-1)], [false, ['Самокат не завёлся'], ['dismount', LEFT]]);
});

test('Receive_WelcomeBackToSameBattle_KeepsRidingOrLeavesAgain', () => {
  // Arrange
  const back = () => scooters.receive({ type: 'welcome', id: OWN, back: true } as ServerMessage);
  scooters.mount(1);
  tell(scooter(1, OWN));

  // Act
  back();
  const kept = scooters.own?.number;
  scooters.leave();
  back();

  // Assert
  assert.deepEqual([kept, sent.slice(1)], [1, [['dismount', LEFT], ['dismount', LEFT]]]);
});

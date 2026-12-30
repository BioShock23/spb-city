import assert from 'node:assert/strict';
import { beforeEach, test } from 'node:test';

import { createGarage } from '../../src/battle/garage/garage.ts';
import type { FleetCar } from '../../src/engine/page/player/car-drive/fleet.ts';
import type { Park, Parked, ServerMessage } from '../../src/net/protocol.ts';

type Order = [name: 'board', number: number] | [name: 'park', place: Park];

interface FleetDouble {
  driven: number;
  set: (list: FleetCar[]) => void;
  isBeside: (number: number) => boolean;
  board: (number: number) => boolean;
  placeOf: (number: number) => Park;
}

const OWN = 7;
const OTHER = 9;
const PLACE = { x: 1, y: 2, height: 0.15, yaw: 0 };
const LEFT = { x: 50, y: 60, height: 0.2, yaw: 1 };

let sent: Order[];
let said: string[];
let shown: FleetCar[];
let time: number;
let fleet: FleetDouble;
let beside: boolean;
let garage: ReturnType<typeof createGarage>;

const car = (number: number, driver = 0, place = PLACE): Parked => ({ number, driver, ...place });
const tell = (...cars: Parked[]) => garage.receive({ type: 'cars', cars });
const freeNumbers = () => shown.filter(({ driver }) => !driver).map(({ number }) => number);
const sitIn = (number: number) => {
  garage.ask(number);
  tell(car(number, OWN));
};
const getOut = () => {
  fleet.driven = 0;
};

beforeEach(() => {
  sent = [];
  said = [];
  shown = [];
  time = 0;
  beside = true;
  fleet = {
    driven: 0,
    set: (list) => (shown = list),
    isBeside: () => beside,
    board: (number) => Boolean((fleet.driven = number)),
    placeOf: () => LEFT,
  };
  garage = createGarage({
    fleet, getOut,
    driving: () => fleet.driven > 0,
    send: { board: (number) => sent.push(['board', number]), park: (place) => sent.push(['park', place]) },
    say: (text) => said.push(text),
    now: () => time,
  });
  garage.receive({ type: 'welcome', id: OWN } as ServerMessage);
  tell(car(1), car(2), car(3, OTHER));
});

test('Receive_PartOfCars_KeepsRest', () => {
  // Act
  tell(car(2, OTHER));

  // Assert
  assert.deepEqual(freeNumbers(), [1]);
  assert.equal(shown.length, 3);
});

test('Ask_FreeCar_WaitsForServer', () => {
  // Act
  const allowed = garage.ask(1);

  // Assert
  assert.deepEqual([allowed, fleet.driven, sent], [false, 0, [['board', 1]]]);
});

test('Ask_Twice_SendsOnce', () => {
  // Act
  garage.ask(1);
  garage.ask(1);

  // Assert
  assert.equal(sent.length, 1);
});

test('Receive_ServerNamesPlayerDriver_Seats', () => {
  // Act
  sitIn(1);

  // Assert
  assert.equal(fleet.driven, 1);
  assert.deepEqual(freeNumbers(), [2]);
});

test('Receive_SomeoneWasFaster_TellsAndStaysOnFoot', () => {
  // Arrange
  garage.ask(1);

  // Act
  tell(car(1, OTHER));

  // Assert
  assert.deepEqual([fleet.driven, said.length], [0, 1]);
});

test('Receive_PlayerWalkedAway_GivesCarBackWhereItStands', () => {
  // Arrange
  beside = false;

  // Act
  sitIn(1);

  // Assert
  assert.equal(fleet.driven, 0);
  assert.deepEqual(sent.at(-1), ['park', PLACE]);
  assert.deepEqual(freeNumbers(), [1, 2]);
});

test('Step_NoAnswer_TellsAndLetsAskAgain', () => {
  // Arrange
  garage.ask(1);

  // Act
  time = 10_000;
  garage.step();
  garage.ask(1);

  // Assert
  assert.deepEqual([said.length, sent.length], [1, 2]);
});

test('Step_PlayerLeftCar_ParksOnceAndShowsItThereWithoutWaiting', () => {
  // Arrange
  sitIn(1);

  // Act
  getOut();
  garage.step();
  garage.step();

  // Assert
  assert.deepEqual(sent.slice(1), [['park', LEFT]]);
  assert.equal(shown.find(({ number }) => number === 1)!.x, LEFT.x);
  assert.deepEqual(freeNumbers(), [1, 2]);
});

test('Ask_JustLeftCar_SeatsOnlyAfterServerFreedIt', () => {
  // Arrange
  sitIn(1);
  getOut();
  garage.step();
  garage.ask(1);

  // Act
  tell(car(2, OTHER));
  const early = fleet.driven;
  tell(car(1, 0, LEFT));
  tell(car(1, OWN, LEFT));

  // Assert
  assert.deepEqual([early, fleet.driven], [0, 1]);
});

test('Receive_OwnDeathInCar_LeavesCarOnStreet', () => {
  // Arrange
  sitIn(1);

  // Act
  garage.receive({ type: 'died', id: OWN, by: OTHER, weapon: 'rifle' });
  garage.step();

  // Assert
  assert.equal(fleet.driven, 0);
  assert.deepEqual(sent.at(-1), ['park', LEFT]);
});

test('Receive_ServerGaveDrivenCarToOther_GetsOutWithoutParking', () => {
  // Arrange
  sitIn(1);

  // Act
  tell(car(1, OTHER));
  garage.step();

  // Assert
  assert.equal(fleet.driven, 0);
  assert.deepEqual(sent, [['board', 1]]);
});

test('Receive_WelcomeWhileDriving_StartsFromEmptyCity', () => {
  // Arrange
  sitIn(1);

  // Act
  garage.receive({ type: 'welcome', id: OTHER } as ServerMessage);
  garage.step();

  // Assert
  assert.deepEqual([fleet.driven, shown, sent.length], [0, [], 1]);
});

test('Receive_StrangerLeftCar_ShowsItWhereServerSaid', () => {
  // Act
  tell(car(3, 0, LEFT));

  // Assert
  assert.deepEqual(shown.find(({ number }) => number === 3), car(3, 0, LEFT));
});

test('Receive_WelcomeBackToSameBattle_KeepsDriving', () => {
  // Arrange
  sitIn(1);

  // Act
  garage.receive({ type: 'welcome', id: OWN, back: true } as ServerMessage);
  tell(car(1, OWN), car(2));

  // Assert
  assert.deepEqual([fleet.driven, sent], [1, [['board', 1]]]);
});

test('Receive_WelcomeBackAfterCarWasLeft_TellsPlaceAgain', () => {
  // Arrange
  sitIn(1);
  getOut();
  garage.step();

  // Act
  garage.receive({ type: 'welcome', id: OWN, back: true } as ServerMessage);
  tell(car(1, OWN));

  // Assert
  assert.deepEqual([sent.slice(1), freeNumbers().includes(1)], [[['park', LEFT], ['park', LEFT]], true]);
});

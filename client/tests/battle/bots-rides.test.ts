import assert from 'node:assert/strict';
import { test } from 'node:test';

import { createYard, describeRound } from '../support/bots-yard.ts';
import { road } from '../support/police-roads-map.ts';

const FIELD = { x: 0, y: 0, radius: 400 };
const FAR = { x: 0, y: 330, radius: 40 };
const CAR = { number: 7, x: 5, y: 10, height: 0.15, yaw: 0, driver: 0 };
const STREET = road([[0, -380], [0, 380]], { width: 14 });

/** Улица с юга на север, бот на южном конце, круг сходится на северном, рядом машина. */
const createStreet = () => {
  const yard = createYard({
    town: { city: { passages: [], roads: [STREET] }, shut: () => false },
    round: describeRound({ camp: FIELD, zone: { stage: 1, from: FIELD, to: FAR, since: 0, until: 2000, harm: 1 } }),
  });
  yard.receive({ type: 'cars', cars: [CAR] });
  yard.run(6);
  yard.herd({ id: 1, weapon: 'rifle' });
  const bot = () => yard.bots.bots.get(1)!;
  const until = (seconds: number, done: () => unknown) => {
    for (let i = 0; i < seconds * 10 && !done(); i++) yard.run(0.1);
  };
  const seat = () => {
    until(15, () => yard.sent.botBoard.length);
    yard.receive({ type: 'cars', cars: [{ ...CAR, driver: 1 }] });
    yard.run(0.2);
  };
  return { ...yard, bot, until, seat };
};

test('Board_CircleIsFar_BotAsksForCarAndSitsOnlyAfterAnswer', () => {
  // Arrange
  const street = createStreet();

  // Act
  street.until(15, () => street.sent.botBoard.length);
  const before = street.bot().mode;
  street.seat();

  // Assert
  assert.deepEqual(street.sent.botBoard[0].values, [1, CAR.number]);
  assert.deepEqual([before, street.bot().mode], ['walk', 'car']);
});

test('Board_SomeoneTookCarFirst_BotGoesOnFoot', () => {
  // Arrange
  const street = createStreet();
  street.until(15, () => street.sent.botBoard.length);

  // Act
  street.receive({ type: 'cars', cars: [{ ...CAR, driver: 50 }] });
  street.run(8);

  // Assert
  assert.equal(street.bot().mode, 'walk');
  assert.equal(street.sent.botBoard.length, 1);
  assert.ok(street.bot().y > 25);
});

test('Drive_StreetToCircle_ArrivesFasterThanOnFootParksAndStepsOut', () => {
  // Arrange
  const street = createStreet();
  street.seat();
  const begun = street.now;
  let aside = 0;

  // Act
  street.until(60, () => {
    if (street.bot().mode === 'car') aside = Math.max(aside, Math.abs(street.bot().x));
    return street.sent.botPark.length;
  });

  // Assert
  const [{ values: [id, place] }] = street.sent.botPark;
  assert.equal(id, 1);
  assert.ok(Math.hypot(place.x - FAR.x, place.y - FAR.y) < FAR.radius + 15, `${place.x} ${place.y}`);
  assert.ok(street.now - begun < 45_000);
  assert.ok(aside < 7);
  assert.equal(street.bot().mode, 'walk');
});

test('Drive_CarAcrossTheStreet_IsNotDrivenThrough', () => {
  // Arrange
  const street = createStreet();
  street.receive({ type: 'cars', cars: [-5, -2.5, 0, 2.5, 5].map((x, i) => ({ ...CAR, number: 20 + i, x, y: 120 })) });
  street.seat();
  let farthest = 0;

  // Act
  street.until(30, () => {
    if (street.bot().mode === 'car') farthest = Math.max(farthest, street.bot().y);
    return street.sent.botPark.length;
  });

  // Assert
  assert.ok(farthest > 60 && farthest < 118, `${farthest}`);
  assert.equal(street.bot().mode, 'walk');
});

test('Rammed_BotAtTheWheel_IsPushedAside', () => {
  // Arrange
  const street = createStreet();
  street.seat();
  street.run(3);
  const { vx } = street.bot().ride!;

  // Act
  street.receive({ type: 'rammed', by: 50, car: 0, target: 1, officer: 0, x: 6, y: 0, spin: 0 });

  // Assert
  assert.equal(street.bot().ride!.vx, vx + 6);
});

test('Herd_DriverFromAnotherBrowser_KeepsDrivingTheSameCar', () => {
  // Arrange
  const street = createStreet();
  street.receive({ type: 'cars', cars: [{ ...CAR, driver: 2 }] });

  // Act
  street.herd({ id: 2, mode: 'car', x: 0, y: 20, vy: 12 });
  street.run(2);

  // Assert
  const bot = street.bots.bots.get(2)!;
  assert.deepEqual([bot.mode, bot.car], ['car', CAR.number]);
  assert.ok(bot.y > 35);
});

test('Settle_CarGivenTooLate_IsReturnedWhereItStands', () => {
  // Arrange
  const street = createStreet();
  street.until(15, () => street.sent.botBoard.length);
  street.run(3);

  // Act
  street.receive({ type: 'cars', cars: [{ ...CAR, driver: 1 }] });
  street.run(0.2);

  // Assert
  const { number: _, driver: __, ...place } = CAR;
  assert.deepEqual(street.sent.botPark.map(({ values }) => values), [[1, place]]);
  assert.equal(street.bot().mode, 'walk');
});

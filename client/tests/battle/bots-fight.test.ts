import assert from 'node:assert/strict';
import { test } from 'node:test';

import { createChance } from '../../src/battle/bots/chance.ts';
import { createCovers } from '../../src/battle/bots/cover.ts';
import { createGround } from '../../src/battle/bots/ground.ts';
import { hitChance } from '../../src/battle/bots/marksmanship.ts';
import { NOTHING } from '../../src/weapon/pack.ts';
import { touches } from '../../src/player/health/car-contact.ts';
import { createYard, createYardGame, describeRound } from '../support/bots-yard.ts';
import { road } from '../support/police-roads-map.ts';
import { createRandom } from '../support/world.ts';

const HOUSE = [-6, 8, 6, 14];
const ENEMY = { x: 0, y: 45 };
const FIELD = { x: 0, y: 0, radius: 400 };
const CAR = { number: 7, x: 0, y: 4, height: 0.15, yaw: Math.PI / 2, driver: 0 };

const createShelter = ({ houses = [], cars = [] }: { houses?: number[][]; cars?: (typeof CAR)[] }) => {
  const game = createYardGame({ houses });
  const ground = createGround(game, FIELD);
  return { ground, covers: createCovers({ ground, slide: (_, __, x, y) => [x, y], cars: () => cars, chance: createChance(createRandom(5)) }) };
};

/** Улица, бот за рулём и человек, который стоит или бежит поперёк. */
const createRoadside = ({ houses = [], bot = 3 }: { houses?: number[][]; bot?: number } = {}) => {
  const yard = createYard({
    town: { houses, city: { passages: [], roads: [road([[0, -380], [0, 380]], { width: 14 })] }, shut: () => false },
    round: describeRound({ camp: FIELD, zone: { stage: 1, from: FIELD, to: FIELD, since: 1e8, until: 1e9, harm: 1 } }),
  });
  Object.assign(yard.game, { mode: 'walk' });
  Object.assign(yard.game.player, { x: 9, y: 40, eyeHeight: 1.87 });
  yard.receive({ type: 'cars', cars: [{ ...CAR, x: 0, y: 0, yaw: 0, driver: bot }] });
  yard.run(4);
  yard.herd({ id: bot, mode: 'car', weapon: 'rifle', x: 0, y: 0, vy: 8 });
  const own = () => yard.bots.bots.get(bot)!;
  const isHit = () => own().mode === 'car' && touches({ x: own().x, y: own().y, yaw: own().yaw }, { ...yard.game.player, eyeHeight: 1.72 });
  return { ...yard, own, isHit };
};

test('Cover_HouseNearby_HidesBehindItAndPeeksFromCorner', () => {
  // Arrange
  const { ground, covers } = createShelter({ houses: [HOUSE] });

  // Act
  const found = Array.from({ length: 20 }, () => covers.find({ x: 5, y: 3 }, ENEMY, { circle: FIELD, others: [] })).filter((cover) => cover !== null);

  // Assert
  assert.ok(found.length > 10);
  assert.ok(found.every(({ hide, peek, low }) => !low && !ground.sees(hide, ENEMY) && ground.sees(peek, ENEMY)));
});

test('Cover_OnlyCarNearby_HidesOnTheFarSideOfIt', () => {
  // Arrange
  const { covers } = createShelter({ cars: [CAR] });

  // Act
  const cover = Array.from({ length: 20 }, () => covers.find({ x: 1, y: -1 }, ENEMY, { circle: FIELD, others: [] })).find((one) => one !== null)!;

  // Assert
  assert.ok(cover.low && cover.hide.y < CAR.y);
  assert.equal(covers.holds(cover, ENEMY), true);
  assert.equal(covers.holds(cover, { x: 0, y: -45 }), false);
});

test('Cover_OpenField_FindsNothing', () => {
  // Arrange
  const { covers } = createShelter({});

  // Act
  const cover = covers.find({ x: 0, y: 0 }, ENEMY, { circle: FIELD, others: [] });

  // Assert
  assert.equal(cover, null);
});

test('Fight_CarNearby_BotCrouchesBehindItAndShootsOnlyStanding', () => {
  // Arrange
  const yard = createYard({ round: describeRound({ camp: FIELD, zone: { stage: 1, from: FIELD, to: FIELD, since: 1e8, until: 1e9, harm: 1 } }) });
  Object.assign(yard.game, { mode: 'walk' });
  Object.assign(yard.game.player, { x: 0, y: 30, eyeHeight: 1.87 });
  yard.receive({ type: 'cars', cars: [CAR] });
  yard.run(4);
  yard.herd({ id: 1, weapon: 'rifle', x: 0, y: 0 });
  const [stances, shooting] = [new Set<string>(), new Set<string>()];
  let shots = 0;

  // Act
  yard.run(25, () => {
    const { stance } = yard.bots.bots.get(1)!;
    stances.add(stance);
    if (yard.sent.botShoot.length > shots) shooting.add(stance);
    shots = yard.sent.botShoot.length;
  });

  // Assert
  assert.deepEqual([...stances].sort(), ['crouch', 'stand']);
  assert.deepEqual([...shooting], ['stand']);
});

test('HitChance_SameShot_HumanIsHitMoreOftenThanBot', () => {
  // Arrange
  const shot = { weapon: 'rifle' as const, skill: 1, distance: 25, speed: 4.6, pace: 0, aimed: 1500 };

  // Act
  const [human, bot] = [true, false].map((value) => hitChance({ ...shot, human: value }));

  // Assert
  assert.ok(human > bot * 1.8);
});

test('Charge_PersonBesideTheRoad_BotLeavesRoadAndHitsHim', () => {
  // Arrange
  const street = createRoadside();
  let hit = false;

  // Act
  street.run(12, () => (hit ||= street.isHit()));

  // Assert
  assert.equal(hit, true);
});

test('Charge_HealthyPerson_OneHitDoesNotKill', () => {
  // Arrange
  const street = createRoadside();
  let fastest = 0;

  // Act
  street.run(12, () => {
    const { ride } = street.own();
    if (street.isHit() && ride) fastest = Math.max(fastest, Math.hypot(ride.vx, ride.vy));
  });

  // Assert
  assert.ok(fastest > 5 && fastest < 16, `${fastest}`);
});

test('Charge_PersonBehindHouse_BotDoesNotLeaveTheRoad', () => {
  // Arrange
  const street = createRoadside({ houses: [[9, -60, 14, 70]] });
  Object.assign(street.game.player, { x: 20, y: 30 });
  let aside = 0;

  // Act
  street.run(8, () => street.own().mode === 'car' && (aside = Math.max(aside, Math.abs(street.own().x))));

  // Assert
  assert.ok(aside < 8, `${aside}`);
});

const crateAt = (x: number, y: number) => ({ column: 2000 + Math.floor(x / 50), row: 2000 + Math.floor(y / 50), x, y, pack: { ...NOTHING, weapons: ['rifle' as const] } });
const CLOSING = describeRound({ camp: FIELD, zone: { stage: 1, from: FIELD, to: { x: 0, y: 200, radius: 60 }, since: 0, until: 30_000, harm: 1 } });

test('Goal_UnarmedAndCircleCloses_GoesForGunInsideNewCircle', () => {
  // Arrange
  const yard = createYard({ round: CLOSING, crates: [crateAt(0, -40), crateAt(0, 190)] });
  yard.run(15);

  // Act
  yard.herd({ id: 1 });
  yard.run(1);

  // Assert
  const { goal } = yard.bots.bots.get(1)!;
  assert.deepEqual([goal!.kind, goal!.y], ['crate', 190]);
});

test('Goal_CrateHasNoRoad_UnarmedGoesToNext', () => {
  // Arrange
  const [island, near] = [crateAt(0, 38), crateAt(0, -70)];
  const yard = createYard({ town: { ponds: [[-200, 10, 200, 26]] }, crates: [island, near] });
  yard.run(4);

  // Act
  yard.herd({ id: 1 });
  yard.run(25);

  // Assert
  assert.deepEqual(yard.sent.botLift[0].values[1], { number: 2, pack: near.pack, left: 'empty' });
});

test('Goal_ArmedNextToUnarmed_LeavesCrateToHim', () => {
  // Arrange
  const yard = createYard({ round: describeRound({ phase: 'fight' }), crates: [crateAt(0, 30)] });
  yard.run(4);

  // Act
  yard.herd({ id: 1, weapon: 'pistol', y: 20 }, { id: 2, y: -20, x: 40, yaw: Math.PI });
  yard.run(0.5);

  // Assert
  assert.notEqual(yard.bots.bots.get(1)!.goal?.kind, 'crate');
  assert.equal(yard.bots.bots.get(2)!.goal?.kind, 'crate');
});

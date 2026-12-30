import assert from 'node:assert/strict';
import { test } from 'node:test';

import { createPoliceStand } from '../support/police-stand.ts';
import type { Cop } from '../support/police-stand.ts';

type Stand = Awaited<ReturnType<typeof createPoliceStand>>;

/** как стоял новый полицейский относительно игрока; gaps: расстояния до остальных */
interface Arrival {
  time: number;
  away: number;
  ahead: number;
  side: number;
  gaps: number[];
}

const AROUND = [
  { left: -12, right: 12, low: 9, high: 12 },
  { left: -12, right: 12, low: -12, high: -9 },
  { left: -12, right: -9, low: -12, high: 12 },
  { left: 9, right: 12, low: -12, high: 12 },
];

/** Каждый новый полицейский в момент появления. */
const watchArrivals = (stand: Stand, seconds: number) => {
  const [known, arrivals] = [new Set(), []] as [Set<Cop>, Arrival[]];
  stand.run(seconds, (time) => {
    for (const cop of stand.cops()) {
      if (known.has(cop)) continue;
      known.add(cop);
      const { x, y } = stand.player;
      arrivals.push({ time, away: stand.distance(cop), ahead: cop.y - y, side: cop.x - x, gaps: stand.alive().filter((other) => other !== cop).map((other) => Math.hypot(other.x - cop.x, other.y - cop.y)) });
    }
  });
  return arrivals;
};

test('Arrival_AfterFirstCrime_TakesThreeSeconds', async () => {
  // Arrange
  const stand = await createPoliceStand();
  stand.attack('person');

  // Act
  const [first] = watchArrivals(stand, 10);

  // Assert
  assert.ok(first.time > 2.9 && first.time < 3.5, `${first.time}`);
});

test('Arrival_CrimeWhileWanted_DoesNotDelayPolice', async () => {
  // Arrange
  const stand = await createPoliceStand();
  stand.attack('person');
  stand.run(2);

  // Act
  stand.attack('person');
  const [first] = watchArrivals(stand, 10);

  // Assert
  assert.ok(first.time < 1.5, `${first.time}`);
});

for (const [level, count] of [[1, 2], [2, 3], [3, 4], [4, 5], [5, 6]])
  test(`Arrival_With${level}Stars_Brings${count}Police`, async () => {
    // Arrange
    const stand = await createPoliceStand();
    stand.wantedLevel(level);
    let most = 0;

    // Act
    stand.run(20, () => (most = Math.max(most, stand.alive().length)));

    // Assert
    assert.equal(most, count);
    assert.equal(stand.alive().length, count);
  });

test('Arrival_NoCrime_BringsNobody', async () => {
  // Arrange
  const stand = await createPoliceStand();

  // Act
  stand.run(10);

  // Assert
  assert.equal(stand.cops().length, 0);
  assert.equal(stand.game.sceneManager.entries.length, 0);
});

test('Arrival_OpenGround_IsBehindPlayerNotCloseAndApart', async () => {
  // Arrange
  const stand = await createPoliceStand();
  stand.wantedLevel(5);

  // Act
  const arrivals = watchArrivals(stand, 12);

  // Assert
  assert.equal(arrivals.length, 6);
  for (const { away, ahead, gaps } of arrivals) {
    assert.ok(away > 20 && away < 60, `${away}`);
    assert.ok(ahead / away <= 0.46, `${ahead / away}`);
    assert.ok(gaps.every((gap: number) => gap > 4.8), `${gaps}`);
  }
});

test('Arrival_PlayerLooksEast_IsNotInEast', async () => {
  // Arrange
  const stand = await createPoliceStand();
  stand.player.yaw = Math.PI / 2;
  stand.wantedLevel(5);

  // Act
  const arrivals = watchArrivals(stand, 12);

  // Assert
  assert.ok(arrivals.every(({ side, away }) => side / away <= 0.46));
});

test('Arrival_ViewClosedByWalls_CanBeAhead', async () => {
  // Arrange
  const stand = await createPoliceStand();
  stand.town.blind = true;
  stand.wantedLevel(5);

  // Act
  const arrivals = watchArrivals(stand, 8);

  // Assert
  assert.ok(arrivals.some(({ ahead, away }) => ahead / away > 0.5));
});

test('Arrival_PlayerInClosedYard_BringsNobody', async () => {
  // Arrange
  const stand = await createPoliceStand({ walls: AROUND });
  stand.attack('person');

  // Act
  stand.run(12);

  // Assert
  assert.equal(stand.cops().length, 0);
});

test('Arrival_PlayerHiddenForEightSeconds_StopsReinforcement', async () => {
  // Arrange
  const stand = await createPoliceStand();
  stand.town.blind = true;
  stand.attack('person');
  stand.run(9);
  const [first, second] = stand.alive();

  // Act
  for (const cop of [first, second]) stand.kill(cop).buried = true;
  stand.run(6);

  // Assert
  assert.equal(stand.police.state.level, 1);
  assert.equal(stand.cops().length, 0);
});

const besieged = async (level: number) => {
  const stand = await createPoliceStand();
  stand.wantedLevel(level);
  stand.run(20);
  return stand;
};

for (const [level, delay] of [[1, 4.4], [5, 2]])
  test(`KilledCop_With${level}Stars_IsReplacedAfter${delay}Seconds`, async () => {
    // Arrange
    const stand = await besieged(level);
    const count = stand.alive().length;
    stand.kill(stand.alive()[0]);
    stand.run(0.1);

    // Act
    const waited = stand.runUntil(() => stand.alive().length === count);

    // Assert
    assert.ok(waited > delay - 0.2 && waited < delay + 1, `${waited}`);
  });

test('KilledCop_StopsMovingAndStaysOnGround', async () => {
  // Arrange
  const stand = await besieged(1);
  const [cop] = stand.alive();
  stand.standOff(cop, 24);
  stand.kill(cop);
  stand.run(0.1);
  const [x, y] = [cop.x, cop.y];

  // Act
  stand.run(3);

  // Assert
  assert.equal(cop.down, true);
  assert.deepEqual([cop.x, cop.y], [x, y]);
  assert.ok(stand.figure(cop).height > -1);
});

test('KilledCop_BodyBuried_LeavesSquad', async () => {
  // Arrange
  const stand = await besieged(1);
  const [cop] = stand.alive();
  const body = stand.kill(cop);
  stand.run(0.1);

  // Act
  body.buried = true;
  stand.run(0.1);

  // Assert
  assert.equal(stand.cops().includes(cop), false);
  assert.ok(stand.figure(cop).height < -50);
  assert.equal(stand.town.people.fallen.size, 0);
});

test('KilledCop_BodyForgottenByPeople_LeavesSquad', async () => {
  // Arrange
  const stand = await besieged(1);
  const [cop] = stand.alive();
  stand.kill(cop);
  stand.run(0.1);

  // Act
  stand.town.people.fallen.clear();
  stand.run(0.1);

  // Assert
  assert.equal(stand.cops().includes(cop), false);
});

const sixBodies = async () => {
  const stand = await besieged(5);
  for (const cop of stand.alive()) Object.assign(cop, { x: stand.player.x + cop.slot, y: stand.player.y + 5 });
  for (const cop of stand.alive()) stand.kill(cop);
  return stand;
};

test('Reinforcement_BodiesInView_FillsOnlyTwoFreeFigures', async () => {
  // Arrange
  const stand = await sixBodies();

  // Act
  stand.run(12);

  // Assert
  assert.equal(stand.cops().length, 8);
  assert.equal(stand.alive().length, 2);
});

test('Reinforcement_BodiesOutOfView_ReusesTheirFigures', async () => {
  // Arrange
  const stand = await sixBodies();
  stand.run(12);

  // Act
  Object.assign(stand.player, { y: stand.player.y + 22 });
  stand.run(12);

  // Assert
  assert.equal(stand.alive().length, 6);
});

test('FarCop_MoreThan116MetresAway_Disappears', async () => {
  // Arrange
  const stand = await besieged(1);
  const before = stand.alive();

  // Act
  stand.player.x += 200;
  stand.run(0.1);

  // Assert
  assert.equal(stand.cops().some((cop) => before.includes(cop)), false);
});

test('Scene_UnloadedByEngine_ClearsPolice', async () => {
  // Arrange
  const stand = await besieged(1);
  const before = stand.cops();

  // Act
  stand.game.sceneManager.entries[0].stage = null;
  stand.run(0.02);

  // Assert
  assert.equal(stand.cops().some((cop) => before.includes(cop)), false);
});

test('OpenMenu_WhilePoliceAttack_FreezesPolice', async () => {
  // Arrange
  const stand = await besieged(1);
  const places = () => stand.alive().map(({ x, y, yaw, cooldown }) => [x, y, yaw, cooldown]);
  const before = places();
  stand.document.body.classList.add('mapon');

  // Act
  stand.run(3);

  // Assert
  assert.deepEqual(places(), before);
});

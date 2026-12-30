import assert from 'node:assert/strict';
import { before, test } from 'node:test';

import { NOTHING } from '../../src/weapon/pack.ts';
import { createSeat } from '../../src/drover/seat.ts';
import { createYardGame, describeRound } from '../support/bots-yard.ts';
import type { createLink } from '../../src/net/link.ts';
import type { BotStep, ServerMessage, Welcome } from '../../src/net/protocol.ts';
import type { Town } from '../../src/drover/town.ts';

const FIELD = { x: 0, y: 0, radius: 200 };
const WELCOME = { type: 'welcome', id: 65535, time: 5000, tick: 50, people: [], city: [], crates: [] } as ServerMessage & Welcome;

const createStand = () => {
  const state = { ready: false, now: 0, pings: 0 };
  const told: BotStep[][] = [];
  let receive: (message: ServerMessage) => void = () => {};
  const connect = (({ onMessage }: { onMessage: typeof receive }) => {
    receive = onMessage;
    return { get ready() { return state.ready; }, ping: () => state.pings++, lead: (bots: BotStep[]) => told.push(bots) };
  }) as unknown as typeof createLink;
  const town = { game: { ...createYardGame({}), mode: 'plane' }, world: { trace: () => ({ surface: null }) } } as unknown as Town;
  const seat = createSeat({ url: '', town, connect, local: () => state.now });
  return {
    seat, state, told,
    receive: (message: ServerMessage) => receive(message),
    run(seconds: number) {
      for (const until = state.now + seconds * 1000; state.now < until; state.now += 16) seat.step();
    },
  };
};

let stand: ReturnType<typeof createStand>;

before(() => {
  stand = createStand();
});

test('Seat_NoBattleYet_IsSilent', () => {
  // Act
  stand.run(2);

  // Assert
  assert.deepEqual([stand.told.length, stand.state.pings], [0, 0]);
});

test('Seat_BattleWithoutBots_KeepsTellingItIsAlive', () => {
  // Arrange
  stand.state.ready = true;
  stand.receive(WELCOME);
  stand.receive({ ...describeRound({ camp: FIELD, zone: { stage: 1, from: FIELD, to: FIELD, since: 1e8, until: 1e9, harm: 1 } }) } as ServerMessage);

  // Act
  stand.run(3);

  // Assert
  assert.ok(stand.told.length >= 6);
  assert.ok(stand.told.every((bots) => bots.length === 0));
});

test('Seat_GotHerd_TellsAboutBotsTwentyTimesPerSecond', () => {
  // Arrange
  const motion = { at: 0, mode: 'walk', stance: 'stand', weapon: 'empty', x: 0, y: 0, height: 0.15, yaw: 0, pitch: 0, vx: 0, vy: 0, spin: 0 } as const;
  stand.receive({ type: 'herd', bots: [{ id: 3, health: 100, motion, pack: NOTHING }] });
  stand.told.length = 0;

  // Act
  stand.run(2);

  // Assert
  const steps = stand.told.filter((bots) => bots.length).length;
  assert.ok(steps > 25 && steps <= 41, `${steps}`);
});

test('Seat_ServerRefuses_Stops', () => {
  assert.throws(() => stand.receive({ type: 'refused', reason: 'version' }));
});

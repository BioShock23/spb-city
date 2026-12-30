import assert from 'node:assert/strict';
import { test } from 'node:test';

import { createPeers } from '../../src/net/peers.ts';
import type { Motion, ServerMessage } from '../../src/net/protocol.ts';

const motion = (at: number, x: number) => ({ at, mode: 'walk', x, y: 0, height: 0, yaw: 0, pitch: 0, vx: 0, vy: 0, spin: 0 }) as Motion;
const enter = () => {
  const peers = createPeers();
  peers.receive({ type: 'welcome', id: 1, people: [{ id: 2, name: 'Аня' }] } as unknown as ServerMessage);
  return peers;
};

test('Receive_JoinAndLeave_KeepsRosterAndTellsNews', () => {
  const peers = enter();
  assert.equal(peers.receive({ type: 'joined', id: 3, name: 'Боря' } as unknown as ServerMessage), 'Боря в игре');
  assert.equal(peers.online, 2);
  assert.equal(peers.receive({ type: 'left', id: 2 }), 'Аня уходит');
  assert.equal(peers.online, 1);
});

test('Receive_BotJoins_IsNoNews', () => {
  // Arrange
  const peers = enter();

  // Act
  const news = peers.receive({ type: 'joined', id: 3, name: 'Боря', bot: true, kills: 0 });

  // Assert
  assert.equal(news, null);
  assert.equal(peers.name(3), 'Боря');
});

test('Step_NeighborMovesAndDisappears_FollowsSnapshots', () => {
  const peers = enter();
  for (const at of [1000, 1050, 1100]) peers.receive({ type: 'snapshot', neighbors: [{ id: 2, health: 100, motion: motion(at, (at - 1000) / 250) }] } as unknown as ServerMessage);
  peers.step(1120, 0.016);
  const [peer] = peers.step(1170, 0.05);
  assert.deepEqual([peer.id, peer.name], [2, 'Аня']);
  assert.ok(peer.pace > 1 && peer.phase > 0);
  peers.receive({ type: 'snapshot', neighbors: [] } as unknown as ServerMessage);
  assert.deepEqual(peers.step(1200, 0.016), []);
});

test('Wanted_Neighbors_OnlyAliveOnGroundWithStarsAreListed', () => {
  // Arrange
  const wantedWith = (health: number, mode: string, stars: number) => {
    const peers = enter();
    peers.receive({ type: 'snapshot', neighbors: [{ id: 2, health, stars, motion: { ...motion(1000, 8), mode } }] } as unknown as ServerMessage);
    peers.step(1200, 0.016);
    return peers.wanted();
  };

  // Act
  const lists = [wantedWith(100, 'walk', 1), wantedWith(100, 'walk', 0), wantedWith(0, 'walk', 1), wantedWith(100, 'fly', 1)];

  // Assert
  assert.deepEqual(lists, [[{ id: 2, x: 8, y: 0, eyes: 1.72, mode: 'walk', yaw: 0, vx: 0, vy: 0, speed: 0 }], [], [], []]);
});

test('Marks_OwnDotIsSkipped_NearOnesAreExact', () => {
  const peers = enter();
  peers.receive({ type: 'overview', dots: [{ id: 1, mode: 'walk', x: 0, y: 0 }, { id: 2, mode: 'walk', x: 1, y: 0 }, { id: 3, mode: 'car', x: 900, y: 0 }] });
  peers.receive({ type: 'snapshot', neighbors: [{ id: 2, health: 100, motion: motion(1000, 8) }] } as unknown as ServerMessage);
  peers.step(1200, 0.016);
  assert.deepEqual(peers.marks().map(({ id, x }) => [id, x]), [[2, 8], [3, 900]]);
});

test('Receive_WelcomeAfterReconnect_ForgetsOldWorld', () => {
  const peers = enter();
  peers.receive({ type: 'snapshot', neighbors: [{ id: 2, health: 100, motion: motion(1000, 8) }] } as unknown as ServerMessage);
  peers.receive({ type: 'welcome', id: 5, people: [] } as unknown as ServerMessage);
  assert.equal(peers.online, 0);
  assert.deepEqual(peers.step(1200, 0.016), []);
});

test('Step_NeighborDies_CountsTimeSinceDeath', () => {
  const peers = enter();
  const tell = (health: number, at: number) => peers.receive({ type: 'snapshot', neighbors: [{ id: 2, health, motion: motion(at, 0) }] } as unknown as ServerMessage);
  tell(30, 1000);
  assert.equal(peers.step(1100, 0.1)[0].dead, 0);
  tell(0, 1100);
  peers.step(1200, 0.1);
  assert.equal(peers.step(1300, 0.1)[0].dead, 0.2);
  tell(100, 1200);
  assert.equal(peers.step(1400, 0.1)[0].dead, 0);
});

test('Step_NeighborSlides_SinksSmoothlyAndEyesGoDown', () => {
  // Arrange
  const peers = enter();
  const sliding = (at: number) => ({ type: 'snapshot', neighbors: [{ id: 2, health: 100, stars: 1, motion: { ...motion(at, 0), stance: 'slide' } }] });
  for (const at of [1000, 1050]) peers.receive(sliding(at) as unknown as ServerMessage);

  // Act
  const [early] = peers.step(1170, 1 / 60);
  for (let i = 0; i < 60; i++) peers.step(1170, 1 / 60);
  const [late] = peers.step(1170, 1 / 60);

  // Assert
  assert.ok(early.lowered! > 0 && early.lowered! < 0.2);
  assert.ok(Math.abs(late.lowered! - 0.86) < 0.01 && late.sliding! > 0.99);
  assert.ok(Math.abs(peers.wanted()[0].eyes - 0.86) < 0.01);
});

test('Receive_WelcomeBackWithItselfAmongPeople_CountsOnlyOthers', () => {
  // Arrange
  const peers = createPeers();

  // Act
  peers.receive({ type: 'welcome', id: 1, back: true, people: [{ id: 1, name: 'Я' }, { id: 2, name: 'Аня' }] } as unknown as ServerMessage);

  // Assert
  assert.equal(peers.online, 1);
});

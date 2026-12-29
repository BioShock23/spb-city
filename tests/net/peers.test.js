import assert from 'node:assert/strict';
import { test } from 'node:test';

import { createPeers } from '../../src/net/peers.js';

const motion = (at, x) => ({ at, mode: 'walk', x, y: 0, height: 0, yaw: 0, pitch: 0, vx: 0, vy: 0, spin: 0 });
const enter = () => {
  const peers = createPeers();
  peers.receive({ type: 'welcome', id: 1, people: [{ id: 2, name: 'Аня' }] });
  return peers;
};

test('Receive_JoinAndLeave_KeepsRosterAndTellsNews', () => {
  const peers = enter();
  assert.equal(peers.receive({ type: 'joined', id: 3, name: 'Боря' }), 'Боря в игре');
  assert.equal(peers.online, 2);
  assert.equal(peers.receive({ type: 'left', id: 2 }), 'Аня уходит');
  assert.equal(peers.online, 1);
});

test('Step_NeighborMovesAndDisappears_FollowsSnapshots', () => {
  const peers = enter();
  for (const at of [1000, 1050, 1100]) peers.receive({ type: 'snapshot', neighbors: [{ id: 2, motion: motion(at, (at - 1000) / 250) }] });
  peers.step(1120, 0.016);
  const [peer] = peers.step(1170, 0.05);
  assert.deepEqual([peer.id, peer.name], [2, 'Аня']);
  assert.ok(peer.pace > 1 && peer.phase > 0);
  peers.receive({ type: 'snapshot', neighbors: [] });
  assert.deepEqual(peers.step(1200, 0.016), []);
});

test('Marks_OwnDotIsSkipped_NearOnesAreExact', () => {
  const peers = enter();
  peers.receive({ type: 'overview', dots: [{ id: 1, mode: 'walk', x: 0, y: 0 }, { id: 2, mode: 'walk', x: 1, y: 0 }, { id: 3, mode: 'car', x: 900, y: 0 }] });
  peers.receive({ type: 'snapshot', neighbors: [{ id: 2, motion: motion(1000, 8) }] });
  peers.step(1200, 0.016);
  assert.deepEqual(peers.marks().map(({ id, x }) => [id, x]), [[2, 8], [3, 900]]);
});

test('Receive_WelcomeAfterReconnect_ForgetsOldWorld', () => {
  const peers = enter();
  peers.receive({ type: 'snapshot', neighbors: [{ id: 2, motion: motion(1000, 8) }] });
  peers.receive({ type: 'welcome', id: 5, people: [] });
  assert.equal(peers.online, 0);
  assert.deepEqual(peers.step(1200, 0.016), []);
});

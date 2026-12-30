import assert from 'node:assert/strict';
import { test } from 'node:test';

import { createTrack, predict } from '../../src/net/track.ts';
import type { Motion } from '../../src/net/protocol.ts';

const FRAME = 1000 / 60;
const motion = (at: number, rest = {}) => ({ at, mode: 'walk', x: 0, y: 0, height: 0, yaw: 0, pitch: 0, vx: 0, vy: 0, spin: 0, ...rest }) as Motion;
const near = (actual: number, expected: number, limit: number) => assert.ok(Math.abs(actual - expected) <= limit, `${actual} вместо ${expected}`);

/** Машина едет по кругу, положения приходят раз в 50 мс с задержкой. Возвращает ошибки и рывки показа по кадрам. */
const follow = (path: (at: number) => Motion, { delay = 60, until = 4000 } = {}) => {
  const track = createTrack();
  const shown: (Motion & { now: number })[] = [];
  let sent = 0;
  for (let now = 0; now < until; now += FRAME) {
    for (; sent + delay <= now; sent += 50) track.push(path(sent));
    if (now > 500) shown.push({ now, ...track.show(now, FRAME / 1000) });
  }
  return shown;
};

const circle = (radius: number, speed: number) => (at: number) => {
  const [spin, turn] = [speed / radius, (speed / radius) * (at / 1000)];
  return motion(at, { mode: 'car', x: -radius * Math.cos(turn), y: radius * Math.sin(turn), yaw: turn, vx: speed * Math.sin(turn), vy: speed * Math.cos(turn), spin });
};

test('Show_CarOnBend_IsDrawnWhereItIsNow', () => {
  const path = circle(40, 20);
  for (const { now, x, y } of follow(path)) {
    const real = path(now);
    near(Math.hypot(x - real.x, y - real.y), 0, 0.05);
  }
});

test('Show_CarBrakesSuddenly_ReturnsWithoutJump', () => {
  const path = (at: number) => motion(at, { mode: 'car', y: Math.min(at, 2000) * 0.025, vy: at < 2000 ? 25 : 0 });
  const shown = follow(path);
  for (let i = 1; i < shown.length; i++) near(shown[i].y - shown[i - 1].y, 0, 0.6);
  near(shown.at(-1)!.y, 50, 0.01);
});

test('Show_Walker_FollowsExactPathSlightlyLate', () => {
  const path = (at: number) => motion(at, { x: Math.sin(at / 300), y: at * 0.004, vy: 4 });
  for (const { now, x } of follow(path)) near(x, Math.sin((now - 120) / 300), 0.01);
});

test('Show_WalkerStartsAfterLongRest_DoesNotSlideDuringRest', () => {
  const track = createTrack();
  track.push(motion(1000));
  track.push(motion(1500, { x: 0.2 }));
  assert.equal(track.show(1000 + 120 + 300, 0.016).x, 0);
});

test('Show_WalkerTurnsThroughPi_TakesShortWay', () => {
  const track = createTrack();
  track.push(motion(1000, { yaw: 3.1 }));
  track.push(motion(1050, { yaw: -3.1 }));
  near(track.show(1025 + 120, 0.016).yaw, Math.PI, 0.01);
});

test('Show_TeleportOrChangeOfMode_AppearsAtOnce', () => {
  for (const change of [{ x: 500 }, { x: 3, mode: 'car' }]) {
    const track = createTrack();
    track.push(motion(1000));
    track.push(motion(1050, change));
    assert.equal(track.show(1050, 0.016).x, change.x);
  }
});

test('Push_StaleMotion_IsIgnored', () => {
  const track = createTrack();
  track.push(motion(1000, { x: 1 }));
  track.push(motion(900, { x: 7 }));
  assert.equal(track.show(1200, 0.016).x, 1);
});

test('Predict_ConnectionLost_StopsAfterShortWhile', () => {
  assert.equal(predict(motion(0, { vx: 10 }), 60000).x, 4);
});

test('Show_CarShovedHere_FliesAtOnceAndMeetsOwnersReplySmoothly', () => {
  // Arrange
  const REPLY = 200;
  const path = (at: number) => motion(at, { mode: 'car', y: Math.max(0, at - 1000) * 0.008, vy: at > 1000 ? 8 : 0 });
  const track = createTrack();
  track.push(path(500));
  track.show(1000, FRAME / 1000);

  // Act
  track.nudge({ x: 0, y: 8, spin: 0 });
  const shown: Motion[] = [];
  let sent = 950;
  for (let now = 1000; now < 3000; now += FRAME) {
    for (; sent + REPLY <= now; sent += 50) track.push(path(sent));
    shown.push(track.show(now, FRAME / 1000));
  }

  // Assert
  assert.equal(shown[1].vy, 8);
  assert.ok(shown.every(({ vy }) => vy <= 8));
  assert.ok(shown[6].y > 0.7, `${shown[6].y}`);
  for (let i = 1; i < shown.length; i++) {
    const step = shown[i].y - shown[i - 1].y;
    assert.ok(step > -0.05 && step < 0.4, `${i}: ${step}`);
  }
  near(shown.at(-1)!.y, 16, 0.2);
});

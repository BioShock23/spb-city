// node --test scripts/drive.test.mjs — planar motion without the renderer or city.
import assert from 'node:assert/strict';
import test from 'node:test';
import type { Drivetrain } from './drive-sim.ts';
import { degrees, partial, simulation } from './drive-sim.ts';

const { abs } = Math;

test('ordinary launch, gentle turning, braking and reverse', () => {
  const { run, car } = simulation();
  const straight = run(6, 1);
  assert.ok(straight.every(r => r.yaw === 0 && r.slipRear === 0));
  assert.ok(car.speed > 15 && car.gear > 1);
  assert.ok(run(3, partial, 0.45).every(r => abs(r.angle) < 10 && r.kick === 0));
  assert.equal(run(6, 0, 0, { brake: 1 }).at(-1)!.speed, 0);
  run(1, 1, 0, { reverse: true });
  assert.ok(car.gear === -1 && car.speed < -1);
});

test('classic pedal response, acceleration and braking distances on a flat road', (t) => {
  const { run } = simulation();
  const launch = run(18, 1);
  const rise = launch.find(r => r.thr >= 0.9)!.t;
  const release = run(1).find(r => r.thr <= 0.1)!.t;
  assert.ok(rise >= 0.35 && rise <= 0.5 && release >= 0.2 && release <= 0.3);
  t.diagnostic(`90% throttle in ${rise.toFixed(2)} s, back to 10% in ${release.toFixed(2)} s`);
  for (const [kph, targetTime, distance] of [[30, 3.1, 3.45], [50, 5, 9.2], [80, 10.3, 22.6], [100, 15.4, 34.5]] as [number, number, number][]) {
    const time = launch.find(r => r.speed * 3.6 >= kph)!.t;
    const stop = simulation({ kph }).run(5, 0, 0, { brake: 1 });
    const end = stop.at(-1)!;
    t.diagnostic(`0–${kph} in ${time.toFixed(2)} s, braking from ${kph} km/h in ${end.y.toFixed(2)} m`);
    assert.ok(abs(time - targetTime) < targetTime * 0.1);
    assert.ok(abs(end.y - distance) < distance * 0.1 && end.speed === 0 && end.x === 0);
  }
});

test('short keyboard corrections fit a narrow lane and sustained turns remain responsive', (t) => {
  for (const [kph, targetTrack] of [[30, 51], [50, 58], [70, 54], [80, 51], [90, 45], [100, 41]]) {
    const start = () => simulation({ kph }).run;
    const steer = start();
    const turn = steer(1, 0, 1);
    const reaction = turn.find(r => r.w * degrees > 10)!.t;
    const release = steer(1);
    // At speed the rack can cross zero between two samples to stop yaw.
    const center = release.find(r => r.st < 0.1 * turn.at(-1)!.st)!.t;
    assert.ok(abs(release.find(r => r.t >= .25)!.w) < .25 * turn.at(-1)!.w);
    assert.ok(abs(release.at(-1)!.st) * degrees < .2 && abs(release.at(-1)!.w) * degrees < 2.5);
    const tap = start();
    const lock = tap(0.1, 0, 1).at(-1)!.st * degrees;
    const offset = tap(0.9).at(-1)!.x;
    t.diagnostic(`${kph} km/h, 100 ms tap: ${lock.toFixed(2)}° steer, ${offset.toFixed(2)} m at 1 s. Held: track ${turn.at(-1)!.track.toFixed(1)}° in 1 s, 10°/s at ${reaction.toFixed(2)} s, centered in ${center.toFixed(2)} s`);
    assert.ok(offset > 0.2 && offset < 0.35 && lock > 1.5 && lock < 5.5);
    assert.ok(abs(turn.at(-1)!.track - targetTrack) < 3 && reaction < 0.25 && center < 0.25);
    const correct = start();
    correct(0.1, 0, 1);
    correct(0.3);
    correct(0.1, 0, -1);
    const lane = correct(3);
    // Project the whole body into a 2.8 m lane, including the overhang in yaw.
    assert.ok(lane.every(r => abs(r.x) + 0.825 + 2.09 * abs(Math.sin(r.yaw / degrees)) < 1.4));
    assert.ok(abs(lane.at(-1)!.yaw) < 0.1 && abs(lane.at(-1)!.x) < 0.2);
  }
});

test('road-speed throttle and steering alone do not start a power slide', (t) => {
  for (const kph of [30, 50, 80]) {
    const roll = () => simulation({ kph }).run;
    const normal = roll()(2, 1, 1);
    const peak = Math.max(...normal.map(r => abs(r.angle)));
    t.diagnostic(`${kph} km/h, peak sideslip over 2 s: ${peak.toFixed(2)}°`);
    assert.ok(peak < 6 && normal.every(r => r.spin === 0));
    for (const grip of [0.78, 0.58]) {
      assert.ok(roll()(3, 1, -1, { grip }).every(r => abs(r.angle) < 10 && r.spin === 0));
    }
  }
  assert.ok(simulation().run(6, partial, 1).every(r => r.spin === 0));
  for (const extra of [{ handbrake: true }, { clutch: true }]) {
    const { run } = simulation({ kph: 50 });
    const arc = [...run(0.35, 1, 1, extra), ...run(2, partial, 1)];
    assert.ok(arc.at(-1)!.angle < -20 && arc.every((r, i) => !i || abs(r.angle - arc[i - 1].angle) < 2));
    const coast = run(2);
    assert.ok(coast.slice(-100).every(r => abs(r.angle) < 3 && abs(r.w) < 0.1 && r.speed > 5));
  }
});

test('a brief handbrake rotates the car off throttle and leaves room to recover', (t) => {
  for (const kph of [30, 50, 70]) {
    const { run } = simulation({ kph });
    const lock = run(0.1, 0, 1, { handbrake: true });
    assert.ok(lock.every(r => r.slipRear > 0.9));
    const entry = run(0.5, 0, 1);
    const end = entry.at(-1)!;
    t.diagnostic(`${kph} km/h at entry, after 600 ms: yaw ${end.yaw.toFixed(1)}°, sideslip ${end.angle.toFixed(1)}°, ${(end.speed * 3.6).toFixed(1)} km/h`);
    assert.ok(end.yaw > 20 && end.yaw < 45 && end.angle < -10 && end.angle > -25);
    assert.ok(end.speed * 3.6 > kph - 7 && end.speed * 3.6 < kph);
    const exit = run(2);
    assert.ok(exit.slice(90).every(r => abs(r.angle) < 3 && abs(r.w) < 0.1 && r.speed > 3));

    const counter = simulation({ kph }).run;
    counter(0.1, 0, 1, { handbrake: true });
    counter(0.3, 0, 1);
    assert.ok(counter(0.4, 0, -1).at(-1)!.st < 0);
    const aligned = counter(0.4).at(-1)!;
    assert.ok(abs(aligned.angle) < 2 && aligned.yaw < exit.at(-1)!.yaw - 5);
  }
});

test('a sub-step handbrake tap matches 100 ms of lock across frame schedules and directions', () => {
  const replay = (frames: number[], sign: number, duration: number) => {
    const { run, car } = simulation({ frames, kph: 50 });
    run(duration, 0, sign, { handbrake: true });
    const end = run(0.6 - duration, 0, sign).at(-1)!;
    assert.equal(car.isHandbrakeOn, 0);
    return [sign * end.yaw, sign * end.angle, end.speed];
  };
  const reference = replay([0.01], 1, 0.1);
  for (const frames of [[0.05], [1 / 60], [1 / 144], [0.004, 0.021, 0.013, 0.062]]) {
    replay(frames, -1, 0.004).forEach((value, i) => assert.ok(abs(value - reference[i]) < 1e-6));
  }
  const { run, drive, car } = simulation({ kph: 50 });
  run(0.004, 0, 1, { handbrake: true });
  drive.reset();
  assert.ok(run(0.1).every(r => r.slipRear === 0 && r.yaw === 0));
  run(0.25, 0, 0, { handbrake: true });
  assert.equal(car.isHandbrakeOn, 1);
  assert.ok(run(0.5, 1).every(r => r.yaw === 0 && r.spin === 0 && r.slipRear === 0));
  assert.equal(car.isHandbrakeOn, 0);
});

test('both drivetrains can initiate with the rear brake, only RWD sustains on power', () => {
  for (const drivetrain of ['rwd', 'fwd'] as Drivetrain[]) {
    const { run } = simulation({ kph: 50, drivetrain });
    const power = drivetrain === 'fwd' ? 0.68 : 1;
    run(0.1, power, 1, { handbrake: true });
    const arc = run(3, power * partial, 1);
    assert.ok(arc[49].angle < -12);
    assert.ok(drivetrain === 'fwd' ? abs(arc.at(-1)!.angle) < 5 : arc.at(-1)!.angle < -20);
  }
});

test('stock and RWD profiles retain symmetric tight donuts and stop without power', () => {
  for (const sign of [-1, 1]) {
    const { run } = simulation({ drivetrain: sign > 0 ? 'rwd' : undefined });
    const circle = run(10, 1, sign);
    assert.ok(abs(sign * circle.at(-1)!.yaw - 765.8) < 2);
    assert.ok(circle.slice(300).every(r => -sign * r.angle > 35 && sign * r.w > 1 && r.speed < 6));
    const coast = run(12, 0, sign);
    assert.ok(coast.slice(-100).every(r => r.speed === 0 && r.w === 0));
  }
});

test('one clutch pulse survives a sub-step tap, holding the key cannot retrigger it', () => {
  const { run } = simulation();
  run(4, 1);
  run(0.004, partial, 1, { clutch: true });
  const tap = run(1.996, partial, 1);
  assert.ok(tap.some(r => r.kick > 0.4 && r.slipRear > 0.8));
  assert.ok(tap.slice(30).every(r => r.kick === 0));
  assert.ok(tap.at(-1)!.angle < -20);
  const held = run(2, partial, 1, { clutch: true });
  assert.ok(held.some(r => r.kick > 0));
  assert.ok(held.slice(30).every(r => r.kick === 0));
});

test('kick requires forward power, cannot steer a straight car, and cancels on lift or reset', () => {
  const { run, drive } = simulation();
  assert.ok(run(1, 1, 0, { clutch: true }).every(r => r.kick === 0));
  run(3, 1);
  assert.ok(run(0.2, 1, 0, { clutch: true }).every(r => r.yaw === 0));
  assert.ok(drive.state.kick > 0);
  assert.equal(run(0.01)[0].kick, 0);
  for (const extra of [{ reverse: true }, { brake: 1 }, { handbrake: true }]) {
    run(0.5, 1);
    assert.ok(run(0.2, 1, 0, { clutch: true, ...extra }).every(r => r.kick === 0));
  }
  run(0.5, 1);
  run(0.004, 1, 0, { clutch: true });
  drive.reset();
  assert.ok(run(0.5, 1).every(r => r.kick === 0));
});

test('sustained drift changes speed and radius without dropping grip abruptly', () => {
  const { run, accelerateTo } = simulation();
  accelerateTo(48);
  run(0.3, 1, 1, { handbrake: true });
  for (const [throttle, speed, radius] of [[partial, 10.8, 14.4], [0.55, 8.6, 9.4], [partial, 10.8, 14.4]]) {
    const arc = run(10, throttle, 1);
    assert.ok(arc.every(r => r.w > 0 && r.angle < -5));
    assert.ok(arc.slice(-400).every(r => r.angle < -20 && r.st < 0 &&
      abs(r.speed - speed) < 0.5 && abs(r.speed / r.w - radius) < 1));
  }
});

function links(sign: number, frames: number[]) {
  const { run, accelerateTo } = simulation({ drivetrain: 'rwd', frames });
  accelerateTo(58);
  run(0.2, partial, sign, { clutch: true });
  const wide = run(8, partial, sign);
  assert.ok(wide.filter(r => r.t > 6).every(r => abs(r.speed - 14.5) < 0.5 && abs(sign * r.speed / r.w - 24) < 1));
  const turns = [-sign, sign, -sign].map(side => {
    const rows = run(1.5, partial, side);
    const reversal = rows.find(r => side * r.angle < 0);
    assert.ok(reversal && reversal.t > 0.2 && reversal.t < 0.9);
    assert.ok(rows.every((r, i) => r.speed > 12 && abs(r.angle) < 40 &&
      (!i || abs(r.w - rows[i - 1].w) < 12 * (r.t - rows[i - 1].t) + 0.12)));
    assert.ok(side * rows.at(-1)!.angle < -20);
    return rows.at(-1)!;
  });
  const exit = run(2);
  assert.ok(exit.filter(r => r.t >= 1).every(r => abs(r.angle) < 3 && abs(r.w) < 0.1 && r.speed > 8));
  return [...turns, exit.at(-1)!].map(r => [r.speed, sign * r.yaw, sign * r.angle]);
}

test('linked turns are smooth, symmetric and repeatable across frame schedules', () => {
  const reference = links(1, [0.01]);
  for (const frames of [[0.05], [1 / 60], [1 / 144], [0.004, 0.021, 0.013, 0.062]]) {
    const replay = links(-1, frames);
    replay.forEach((point, i) => point.forEach((v, j) => assert.ok(abs(v - reference[i][j]) < 1e-6)));
  }
});

test('FWD drives the front tyres, keeps the rear handbrake and regains traction', () => {
  const { run } = simulation({ drivetrain: 'fwd' });
  run(4, 1);
  const pulse = run(0.2, partial, 0, { clutch: true });
  assert.ok(pulse.some(r => r.slipFront > 0.8 && r.slipRear < 0.05));
  assert.ok(run(4, partial, 1).every(r => abs(r.angle) < 15));
  assert.ok(run(0.35, partial, 1, { handbrake: true }).some(r => r.slipRear > 0.9));
  assert.ok(abs(run(3, partial, 0).at(-1)!.angle) < 2);
});

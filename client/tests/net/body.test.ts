import assert from 'node:assert/strict';
import { test } from 'node:test';

import { holdWeapon, towards } from '../../src/net/body/arms.ts';
import { deathPose } from '../../src/net/body/death.ts';
import { bendLeg, planLegs, settle } from '../../src/net/body/legs.ts';
import { courseOf, createBody, stepBody } from '../../src/net/body/motion.ts';
import { bodyPose } from '../../src/net/body/pose.ts';
import type { Body, Seen } from '../../src/net/body/motion.ts';

const FRAME = 1 / 60;
const LOW = { crouched: 0, sliding: 0 };
const { abs, cos, hypot, max, min, PI, sin } = Math;

const seen = (changes: Partial<Seen> = {}): Seen => ({ vx: 0, vy: 0, sink: 0, yaw: 0, mode: 'walk', stance: 'stand', kick: 0, health: 100, ...changes });

const move = (body: Body, seconds: number, changes: Partial<Seen>, watch: (body: Body) => void = () => {}) => {
  for (let i = 0; i < seconds * 60; i++) {
    stepBody(body, seen(changes), FRAME);
    watch(body);
  }
  return body;
};

const footOf = (body: Body) => planLegs(body, courseOf(body, body.yaw) - body.turn, LOW).feet[0]!;

for (const [name, vx, vy] of [['Walking', 0, 2], ['Running', 0, 6], ['Sidestepping', 3, 0], ['Backing', 0, -3]] as const)
  test(`Legs_${name}_PlantedFootStaysOnTheSpot`, () => {
    // Arrange
    const body = move(createBody(), 2, { vx, vy });
    const speeds: number[] = [];
    let before = footOf(body);

    // Act
    move(body, 6, { vx, vy }, () => {
      const foot = footOf(body);
      const [s, c] = [sin(body.turn), cos(body.turn)];
      const [dx, dz] = [-(foot.x - before.x) / FRAME, (foot.z - before.z) / FRAME];
      if (max(foot.y, before.y) < 0.0905 && abs(foot.toe) < 0.5 && abs(before.toe) < 0.5) speeds.push(hypot(vx + dx * c + dz * s, vy - dx * s + dz * c));
      before = foot;
    });

    // Assert
    assert.ok(speeds.length > 2, `${speeds.length}`);
    assert.ok(max(...speeds) < 0.25, `${max(...speeds)}`);
  });

for (const [name, vx, vy, most] of [['Strolling', 0, 1.2, 0.05], ['Walking', 0, 2, 0.05], ['Sidestepping', 2.5, 0, 0.06], ['Running', 0, 7, 0.06]] as const)
  test(`Hips_${name}_StayLevelAndLegsReachTheGround`, () => {
    // Arrange
    const body = move(createBody(), 2, { vx, vy });
    const [heights, gaps]: [number[], number[]] = [[], []];

    // Act
    move(body, 1.5, { vx, vy }, () => {
      const plan = planLegs(body, courseOf(body, body.yaw) - body.turn, LOW);
      const { feet, hips } = settle(plan.feet, plan.hips);
      heights.push(-hips.drop);
      gaps.push(...feet.map(({ x, y, z }, leg) => hypot(x - hips.shift - (leg ? -0.092 : 0.092), 0.92 - hips.drop - y, z) - 0.83));
    });

    // Assert
    assert.ok(max(...heights) - min(...heights) < most, `${max(...heights) - min(...heights)}`);
    assert.ok(max(...gaps) < 0.02, `${max(...gaps)}`);
  });

test('Hips_Strafing_TurnAlongTheWayWhileChestKeepsAiming', () => {
  // Arrange
  const body = createBody();

  // Act
  move(body, 1, { vx: 4 });
  const { pose } = bodyPose(body, { weapon: 'pistol', pitch: 0, kick: 0, ...LOW });

  // Assert
  assert.ok(body.turn > 0.9 && !body.backing);
  assert.ok(abs(pose.torso![1]! + (body.turn * 180) / PI) < 6);
});

test('Hips_GoingBack_StayTowardsTheEnemy', () => {
  // Arrange
  const body = createBody();

  // Act
  move(body, 1, { vy: -3 });

  // Assert
  assert.ok(body.backing && abs(body.turn) < 0.05);
});

test('Turn_OnTheSpot_FeetWaitThenStepAfterTheLook', () => {
  // Arrange
  const body = move(createBody(), 0.5, {});

  // Act
  move(body, 0.1, { yaw: 0.6 });
  const [glance, waits] = [body.turn, body.shuffling];
  move(body, 0.25, { yaw: 1.3 });
  const steps = body.shuffling;
  move(body, 2, { yaw: 1.3 });

  // Assert
  assert.ok(abs(glance + 0.6) < 0.01 && waits < 0.05);
  assert.ok(steps > 0.5);
  assert.ok(abs(body.turn) < 0.1 && body.shuffling < 0.05);
});

test('Landing_AfterFall_KneesGiveAndStraighten', () => {
  // Arrange
  const body = move(createBody(), 0.6, { sink: 6 });
  const flying = body.air;
  let deepest = 0;

  // Act
  move(body, 0.4, {}, () => (deepest = max(deepest, body.dip)));
  move(body, 1, {});

  // Assert
  assert.ok(flying > 0.9);
  assert.ok(deepest > 0.08, `${deepest}`);
  assert.ok(abs(body.dip) < 0.01 && body.air < 0.05);
});

test('Weapon_SprintingAndShooting_IsCarriedThenRaised', () => {
  // Arrange
  const body = move(createBody(), 2, { vy: 7 });
  const carried = body.ready;

  // Act
  move(body, 0.25, { vy: 7, kick: 1 });

  // Assert
  assert.ok(carried < 0.05 && body.ready > 0.9, `${carried} ${body.ready}`);
});

for (const weapon of ['rifle', 'mp9', 'pistol', 'barrett', 'akm', 'pp2000', 'svch'])
  test(`Hold_${weapon}_BothHandsAreWithinArmsReach`, () => {
    // Arrange
    const body = createBody();
    const shoulders = [[-0.2, 1.44, 0], [0.2, 1.44, 0]];

    // Act
    const reaches = [0, 1].flatMap((ready) => [-60, 0, 60].flatMap((lift) => {
      const { rightGrip, leftGrip } = holdWeapon(weapon, { ...body, ready }, [7, 20 * ready, 0], { lift, kick: 0 }).grips;
      return [rightGrip, leftGrip].map(({ handPoint }, i) => hypot(...handPoint.map((value, axis) => value - shoulders[i]![axis]!)));
    }));

    // Assert
    assert.ok(max(...reaches) < 0.63 && min(...reaches) > 0.12, `${reaches}`);
  });

test('Towards_LeaningAndTwistedChest_BarrelStillLooksAtTheTarget', () => {
  // Arrange
  // Act
  const straight = towards(0, 0, [0, 0, 0]);
  const leaning = towards(0, 0, [20, 0, 0]);
  const bladed = towards(0, 0, [0, 25, 0]);

  // Assert
  assert.deepEqual(straight.map((value) => Math.round(value * 100) / 100 + 0), [0, 0, 1]);
  assert.ok(abs(leaning[1]! - sin((20 * PI) / 180)) < 1e-9);
  assert.ok(abs(bladed[0]! - sin((25 * PI) / 180)) < 1e-9);
});

test('BendLeg_ReachableFoot_AnkleGetsThere', () => {
  // Arrange
  const foot = { x: 0.16, y: 0.3, z: 0.25, toe: 0 };
  const hips = { drop: 0.1, shift: 0, yaw: 0, roll: 0 };

  // Act
  const { leg, knee } = bendLeg(foot, 1, hips);
  const [forward, aside, bend] = [leg[0]!, leg[1]!, knee].map((angle) => (angle * PI) / 180) as [number, number, number];
  const [down, back] = [0.42 + 0.41 * cos(bend), -0.41 * sin(bend)];
  const flat = down * cos(aside);
  const ankle = [0.092 + down * sin(aside), 0.82 - flat * cos(forward) - back * -sin(forward) * -1, flat * sin(forward) + back * cos(forward)];

  // Assert
  assert.ok(abs(ankle[0]! - foot.x) < 1e-6 && abs(ankle[2]! - foot.z) < 1e-6, `${ankle}`);
  assert.ok(knee > 0);
});

test('Death_OverTime_KneesBuckleThenBodyLiesStill', () => {
  // Arrange
  // Act
  const [start, middle, end, later] = [0.01, 0.3, 1.6, 5].map((age) => deathPose(age, 1, -1));

  // Assert
  assert.ok(abs(start!.tilt!) < 2 && middle!.leftKnee! > 60);
  assert.ok(abs(end!.tilt! + 90) < 0.5 && abs(end!.tilt! - later!.tilt!) < 0.5);
});

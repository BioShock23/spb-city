import assert from 'node:assert/strict';
import { test } from 'node:test';

import { matchesGolden } from '../support/golden.ts';
import type { RigidBody } from '../../src/engine/page/math/rigid-body/rigid-body.ts';
import type { KinematicPerson, KinematicVehicle } from '../../src/engine/page/math/rigid-body/create-physics-world.ts';
import { createPhysicsYard } from '../support/physics-yard.ts';

const mannequinLinks = [
  [1, 0, 0, 1.05, 0, 0.45],
  [2, 1, 0, 1.56, 0, 0.55],
  [3, 1, 0.2, 1.46, 0, -0.9],
  [7, 0, 0.09, 0.89, 0, -0.25],
  [8, 7, 0.09, 0.465, 0, -0.55],
];
const mannequinOrigins: Record<number, number[]> = {
  0: [0, 0.95, 0],
  1: [0, 1.29, 0],
  2: [0, 1.72, 0],
  3: [0.215, 1.33, 0],
  7: [0.09, 0.68, 0],
  8: [0.09, 0.235, 0],
};

const scatter = (yard: ReturnType<typeof createPhysicsYard>) => {
  ['urn', 'kick', 'cone', 'chair', 'table', 'bottle', 'pin', 'lit', 'clod', 'bag'].forEach((kind, index) => {
    const body = yard.put(kind, -4 + index * 0.9, 1.2 + (index % 3) * 0.7, -4.2 + (index % 4) * 2.4, [
      index * 0.7,
      index * 0.4,
      index * 0.3,
    ]);
    body.vx = 5 - index * 1.1;
    body.vz = index % 2 ? 6 : -6;
    body.spinY = index;
  });
  for (let index = 0; index < 4; index++) yard.put('box', 0.02 * index, 0.25 + index * 0.45, 0.01 * index, [index * 0.1, 0, 0]);
  const balls = [yard.put('ball', -3, 0.6, 1), yard.put('ball', 3, 0.6, 1.05), yard.put('bowl', -5, 0.4, 0), yard.put('snowmanHead', 1, 3, 3.9)];
  balls[0].vx = 9;
  balls[1].vx = -9;
  balls[2].vx = 11;
  return balls;
};

test('Step_BodiesThrownIntoYard_MatchesGolden', () => {
  // Arrange
  const yard = createPhysicsYard();
  scatter(yard);

  // Act
  const flight = yard.run(480);

  // Assert
  matchesGolden('engine/physics-tumble', flight);
});

test('Step_MoreAwakeThanAllowed_MatchesGolden', () => {
  // Arrange
  const yard = createPhysicsYard();
  scatter(yard);

  // Act
  const flight = yard.run(300, { maxAwake: 3, every: 60 });

  // Assert
  matchesGolden('engine/physics-crowded', flight);
});

test('Step_CarAndPeopleMoveThroughBodies_MatchesGolden', () => {
  // Arrange
  const yard = createPhysicsYard();
  scatter(yard);
  const { vehicles: kin, people: men } = yard.world;
  const touch = (body: RigidBody, speed: number) => yard.events.push(['touch', yard.world.bodies.indexOf(body), speed]);
  const car = {
    x: -9,
    z: 1,
    sinYaw: 1,
    cosYaw: 0,
    halfLength: 2.2,
    halfWidth: 0.92,
    y: 0,
    bodyHeight: 0.86,
    cabinHeight: 1.44,
    cabinRear: -1.6,
    cabinFront: 0.7,
    reachSq: 13.56,
    vx: 3,
    vz: 0,
    big: 0,
    o: null,
  };
  const bus = {
    ...car,
    x: 0,
    z: 12,
    sinYaw: 0,
    cosYaw: 1,
    halfLength: 5.9,
    halfWidth: 1.28,
    bodyHeight: 3,
    cabinHeight: 3,
    reachSq: 52.4,
    vx: 0,
    vz: -2,
    big: 5.9,
  };
  const player = { x: 4, z: 3, y: 0, height: 1.75, r: 0.34, vx: -2, vz: -0.5, isPlayer: 1, who: null, touch };
  const walker = { x: -2, z: -4, y: 0.1, height: 1.7, r: 0.22, vx: 0.2, vz: 1.4, me: 0, who: null, touch: null };
  kin.push(car as unknown as KinematicVehicle, bus as unknown as KinematicVehicle);
  men.push(player, walker as unknown as KinematicPerson);
  kin.count = men.count = 2;

  // Act
  const flight = yard.run(300, {
    before() {
      for (const mover of [car, bus, player, walker]) {
        mover.x += mover.vx / 60;
        mover.z += mover.vz / 60;
      }
      for (const body of yard.world.bodies) body.wake();
    },
  });

  // Assert
  matchesGolden('engine/physics-traffic', flight);
});

test('Step_BodiesFallIntoWater_MatchesGolden', () => {
  // Arrange
  const yard = createPhysicsYard({ water: 0 });
  scatter(yard);

  // Act
  const flight = yard.run(360);

  // Assert
  matchesGolden('engine/physics-water', flight);
});

test('Step_MannequinFallsAndRopeBreaks_MatchesGolden', () => {
  // Arrange
  const yard = createPhysicsYard();
  const parts = Object.fromEntries(
    Object.entries(mannequinOrigins).map(([part, [x, y, z]]) => [part, yard.put(`m${part}`, x, y + 0.4, z, [0, 0, 0])]),
  );
  for (const [a, b, x, y, z, lim] of mannequinLinks) {
    const [originA, originB] = [mannequinOrigins[a], mannequinOrigins[b]];
    yard.join(parts[a], parts[b], {
      anchorAx: x - originA[0],
      anchorAy: y - originA[1],
      anchorAz: z - originA[2],
      anchorBx: x - originB[0],
      anchorBy: y - originB[1],
      anchorBz: z - originB[2],
      minAlignment: lim,
    });
  }
  for (const part of Object.values(parts)) part.collisionGroup = 1;
  parts[1].vx = 4;
  parts[1].vz = -3;
  const ends = [yard.put('ball', -3, 2, -2), yard.put('box', -3, 1.6, -2)];
  yard.join(...(ends as [RigidBody, RigidBody]), { breakDistance: 0.3 });
  ends[0].vx = -14;
  ends[1].vx = 14;

  // Act
  const flight = yard.run(360);

  // Assert
  assert.equal(flight.joints.at(-1), false);
  matchesGolden('engine/physics-joints', flight);
});

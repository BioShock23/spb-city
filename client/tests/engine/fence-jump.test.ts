import assert from 'node:assert/strict';
import { before, test } from 'node:test';

import { openTown } from '../support/real-town.ts';

const DT = 1 / 60;
const EYE_HEIGHT = 1.72;
/** Сенная площадь, вокруг пусто. */
const [X, Y] = [254, -1304];
const FENCE = [X - 15, Y, X + 15, Y];

let town: Awaited<ReturnType<typeof openTown>>;

before(async () => {
  town = await openTown();
});

interface JumpPlan {
  /** высота ограды */
  top: number;
  jumpAt?: number;
  from?: number;
  isRunning?: boolean;
  seconds?: number;
}

/** Игрок идёт на север через ограду, прыгает на заданной секунде; возвращает, где оказался и насколько поднимался. */
const walkNorth = ({ top, jumpAt = Infinity, from = 2, isRunning = false, seconds = 2 }: JumpPlan) => {
  town.fence(FENCE, top);
  const { player } = town;
  Object.assign(player, { x: X, y: Y - from, yaw: 0, g: 0, eyeHeight: EYE_HEIGHT, verticalSpeed: 0, air: false, swim: 0, drag: 0, bobPhase: 0, wasSpaceDown: false });
  const stay = (x: number, y: number) => [x, y];
  const walk = town.createWalk({
    context: {
      player,
      push: town.pushOutOfWalls,
      collideWithParkedCars: town.collideWithParkedCars,
      pushFromTrams: stay,
      getScenes: () => ({ push: stay }),
      ground: () => 0,
      water: () => false,
      tiles: new Map(),
      tileOf: town.tileOf,
      things: () => null,
      waterLevel: () => -2,
      mode: () => 'walk',
    },
    body: { velocityX: 0, velocityY: 0, lastX: X, lastY: Y - from, jumpBuffer: 0, climbTween: null, dripTimer: 0 },
    ice: { isFrozen: () => false, isOnIceAt: () => false },
    climbing: {},
    cameraBob: { landingImpact() {}, stepCameraBob: () => 0 },
    swimming: {},
  });
  for (let time = 0; time < seconds; time += DT) walk(DT, 1, 0, isRunning, { Space: time >= jumpAt && time < jumpAt + 0.1 });
  return player.y - Y;
};

for (const [name, top] of [['Knee', 0.55], ['Waist', 1.05], ['Chest', 1.35]] as [string, number][])
  for (const [start, jumpAt] of [['PressedToFence', 1], ['OnTheMove', 0.3]] as [string, number][])
    test(`Jump_${name}HighFence${start}_LandsBehindIt`, () => {
      // Act
      const past = walkNorth({ top, jumpAt });

      // Assert
      assert.ok(past > 0.37, `${past}`);
    });

test('Jump_RunningAtWaistHighFence_LandsBehindIt', () => {
  // Act
  const past = walkNorth({ top: 1.05, jumpAt: 0.15, isRunning: true });

  // Assert
  assert.ok(past > 5, `${past}`);
});

for (const [name, options] of [['Walk_LowFenceWithoutJump', { top: 0.55 }], ['Jump_FenceTallerThanMan', { top: 1.85, jumpAt: 1 }]] as [string, JumpPlan][])
  test(`${name}_StaysBeforeIt`, () => {
    // Act
    const past = walkNorth(options);

    // Assert
    assert.ok(past < -0.37 && past > -0.5, `${past}`);
  });

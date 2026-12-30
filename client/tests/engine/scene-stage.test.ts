import assert from 'node:assert/strict';
import { beforeEach, test } from 'node:test';

import type { SceneEntry } from '../../src/engine/page/places/scene-engine.ts';

globalThis.location = { search: '' } as Location;
const { findBubbleShift } = await import('../../src/engine/page/places/scene-engine/bubble-placement.ts');
const { playScene } = await import('../../src/engine/page/places/scene-engine/scene-playback.ts');
const { rayDistance } = await import('../../src/engine/page/places/street-cats/surroundings.ts');

const view = { distance: 10, distanceScale: 1, halfAngle: 0.1, tallAngle: 0.1, baseElevation: 0, isInView: false } as Parameters<typeof findBubbleShift>[2];
const near = { distance: 10, flatDistance: 10, nearRadius: 45, isFacing: true, isShaderReady: true };

let entry: SceneEntry;
let ticks: number[];

beforeEach(() => {
  ticks = [];
  const stage = { act: { tick: (time: number) => ticks.push(time) }, flush() {} };
  entry = { description: { len: 24 }, stage, elapsed: -1, away: 0 } as unknown as SceneEntry;
});

test('FindBubbleShift_NothingAround_StaysAboveSpeaker', () => {
  // Arrange
  const blockers: number[][] = [];

  // Act
  const shift = findBubbleShift(blockers, {}, view);

  // Assert
  assert.deepEqual(shift, [0, 0]);
});

test('FindBubbleShift_SignBehind_MovesOffTheSign', () => {
  // Arrange
  const sign = [-0.1, 0.1, 0, 0.1, 2];

  // Act
  const [side, up] = findBubbleShift([sign], {}, view);

  // Assert
  assert.ok(up / view.distance >= sign[3] - 1e-9 || Math.abs(side) / view.distance >= 0.2 - 1e-9);
});

test('PlayScene_PlayerComesNear_StartsFromBeginning', () => {
  // Arrange
  const dt = 0.1;

  // Act
  playScene(entry, dt, 'day', near);

  // Assert
  assert.deepEqual([entry.elapsed, ticks], [0, [0]]);
});

test('PlayScene_PlayerTurnsAwayAfterEnd_RewindsInTwoAndHalfSeconds', () => {
  // Arrange
  entry.elapsed = 30;
  const away = { ...near, isFacing: false };

  // Act
  playScene(entry, 2.4, 'day', away);
  const elapsedBefore = entry.elapsed;
  playScene(entry, 0.2, 'day', away);

  // Assert
  assert.deepEqual([elapsedBefore, entry.elapsed, ticks.at(-1)], [32.4, -1, -1]);
});

test('RayDistance_SeveralWalls_ReturnsNearestInThatDirection', () => {
  // Arrange
  const walls = [
    [-5, 8, 5, 8],
    [-5, 3, 5, 3],
    [-5, -1, 5, -1],
  ];

  // Act
  const north = rayDistance(walls, 0, 0, 0, 56);
  const east = rayDistance(walls, 0, 0, Math.PI / 2, 56);

  // Assert
  assert.deepEqual([north, east], [3, 56]);
});

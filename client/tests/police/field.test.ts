import assert from 'node:assert/strict';
import { beforeEach, test } from 'node:test';

import { matchesGolden } from '../support/golden.ts';
import { createTown } from '../support/police-town.ts';
import { loadPoliceField } from '../support/subjects/police-field.ts';
import { createWorld } from '../support/world.ts';
import type { createField as CreateField } from '../../src/police/field.ts';
import type { TownOptions, WallDouble } from '../support/police-town.ts';

type Field = ReturnType<typeof CreateField>;

const GOAL = { x: 0.75, y: 0.75, height: 0 };
const WALL = { left: 6, right: 9, low: -15, high: 15 };
const ROOM = [
  { left: -9, right: 9, low: 6, high: 9 },
  { left: -9, right: 9, low: -9, high: -6 },
  { left: -9, right: -6, low: -9, high: 9 },
  { left: 6, right: 9, low: -9, high: 9 },
];

let createField: typeof CreateField;

beforeEach(async () => {
  createWorld();
  ({ createField } = await loadPoliceField());
});

const fieldIn = (options?: TownOptions, goal = GOAL) => {
  const town = createTown(options);
  const field = createField(town.game);
  field.step(goal, 1);
  return { field };
};

const follow = (field: Field, from: number[]) => {
  const path = [from];
  for (let i = 0; i < 100; i++) {
    const next = field.toward(...(path.at(-1) as [number, number]));
    if (!next) return path;
    path.push(next);
  }
  return path;
};

const lengthOf = (path: number[][]) => path.slice(1).reduce((sum: number, [x, y], i: number) => sum + Math.hypot(x - path[i][0], y - path[i][1]), 0);

// Старый код проверяет отрезок точками через 0.7 м, поэтому срезает угол стены не глубже половины этого шага.
const crossesWall = ({ left, right, low, high }: WallDouble, path: number[][]) => path.slice(1).some(([x, y], i: number) => {
  const [fromX, fromY] = path[i];
  return Array.from({ length: 101 }, (_, k) => [fromX + ((x - fromX) * k) / 100, fromY + ((y - fromY) * k) / 100])
    .some(([atX, atY]) => atX > left + 0.35 && atX < right - 0.35 && atY > low + 0.35 && atY < high - 0.35);
});

for (const [name, options] of Object.entries({
  Building: { isInsideBuilding: () => true },
  SolidThing: { inSol: () => true },
  NoGround: { ground: () => null },
}))
  test(`Standable_${name}_ReturnsFalse`, () => {
    // Arrange
    const field = createField(createTown(options).game);

    // Act
    const answer = field.standable(1, 2, 0);

    // Assert
    assert.equal(answer, false);
  });

test('Standable_OpenGround_ReturnsTrue', () => {
  // Arrange
  const field = createField(createTown().game);

  // Act
  const answer = field.standable(1, 2, 0);

  // Assert
  assert.equal(answer, true);
});

test('Standable_GroundOneMetreHigher_IsAskedWithStepUp', () => {
  // Arrange
  const field = createField(createTown({ ground: (x: number, y: number, height: number) => (height >= 4 ? 4 : null) }).game);

  // Act
  const answers = [2.9, 3].map((height) => field.standable(0, 0, height));

  // Assert
  assert.deepEqual(answers, [false, true]);
});

test('NewField_BeforeFirstStep_KnowsNothing', () => {
  // Arrange
  const field = createField(createTown().game);

  // Act
  const known = [field.ready, field.distance(0, 0), field.toward(5, 5), field.sample(0, 60)];

  // Assert
  assert.deepEqual(known, [false, Infinity, null, null]);
});

test('Distance_OpenGround_IsLengthOfWalk', () => {
  // Arrange
  const { field } = fieldIn();

  // Act
  const [here, straight, diagonal] = [field.distance(0.75, 0.75), field.distance(15.75, 0.75), field.distance(15.75, 15.75)];

  // Assert
  assert.equal(here, 0);
  assert.ok(Math.abs(straight - 15) < 0.01);
  assert.ok(Math.abs(diagonal - 15 * 1.414) < 0.01);
});

test('Distance_BehindWall_IsLongerThanStraightLine', () => {
  // Arrange
  const { field } = fieldIn({ walls: [WALL] });

  // Act
  const distance = field.distance(12.75, 0.75);

  // Assert
  assert.ok(distance > 30 && distance < 40, `${distance}`);
});

test('Distance_InsideWall_IsInfinite', () => {
  // Arrange
  const { field } = fieldIn({ walls: [WALL] });

  // Act
  const distance = field.distance(7.5, 0);

  // Assert
  assert.equal(distance, Infinity);
});

test('Distance_FurtherThanReach_IsInfinite', () => {
  // Arrange
  const { field } = fieldIn();

  // Act
  const [near, ...outside] = [[62, 0], [65, 0], [-65, 0], [0, 65], [0, -65]].map(([x, y]) => field.distance(x, y));

  // Assert
  assert.ok(near < 65);
  assert.deepEqual(outside, [Infinity, Infinity, Infinity, Infinity]);
});

test('Toward_FurtherThanReach_ReturnsNull', () => {
  // Arrange
  const { field } = fieldIn();

  // Act
  const target = field.toward(65, 0);

  // Assert
  assert.equal(target, null);
});

test('Toward_GoalInClosedRoom_ReturnsNull', () => {
  // Arrange
  const { field } = fieldIn({ walls: ROOM });

  // Act
  const [distance, target] = [field.distance(20, 0), field.toward(20, 0)];

  // Assert
  assert.equal(distance, Infinity);
  assert.equal(target, null);
});

test('Toward_AtGoal_ReturnsNull', () => {
  // Arrange
  const { field } = fieldIn();

  // Act
  const target = field.toward(0.75, 0.75);

  // Assert
  assert.equal(target, null);
});

test('Toward_OpenGround_LooksSeveralCellsAhead', () => {
  // Arrange
  const { field } = fieldIn();

  // Act
  const target = field.toward(15.75, 0.75);

  // Assert
  assert.deepEqual(target, [8.25, 0.75]);
});

test('Toward_FollowedAroundWall_ReachesGoalWithoutCrossingWall', () => {
  // Arrange
  const { field } = fieldIn({ walls: [WALL] });

  // Act
  const path = follow(field, [12.75, 0.75]);

  // Assert
  assert.deepEqual(path.at(-1), [0.75, 0.75]);
  assert.equal(crossesWall(WALL, path), false);
  assert.ok(lengthOf(path) < 40);
  matchesGolden('police/field-path', path);
});

test('Distance_WallsTouchingByCorners_DoesNotSqueezeThroughCorner', () => {
  // Arrange
  const [first, second] = [{ left: 3, right: 6, low: -90, high: 3 }, { left: 6, right: 9, low: 3, high: 90 }];

  // Act
  const { field } = fieldIn({ walls: [first, second] });

  // Assert
  assert.equal(field.distance(12.75, 0.75), Infinity);
});

test('Distance_TownWithSeveralHouses_IsAsBefore', () => {
  // Arrange
  const houses = [WALL, { left: -30, right: -12, low: 9, high: 24 }, { left: -18, right: 6, low: -27, high: -21 }];
  const { field } = fieldIn({ walls: houses });

  // Act
  const distances = Array.from({ length: 21 }, (_, row) => Array.from({ length: 21 }, (_, column) => field.distance((column - 10) * 6 + 0.3, (row - 10) * 6 + 0.3)));

  // Assert
  matchesGolden('police/field-distances', distances);
});

test('Distance_GoalUpstairs_UsesUpstairsGround', () => {
  // Arrange
  const town = createTown({ ground: (x: number, y: number, height: number) => (height < 2 || x < 6 ? 0 : null) });
  const field = createField(town.game);
  field.step(GOAL, 1);
  const below = field.distance(20, 0);
  field.reset();

  // Act
  field.step({ ...GOAL, height: 5 }, 1);

  // Assert
  assert.ok(below < 25);
  assert.equal(field.distance(20, 0), Infinity);
});

test('Step_GoalMovedSlightly_KeepsField', () => {
  // Arrange
  const { field } = fieldIn();

  // Act
  field.step({ ...GOAL, x: 3.7 }, 1);

  // Assert
  assert.equal(field.distance(0.75, 0.75), 0);
});

test('Step_GoalMovedFar_RebuildsField', () => {
  // Arrange
  const { field } = fieldIn();

  // Act
  field.step({ ...GOAL, x: 6.75 }, 1);

  // Assert
  assert.equal(field.distance(6.75, 0.75), 0);
  assert.equal(field.distance(0.75, 0.75), 6);
});

test('Step_GoalMovedFarButFieldIsFresh_WaitsBeforeRebuild', () => {
  // Arrange
  const { field } = fieldIn();
  const moved = { ...GOAL, x: 6.75 };

  // Act
  field.step(moved, 0.6);
  const early = field.distance(6.75, 0.75);
  field.step(moved, 0.2);
  const later = field.distance(6.75, 0.75);

  // Assert
  assert.equal(early, 6);
  assert.equal(later, 0);
});

test('Step_SlowComputer_SpreadsWorkOverSeveralSteps', () => {
  // Arrange
  const field = createField(createTown().game);
  let time = 0;
  performance.now = () => (time += 0.5);

  // Act
  field.step(GOAL, 0.016);
  const first = field.ready;
  let steps = 1;
  while (!field.ready && steps < 1000) {
    field.step(GOAL, 0.016);
    steps++;
  }

  // Assert
  assert.equal(first, false);
  assert.ok(steps > 10 && steps < 1000, `${steps}`);
  assert.ok(Math.abs(field.distance(15.75, 0.75) - 15) < 0.01);
});

test('Step_WhileNewFieldIsBuilt_AnswersFromOldField', () => {
  // Arrange
  const { field } = fieldIn();
  let time = 0;
  performance.now = () => (time += 0.5);

  // Act
  field.step({ ...GOAL, x: 6.75 }, 1);

  // Assert
  assert.equal(field.distance(0.75, 0.75), 0);
});

test('Step_SecondFieldInSamePlace_DoesNotAskTownAgain', () => {
  // Arrange
  let asked = 0;
  const { field } = fieldIn({ inSol: () => Boolean(asked++ * 0) });
  const first = asked;
  field.reset();

  // Act
  field.step(GOAL, 1);

  // Assert
  assert.ok(first > 5000);
  assert.equal(asked, first);
});

test('Reset_ReadyField_ForgetsEverything', () => {
  // Arrange
  const { field } = fieldIn();

  // Act
  field.reset();

  // Assert
  assert.equal(field.ready, false);
  assert.equal(field.distance(0.75, 0.75), Infinity);
});

test('Step_RightAfterReset_BuildsWithoutWaiting', () => {
  // Arrange
  const { field } = fieldIn();
  field.reset();

  // Act
  field.step(GOAL, 0.01);

  // Assert
  assert.equal(field.ready, true);
});

test('Sample_NearAndFar_ReturnsPlacesInsideRange', () => {
  // Arrange
  const { field } = fieldIn({ walls: [WALL] });

  // Act
  const lengths = Array.from({ length: 50 }, () => field.sample(26, 58)!).map((place) => field.distance(...place));

  // Assert
  assert.ok(lengths.every((length) => length >= 26 && length <= 58));
  assert.ok(new Set(lengths).size > 20);
});

test('Sample_NoPlaceInRange_ReturnsNull', () => {
  // Arrange
  const { field } = fieldIn({ walls: ROOM });

  // Act
  const place = field.sample(26, 58);

  // Assert
  assert.equal(place, null);
});

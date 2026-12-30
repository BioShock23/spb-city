import assert from 'node:assert/strict';
import { test } from 'node:test';

import { createGrid, road } from '../../support/police-roads-map.ts';
import { loadPoliceRoads } from '../../support/subjects/police-roads.ts';
import { createWorld } from '../../support/world.ts';
import type { Road } from '../../../src/engine/shared/city/decode/roads-and-water.ts';
import type { PathPoint } from '../../../src/police/chase/roads/route.ts';
import type { RoadLook } from '../../support/police-roads-map.ts';

type Roads = ReturnType<typeof import('../../../src/police/chase/roads.ts').createRoads>;

const FAR = 1e6;

const createRoads = async (list: Road[], seed = 1): Promise<Roads> => {
  createWorld({ seed });
  return (await loadPoliceRoads()).createRoads(list);
};

const close = (actual: number, expected: number, gap = 1e-9) => assert.ok(Math.abs(actual - expected) <= gap, `${actual} вместо ${expected}`);
const places = (points: PathPoint[]) => points.map(({ place }) => place);

test('Nearest_PointBesideRoad_GivesPlaceOnAxisAndDistance', async () => {
  // Arrange
  const roads = await createRoads([road([[0, 0], [0, 100]])]);

  // Act
  const found = roads.nearest(3, 40)!;

  // Assert
  assert.deepEqual(found.place, [0, 40]);
  close(found.at, 40);
  close(found.away, 3);
  close(found.outside, 3 - 4.05);
});

test('Nearest_PointPastRoadEnd_GivesEnd', async () => {
  // Arrange
  const roads = await createRoads([road([[0, 0], [0, 100]])]);

  // Act
  const found = roads.nearest(0, 110)!;

  // Assert
  assert.deepEqual(found.place, [0, 100]);
  close(found.away, 10);
});

test('Nearest_PointBeforeRoadStart_GivesStart', async () => {
  // Arrange
  const roads = await createRoads([road([[0, 0], [0, 100]])]);

  // Act
  const found = roads.nearest(0, -6)!;

  // Assert
  assert.deepEqual(found.place, [0, 0]);
});

test('Nearest_InsideWideRoadButCloserToNarrowAxis_PicksWideRoad', async () => {
  // Arrange
  const roads = await createRoads([road([[0, 0], [0, 100]], { width: 30 }), road([[14, 0], [14, 100]], { width: 4 })]);

  // Act
  const found = roads.nearest(9, 50)!;

  // Assert
  assert.equal(found.part.width, 30);
});

test('Nearest_NoRoadAround_GivesNothing', async () => {
  // Arrange
  const roads = await createRoads([road([[0, 0], [0, 100]])]);

  // Act
  const found = roads.nearest(500, 500);

  // Assert
  assert.equal(found, null);
});

test('Nearest_RoadTwoCellsAway_IsFoundOnlyWithWiderReach', async () => {
  // Arrange
  const roads = await createRoads([road([[0, 0], [0, 100]])]);

  // Act
  const [usual, wide] = [roads.nearest(50, 50), roads.nearest(50, 50, 2)];

  // Assert
  assert.equal(usual, null);
  close(wide!.away, 50);
});

test('Nearest_MiddleOfLongDiagonalRoad_IsFound', async () => {
  // Arrange
  const roads = await createRoads([road([[-300, -200], [300, 200]])]);

  // Act
  const found = roads.nearest(150, 100)!;

  // Assert
  close(found.away, 0, 1e-9);
});

test('Outside_OnRoadAndOffRoad_ChangesSignAtDrivableEdge', async () => {
  // Arrange
  const roads = await createRoads([road([[0, 0], [0, 100]])]);

  // Act
  const [inside, edge, beyond] = [roads.outside(2, 50), roads.outside(4.05, 50), roads.outside(7, 50)];

  // Assert
  close(inside, -2.05);
  close(edge, 0);
  close(beyond, 2.95);
});

test('Outside_WideRoadReachesIntoNextCell_IsStillFound', async () => {
  // Arrange
  const roads = await createRoads([road([[20, 0], [20, 100]], { width: 20 })]);

  // Act
  const outside = roads.outside(28, 50);

  // Assert
  close(outside, 8 - 9.05);
});

test('Outside_NoRoadAround_IsVeryFar', async () => {
  // Arrange
  const roads = await createRoads([]);

  // Act
  const outside = roads.outside(0, 0);

  // Assert
  assert.ok(outside > FAR);
});

for (const [name, look, half, clean] of [
  ['OrdinaryStreet', { width: 10, kind: 1 }, 4.05, 3.75],
  ['StreetWithParkedCars', { width: 10, kind: 2 }, 4.05, 1.95],
  ['NarrowSideStreet', { width: 6, kind: 2 }, 2.05, 1.75],
  ['AlleyNarrowerThanCar', { width: 1, kind: 1 }, 0.5, 0.5],
] as [string, RoadLook, number, number][])
  test(`Parts_${name}_HasDrivableHalfAndCleanHalf`, async () => {
    // Arrange
    const roads = await createRoads([road([[0, 0], [0, 100]], look)]);

    // Act
    const [part] = roads.parts;

    // Assert
    close(part.half, half);
    close(part.clean, clean);
  });

test('Parts_RepeatedPointInRoad_IsSkipped', async () => {
  // Arrange
  const list = [road([[0, 0], [0, 50], [0, 50.01], [0, 100]])];

  // Act
  const roads = await createRoads(list);

  // Assert
  assert.equal(roads.parts.length, 2);
});

test('Lead_NoRoadNearGoal_GivesNothing', async () => {
  // Arrange
  const roads = await createRoads([road([[0, 0], [0, 100]])]);

  // Act
  const route = roads.lead(400, 400);

  // Assert
  assert.equal(route, null);
});

test('Distance_SameRoadPart_IsLengthBetweenPoints', async () => {
  // Arrange
  const roads = await createRoads([road([[0, 0], [0, 100]])]);
  const route = roads.lead(0, 80)!;

  // Act
  const distance = roads.distance(route, roads.nearest(0, 30)!);

  // Assert
  close(distance, 50);
});

test('Distance_AroundCorner_GoesAlongStreets', async () => {
  // Arrange
  const roads = await createRoads([road([[0, 0], [0, 100]]), road([[0, 100], [100, 100]])]);
  const route = roads.lead(60, 100)!;

  // Act
  const distance = roads.distance(route, roads.nearest(0, 30)!);

  // Assert
  close(distance, 130);
});

test('Distance_TwoWaysAroundBlock_TakesShorter', async () => {
  // Arrange
  const roads = await createRoads([road([[0, 0], [100, 0], [100, 100], [0, 100], [0, 0]])]);
  const route = roads.lead(100, 30)!;

  // Act
  const distance = roads.distance(route, roads.nearest(0, 20)!);

  // Assert
  close(distance, 150);
});

test('Distance_RoadsJoinWithSmallGap_AreConnected', async () => {
  // Arrange
  const roads = await createRoads([road([[0, 0], [0, 100]]), road([[0.05, 100.05], [100, 100]])]);
  const route = roads.lead(60, 100)!;

  // Act
  const distance = roads.distance(route, roads.nearest(0, 30)!);

  // Assert
  close(distance, 130, 0.2);
});

test('Distance_SeparateRoad_IsUnreachable', async () => {
  // Arrange
  const roads = await createRoads([road([[0, 0], [0, 100]]), road([[40, 0], [40, 100]])]);
  const route = roads.lead(40, 50)!;

  // Act
  const distance = roads.distance(route, roads.nearest(0, 50)!);

  // Assert
  assert.ok(distance > FAR);
});

test('Lead_WithLimit_DoesNotReachFarCrossings', async () => {
  // Arrange
  const roads = await createRoads([road([[0, 0], [0, 50], [0, 100], [0, 150], [0, 200]])]);

  // Act
  const route = roads.lead(0, 10, 100)!;

  // Assert
  assert.deepEqual(route.reached.map((node: number) => roads.nodes[node].y).sort((a: number, b: number) => a - b), [0, 50, 100]);
});

test('Lead_Grid_ReachesCrossingsFromNearToFar', async () => {
  // Arrange
  const roads = await createRoads(createGrid());

  // Act
  const route = roads.lead(10, 0)!;

  // Assert
  const costs = route.reached.map((node: number) => route.far[node]);
  assert.ok(costs.length > 40);
  assert.deepEqual(costs, [...costs].sort((a, b) => a - b));
  for (const node of route.reached) close(route.far[node], Math.min(Math.abs(roads.nodes[node].x - 0) + 10, Math.abs(roads.nodes[node].x - 80) + 70) + Math.abs(roads.nodes[node].y), 1e-6);
});

test('Path_AroundCorner_GoesThroughCrossingToGoal', async () => {
  // Arrange
  const roads = await createRoads([road([[0, 0], [0, 40]]), road([[0, 40], [40, 40]])]);
  const route = roads.lead(20, 40)!;

  // Act
  const points = roads.path(route, roads.nearest(1, 10)!);

  // Assert
  assert.deepEqual(places(points), [[0, 10], [0, 40], [20, 40]]);
});

test('Path_GoalOnSamePart_GoesStraight', async () => {
  // Arrange
  const roads = await createRoads([road([[0, 0], [0, 100]])]);
  const route = roads.lead(0, 80)!;

  // Act
  const points = roads.path(route, roads.nearest(0, 10)!, [0, -1]);

  // Assert
  assert.deepEqual(places(points), [[0, 10], [0, 80]]);
});

test('Path_GoalFartherThanLength_StopsBeforeGoal', async () => {
  // Arrange
  const roads = await createRoads([road([[0, 0], [0, 50], [0, 100], [0, 150], [0, 200]])]);
  const route = roads.lead(0, 190)!;

  // Act
  const points = roads.path(route, roads.nearest(0, 10)!, null, 60);

  // Assert
  assert.deepEqual(places(points), [[0, 10], [0, 50], [0, 100]]);
});

test('Path_StandingOnCrossing_DoesNotRepeatPoint', async () => {
  // Arrange
  const roads = await createRoads([road([[0, 0], [0, 50], [0, 100]])]);
  const route = roads.lead(0, 90)!;

  // Act
  const points = roads.path(route, roads.nearest(0, 49.8)!);

  // Assert
  assert.deepEqual(places(points).map(([, y]) => Math.round(y)), [50, 90]);
});

/** Кольцо 100 на side: цель на дальней стороне, машина у нижнего края левой стороны. */
const ring = (side: number) => [road([[0, 0], [side, 0], [side, 100], [0, 100], [0, 0]])];

test('Path_FacingAwayAndDetourIsShort_GoesAround', async () => {
  // Arrange
  const roads = await createRoads(ring(100));
  const route = roads.lead(100, 45)!;

  // Act
  const points = roads.path(route, roads.nearest(0, 50)!, [0, 1]);

  // Assert
  assert.deepEqual(places(points)[1], [0, 100]);
});

test('Path_FacingAwayAndDetourIsLong_TurnsBack', async () => {
  // Arrange
  const roads = await createRoads(ring(100));
  const route = roads.lead(100, 20)!;

  // Act
  const points = roads.path(route, roads.nearest(0, 50)!, [0, 1]);

  // Assert
  assert.deepEqual(places(points)[1], [0, 0]);
});

test('Path_WithoutHeading_TakesShorterSide', async () => {
  // Arrange
  const roads = await createRoads(ring(100));
  const route = roads.lead(100, 45)!;

  // Act
  const points = roads.path(route, roads.nearest(0, 50)!);

  // Assert
  assert.deepEqual(places(points)[1], [0, 0]);
});

test('Path_FacingAlmostAcrossRoad_TakesShorterSide', async () => {
  // Arrange
  const roads = await createRoads(ring(100));
  const route = roads.lead(100, 45)!;

  // Act
  const points = roads.path(route, roads.nearest(0, 50)!, [0.98, 0.2]);

  // Assert
  assert.deepEqual(places(points)[1], [0, 0]);
});

test('Path_FacingDeadEndBehindShortPart_TurnsBackAtOnce', async () => {
  // Arrange
  const roads = await createRoads([road([[0, 0], [0, 10], [0, 60]])]);
  const route = roads.lead(0, 50)!;

  // Act
  const points = roads.path(route, roads.nearest(0, 5)!, [0, -1]);

  // Assert
  assert.deepEqual(places(points), [[0, 5], [0, 10], [0, 50]]);
});

test('Straight_AlongStreet_IsFree', async () => {
  // Arrange
  const roads = await createRoads(createGrid());

  // Act
  const free = roads.straight([0, 10], [2, 70]);

  // Assert
  assert.equal(free, true);
});

test('Straight_ThroughBlock_IsClosed', async () => {
  // Arrange
  const roads = await createRoads(createGrid());

  // Act
  const free = roads.straight([0, 30], [80, 50]);

  // Assert
  assert.equal(free, false);
});

test('Straight_EndSlightlyOffRoad_DependsOnMargin', async () => {
  // Arrange
  const roads = await createRoads([road([[0, 0], [0, 100]])]);

  // Act
  const [strict, loose] = [roads.straight([0, 10], [5, 40]), roads.straight([0, 10], [5, 40], 1)];

  // Assert
  assert.equal(strict, false);
  assert.equal(loose, true);
});

// Расстояние считается по прямой между перекрёстками, поэтому середина улицы может быть дальше на половину её длины.
test('Sample_BetweenDistances_GivesPlacesOnRoadsWithinThem', async () => {
  // Arrange
  const roads = await createRoads(createGrid());
  const route = roads.lead(10, 0)!;

  // Act
  const found = Array.from({ length: 60 }, () => roads.sample(route, 75, 190)).filter(Boolean) as [number, number][];

  // Assert
  assert.ok(found.length > 40);
  for (const [x, y] of found) {
    const distance = roads.distance(route, roads.nearest(x, y)!);
    assert.ok(distance >= 74.9 && distance <= 230, `${distance}`);
    assert.ok(roads.nearest(x, y)!.away < 1e-6);
  }
  assert.ok(new Set(found.map(String)).size > 30);
});

test('Sample_NoRoadAtThatDistance_GivesNothing', async () => {
  // Arrange
  const roads = await createRoads([road([[0, 0], [0, 50]])]);
  const route = roads.lead(0, 25)!;

  // Act
  const place = roads.sample(route, 75, 190);

  // Assert
  assert.equal(place, null);
});

test('Sample_BothCrossingsBeyondLimit_GivesNothing', async () => {
  // Arrange
  const roads = await createRoads([road([[0, -500], [0, 500]])]);
  const route = roads.lead(0, 0)!;

  // Act
  const place = roads.sample(route, 75, 190);

  // Assert
  assert.equal(place, null);
});

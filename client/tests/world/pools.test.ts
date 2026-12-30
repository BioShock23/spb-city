import assert from 'node:assert/strict';
import { beforeEach, test } from 'node:test';

import { createGame } from '../support/game.ts';
import { matchesGolden } from '../support/golden.ts';
import { loadPools } from '../support/subjects/pools.ts';
import { createKit, instancesOf } from '../support/weapon-kit.ts';
import { createWorld } from '../support/world.ts';

let createPools: typeof import('../../src/world/blood-pools.ts').createPools;

beforeEach(async () => {
  createWorld();
  ({ createPools } = await loadPools());
});

const FLOOR = { x: 1, y: 0.2, z: -3, size: 1, delay: 0, grow: 5 };
const WALL = { ...FLOOR, normal: [0, 1] };

const setUp = () => {
  const game = createGame();
  const pools = createPools(game);
  const kit = createKit();
  const spot = ([[x, y, z, size], [seed, packed, nx, nz]]: number[][]) => ({ at: [x, y, z], size, seed, packed, normal: [nx, nz] });
  const visible = () => {
    pools.draw(kit);
    const [floor, walls] = kit.meshes.map((mesh) => instancesOf(mesh).map(spot));
    return { floor, walls };
  };
  const wait = (seconds: number) => (game.sharedUniforms.uTime.value += seconds);
  return { game, pools, kit, visible, wait };
};

const near = (actual: number, expected: number, gap = 1e-4) => assert.ok(Math.abs(actual - expected) < gap, `${actual} вместо ${expected}`);

test('Add_WithoutNormal_LiesOnFloor', () => {
  // Arrange
  const { pools, visible } = setUp();

  // Act
  pools.add(FLOOR);

  // Assert
  const { floor, walls } = visible();
  assert.deepEqual([floor.length, walls.length], [1, 0]);
});

test('Add_WithNormal_HangsOnWall', () => {
  // Arrange
  const { pools, visible } = setUp();

  // Act
  pools.add(WALL);

  // Assert
  const { floor, walls } = visible();
  assert.deepEqual([floor.length, walls.length, walls[0].normal], [0, 1, [0, 1]]);
});

test('Draw_DelayNotOver_ShowsNothingYet', () => {
  // Arrange
  const { pools, visible, wait } = setUp();
  pools.add({ ...FLOOR, delay: 1 });

  // Act
  wait(0.9);

  // Assert
  assert.equal(visible().floor[0].size, 0);
});

test('Draw_FloorSpotHalfGrown_HasEasedSize', () => {
  // Arrange
  const { pools, visible, wait } = setUp();
  pools.add(FLOOR);

  // Act
  wait(2.5);

  // Assert
  near(visible().floor[0].size, 0.15 + 0.85 * 0.75);
});

test('Draw_FloorSpotGrown_HasFullSize', () => {
  // Arrange
  const { pools, visible, wait } = setUp();
  pools.add({ ...FLOOR, size: 0.7 });

  // Act
  wait(20);

  // Assert
  near(visible().floor[0].size, 0.7);
});

test('Draw_WallSpotAppeared_HasFullSizeAtOnce', () => {
  // Arrange
  const { pools, visible, wait } = setUp();
  pools.add(WALL);

  // Act
  wait(0.1);

  // Assert
  near(visible().walls[0].size, 1);
});

// Целая часть второго числа: насколько стекли потёки в сотых долях, дробная: видимость.
test('Draw_WallSpotHalfGrown_PacksDripsAndOpacity', () => {
  // Arrange
  const { pools, visible, wait } = setUp();
  pools.add(WALL);

  // Act
  wait(2.5);

  // Assert
  near(visible().walls[0].packed, 75.99);
});

test('Draw_FloorSpotBeforeFading_IsOpaque', () => {
  // Arrange
  const { pools, visible, wait } = setUp();
  pools.add(FLOOR);

  // Act
  wait(100);

  // Assert
  near(visible().floor[0].packed, 0.99);
});

test('Draw_FloorSpotHalfFaded_IsHalfTransparent', () => {
  // Arrange
  const { pools, visible, wait } = setUp();
  pools.add(FLOOR);

  // Act
  wait(105);

  // Assert
  near(visible().floor[0].packed, 0.495);
});

test('Draw_FadeOver_RemovesSpot', () => {
  // Arrange
  const { pools, visible, wait } = setUp();
  pools.add(FLOOR);

  // Act
  wait(110.1);

  // Assert
  assert.equal(visible().floor.length, 0);
});

test('Draw_GameTimeWentBack_RemovesSpot', () => {
  // Arrange
  const { pools, visible, wait } = setUp();
  pools.add(FLOOR);

  // Act
  wait(-5.1);

  // Assert
  assert.equal(visible().floor.length, 0);
});

test('Draw_FloorSpots_LieInThinLayersAboveGround', () => {
  // Arrange
  const { pools, visible, wait } = setUp();
  pools.add(FLOOR);
  pools.add(FLOOR);

  // Act
  wait(1);

  // Assert
  const [first, second] = visible().floor;
  near(first.at[1], 0.212, 1e-6);
  near(second.at[1], 0.21206, 1e-6);
});

test('Draw_WallSpot_StandsOffAlongNormal', () => {
  // Arrange
  const { pools, visible, wait } = setUp();
  pools.add({ ...FLOOR, normal: [-1, 0] });

  // Act
  wait(1);

  // Assert
  const { at } = visible().walls[0];
  [0.988, 0.2, -3].forEach((value, i) => near(at[i], value));
});

test('Add_MoreThanLimit_KeepsNewest240', () => {
  // Arrange
  const { pools, visible, wait } = setUp();

  // Act
  for (let i = 0; i < 245; i++) pools.add({ ...FLOOR, x: i });
  wait(1);

  // Assert
  const { floor } = visible();
  assert.deepEqual([floor.length, floor[0].at[0], floor[239].at[0]], [240, 5, 244]);
});

test('Draw_CalledTwice_AddsMeshesOnce', () => {
  // Arrange
  const { pools, kit } = setUp();

  // Act
  pools.draw(kit);
  pools.draw(kit);

  // Assert
  assert.equal(kit.meshes.length, 2);
});

test('Draw_OnlyFloorSpots_ShowsOnlyFloorMesh', () => {
  // Arrange
  const { pools, kit } = setUp();
  pools.add(FLOOR);

  // Act
  pools.draw(kit);

  // Assert
  assert.deepEqual(kit.meshes.map(({ userData }) => userData.on), [true, false]);
});

test('Draw_FirstTime_SetsUpMeshesAsBefore', () => {
  // Arrange
  const { pools, kit } = setUp();

  // Act
  pools.draw(kit);

  // Assert
  matchesGolden('world/pools-meshes', kit.meshes.map(({ geometry: { attributes, index }, options, userData }) => ({ position: attributes.position, index, options, userData })));
});

test('Draw_SeveralSpotsOverTime_LooksAsBefore', () => {
  // Arrange
  const { pools, visible, wait } = setUp();
  for (let i = 0; i < 4; i++) pools.add({ x: i, y: 0, z: i * 2, size: 0.3 + i * 0.1, delay: i * 0.5, grow: 1 + i, normal: i % 2 ? [0.6, 0.8] : undefined });

  // Act
  const seen = Array.from({ length: 6 }, () => {
    wait(0.7);
    return visible();
  });

  // Assert
  matchesGolden('world/pools-growth', seen);
});

import assert from 'node:assert/strict';
import { beforeEach, test } from 'node:test';

import { createGame } from '../support/game.js';
import { matchesGolden } from '../support/golden.js';
import { loadAmmo } from '../support/subjects/ammo.js';
import { createKit, instancesOf } from '../support/weapon-kit.js';
import { createWorld } from '../support/world.js';

const MESH = Array.from({ length: 27 }, (_, i) => i);
const yes = () => true;
const no = () => false;

let createAmmo;

beforeEach(async () => {
  createWorld();
  ({ createAmmo } = await loadAmmo());
});

const setUp = ({ onPickup = yes, ...overrides } = {}) => {
  const game = createGame(overrides);
  const ammo = createAmmo(game, { mesh: MESH, onPickup });
  const kit = createKit();
  const visible = () => {
    ammo.draw(kit);
    return instancesOf(kit.meshes[0]).map(([[x, height, z, yaw], [size]]) => ({ x, y: -z, height, yaw, size }));
  };
  const wait = (seconds, canPickUp = yes) => {
    game.G.uTime.value += seconds;
    ammo.step(canPickUp);
  };
  return { game, ammo, kit, visible, wait };
};

const inPlaces = (...places) => () => places.shift() ?? null;

test('Step_Walking_PlacesCrateFourteenToFortyTwoMetersAway', () => {
  // Arrange
  const { ammo, wait } = setUp();

  // Act
  for (let i = 0; i < 50; i++) wait(2);

  // Assert
  const away = ammo.distance(ammo.nearest());
  assert.ok(away >= 14 && away <= 42);
});

test('Step_WalkingLong_KeepsThreeCrates', () => {
  // Arrange
  const { visible, wait } = setUp();

  // Act
  for (let i = 0; i < 50; i++) wait(2);

  // Assert
  assert.equal(visible().length, 3);
});

test('Step_WalkingLong_PlacesCratesAsBefore', () => {
  // Arrange
  const { visible, wait } = setUp({ ground: (x) => x / 100 });

  // Act
  for (let i = 0; i < 50; i++) wait(2);

  // Assert
  matchesGolden('weapon/ammo-places', visible());
});

for (const mode of ['car', 'roof', 'boat'])
  test(`Step_Mode${mode}_PlacesNothing`, () => {
    // Arrange
    const { ammo, wait } = setUp({ mode });

    // Act
    wait(2);

    // Assert
    assert.equal(ammo.nearest(), null);
  });

test('Step_PauseNotOver_PlacesNoSecondCrate', () => {
  // Arrange
  const { visible, wait } = setUp({ freeAt: inPlaces([20, 0], [0, 20]) });
  wait(0);

  // Act
  wait(1.4);

  // Assert
  assert.equal(visible().length, 1);
});

test('Step_PauseOver_PlacesSecondCrate', () => {
  // Arrange
  const { visible, wait } = setUp({ freeAt: inPlaces([20, 0], [0, 20]) });
  wait(0);

  // Act
  wait(1.5);

  // Assert
  assert.equal(visible().length, 2);
});

test('Step_NoFreeSpot_PlacesNothing', () => {
  // Arrange
  const { ammo, wait } = setUp({ freeAt: () => null });

  // Act
  wait(2);

  // Assert
  assert.equal(ammo.nearest(), null);
});

for (const [away, count] of [[8.3, 0], [8.5, 1], [94.9, 1], [95, 0]])
  test(`Step_SpotMovedTo${away}Meters_Places${count}Crates`, () => {
    // Arrange
    const { visible, wait } = setUp({ freeAt: () => [away, 0] });

    // Act
    wait(2);

    // Assert
    assert.equal(visible().length, count);
  });

for (const [gap, count] of [[11.9, 1], [12, 2]])
  test(`Step_SpotIs${gap}MetersFromOtherCrate_Leaves${count}Crates`, () => {
    // Arrange
    const { visible, wait } = setUp({ freeAt: inPlaces([20, 0], [20, gap]) });

    // Act
    wait(2);
    wait(2);

    // Assert
    assert.equal(visible().length, count);
  });

test('Step_GroundUnknown_PutsCrateAtZeroHeight', () => {
  // Arrange
  const { visible, wait } = setUp({ freeAt: () => [20, 0], ground: () => null });

  // Act
  wait(2);

  // Assert
  assert.equal(visible()[0].height, 0);
});

test('Step_PlayerReachedCrate_PicksItUp', () => {
  // Arrange
  let picked = 0;
  const { game, ammo, wait } = setUp({ freeAt: inPlaces([20, 0]), onPickup: () => Boolean(++picked) });
  wait(2);
  game.pl.x = 18.8;

  // Act
  wait(0.1);

  // Assert
  assert.deepEqual([picked, ammo.nearest()], [1, null]);
});

test('Step_PlayerTooFarFromCrate_LeavesIt', () => {
  // Arrange
  let picked = 0;
  const { game, ammo, wait } = setUp({ freeAt: inPlaces([20, 0]), onPickup: () => Boolean(++picked) });
  wait(2);
  game.pl.x = 18.6;

  // Act
  wait(0.1);

  // Assert
  assert.deepEqual([picked, ammo.nearest().x], [0, 20]);
});

test('Step_PlayerNeedsNoAmmo_LeavesCrate', () => {
  // Arrange
  const { game, ammo, wait } = setUp({ freeAt: inPlaces([20, 0]), onPickup: no });
  wait(2);
  game.pl.x = 20;

  // Act
  wait(0.1);

  // Assert
  assert.equal(ammo.nearest().x, 20);
});

test('Step_PickingUpForbidden_LeavesCrateUntouched', () => {
  // Arrange
  let picked = 0;
  const { game, wait } = setUp({ freeAt: inPlaces([20, 0]), onPickup: () => Boolean(++picked) });
  wait(2);
  game.pl.x = 20;

  // Act
  wait(0.1, no);

  // Assert
  assert.equal(picked, 0);
});

test('Step_PlayerWentFarAway_RemovesCrate', () => {
  // Arrange
  const { game, ammo, wait } = setUp({ freeAt: inPlaces([20, 0]) });
  wait(2);
  game.pl.x = -76;

  // Act
  wait(0.1);

  // Assert
  assert.equal(ammo.nearest(), null);
});

test('Nearest_SeveralCrates_ReturnsClosest', () => {
  // Arrange
  const { game, ammo, wait } = setUp({ freeAt: inPlaces([20, 0], [0, 30], [-40, 0]) });
  for (let i = 0; i < 3; i++) wait(2);
  game.pl.y = 20;

  // Act
  const { x, y } = ammo.nearest();

  // Assert
  assert.deepEqual([x, y], [0, 30]);
});

test('Draw_CrateJustPlaced_StartsTiny', () => {
  // Arrange
  const { visible, wait } = setUp({ freeAt: inPlaces([20, 0]) });

  // Act
  wait(2);

  // Assert
  assert.equal(visible()[0].size.toFixed(3), '0.050');
});

test('Draw_CrateGrowing_ReachesPartOfSize', () => {
  // Arrange
  const { game, visible, wait } = setUp({ freeAt: inPlaces([20, 0]) });
  wait(2);

  // Act
  game.G.uTime.value += 0.2;

  // Assert
  assert.equal(visible()[0].size.toFixed(3), '0.600');
});

test('Draw_CrateGrown_HasFullSize', () => {
  // Arrange
  const { game, visible, wait } = setUp({ freeAt: inPlaces([20, 0]) });
  wait(2);

  // Act
  game.G.uTime.value += 5;

  // Assert
  assert.equal(visible()[0].size, 1);
});

test('Draw_MeshWithPackedVertices_SplitsIntoPositionNormalColor', () => {
  // Arrange
  const { ammo, kit } = setUp();

  // Act
  ammo.draw(kit);

  // Assert
  const { position, normal, color } = kit.meshes[0].geometry.attributes;
  assert.deepEqual([position, normal, color].map(({ array }) => [...array]), [
    [0, 1, 2, 9, 10, 11, 18, 19, 20],
    [3, 4, 5, 12, 13, 14, 21, 22, 23],
    [6, 7, 8, 15, 16, 17, 24, 25, 26],
  ]);
});

test('Draw_CalledTwice_AddsSingleMesh', () => {
  // Arrange
  const { ammo, kit } = setUp();

  // Act
  ammo.draw(kit);
  ammo.draw(kit);

  // Assert
  assert.equal(kit.meshes.length, 1);
});

for (const [name, places, shown] of [['NoCrates', [], false], ['HasCrate', [[20, 0]], true]])
  test(`Draw_${name}_MeshShownIs${shown}`, () => {
    // Arrange
    const { ammo, kit, wait } = setUp({ freeAt: inPlaces(...places) });
    wait(2);

    // Act
    ammo.draw(kit);

    // Assert
    const [{ userData, geometry }] = kit.meshes;
    assert.deepEqual([userData.on, geometry.attributes.iA.needsUpdate, geometry.attributes.iB.needsUpdate], [shown, true, true]);
  });

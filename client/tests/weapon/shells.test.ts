import assert from 'node:assert/strict';
import { beforeEach, test } from 'node:test';

import { createGame } from '../support/game.ts';
import { matchesGolden } from '../support/golden.ts';
import { loadShells } from '../support/subjects/shells.ts';
import { createKit, instancesOf } from '../support/weapon-kit.ts';
import { createWorld } from '../support/world.ts';
import type { WeaponName } from '../../src/weapon/catalog.ts';
import type { BufferAttribute } from 'three';

const STEP = 1 / 60;
const RADIUS = { pistol: 0.0055, rifle: 0.0055, shotgun: 0.0105 };

let createShells: typeof import('../../src/weapon/shells.ts').createShells;

beforeEach(async () => {
  createWorld();
  ({ createShells } = await loadShells());
});

const setUp = (overrides?: object) => {
  const landed: { name: string; loudness: number }[] = [];
  const shells = createShells(createGame(overrides), { onLand: (name, loudness) => landed.push({ name, loudness }) });
  const kit = createKit();
  const visible = () => {
    shells.draw(kit);
    return instancesOf(kit.meshes[0]).map(([[x, y, z, yaw], [tumble, width, length, plastic]]) => ({ at: [x, y, z], yaw, tumble, width, length, plastic }));
  };
  const wait = (seconds: number) => {
    for (let i = 0; i < Math.round(seconds / STEP); i++) shells.step(STEP);
  };
  const drop = (name: WeaponName = 'pistol', { at = [0, 1, 0], speed = [0, 0, 0], yaw = 0 } = {}) => shells.add(name, { at, speed, yaw });
  return { landed, shells, kit, visible, wait, drop };
};

const near = (actual: number, expected: number, gap = 1e-4) => assert.ok(Math.abs(actual - expected) < gap, `${actual} вместо ${expected}`);

for (const name of ['pistol', 'rifle', 'shotgun'] as const) {
  test(`Step_${name}CaseThrown_FliesAsBefore`, () => {
    // Arrange
    const { visible, wait, drop } = setUp();
    drop(name, { at: [0.2, 1.5, -0.3], speed: [2, 1.5, 0.3], yaw: 0.7 });

    // Act
    const path = Array.from({ length: 40 }, () => {
      wait(STEP * 3);
      return visible()[0];
    });

    // Assert
    matchesGolden(`weapon/shells-${name}`, path);
  });

  test(`Step_${name}CaseFell_LiesOnGround`, () => {
    // Arrange
    const { visible, wait, drop } = setUp({ ground: () => 2 });
    drop(name, { at: [0, 3, 0] });

    // Act
    wait(5);

    // Assert
    near(visible()[0].at[1], 2 + RADIUS[name]);
  });
}

test('Add_WithYaw_TurnsCaseOppositeWay', () => {
  // Arrange
  const { visible, drop } = setUp();

  // Act
  drop('pistol', { yaw: 0.5 });

  // Assert
  near(visible()[0].yaw, -0.5);
});

test('Step_CaseSettled_StaysStill', () => {
  // Arrange
  const { visible, wait, drop } = setUp();
  drop();
  wait(5);
  const before = visible();

  // Act
  wait(5);

  // Assert
  assert.deepEqual(visible(), before);
});

test('Step_CaseSettled_LiesFlat', () => {
  // Arrange
  const { visible, wait, drop } = setUp();
  drop();

  // Act
  wait(5);

  // Assert
  near(Math.sin(visible()[0].tumble), 0);
});

test('Step_CaseBounces_RingsOnce', () => {
  // Arrange
  const { landed, wait, drop } = setUp();
  drop('rifle', { at: [0, 2, 0] });

  // Act
  wait(5);

  // Assert
  assert.deepEqual(landed.map(({ name }) => name), ['rifle']);
});

test('Step_CaseLandsNearPlayer_RingsLoud', () => {
  // Arrange
  const { landed, wait, drop } = setUp();
  drop();

  // Act
  wait(2);

  // Assert
  assert.ok(landed[0].loudness >= 0.75 && landed[0].loudness <= 1.1);
});

test('Step_CaseLandsSixMetersAway_RingsTwiceQuieter', () => {
  // Arrange
  const { landed, wait, drop } = setUp({ player: { x: 10, y: 6 } });
  drop('pistol', { at: [10, 1, -12] });

  // Act
  wait(2);

  // Assert
  assert.ok(landed[0].loudness >= 0.375 && landed[0].loudness <= 0.55);
});

test('Step_CaseFallsIntoWater_SinksSilently', () => {
  // Arrange
  const { landed, visible, wait, drop } = setUp({ ground: () => null, water: () => true });
  drop();

  // Act
  wait(2);

  // Assert
  assert.deepEqual([landed.length, visible().length], [0, 0]);
});

test('Step_CaseFallsOnBridgeOverWater_StaysOnBridge', () => {
  // Arrange
  const { landed, visible, wait, drop } = setUp({ ground: () => 0.5, water: () => true });
  drop();

  // Act
  wait(2);

  // Assert
  assert.deepEqual([landed.length, visible().length], [1, 1]);
});

test('Step_NoGroundBelow_FallsToWaterLevel', () => {
  // Arrange
  const { visible, wait, drop } = setUp({ ground: () => null, waterLevel: -1.5 });
  drop();

  // Act
  wait(5);

  // Assert
  near(visible()[0].at[1], -1.5 + RADIUS.pistol);
});

test('Step_GroundAsked_UsesGameCoordinatesAndHeightAboveCase', () => {
  // Arrange
  const asked: number[][] = [];
  const { shells, drop } = setUp({
    ground: (...args: number[]) => {
      asked.push(args);
      return 0;
    },
  });
  drop('pistol', { at: [3, 2, -5] });

  // Act
  shells.step(0);

  // Assert
  assert.deepEqual(asked, [[3, 5, 3]]);
});

test('Step_FortyFiveSecondsPassed_KeepsFullSize', () => {
  // Arrange
  const { visible, wait, drop } = setUp();
  drop();

  // Act
  wait(44.9);

  // Assert
  near(visible()[0].length, 0.021);
});

test('Step_HalfSecondAfterLifetime_ShrinksToHalf', () => {
  // Arrange
  const { visible, wait, drop } = setUp();
  drop('shotgun');

  // Act
  wait(45.5);

  // Assert
  near(visible()[0].length, 0.033);
  near(visible()[0].width, 0.00525);
});

test('Step_LifetimeOver_RemovesCase', () => {
  // Arrange
  const { visible, wait, drop } = setUp();
  drop();

  // Act
  wait(46.1);

  // Assert
  assert.equal(visible().length, 0);
});

test('Add_MoreThanLimit_KeepsNewest120', () => {
  // Arrange
  const { visible, drop } = setUp();

  // Act
  for (let i = 0; i < 125; i++) drop('pistol', { at: [i, 1, 0] });

  // Assert
  const shown = visible();
  assert.deepEqual([shown.length, shown[0].at[0], shown[119].at[0]], [120, 5, 124]);
});

test('Draw_DifferentWeapons_OnlyShotgunCaseIsPlastic', () => {
  // Arrange
  const { visible, drop } = setUp();

  // Act
  for (const name of ['pistol', 'rifle', 'shotgun'] as const) drop(name);

  // Assert
  assert.deepEqual(visible().map(({ plastic }) => plastic), [0, 0, 1]);
});

test('Draw_CalledTwice_AddsSingleMesh', () => {
  // Arrange
  const { shells, kit } = setUp();

  // Act
  shells.draw(kit);
  shells.draw(kit);

  // Assert
  assert.equal(kit.meshes.length, 1);
});

test('Draw_NoCases_HidesMesh', () => {
  // Arrange
  const { shells, kit } = setUp();

  // Act
  shells.draw(kit);

  // Assert
  assert.equal(kit.meshes[0].userData.on, false);
});

test('Draw_HasCases_ShowsMeshAndUploadsPlaces', () => {
  // Arrange
  const { shells, kit, drop } = setUp();
  drop();

  // Act
  shells.draw(kit);

  // Assert
  const [{ userData, geometry }] = kit.meshes;
  assert.deepEqual([userData.on, (geometry.attributes.iA as BufferAttribute).needsUpdate, (geometry.attributes.iB as BufferAttribute).needsUpdate], [true, true, true]);
});

test('Draw_FirstTime_BuildsCaseShapeAsBefore', () => {
  // Arrange
  const { shells, kit } = setUp();

  // Act
  shells.draw(kit);

  // Assert
  const [{ geometry: { attributes: { position, normal, base } }, options }] = kit.meshes;
  matchesGolden('weapon/shells-shape', { position, normal, base, options });
});

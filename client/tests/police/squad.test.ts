import assert from 'node:assert/strict';
import { beforeEach, test } from 'node:test';

import { matchesGolden } from '../support/golden.ts';
import { stepScenes } from '../support/police-scenes.ts';
import { createTown } from '../support/police-town.ts';
import { loadPoliceSquad } from '../support/subjects/police-squad.ts';
import { createWorld } from '../support/world.ts';
import type { Stage } from '../../src/engine/page/places/scene-engine/stage.ts';
import type { People } from '../../src/people/index.ts';
import type { createSquad as CreateSquad } from '../../src/police/squad.ts';
import type { FigureDouble, SceneDouble } from '../support/police-scenes.ts';
import type { TownOptions } from '../support/police-town.ts';

/** настоящий отряд, у которого фигуры поддельные */
type SquadDouble = Omit<ReturnType<typeof CreateSquad>, 'man'> & { man: (slot: number) => FigureDouble };

type Fallen = { buried: boolean };

const COP = { x: 104, y: 203, yaw: Math.PI / 2, height: 0, phase: 1, pace: 0, pitch: 0, kick: 0, aiming: false };

let createSquad: typeof CreateSquad;

beforeEach(async () => {
  createWorld();
  ({ createSquad } = await loadPoliceSquad());
});

const squadIn = (options?: TownOptions) => {
  const town = createTown(options);
  Object.assign(town.game.player, { x: 100, y: 200 });
  return { ...town, squad: createSquad(town.game, town.people as unknown as People) as unknown as SquadDouble };
};

const loadedSquad = (options?: TownOptions) => {
  const stand = squadIn(options);
  stand.squad.call(stand.game.player);
  stepScenes(stand.game);
  stand.squad.call(stand.game.player);
  return stand;
};

test('Call_GameWithoutScenes_ReturnsFalse', () => {
  // Arrange
  const { squad, game } = squadIn({ sceneManager: null });

  // Act
  const ready = squad.call(game.player);

  // Assert
  assert.equal(ready, false);
});

test('Call_SceneNotBuiltYet_ReturnsFalse', () => {
  // Arrange
  const { squad, game } = squadIn();

  // Act
  const ready = squad.call(game.player);

  // Assert
  assert.equal(ready, false);
  assert.equal(squad.figures, null);
  assert.equal(squad.man(0), undefined);
});

test('Call_SceneBuilt_ReturnsTrue', () => {
  // Arrange
  const { squad, game } = squadIn();
  squad.call(game.player);
  stepScenes(game);

  // Act
  const ready = squad.call(game.player);

  // Assert
  assert.equal(ready, true);
  assert.equal(squad.figures!.people.length, squad.SLOTS);
});

test('Call_ManyTimes_RegistersOneHiddenScene', () => {
  // Arrange
  const { squad, game } = loadedSquad();

  // Act
  squad.call(game.player);

  // Assert
  assert.equal(game.sceneManager.entries.length, 1);
  assert.ok(game.sceneManager.entries[0].description.hidden);
});

test('Call_BrokenScene_ReturnsFalse', () => {
  // Arrange
  const { squad, game } = squadIn();
  squad.call(game.player);
  game.sceneManager.entries[0].stage = { hasFailed: 1 } as unknown as Stage;

  // Act
  const ready = squad.call(game.player);

  // Assert
  assert.equal(ready, false);
  assert.equal(squad.figures, null);
});

test('Call_PlayerWithin250Metres_KeepsScene', () => {
  // Arrange
  const { squad, game } = loadedSquad();

  // Act
  const ready = squad.call({ x: 349, y: 200 });

  // Assert
  assert.equal(ready, true);
});

test('Call_PlayerFurtherThan250Metres_MovesSceneToPlayer', () => {
  // Arrange
  const { squad, game } = loadedSquad();
  Object.assign(game.player, { x: 351, y: 200 });

  // Act
  const answers = Array.from({ length: 3 }, () => {
    const ready = squad.call(game.player);
    stepScenes(game);
    return ready;
  });
  squad.show(0, { ...COP, x: 351, y: 200 });

  // Assert
  assert.deepEqual(answers, [false, false, true]);
  assert.deepEqual([squad.man(0).x, squad.man(0).z], [0, 0]);
});

test('Dismiss_LoadedSquad_UnloadsFigures', () => {
  // Arrange
  const { squad, game } = loadedSquad();

  // Act
  squad.dismiss();
  game.player.x++;
  stepScenes(game);

  // Assert
  assert.equal(squad.figures, null);
});

test('Build_EveryFigure_IsHiddenUndergroundWithGunInRightHand', () => {
  // Arrange
  const { squad, game } = loadedSquad();

  // Act
  const { people: men, guns } = game.sceneManager.entries[0].stage as unknown as SceneDouble;

  // Assert
  assert.equal(men.length, squad.SLOTS);
  assert.ok(men.every((man) => man.height < -50));
  assert.deepEqual(guns.map(({ man }) => man), men);
  assert.ok(guns.every(({ hold, boxes }) => hold === 'R' && boxes.length > 0));
});

test('Show_CopOnStreet_PlacesFigureInSceneCoordinates', () => {
  // Arrange
  const { squad } = loadedSquad();

  // Act
  squad.show(2, COP);

  // Assert
  const { x, z, turn, height } = squad.man(2);
  assert.deepEqual([x, z, turn, height], [4, -3, 90, 0]);
});

for (const [name, ground, expected] of [['HighGround', 3, 1], ['GroundBelowSea', -2, 4], ['NoGround', null, 4]])
  test(`Show_SceneOn${name}_CountsHeightFromSceneBase`, () => {
    // Arrange
    const { squad } = loadedSquad({ ground: () => ground });

    // Act
    squad.show(0, { ...COP, height: 4 });

    // Assert
    assert.equal(squad.man(0).height, expected);
  });

test('Show_WalkingCop_PosesAsBefore', () => {
  // Arrange
  const { squad } = loadedSquad();

  // Act
  const poses = [0, 0.05, 1.7, 3, 5.6].flatMap((pace) => [0, 1, 2.5, 4].map((phase) => {
    squad.show(0, { ...COP, pace, phase });
    return squad.man(0).posed;
  }));

  // Assert
  matchesGolden('police/squad-walk', poses);
});

test('Show_AimingCop_PosesAsBefore', () => {
  // Arrange
  const { squad } = loadedSquad();

  // Act
  const poses = [0, 2.1].flatMap((pace) => [-20, 0, 40].flatMap((pitch) => [0, 1].map((kick) => {
    squad.show(0, { ...COP, aiming: true, pace, pitch, kick });
    return squad.man(0).posed;
  })));

  // Assert
  matchesGolden('police/squad-aim', poses);
});

test('Show_AimingCop_RaisesRightArm', () => {
  // Arrange
  const { squad } = loadedSquad();

  // Act
  const [calm, aiming] = [false, true].map((value) => {
    squad.show(0, { ...COP, aiming: value });
    return squad.man(0).posed!.rightArm![0];
  });

  // Assert
  assert.equal(calm, 0);
  assert.equal(aiming, 88);
});

test('Hide_ShownCop_MovesFigureUnderground', () => {
  // Arrange
  const { squad } = loadedSquad();
  squad.show(1, COP);

  // Act
  squad.hide(1);

  // Assert
  assert.ok(squad.man(1).height < -50);
});

test('Hide_SceneNotBuilt_DoesNothing', () => {
  // Arrange
  const { squad } = squadIn();

  // Act
  const hide = () => squad.hide(0);

  // Assert
  assert.doesNotThrow(hide);
});

test('IsDown_FallenFigure_ReturnsTrueOnlyForIt', () => {
  // Arrange
  const { squad, people } = loadedSquad();

  // Act
  people.fallen.set(squad.man(3), {} as Fallen);

  // Assert
  assert.deepEqual([squad.isDown(3), squad.isDown(4)], [true, false]);
});

test('Revive_FallenFigure_StandsUpAndCanPoseAgain', () => {
  // Arrange
  const { squad, people } = loadedSquad();
  const figure = squad.man(3) as Omit<FigureDouble, 'pose'> & { pose: () => unknown };
  people.fallen.set(figure, {} as Fallen);
  figure.pose = () => {};

  // Act
  squad.revive(3);
  squad.show(3, { ...COP, aiming: true });

  // Assert
  assert.equal(squad.isDown(3), false);
  assert.equal(figure.posed!.rightArm![0], 88);
});

test('Hide_FallenFigure_RevivesIt', () => {
  // Arrange
  const { squad, people } = loadedSquad();
  people.fallen.set(squad.man(3), {} as Fallen);

  // Act
  squad.hide(3);

  // Assert
  assert.equal(squad.isDown(3), false);
});

test('Muzzle_CopFacingEast_IsAheadOfRightHand', () => {
  // Arrange
  const { squad } = loadedSquad({ ground: () => 3 });
  squad.show(0, { ...COP, height: 3 });

  // Act
  const [x, height, z] = squad.muzzle(0, COP);

  // Assert
  assert.ok(Math.hypot(x - 104.54, height - 4.45, z + 203) < 1e-9, `${[x, height, z]}`);
});

test('Muzzle_CopFacingNorth_IsShiftedNorth', () => {
  // Arrange
  const { squad } = loadedSquad();
  squad.show(0, COP);

  // Act
  const [x, , z] = squad.muzzle(0, { yaw: 0 });

  // Assert
  assert.ok(Math.hypot(x - 104.3, z + 203.24) < 1e-9);
});

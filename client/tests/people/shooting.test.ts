import assert from 'node:assert/strict';
import { test } from 'node:test';

import { matchesGolden } from '../support/golden.ts';
import { createMan, createScene, createStreet, EAST, NORTH } from '../support/life-street.ts';

const near = (actual: number, expected: number, gap = 1e-6) => assert.ok(Math.abs(actual - expected) < gap, `${actual} вместо ${expected}`);

test('Trace_StandingMan_ReturnsHimAndDistanceToBody', async () => {
  // Arrange
  const man = createMan();
  const { people } = await createStreet({ people: [man] });

  // Act
  const found = people.trace([0, 1.5, 0], NORTH, 50);

  // Assert
  assert.equal(found!.target.man, man);
  assert.equal(found!.target.body, undefined);
  near(found!.distance, 9.73);
});

for (const [name, from, hits] of [
  ['InsideShoulder', [0.26, 1.5, 0], true],
  ['PastShoulder', [0.28, 1.5, 0], false],
  ['TopOfHead', [0, 1.96, 0], true],
  ['AboveHead', [0, 1.98, 0], false],
  ['Shin', [0, 0.18, 0], true],
  ['BelowFeet', [0, 0.16, 0], false],
] as const)
  test(`Trace_${name}_${hits ? 'Hits' : 'Misses'}`, async () => {
    // Arrange
    const { people } = await createStreet({ people: [createMan()] });

    // Act
    const found = people.trace(from as unknown as number[], NORTH, 50);

    // Assert
    assert.equal(Boolean(found), hits);
  });

test('Trace_ManBeyondLimit_Misses', async () => {
  // Arrange
  const { people } = await createStreet({ people: [createMan()] });

  // Act
  const found = people.trace([0, 1.5, 0], NORTH, 9.7);

  // Assert
  assert.equal(found, null);
});

test('Trace_ManBehindShooter_Misses', async () => {
  // Arrange
  const { people } = await createStreet({ people: [createMan({ y: -10 })] });

  // Act
  const found = people.trace([0, 1.5, 0], NORTH, 50);

  // Assert
  assert.equal(found, null);
});

test('Trace_FromInsideMan_HitsAtZeroDistance', async () => {
  // Arrange
  const { people } = await createStreet({ people: [createMan()] });

  // Act
  const found = people.trace([0, 1.5, -10], NORTH, 50);

  // Assert
  assert.equal(found!.distance, 0);
});

test('Trace_StraightDownOnStandingMan_Misses', async () => {
  // Arrange
  const { people } = await createStreet({ people: [createMan()] });

  // Act
  const found = people.trace([0, 5, -10], [0, -1, 0], 50);

  // Assert
  assert.equal(found, null);
});

test('Trace_SlopingShotFallsShortOfMan_Misses', async () => {
  // Arrange
  const { people } = await createStreet({ people: [createMan()] });
  const slope = Math.hypot(1, 0.2);

  // Act
  const found = people.trace([0, 1.5, 0], [0, -0.2 / slope, -1 / slope], 50);

  // Assert
  assert.equal(found, null);
});

test('Trace_TwoMenInLine_ReturnsNearest', async () => {
  // Arrange
  const [far, close] = [createMan({ y: 12 }), createMan({ y: 6 })];
  const { people } = await createStreet({ people: [far, close] });

  // Act
  const found = people.trace([0, 1.5, 0], NORTH, 50);

  // Assert
  assert.equal(found!.target.man, close);
});

test('Trace_ManOnStep_RaisesHisBody', async () => {
  // Arrange
  const { people } = await createStreet({ people: [createMan({ z: 2 })] });

  // Act
  const [low, high] = [2.1, 3.9].map((height) => people.trace([0, height, 0], NORTH, 50));

  // Assert
  assert.equal(low, null);
  assert.ok(high);
});

test('Trace_SittingMan_IsLowerThanStanding', async () => {
  // Arrange
  const { people } = await createStreet({ people: [createMan({ sit: true })] });

  // Act
  const [chest, overHead] = [1.4, 1.5].map((height) => people.trace([0, height, 0], NORTH, 50));

  // Assert
  assert.ok(chest);
  assert.equal(overHead, null);
});

for (const [name, props] of [
  ['MarkedAsKid', { kid: true }],
  ['Short', { heightScale: 0.79 }],
  ['WithShortFigure', { appearance: { heightScale: 0.79, wk: 'walk' } }],
] as const)
  test(`Trace_Child${name}_PassesThrough`, async () => {
    // Arrange
    const { people } = await createStreet({ people: [createMan(props)] });

    // Act
    const found = people.trace([0, 0.6, 0], NORTH, 50);

    // Assert
    assert.equal(found, null);
  });

test('Trace_ShortAdult_HitsUpToHisHeight', async () => {
  // Arrange
  const { people } = await createStreet({ people: [createMan({ heightScale: 1, appearance: { heightScale: 0.8, wk: 'walk' } })] });

  // Act
  const [head, overHead] = [1.6, 1.62].map((height) => people.trace([0, height, 0], NORTH, 50));

  // Assert
  assert.ok(head);
  assert.equal(overHead, null);
});

for (const [name, props] of [['Hidden', { isHidden: true }], ['NotPlacedYet', { x: undefined }]] as const)
  test(`Trace_${name}Man_Misses`, async () => {
    // Arrange
    const { people } = await createStreet({ people: [createMan(props)] });

    // Act
    const found = people.trace([0, 1.5, 0], NORTH, 50);

    // Assert
    assert.equal(found, null);
  });

test('Trace_CrowdNotDrawnYet_UsesMenOfGame', async () => {
  // Arrange
  const man = createMan();
  const street = await createStreet();
  street.crowd = undefined;
  street.game.people = [man];

  // Act
  const found = street.people.trace([0, 1.5, 0], NORTH, 50);

  // Assert
  assert.equal(found!.target.man, man);
});

test('Trace_ManOfStreetScene_ReturnsHim', async () => {
  // Arrange
  const scene = createScene({ x: 30, y: 20, people: [{ x: 1, z: 2 }] });
  const { people } = await createStreet({ scenes: [scene] });

  // Act
  const found = people.trace([31, 1.5, 0], NORTH, 50);

  // Assert
  assert.equal(found!.target.man, scene.stage.people[0]);
  near(found!.distance, 17.73);
});

for (const [name, options] of [
  ['BrokenScene', { bad: true }],
  ['ChildOfScene', { people: [{ heightScale: 0.79 }] }],
  ['LyingManOfScene', { people: [{ currentPose: { tilt: -45 } }] }],
] as const)
  test(`Trace_${name}_Misses`, async () => {
    // Arrange
    const { people } = await createStreet({ scenes: [createScene(options as object)] });

    // Act
    const found = people.trace([0, 1, 0], NORTH, 50);

    // Assert
    assert.equal(found, null);
  });

for (const [y, hits] of [[199, true], [201, false]] as const)
  test(`Trace_SceneAt${y}Metres_${hits ? 'Hits' : 'IsIgnored'}`, async () => {
    // Arrange
    const { people } = await createStreet({ scenes: [createScene({ y })] });

    // Act
    const found = people.trace([0, 1.5, 0], NORTH, 300);

    // Assert
    assert.equal(Boolean(found), hits);
  });

test('Trace_CrouchedManOfScene_IsLower', async () => {
  // Arrange
  const { people } = await createStreet({ scenes: [createScene({ people: [{ currentPose: { dy: -0.5 } }] })] });

  // Act
  const [body, overHead] = [1.3, 1.4].map((height) => people.trace([0, height, 0], NORTH, 50));

  // Assert
  assert.ok(body);
  assert.equal(overHead, null);
});

test('Trace_SceneAboveItsLocalGround_LiftsMan', async () => {
  // Arrange
  const { people } = await createStreet({ scenes: [createScene({ ground: 1, people: [{ y: 1 }] })], ground: () => 3 });

  // Act
  const [low, high] = [2.9, 4.7].map((height) => people.trace([0, height, 0], NORTH, 50));

  // Assert
  assert.equal(low, null);
  assert.ok(high);
});

test('Hit_StandingMan_KnocksHimDown', async () => {
  // Arrange
  const man = createMan();
  const street = await createStreet({ people: [man] });

  // Act
  street.shootDown(man);
  street.advance(1);

  // Assert
  assert.equal(street.people.fallen.has(man), true);
  assert.equal(man.fall, 90);
  assert.deepEqual(street.moans, [0.5]);
});

for (const [name, props, dir, fall] of [
  ['InBack', { yaw: 0 }, NORTH, 90],
  ['InFace', { yaw: Math.PI }, NORTH, -90],
  ['InBackWithPram', { appearance: { heightScale: 1, walkClip: 'pram' } }, NORTH, -90],
  ['InFaceWithCart', { yaw: Math.PI, appearance: { heightScale: 1, walkClip: 'cart' } }, NORTH, 90],
] as const)
  test(`Hit_${name}_Falls${fall > 0 ? 'Forward' : 'Backward'}`, async () => {
    // Arrange
    const man = createMan(props);
    const street = await createStreet({ people: [man] });

    // Act
    street.shootDown(man, dir);
    street.advance(1);

    // Assert
    assert.equal(man.fall, fall);
  });

test('Hit_PramOwnerRunningInPanic_StillFallsBackward', async () => {
  // Arrange
  const man = createMan({ appearance: { heightScale: 1, walkClip: 'pram' } });
  const street = await createStreet({ people: [man] });
  street.people.panic([0, 0, 0]);

  // Act
  street.shootDown(man);
  street.advance(1);

  // Assert
  assert.equal(man.fall, -90);
});

test('Step_WhileFalling_TiltsAsBefore', async () => {
  // Arrange
  const man = createMan();
  const street = await createStreet({ people: [man] });
  street.shootDown(man, NORTH, 5);
  const path: unknown[] = [];

  // Act
  street.advance(0.6, 0.05, () => path.push([man.fall ?? 0, man.hopHeight ?? 0, man.shoveX, man.shoveY]));

  // Assert
  matchesGolden('people/falling', path);
});

test('Trace_LyingMan_HitsLyingBodyFromSide', async () => {
  // Arrange
  const man = createMan();
  const street = await createStreet({ people: [man] });
  street.shootDown(man);
  street.advance(1);

  // Act
  const found = street.people.trace([-5, 0.3, -11], EAST, 50);

  // Assert
  assert.equal(found!.target.man, man);
  assert.ok(found!.target.body);
  near(found!.distance, 4.73);
});

for (const [name, from] of [['WhereHeStood', [-5, 1.5, -10]], ['BehindFeet', [-5, 0.3, -9.7]], ['PastHead', [-5, 0.3, -12.1]], ['OverBody', [-5, 0.6, -11]]] as const)
  test(`Trace_LyingMan${name}_Misses`, async () => {
    // Arrange
    const man = createMan();
    const street = await createStreet({ people: [man] });
    street.shootDown(man);
    street.advance(1);

    // Act
    const found = street.people.trace(from as unknown as number[], EAST, 50);

    // Assert
    assert.equal(found, null);
  });

test('Trace_StraightDownOnLyingMan_Hits', async () => {
  // Arrange
  const man = createMan();
  const street = await createStreet({ people: [man] });
  street.shootDown(man);
  street.advance(1);

  // Act
  const found = street.people.trace([0, 3, -11], [0, -1, 0], 50);

  // Assert
  near(found!.distance, 2.43);
});

test('Trace_LyingManBehindShooterOrBeyondLimit_Misses', async () => {
  // Arrange
  const man = createMan();
  const street = await createStreet({ people: [man] });
  street.shootDown(man);
  street.advance(1);

  // Act
  const behind = street.people.trace([5, 0.3, -11], EAST, 50);
  const tooFar = street.people.trace([-5, 0.3, -11], EAST, 4.7);

  // Assert
  assert.deepEqual([behind, tooFar], [null, null]);
});

test('Trace_WhileManIsFalling_FollowsHisBodyAsBefore', async () => {
  // Arrange
  const man = createMan();
  const street = await createStreet({ people: [man] });
  street.shootDown(man);
  const seen: unknown[] = [];

  // Act
  street.advance(0.5, 0.05, () => seen.push([0.4, 0.9, 1.4, 1.8].map((height) => street.people.trace([0, height, 0], NORTH, 50)?.distance ?? null)));

  // Assert
  matchesGolden('people/falling-body', seen);
});

test('Hit_FirstShot_SplattersBloodAsBefore', async () => {
  // Arrange
  const man = createMan();
  const street = await createStreet({ people: [man] });

  // Act
  street.shootDown(man);

  // Assert
  assert.equal(street.spots.length, 16);
  matchesGolden('people/blood', street.spots);
});

test('Step_AfterFall_SpreadsOnePoolUnderChest', async () => {
  // Arrange
  const man = createMan();
  const street = await createStreet({ people: [man] });
  street.shootDown(man);
  const before = street.spots.length;

  // Act
  street.advance(3);

  // Assert
  assert.equal(street.spots.length, before + 1);
  const { x, y, z, size, grow } = street.spots.at(-1)!;
  near(x, 0);
  near(y, 0.17);
  near(z, -10 - 0.62 * 1.8);
  assert.ok(size >= 0.95 && size < 1.3);
  assert.equal(grow, 5);
});

test('Step_AfterHit_SpurtsBloodForShortTime', async () => {
  // Arrange
  const man = createMan();
  const street = await createStreet({ people: [man] });
  street.shootDown(man);

  // Act
  street.advance(4, 0.1);

  // Assert
  const spurts = street.game.log.filter(([name]) => name === 'DB.emit');
  assert.ok(spurts.length === 12 || spurts.length === 13);
  matchesGolden('people/spurts', spurts);
});

test('Step_FallenStatue_DoesNotBleed', async () => {
  // Arrange
  const man = createMan({ tripState: true });
  const street = await createStreet({ people: [man] });
  street.shootDown(man);
  const before = street.spots.length;

  // Act
  street.advance(3);

  // Assert
  assert.equal(street.spots.length, before);
  assert.deepEqual(street.game.log, []);
});

test('Step_EngineMovesLyingMan_ReturnsHimToPlace', async () => {
  // Arrange
  const man = createMan();
  const street = await createStreet({ people: [man] });
  street.shootDown(man);
  street.advance(1);

  // Act
  Object.assign(man, { x: 3, y: 14, yaw: 1, act: null });
  street.advance(0.1);

  // Assert
  assert.deepEqual([man.x, man.y, man.yaw, man.act], [0, 10, 0, { clip: 'fear', endsAt: Infinity }]);
});

test('Hit_LyingMan_PushesHimAlongShot', async () => {
  // Arrange
  const man = createMan();
  const street = await createStreet({ people: [man] });
  street.shootDown(man);
  street.advance(1);
  const before = street.spots.length;

  // Act
  street.shoot([-5, 0.3, -11], EAST, 5);
  street.advance(0.1);

  // Assert
  near(man.x, 0.1);
  near(man.y, 10);
  assert.equal(street.spots.length, before + 3);
});

test('Hit_LyingManAgainstWall_KeepsHimInPlace', async () => {
  // Arrange
  const man = createMan();
  const street = await createStreet({ people: [man], isInsideBuilding: (x: number) => x > 0.05 });
  street.shootDown(man);
  street.advance(1);

  // Act
  street.shoot([-5, 0.3, -11], EAST, 5);
  street.advance(0.1);

  // Assert
  assert.equal(man.x, 0);
});

test('Hit_SecondPelletOfSameShot_AddsForceWithoutBlood', async () => {
  // Arrange
  const man = createMan();
  const street = await createStreet({ people: [man] });
  street.shootDown(man, NORTH, 2);
  const before = street.spots.length;

  // Act
  const second = street.shootDown(man, NORTH, 2);

  // Assert
  assert.ok(second.target.body);
  assert.deepEqual([man.shoveX, man.shoveY], [0, 4]);
  assert.equal(street.spots.length, before);
  assert.equal(street.moans.length, 1);
});

for (const [pause, blood] of [[0.04, 0], [0.06, 3]] as const)
  test(`Hit_FallingMan${pause}SecondsLater_Adds${blood}BloodSpots`, async () => {
    // Arrange
    const man = createMan();
    const street = await createStreet({ people: [man] });
    street.shootDown(man);
    const before = street.spots.length;
    street.advance(pause, pause);

    // Act
    street.shootDown(man);

    // Assert
    assert.equal(street.spots.length, before + blood);
  });

test('Hit_WithoutForce_PushesWithDefaultForce', async () => {
  // Arrange
  const man = createMan();
  const street = await createStreet({ people: [man] });

  // Act
  street.shootDown(man);

  // Assert
  assert.equal(man.shoveY, 2);
});

test('Hit_LeaderOfGroup_FreesCompanions', async () => {
  // Arrange
  const leader = createMan({ segmentIndex: 3, segmentDistance: 7, side: 1, dir: -1 });
  const companion = createMan({ x: 2, r: undefined, walkSpeed: 0, leader, mate: leader, handSide: 1, hand: 1 });
  const stranger = createMan({ x: 4, hand: 1 });
  const street = await createStreet({ people: [leader, companion, stranger] });

  // Act
  street.shootDown(leader);

  // Assert
  const { r, segmentIndex: i, segmentDistance: s, side: sd, leader: ld, mate, handSide: hnd, hand } = companion;
  assert.deepEqual({ r, i, s, sd, ld, mate, hnd, hand }, { r: 'road', i: 3, s: 7, sd: 1, ld: null, mate: null, hnd: 0, hand: 0 });
  assert.ok(companion.walkSpeed > 3);
  assert.equal(stranger.hand, 1);
});

test('Hit_CompanionOfStroller_LeavesLeaderWithoutPair', async () => {
  // Arrange
  const leader = createMan({ x: 2, r: undefined, targetX: 5, targetY: 6 });
  const companion = createMan({ r: undefined, leader });
  leader.mate = companion;
  const street = await createStreet({ people: [leader, companion] });

  // Act
  street.shootDown(companion);

  // Assert
  assert.deepEqual([companion.targetX, companion.targetY], [5, 6]);
  assert.equal(leader.mate, null);
});

test('Hit_ManOfScene_LaysHimDownInsteadOfScript', async () => {
  // Arrange
  const scene = createScene({ people: [{ y: 0.4 }] });
  const [man] = scene.stage.people;
  const street = await createStreet({ scenes: [scene] });

  // Act
  street.shoot([0, 1.5, 0], NORTH, 2);
  street.advance(1);
  man.pose({ tilt: 0, dy: 0.3 });

  // Assert
  near(man.currentPose.tilt, -90);
  near(man.currentPose.dy, 0.13);
  assert.deepEqual(man.drawnAt!.map((value: number) => Number(value.toFixed(6))), [0, 0.4, -0.4]);
});

test('Step_ManOfSceneFalling_PosesAsBefore', async () => {
  // Arrange
  const scene = createScene({ people: [{ currentPose: { tilt: 10, dy: 0.2 } }] });
  const [man] = scene.stage.people;
  const street = await createStreet({ scenes: [scene] });
  street.shoot([0, 1.5, 0], NORTH, 4);
  const path: unknown[] = [];

  // Act
  street.advance(0.6, 0.1, () => path.push([man.currentPose.tilt, man.currentPose.dy, man.drawnAt ?? []]));

  // Assert
  matchesGolden('people/scene-falling', path);
});

test('Trace_LyingManOfScene_HitsBody', async () => {
  // Arrange
  const street = await createStreet({ scenes: [createScene()] });
  street.shoot([0, 1.5, 0], NORTH, 2);
  street.advance(1);

  // Act
  const found = street.people.trace([-5, 0.13, -11], EAST, 50);

  // Assert
  assert.ok(found!.target.body);
});

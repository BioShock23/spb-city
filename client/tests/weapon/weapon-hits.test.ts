import assert from 'node:assert/strict';
import { test } from 'node:test';

import { matchesGolden } from '../support/golden.ts';
import { createMan, removeScatter, startRig, turnCamera } from '../support/weapon-rig.ts';
import type { WeaponName } from '../../src/weapon/catalog.ts';
import type { GuestTarget } from '../../src/people/targets.ts';
import type { Rig } from '../support/weapon-rig.ts';

const EYE = [0, 1.72, 0];
const AHEAD = [0, 0, -1];
const DOWN = [0, -1, 0];
const wallAt = (distance: number, height = 20) => ({ roofWalker: { surfaceHeight: (x: number, y: number) => (y > distance ? height : -1) } });
const RIVER = { roofWalker: { surfaceHeight: () => -9 }, waterLevel: -2.2, ground: () => null, water: () => true };
const createBody = (extra?: object) => ({ on: true, x: 0, y: 1.72, z: -5, bodyType: { boundingRadius: 0.4 }, inverseMass: 1, vx: 0, vy: 0, vz: 0, spinX: 0, spinZ: 0, up: false, stillTime: 3, ...extra });
const withBody = (body: object) => ({ looseProps: { physics: { bodies: [body] } } });
const near = (actual: number, expected: number, gap = 0.01) => assert.ok(Math.abs(actual - expected) < gap, `${actual} вместо ${expected}`);

const shoot = async (name: WeaponName, overrides?: object, view?: Parameters<typeof turnCamera>[1]) => {
  const rig = await startRig({ overrides });
  rig.arm(name);
  removeScatter();
  if (view) turnCamera(rig.game, view);
  rig.click();
  return rig;
};
const fallen = ({ weapon }: Rig) => [...weapon.people.fallen.keys()];
const trace = async (overrides: object, from: number[], dir: number[], ...rest: [reach?: number, options?: { people: boolean }]) => (await startRig({ overrides })).weapon.world.trace(from, dir, ...rest);

const SURFACES: [name: string, overrides: object, dir: number[], surface: string | null, distance: number][] = [
  ['House', wallAt(10), AHEAD, 'stone', 10],
  ['HouseFarAway', wallAt(300), AHEAD, 'stone', 300],
  ['BuildingWithoutRoof', { isInsideBuilding: (x: number, y: number) => y > 10 }, AHEAD, 'stone', 10],
  ['SolidObject', { inSol: (x: number, y: number) => y > 10 }, AHEAD, 'stone', 10],
  ['Ground', {}, DOWN, 'ground', 1.72],
  ['River', RIVER, DOWN, 'water', 3.92],
  ['RiverWithBottom', { ...RIVER, ground: () => -1.5 }, DOWN, 'water', 3.22],
  ['RiverWhereEngineSeesNoRoof', { ...RIVER, roofWalker: { surfaceHeight: () => -1 } }, DOWN, 'stone', 2.72],
  ['BridgeOverRiver', { ground: () => 0.5, water: () => true }, DOWN, 'ground', 1.22],
  ['LowWall', wallAt(10, 1), AHEAD, null, 350],
  ['Emptiness', {}, AHEAD, null, 350],
];
for (const [name, overrides, dir, surface, distance] of SURFACES)
  test(`Trace_${name}_Finds${surface}`, async () => {
    // Arrange
    // Act
    const hit = await trace(overrides, EYE, dir);

    // Assert
    assert.equal(hit.surface, surface);
    near(hit.distance, distance);
    hit.point.forEach((value, i: number) => near(value, EYE[i] + dir![i] * distance!));
  });

const CARS: [name: string, car: object, height: number, surface: string | null, distance: number][] = [
  ['CarAcross', { x: 0, y: 10, yaw: Math.PI / 2 }, 1, 'metal', 9.1],
  ['CarAlong', { x: 0, y: 10, yaw: 0 }, 1, 'metal', 7.8],
  ['CarBeside', { x: 0.95, y: 10, yaw: 0 }, 1, null, 350],
  ['OverCarRoof', { x: 0, y: 10, yaw: 0 }, 1.5, null, 350],
  ['BusAlong', { x: 0, y: 10, yaw: 0, bus: true }, 2.9, 'metal', 4.1],
  ['BusSide', { x: 1.25, y: 10, yaw: 0, bus: true }, 1, 'metal', 4.1],
  ['OverBusRoof', { x: 0, y: 10, yaw: 0, bus: true }, 3.1, null, 350],
  ['CarWithoutPlace', { yaw: 0 }, 1, null, 350],
  ['CarTooFar', { x: 0, y: 351, yaw: 0 }, 1, null, 350],
];
for (const [name, car, height, surface, distance] of CARS)
  test(`Trace_${name}_Finds${surface}`, async () => {
    // Arrange
    // Act
    const hit = await trace({ cars: [car] }, [0, height, 0], AHEAD);

    // Assert
    assert.equal(hit.surface, surface);
    near(hit.distance, distance);
  });

for (const [name, height, surface] of [['Low', 1.4, 'metal'], ['High', 1.5, null]] as const)
  test(`Trace_${name}OverParkedCar_Finds${surface}`, async () => {
    // Arrange
    // Act
    const hit = await trace({ collideWithParkedCars: (x: number, y: number) => (y > 10 ? [x + 1, y] : [x, y]) }, [0, height, 0], AHEAD);

    // Assert
    assert.equal(hit.surface, surface);
  });

test('Trace_WallBehindRange_FindsNothing', async () => {
  // Arrange
  // Act
  const hit = await trace(wallAt(60), EYE, AHEAD, 50);

  // Assert
  assert.deepEqual([hit.surface, hit.distance], [null, 50]);
});

test('Trace_PersonBeforeWall_FindsPerson', async () => {
  // Arrange
  const man = createMan(5);

  // Act
  const hit = await trace({ ...wallAt(10), people: [man] }, EYE, AHEAD);

  // Assert
  assert.deepEqual([hit.surface, hit.target!.man], ['person', man]);
  near(hit.distance, 4.73);
});

test('Trace_PersonBehindWall_FindsWall', async () => {
  // Arrange
  // Act
  const hit = await trace({ ...wallAt(10), people: [createMan(12)] }, EYE, AHEAD);

  // Assert
  assert.equal(hit.surface, 'stone');
});

test('Trace_PeopleIgnored_FindsWallBehindPersonAndThing', async () => {
  // Arrange
  const overrides = { ...wallAt(10), ...withBody(createBody()), people: [createMan(3)] };

  // Act
  const hit = await trace(overrides, EYE, AHEAD, 90, { people: false });

  // Assert
  assert.equal(hit.surface, 'stone');
  near(hit.distance, 10);
});

for (const [name, body, manAt, surface] of [
  ['ThingBeforePerson', createBody(), 8, 'prop'], ['ThingBehindPerson', createBody(), 3, 'person'],
  ['ThingSwitchedOff', createBody({ on: false }), 8, 'person'], ['ThingAside', createBody({ x: 0.29 }), 8, 'person'],
  ['ThingGrazed', createBody({ x: 0.27 }), 8, 'prop'], ['ThingTooClose', createBody({ z: -0.2 }), 8, 'person'],
  ['TinyThingGrazed', createBody({ x: 0.11, bodyType: { boundingRadius: 0.05 } }), 8, 'prop'], ['ThingBehindBack', createBody({ z: 5 }), 8, 'person'],
] as const)
  test(`Trace_${name}_Finds${surface}`, async () => {
    // Arrange
    // Act
    const hit = await trace({ ...withBody(body), people: [createMan(manAt)] }, EYE, AHEAD);

    // Assert
    assert.equal(hit.surface, surface);
  });

test('Trace_TwoThingsInLine_FindsNearest', async () => {
  // Arrange
  const [far, close] = [createBody({ z: -7 }), createBody({ z: -4 })];

  // Act
  const hit = await trace({ looseProps: { physics: { bodies: [far, close] } } }, EYE, AHEAD);

  // Assert
  assert.equal(hit.body, close);
  near(hit.point[2], -3.8);
});

const TARGETS: Record<string, [overrides: object, view: { pitch: number } | undefined, sounds: string[]]> = {
  Wall: [wallAt(10), undefined, []],
  Car: [{ cars: [{ x: 0, y: 10, yaw: 0 }] }, { pitch: -0.08 }, ['metal']],
  Water: [RIVER, { pitch: -0.5 }, ['splash']],
  Ground: [{}, { pitch: -0.5 }, []],
  Thing: [withBody(createBody()), undefined, ['box']],
  Person: [{ people: [createMan(5)] }, undefined, ['melon', 'box']],
};
for (const [name, [overrides, view, sounds]] of Object.entries(TARGETS)) {
  test(`Shot_At${name}_MakesSounds${sounds!.join('') || 'None'}`, async () => {
    // Arrange
    // Act
    const rig = await shoot('pistol', overrides, view);

    // Assert
    assert.deepEqual(rig.calls('SN.hit').map(([sound]) => sound), sounds);
  });

  test(`Shot_At${name}_ThrowsParticlesAsBefore`, async () => {
    // Arrange
    // Act
    const rig = await shoot('pistol', overrides, view);

    // Assert
    matchesGolden(`weapon/weapon-hit-${name.toLowerCase()}`, rig.game.log);
  });
}

test('Shot_NoParticlesInEngine_StillKills', async () => {
  // Arrange
  const man = createMan(5);

  // Act
  const rig = await shoot('pistol', { particles: undefined, people: [man] });

  // Assert
  assert.deepEqual(fallen(rig), [man]);
});

for (const [distance, loudness] of [[0.5, 0.5], [25, 0.25]] as const)
  test(`Impact_Metal${distance}MetersAway_SoundsWith${loudness}`, async () => {
    // Arrange
    const rig = await startRig();

    // Act
    rig.weapon.world.impact({ surface: 'metal', point: [0, 1, -distance], distance }, AHEAD, { punch: 4, force: 1 });

    // Assert
    near(rig.calls('SN.hit')[0][1] as number, loudness);
  });

test('Impact_OnePelletOfNine_IsThreeTimesQuieter', async () => {
  // Arrange
  const rig = await startRig();

  // Act
  rig.weapon.world.impact({ surface: 'metal', point: [0, 1, 0], distance: 0 }, AHEAD, { punch: 4, force: 1, pellets: 9 });

  // Assert
  near(rig.calls('SN.hit')[0][1] as number, 0.5 / 3);
});

test('Impact_Nothing_DoesNothing', async () => {
  // Arrange
  const rig = await startRig();

  // Act
  rig.weapon.world.impact({ surface: null, point: [0, 1, -350], distance: 350 }, AHEAD, { punch: 4, force: 1 });

  // Assert
  assert.deepEqual(rig.game.log, []);
});

test('Impact_FarSurface_EnlargesParticlesUpToFiveTimes', async () => {
  // Arrange
  const rig = await startRig();
  const sizeAt = (distance: number) => {
    rig.game.log.length = 0;
    rig.weapon.world.impact({ surface: 'stone', point: [0, 1, -distance], distance }, AHEAD, { punch: 4, force: 1 });
    return rig.calls('DB.emit')[0][8];
  };

  // Act
  const sizes = [0, 9, 36, 300].map((distance) => (sizeAt(distance) as number) / 0.028);

  // Assert
  sizes.forEach((size, i) => near(size, [1, 2, 5, 5][i]));
});

for (const [mass, push] of [[1, 5], [0.25, 5], [0.1, 2]] as const)
  test(`Shot_ThingWithInverseMass${mass}_GetsPush${push}`, async () => {
    // Arrange
    const body = createBody({ inverseMass: mass });

    // Act
    await shoot('pistol', withBody(body));

    // Assert
    near(body.vz, -push);
    near(body.vy, push / 4);
    assert.deepEqual([body.up, body.stillTime], [true, 0]);
  });

test('Shot_Person_FallsAndScreams', async () => {
  // Arrange
  const man = createMan(5);

  // Act
  const rig = await shoot('pistol', { people: [man] });
  rig.seconds(1);

  // Assert
  assert.deepEqual([fallen(rig), Math.abs(man.fall!), rig.calls('SN.ouch').length], [[man], 90, 1]);
});

test('Shot_PersonAlreadyFallen_DoesNotScreamAgain', async () => {
  // Arrange
  const rig = await shoot('pistol', { people: [createMan(5)] });
  rig.seconds(1);
  rig.game.log.length = 0;
  turnCamera(rig.game, { pitch: Math.atan2(0.3 - 1.72, 4.9) });

  // Act
  rig.click();

  // Assert
  assert.deepEqual([rig.calls('SN.ouch').length, rig.calls('SN.hit').map(([sound]) => sound)], [0, ['melon']]);
});

const DISTANCES: [distance: number, killed: boolean][] = [[5, true], [20, true], [21, false], [24, false], [49, false]];
for (const [distance, killed] of DISTANCES)
  test(`Shot_ShotgunAt${distance}Meters_KillIs${killed}`, async () => {
    // Arrange
    const man = createMan(distance);

    // Act
    const rig = await shoot('shotgun', { people: [man] });

    // Assert
    assert.deepEqual(fallen(rig), killed ? [man] : []);
  });

test('Shot_ShotgunAtLongDistance_ScaresPerson', async () => {
  // Arrange
  const man = createMan(24, { r: 1, dir: 1 });

  // Act
  const rig = await shoot('shotgun', { people: [man] });

  // Assert
  assert.equal(rig.weapon.people.running.has(man), true);
});

for (const [distance, scared] of [[5, false], [24, true]] as const)
  test(`Shot_ShotgunAt${distance}Meters_WitnessLearnsScaredIs${scared}`, async () => {
    // Arrange
    const man = createMan(distance);

    // Act
    const rig = await shoot('shotgun', { people: [man] });

    // Assert
    assert.deepEqual(rig.witnessed.map(({ people: men, scared: alive }) => [men.length, men[0] === man, alive.includes(man)]), [[1, true, scared]]);
  });

test('Shot_NobodyHit_DoesNotTellWitness', async () => {
  // Arrange
  // Act
  const rig = await shoot('shotgun', { ...wallAt(10), people: [createMan(12)] });

  // Assert
  assert.deepEqual(rig.witnessed, []);
});

test('Shot_AllPelletsIntoPerson_KillsOnce', async () => {
  // Arrange
  // Act
  const rig = await shoot('shotgun', { people: [createMan(5)] });

  // Assert
  assert.deepEqual([rig.calls('SN.ouch').length, rig.calls('SN.hit').filter(([sound]) => sound === 'box').length], [1, 1]);
});

test('Shot_PistolAtLongDistance_Kills', async () => {
  // Arrange
  const man = createMan(100);

  // Act
  const rig = await shoot('pistol', { people: [man] });

  // Assert
  assert.deepEqual(fallen(rig), [man]);
});

test('Shot_ShotgunWallBeyondFiftyMeters_LeavesNoTraces', async () => {
  // Arrange
  // Act
  const rig = await shoot('shotgun', wallAt(55));

  // Assert
  assert.deepEqual(rig.game.log, []);
});

test('Shot_PersonNearWall_StainsWallFacingShooter', async () => {
  // Arrange
  // Act
  const rig = await shoot('pistol', { ...wallAt(7), people: [createMan(5)] });

  // Assert
  const { walls } = rig.scattered();
  assert.ok(walls.length >= 1);
  for (const [[, , z], [, , nx, nz]] of walls) {
    near(z, -6.96, 0.06);
    near(nx, 0);
    near(nz, 1);
  }
});

test('Shot_PersonFarFromWall_LeavesWallClean', async () => {
  // Arrange
  // Act
  const rig = await shoot('pistol', { ...wallAt(12), people: [createMan(5)] });

  // Assert
  assert.equal(rig.scattered().walls.length, 0);
});

test('Shot_PersonNearCar_LeavesCarClean', async () => {
  // Arrange
  // Act
  const rig = await shoot('pistol', { collideWithParkedCars: (x: number, y: number) => (y > 6 ? [x + 1, y] : [x, y]), people: [createMan(5)] });

  // Assert
  assert.equal(rig.scattered().walls.length, 0);
});

test('Shot_PersonNearCorner_StainsAsBefore', async () => {
  // Arrange
  const rig = await startRig({ overrides: { roofWalker: { surfaceHeight: (x: number, y: number) => (y > 7 || x > 1.5 ? 20 : -1) }, people: [createMan(5)] } });
  rig.arm('pistol');

  // Act
  rig.click();
  rig.seconds(1);

  // Assert
  const { floor, walls } = rig.scattered();
  matchesGolden('weapon/weapon-stains', { floor, walls });
});

test('Shot_DownThroughPerson_LeavesFootOfWallClean', async () => {
  // Arrange
  // Act
  const rig = await shoot('pistol', { ...wallAt(7), people: [createMan(5)] }, { pitch: Math.atan2(0.3 - 1.72, 7) });

  // Assert
  assert.deepEqual([rig.weapon.people.fallen.size, rig.scattered().walls.length], [1, 0]);
});

test('Shot_SamePersonAgain_AddsSingleStain', async () => {
  // Arrange
  const rig = await shoot('pistol', { ...wallAt(6.5), people: [createMan(5)] });
  const first = rig.scattered().walls.length;
  rig.press();

  // Act
  rig.frames(12);

  // Assert
  assert.deepEqual([first, rig.weapon.ammo.pistol.loaded, rig.scattered().walls.length], [7, 13, 8]);
});

for (const [name, distance, damage] of [['rifle', 5, 18], ['pistol', 5, 22], ['pistol', 60, 8], ['shotgun', 5, 126], ['shotgun', 15, 65]] as const)
  test(`Shot_${name}IntoToughManAt${distance}Meters_Takes${damage}`, async () => {
    // Arrange
    const man = createMan(distance);
    const rig = await startRig({ overrides: { people: [man] } });
    rig.arm(name);
    removeScatter();
    const taken: number[] = [];
    rig.weapon.people.tough.set(man, (amount: number) => taken.push(Math.round(amount)) > 0);

    // Act
    rig.click();

    // Assert
    assert.deepEqual([taken, fallen(rig)], [[damage], []]);
    assert.deepEqual(rig.witnessed, [{ people: [man], scared: [man] }]);
  });

test('Shot_ToughManOutOfHealth_Falls', async () => {
  // Arrange
  const man = createMan(5);
  const rig = await startRig({ overrides: { people: [man] } });
  rig.arm('rifle');
  removeScatter();
  rig.weapon.people.tough.set(man, () => false);

  // Act
  rig.click();

  // Assert
  assert.deepEqual([fallen(rig), rig.witnessed], [[man], [{ people: [man], scared: [] }]]);
});

test('Shoot_OtherPlayer_BleedsButStandsAndPoliceDoesNotCare', async () => {
  // Arrange
  const guest = { kind: 'player', id: 7, x: 0, z: -6, bottom: 0, height: 1.84, radius: 0.3 };
  const rig = await startRig({ guests: () => [guest] });
  rig.arm('shotgun');
  removeScatter();

  // Act
  rig.click();

  // Assert
  assert.deepEqual([fallen(rig), rig.witnessed], [[], []]);
  assert.equal(rig.shots[0].name, 'shotgun');
  assert.ok(rig.shots[0].hits.every(({ target }) => (target as GuestTarget).id === 7));
  assert.ok(rig.calls('DB.emit').length > 0);
});

for (const [name, car, surface] of [['OnBridge', { z: 5 }, null], ['OnRoad', { z: 0 }, 'metal'], ['OwnParked', { z: 0, remote: false }, null]] as const)
  test(`Trace_CarOfOtherPlayer${name}_Finds${surface}`, async () => {
    // Arrange
    // Act
    const hit = await trace({ still: [{ x: 0, y: 10, yaw: 0, remote: true, ...car }] }, [0, 1, 0], AHEAD);

    // Assert
    assert.equal(hit.surface, surface);
  });

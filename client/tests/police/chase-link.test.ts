import assert from 'node:assert/strict';
import { test } from 'node:test';

import { createChaseDouble } from '../support/police-chase-double.ts';
import { createGrid } from '../support/police-roads-map.ts';
import { createPoliceStand } from '../support/police-stand.ts';
import { loadPoliceChase } from '../support/subjects/police-chase.ts';
import type { UnitDouble } from '../support/police-chase-double.ts';
import type { Vector4 } from 'three';

type StandOptions = NonNullable<Parameters<typeof createPoliceStand>[0]>;

type Stand = Awaited<ReturnType<typeof createPoliceStand>>;

const FRAME = 1 / 60;

/** Полиция с записывающей погоней. */
const standWithChase = async ({ units, ...options }: { units?: UnitDouble[] } & StandOptions = {}) => {
  const chase = createChaseDouble({ units });
  const stand = await createPoliceStand({
    ...options,
    createChase(links) {
      chase.links = links;
      return chase;
    },
  });
  chase.calls.length = 0;
  return { stand, chase };
};

test('Step_EveryFrame_ChaseGetsFrameTime', async () => {
  // Arrange
  const { stand, chase } = await standWithChase();

  // Act
  stand.run(0.5);

  // Assert
  assert.equal(chase.count('step'), 30);
  assert.equal(chase.count('hold'), 0);
  assert.ok(chase.calls.slice(1).every(([, dt]) => Math.abs((dt as number) - FRAME) < 1e-9));
});

test('Step_LongFrame_IsLimited', async () => {
  // Arrange
  const { stand, chase } = await standWithChase();
  stand.run(FRAME);
  chase.calls.length = 0;

  // Act
  stand.skip(2000);

  // Assert
  assert.deepEqual(chase.calls, [['step', 0.05]]);
});

for (const screen of ['menu', 'mapon'])
  test(`Pause_Screen${screen}Open_ChaseIsHeldAndDoesNotMove`, async () => {
    // Arrange
    const { stand, chase } = await standWithChase();
    stand.document.body.classList.add(screen);

    // Act
    stand.run(0.5);

    // Assert
    assert.equal(chase.count('hold'), 30);
    assert.equal(chase.count('step'), 0);
  });

test('Pause_ScreenClosed_ChaseContinues', async () => {
  // Arrange
  const { stand, chase } = await standWithChase();
  stand.document.body.classList.add('menu');
  stand.run(0.5);
  stand.document.body.classList.remove('menu');
  chase.calls.length = 0;

  // Act
  stand.run(0.5);

  // Assert
  assert.equal(chase.count('step'), 30);
  assert.equal(chase.count('hold'), 0);
});

test('Death_WhileWanted_ChaseIsDismissed', async () => {
  // Arrange
  const { stand, chase } = await standWithChase({ units: [{ body: { x: 0, y: 50, yaw: 0 } }] });
  stand.wantedLevel(2);
  stand.run(1);

  // Act
  stand.town.health.state.dead = 0.5;
  stand.run(0.1);

  // Assert
  assert.equal(chase.count('dismiss'), 1);
  assert.equal(stand.police.state.level, 0);
});

test('Death_NoStarsButCarsLeft_ChaseIsDismissed', async () => {
  // Arrange
  const { stand, chase } = await standWithChase({ units: [{ body: { x: 0, y: 50, yaw: 0 } }] });

  // Act
  stand.town.health.state.dead = 0.5;
  stand.run(0.1);

  // Assert
  assert.equal(chase.count('dismiss'), 1);
});

test('Death_NoPoliceAround_ChaseIsLeftAlone', async () => {
  // Arrange
  const { stand, chase } = await standWithChase();

  // Act
  stand.town.health.state.dead = 0.5;
  stand.run(0.1);

  // Assert
  assert.equal(chase.count('dismiss'), 0);
});

test('Lights_FromEngine_GoToChase', async () => {
  // Arrange
  const { stand, chase } = await standWithChase();
  const uniform = {} as Vector4;

  // Act
  stand.police.lights(uniform);

  // Assert
  assert.equal(chase.count('lights'), 1);
  assert.equal(chase.calls[0][1], uniform);
});

test('Links_ToChase_GiveGameAndSharedWantedState', async () => {
  // Arrange
  const { stand, chase } = await standWithChase();
  stand.attack('person');
  stand.run(2);
  const before = stand.police.state.unseen;

  // Act
  chase.links!.wanted.seen({ x: 5, y: 6, height: 1 });

  // Assert
  assert.equal(chase.links!.game, stand.game);
  assert.equal(chase.links!.wanted.state, stand.police.state);
  assert.ok(before > 1.5);
  assert.deepEqual([stand.police.state.unseen, stand.police.state.spot], [0, { x: 5, y: 6, height: 1 }]);
});

for (const [name, distance, reach, seen] of [
  ['WithinUsualRange', 59, undefined, true],
  ['BeyondUsualRange', 61, undefined, false],
  ['BeyondUsualButWithinGivenRange', 100, 110, true],
  ['BeyondGivenRange', 111, 110, false],
] as [string, number, number | undefined, boolean][])
  test(`Sees_Player${name}_${seen ? 'IsSeen' : 'IsNotSeen'}`, async () => {
    // Arrange
    const { chase } = await standWithChase();

    // Act
    const result = chase.links!.sees({ x: 0, y: distance }, 1.9, reach);

    // Assert
    assert.equal(result, seen);
  });

test('Sees_WallBetween_IsNotSeenEvenWithLongRange', async () => {
  // Arrange
  const { chase } = await standWithChase({ walls: [{ left: -10, right: 10, low: 40, high: 42 }] });

  // Act
  const result = chase.links!.sees({ x: 0, y: 100 }, 1.9, 110);

  // Assert
  assert.equal(result, false);
});

for (const [name, place, visible] of [
  ['FarAhead', { x: 0, y: 150 }, true],
  ['BeyondView', { x: 0, y: 230 }, false],
  ['Behind', { x: 0, y: -100 }, false],
  ['RightBehindPlayer', { x: 0, y: -10 }, true],
] as [string, { x: number; y: number }, boolean][])
  test(`OnScreen_Place${name}_${visible ? 'IsVisible' : 'IsNotVisible'}`, async () => {
    // Arrange
    const { chase } = await standWithChase();

    // Act
    const result = chase.links!.onScreen(place, 0);

    // Assert
    assert.equal(result, visible);
  });

/** Игрок едет на машине на север с этой скоростью. */
const driveFor = (stand: Stand, seconds: number, speed: number, each: (time: number) => void = () => {}) => stand.run(seconds, (time) => {
  stand.player.y += speed * FRAME;
  each(time);
});

for (const [mode, speed, comes] of [['car', 8, false], ['car', 3, true], ['walk', 8, true]] as [string, number, boolean][])
  test(`FootPolice_ModeIs${mode}AtSpeed${speed}_${comes ? 'Comes' : 'DoesNotCome'}`, async () => {
    // Arrange
    const { stand } = await standWithChase({ mode });
    driveFor(stand, 2, speed);
    stand.wantedLevel(3);
    let most = 0;

    // Act
    driveFor(stand, 6, speed, () => (most = Math.max(most, stand.alive().length)));

    // Assert
    assert.equal(most > 0, comes);
  });

test('FootPolice_CarStopped_ComesAgain', async () => {
  // Arrange
  const { stand } = await standWithChase({ mode: 'car' });
  driveFor(stand, 2, 12);
  stand.wantedLevel(3);
  driveFor(stand, 6, 12);
  const whileDriving = stand.alive().length;

  // Act
  stand.run(4);

  // Assert
  assert.equal(whileDriving, 0);
  assert.ok(stand.alive().length > 0);
});

test('RealChase_CrimeInCar_BringsCarsThenDeathRemovesThem', async () => {
  // Arrange
  const { createChase } = await loadPoliceChase();
  const crash = { bodies: [] };
  const roads = createGrid();
  const stand = await createPoliceStand({
    mode: 'car', carState: { x: 0, y: 0, a: 0, speed: 0, sideSpeed: 0, g: 0 }, trams: [], roads: () => roads, shut: () => false,
    createChase: (links) => createChase({ ...links, crash }),
  });
  stand.game.citySound.siren = () => {};
  stand.attack('person');
  stand.run(6);
  const came = crash.bodies.length;

  // Act
  stand.town.health.state.dead = 0.5;
  stand.run(0.1);

  // Assert
  assert.ok(came > 0);
  assert.deepEqual([crash.bodies, stand.game.still], [[], []]);
});

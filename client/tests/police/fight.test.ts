import assert from 'node:assert/strict';
import { test } from 'node:test';

import { matchesGolden } from '../support/golden.ts';
import { createPoliceStand } from '../support/police-stand.ts';
import type { TracerDouble } from '../support/police-town.ts';
import type { Cop } from '../support/police-stand.ts';
import type { PlayerMode } from '../../src/engine/page/player/placement.ts';

type StandOptions = NonNullable<Parameters<typeof createPoliceStand>[0]>;

/** стенд с одним полицейским, который вышел на игрока */
type Duel = Awaited<ReturnType<typeof createPoliceStand>> & { cop: Cop };

const TALL_HOUSE = { left: -20, right: 20, low: 10, high: 13 };

/** Один полицейский вышел на игрока, остальных сразу убираем. */
const duel = async ({ level = 1, distance = 10, ...options }: { level?: number; distance?: number } & StandOptions = {}) => {
  const stand = await createPoliceStand(options) as Duel;
  stand.wantedLevel(level);
  stand.runUntil(() => stand.alive().length > 0);
  const [cop] = stand.alive();
  stand.cop = cop;
  stand.standOff(cop, distance);
  stand.runUntil(() => cop.aiming);
  return stand;
};

/** Держит полицейского на одном расстоянии и считает его выстрелы и попадания. */
const holdFire = (stand: Duel, distance: number, seconds: number) => {
  const { town, cop, player } = stand;
  const [x, y] = [cop.x, cop.y];
  Object.assign(player, { x, y: y + distance });
  stand.run(2);
  town.weapon.state.tracers.length = 0;
  town.wounds.length = 0;
  stand.run(seconds, () => {
    for (const other of stand.alive()) if (other !== cop) stand.kill(other).buried = true;
    Object.assign(cop, { x, y });
  });
  return { shots: town.weapon.state.tracers.length, hits: town.wounds.length };
};

test('Fight_CopSeesPlayer_TurnsToHimAndAims', async () => {
  // Arrange
  const stand = await duel();

  // Act
  stand.run(1);

  // Assert
  const { cop, player } = stand;
  const wish = Math.atan2(player.x - cop.x, player.y - cop.y);
  assert.equal(cop.aiming, true);
  assert.ok(Math.abs(Math.sin(cop.yaw - wish)) < 0.05);
  assert.ok(Math.cos(cop.yaw - wish) > 0);
});

test('Fight_FarPlayer_IsApproachedToShootingDistance', async () => {
  // Arrange
  const stand = await duel({ distance: 25 });

  // Act
  stand.run(12);

  // Assert
  const distance = stand.distance(stand.cop);
  assert.ok(distance > 7.9 && distance <= 17, `${distance}`);
});

test('Fight_ClosePlayer_CopStandsStill', async () => {
  // Arrange
  const stand = await duel({ distance: 7 });
  const { x, y } = stand.cop;

  // Act
  stand.run(2);

  // Assert
  assert.ok(Math.hypot(stand.cop.x - x, stand.cop.y - y) < 0.01);
});

test('FirstShot_CopJustNoticedPlayer_ComesAfterReaction', async () => {
  // Arrange
  const stand = await duel();

  // Act
  const waited = stand.runUntil(() => stand.town.weapon.state.tracers.length > 0);

  // Assert
  assert.ok(waited > 0.75 && waited < 1.1, `${waited}`);
});

for (const [level, from, to] of [[1, 0.96, 1.73], [5, 0.75, 1.35]])
  test(`Shots_With${level}Stars_ComeEvery${from}To${to}Seconds`, async () => {
    // Arrange
    const stand = await duel({ level });
    const { tracers } = stand.town.weapon.state;
    const { cop } = stand;
    const times: number[] = [];
    let before = cop.cooldown;

    // Act
    stand.run(40, (time) => {
      if (cop.cooldown > before) times.push(time);
      before = cop.cooldown;
    });

    // Assert
    const pauses = times.slice(1).map((time, i) => time - times[i]);
    assert.ok(tracers.length >= times.length && pauses.length > 20);
    assert.ok(Math.min(...pauses) > from - 0.03 && Math.min(...pauses) < from + 0.2, `${Math.min(...pauses)}`);
    assert.ok(Math.max(...pauses) < to + 0.03 && Math.max(...pauses) > to - 0.2, `${Math.max(...pauses)}`);
  });

test('Hit_PlayerInOpen_TakesEightHealth', async () => {
  // Arrange
  const stand = await duel();

  // Act
  stand.runUntil(() => stand.town.wounds.length > 0);

  // Assert
  const [{ amount, cause }] = stand.town.wounds;
  assert.equal(amount, 8);
  assert.ok(cause.length > 0);
});

for (const [distance, from, to] of [[5, 0.48, 0.63], [24, 0.23, 0.39]])
  test(`Accuracy_At${distance}Metres_IsBetween${from}And${to}`, async () => {
    // Arrange
    const stand = await duel();

    // Act
    const { shots, hits } = holdFire(stand, distance, 300);

    // Assert
    assert.ok(shots > 200);
    assert.ok(hits / shots > from && hits / shots < to, `${hits / shots}`);
  });

test('Accuracy_FiveStars_IsHigherThanWithOne', async () => {
  // Arrange
  const calm = holdFire(await duel({ level: 1 }), 15, 200);
  const strict = await duel({ level: 5 });

  // Act
  const angry = holdFire(strict, 15, 200);

  // Assert
  assert.ok(angry.hits / angry.shots > calm.hits / calm.shots);
});

test('Accuracy_RunningPlayer_IsHitRarely', async () => {
  // Arrange
  const stand = await duel();
  const { town, cop, player } = stand;
  let side = 0.2;
  stand.run(3);
  town.weapon.state.tracers.length = 0;
  town.wounds.length = 0;

  // Act
  stand.run(80, () => {
    player.x += side;
    if (Math.abs(player.x - cop.x) > 4) side = Math.sign(cop.x - player.x) * 0.2;
  });

  // Assert
  const share = town.wounds.length / town.weapon.state.tracers.length;
  assert.ok(share > 0.01 && share < 0.12, `${share}`);
});

test('Miss_PlayerInOpen_HitsTownBehindHim', async () => {
  // Arrange
  const stand = await duel();

  // Act
  const { shots, hits } = holdFire(stand, 10, 30);

  // Assert
  assert.ok(shots > hits);
  assert.ok(stand.town.impacts.length >= shots - hits);
});

test('Shot_ProtectedPlayer_ShowsNoWoundArrow', async () => {
  // Arrange
  const stand = await duel();
  stand.town.protected = true;

  // Act
  stand.run(20);

  // Assert
  assert.equal(stand.document.querySelector<HTMLElement>('#shotby')!.style.opacity, '0.00');
});

for (const [name, yaw, expected] of [['Ahead', Math.PI, 0], ['Behind', 0, Math.PI], ['OnRight', Math.PI / 2, Math.PI / 2], ['OnLeft', -Math.PI / 2, -Math.PI / 2]] as [string, number, number][])
  test(`WoundArrow_Cop${name}_PointsAtHim`, async () => {
    // Arrange
    const stand = await duel({ distance: 7 });
    stand.player.yaw = yaw;

    // Act
    stand.runUntil(() => stand.town.wounds.length > 0);
    stand.run(0.05);

    // Assert
    const { style } = stand.document.querySelector<HTMLElement>('#shotby')!;
    const turn = Number(style.transform.match(/rotate\((.+)rad\)/)![1]);
    assert.ok(Math.abs(Math.sin(turn - expected)) < 0.06 && Math.cos(turn - expected) > 0, `${turn}`);
    assert.equal(style.opacity, '1.00');
  });

test('WoundArrow_SecondAfterHit_FadesOut', async () => {
  // Arrange
  const stand = await duel();
  stand.runUntil(() => stand.town.wounds.length > 0);
  stand.town.protected = true;

  // Act
  stand.run(1.1);

  // Assert
  assert.equal(stand.document.querySelector<HTMLElement>('#shotby')!.style.opacity, '0.00');
});

test('Shot_AnyResult_FliesFromGunWithFlashAndSound', async () => {
  // Arrange
  const stand = await duel({ distance: 7 });

  // Act
  stand.runUntil(() => stand.town.shots.length > 0);

  // Assert
  const { from, age } = stand.town.weapon.state.tracers[0] as TracerDouble & { age: number };
  const { cop } = stand;
  assert.ok(Math.hypot(from[0] - cop.x, from[2] + cop.y) < 0.7);
  assert.ok(from[1] > 1.2 && from[1] < 1.6);
  assert.equal(age, 0);
  assert.equal(stand.game.log.filter(([name]) => name === 'DB.emit').length, 2);
  assert.deepEqual([stand.town.shots[0].kind, stand.town.shots[0].name], ['shot', 'pistol']);
});

test('Shot_GameWithoutParticles_StillHappens', async () => {
  // Arrange
  const stand = await duel({ particles: null });

  // Act
  stand.run(5);

  // Assert
  assert.ok(stand.town.shots.length > 0);
});

for (const [distance, volume] of [[7, 0.8], [24, 0.254]])
  test(`ShotSound_At${distance}Metres_HasVolume${volume}`, async () => {
    // Arrange
    const stand = await duel();
    holdFire(stand, distance, 5);

    // Act
    const heard = stand.town.shots.at(-1)!.volume;

    // Assert
    assert.ok(Math.abs(heard - volume) < 0.03, `${heard}`);
  });

for (const [name, yaw, side] of [['OnRight', Math.PI / 2, 0.8], ['OnLeft', -Math.PI / 2, -0.8]] as [string, number, number][])
  test(`ShotSound_Cop${name}_ComesFromThatSide`, async () => {
    // Arrange
    const stand = await duel({ distance: 7 });
    stand.player.yaw = yaw;

    // Act
    stand.runUntil(() => stand.town.shots.length > 0);

    // Assert
    assert.equal(stand.town.shots[0].side, side);
  });

/** Игрок ушёл за дома: его не видно и на прежнем месте его нет. */
const slipAway = (stand: Duel) => {
  stand.town.blind = true;
  stand.run(0.5);
  stand.player.x += 50;
};

test('Cover_PlayerGoesBehindWall_StopsShooting', async () => {
  // Arrange
  const stand = await duel();
  slipAway(stand);
  stand.run(1);
  const before = stand.town.shots.length;

  // Act
  stand.run(5);

  // Assert
  assert.equal(stand.town.shots.length, before);
  assert.equal(stand.cop.aiming, false);
});

test('Cover_PlayerWaitsAtLastSeenPlace_IsFoundByTouch', async () => {
  // Arrange
  const stand = await duel();
  stand.town.blind = true;
  stand.run(1);
  stand.town.shots.length = 0;

  // Act
  stand.run(10);

  // Assert
  assert.ok(stand.town.shots.length > 0);
});

test('Cover_HouseBetweenCopAndPlayer_IsWalkedAroundBeforeShooting', async () => {
  // Arrange
  const stand = await createPoliceStand({ walls: [TALL_HOUSE], player: { x: 0, y: 14, eyeHeight: 1.72, g: 0, yaw: 0, pitch: 0 } });
  const crossed = [];
  stand.attack('person');

  // Act
  stand.runUntil(() => {
    crossed.push(...stand.alive().filter(({ x, y }) => stand.town.blocked(x, y)));
    return stand.town.wounds.length > 0;
  }, 120);

  // Assert
  assert.equal(crossed.length, 0);
});

test('Range_PlayerSeenFurtherThan26Metres_CopRunsInsteadOfShooting', async () => {
  // Arrange
  const stand = await duel();
  stand.standOff(stand.cop, 45);
  stand.town.shots.length = 0;

  // Act
  stand.run(1);

  // Assert
  assert.equal(stand.cop.aiming, false);
  assert.equal(stand.cop.pace, 5.6);
  assert.equal(stand.town.shots.length, 0);
});

for (const mode of ['fly', 'boat'] as PlayerMode[])
  test(`Mode_PlayerSwitchesTo_${mode}_StopsShooting`, async () => {
    // Arrange
    const stand = await duel();
    stand.game.mode = mode;
    stand.run(1);
    stand.town.shots.length = 0;

    // Act
    stand.run(5);

    // Assert
    assert.equal(stand.town.shots.length, 0);
  });

test('Mode_PlayerInCar_IsShot', async () => {
  // Arrange
  const stand = await duel();
  stand.game.mode = 'car';

  // Act
  stand.run(10);

  // Assert
  assert.ok(stand.town.wounds.length > 0);
});

test('Death_PlayerJustDied_StopsShooting', async () => {
  // Arrange
  const stand = await duel();
  stand.town.health.state.dead = 3;
  stand.run(1);
  stand.town.shots.length = 0;

  // Act
  stand.run(5);

  // Assert
  assert.equal(stand.town.shots.length, 0);
});

test('Search_PlayerLost_CopComesToLastSeenPlaceAndPatrols', async () => {
  // Arrange
  const stand = await duel({ level: 3, distance: 24 });
  const spot = { x: stand.player.x, y: stand.player.y };
  let nearest = Infinity;
  const paces = new Set();

  // Act
  stand.town.blind = true;
  stand.run(20, () => {
    nearest = Math.min(nearest, Math.hypot(stand.cop.x - spot.x, stand.cop.y - spot.y));
    paces.add(stand.cop.pace);
  });

  // Assert
  assert.ok(nearest < 5.5, `${nearest}`);
  assert.ok(paces.has(5.6) && paces.has(1.7), `${[...paces]}`);
});

test('Search_PlayerRunsAwayUnseen_CopDoesNotFollowHim', async () => {
  // Arrange
  const stand = await duel({ level: 1, distance: 10 });
  const spot = { x: stand.player.x, y: stand.player.y };

  // Act
  slipAway(stand);
  stand.run(10);

  // Assert
  assert.ok(Math.hypot(stand.cop.x - spot.x, stand.cop.y - spot.y) < 30);
});

test('Leave_WantedIsOver_CopInViewWalksAwayAndDisappears', async () => {
  // Arrange
  const stand = await duel({ distance: 10 });
  slipAway(stand);
  stand.runUntil(() => stand.police.state.unseen > 15.9);
  stand.standOff(stand.cop, 10);
  stand.runUntil(() => stand.police.state.level === 0);
  stand.town.blind = false;
  stand.town.shots.length = 0;

  // Act
  stand.run(5);
  const [after, pace, present] = [stand.distance(stand.cop), stand.cop.pace, stand.cops().includes(stand.cop)];
  stand.run(60);

  // Assert
  assert.equal(present, true);
  assert.ok(Math.abs(after - 18.5) < 0.3, `${after}`);
  assert.equal(pace, 1.7);
  assert.equal(stand.town.shots.length, 0);
  assert.equal(stand.cops().length, 0);
});

test('Leave_PlayerLooksAway_PoliceDisappearAtOnce', async () => {
  // Arrange
  const stand = await duel({ distance: 10 });
  slipAway(stand);
  stand.runUntil(() => stand.police.state.level === 0);

  // Act
  stand.run(0.1);

  // Assert
  assert.equal(stand.cops().length, 0);
});

test('Crowd_TwoCopsInOnePlace_StepApart', async () => {
  // Arrange
  const stand = await duel({ level: 1, distance: 7 });
  stand.runUntil(() => stand.alive().length === 2);
  const [first, second] = stand.alive();
  Object.assign(second, { x: first.x + 0.3, y: first.y });

  // Act
  stand.run(3);

  // Assert
  assert.ok(Math.hypot(first.x - second.x, first.y - second.y) > 1.2);
});

test('Walk_ParkedCarPushesAside_CopStandsWhereCarAllows', async () => {
  // Arrange
  const stand = await duel({ distance: 24 });
  const start = stand.cop.x;
  stand.game.collideWithParkedCars = (fromX, fromY, x: number, y) => [x + 0.02, y];

  // Act
  stand.run(1);

  // Assert
  assert.ok(stand.cop.x - start > 0.5);
});

test('Walk_StepUp_CopRisesSmoothly', async () => {
  // Arrange
  const stand = await duel({ distance: 24 });
  stand.game.ground = () => 0.5;

  // Act
  stand.run(1 / 60);
  const first = stand.cop.height;
  stand.run(1);

  // Assert
  assert.ok(first > 0 && first < 0.2, `${first}`);
  assert.ok(Math.abs(stand.cop.height - 0.5) < 0.01);
});

test('Walk_ThinPostOnTheWay_CopGoesAround', async () => {
  // Arrange
  const stand = await duel({ distance: 24 });
  const { x, y } = stand.cop;
  const post = { left: x - 0.2, right: x + 0.2, low: y + 2, high: y + 2.4 };
  stand.game.inSol = (atX: number, atY: number) => atX > post.left && atX < post.right && atY > post.low && atY < post.high;

  // Act
  stand.run(6);

  // Assert
  assert.ok(stand.cop.y > post.high, `${stand.cop.y - y}`);
});

test('Stuck_CopLockedOutOfView_DisappearsAndIsReplaced', async () => {
  // Arrange
  const stand = await duel({ distance: 24 });
  slipAway(stand);
  const { cop } = stand;
  stand.game.inSol = (x: number, y: number) => Math.hypot(x - cop.x, y - cop.y) > 0.1 && Math.hypot(x - cop.x, y - cop.y) < 2;

  // Act
  stand.run(5);

  // Assert
  assert.equal(stand.cops().includes(cop), false);
});

test('Stuck_CopLockedInView_Stays', async () => {
  // Arrange
  const stand = await duel({ distance: 24 });
  const { cop } = stand;
  stand.game.inSol = (x: number, y: number) => Math.hypot(x - cop.x, y - cop.y) > 0.1 && Math.hypot(x - cop.x, y - cop.y) < 2;

  // Act
  stand.run(8);

  // Assert
  assert.equal(stand.cops().includes(cop), true);
});

test('Quiet_PoliceAreGone_FiguresAreUnloaded', async () => {
  // Arrange
  const stand = await duel({ distance: 10 });
  slipAway(stand);

  // Act
  stand.run(20);

  // Assert
  assert.equal(stand.cops().length, 0);
  assert.equal(stand.game.sceneManager.entries[0].stage, null);
});

const snapshot = ({ slot, x, y, height, yaw, phase, pitch, kick, aiming, down }: Cop) => [slot, x, y, height, yaw, phase, pitch, kick, aiming, down];

test('Chase_ThroughTownWithHouses_GoesAsBefore', async () => {
  // Arrange
  const walls = [TALL_HOUSE, { left: 15, right: 30, low: -20, high: 0 }, { left: -35, right: -12, low: -15, high: -5 }];
  const stand = await createPoliceStand({ walls });
  const frames = [];
  stand.wantedLevel(3);

  // Act
  for (let second = 0; second < 40; second++) {
    stand.player.x += second > 10 && second < 20 ? 1.5 : 0;
    stand.player.yaw += 0.1;
    if (second === 25) stand.kill(stand.alive()[0]);
    stand.run(1);
    frames.push({ level: stand.police.state.level, wounds: stand.town.wounds.length, shots: stand.town.shots.length, cops: stand.cops().map(snapshot) });
  }

  // Assert
  matchesGolden('police/chase', frames);
});

test('Search_InBlockOfHouses_GoesAsBefore', async () => {
  // Arrange
  const walls = [-24, -8, 8, 24].flatMap((x) => [-24, -8, 8, 24].map((y) => ({ left: x - 5, right: x + 5, low: y - 5, high: y + 4 })));
  const stand = await createPoliceStand({ walls });
  const frames = [];
  stand.wantedLevel(5);
  stand.run(12);
  stand.town.blind = true;
  stand.player.x += 80;

  // Act
  for (let second = 0; second < 32; second++) {
    stand.run(1);
    frames.push(stand.cops().map(snapshot));
  }

  // Assert
  matchesGolden('police/search', frames);
});

const lock = (stand: Duel, cop: Cop) => {
  const [x, y] = [cop.x, cop.y];
  stand.game.inSol = (atX: number, atY: number) => Math.hypot(atX - x, atY - y) > 0.1 && Math.hypot(atX - x, atY - y) < 2;
};

for (const [name, near] of [['NearLastSeenPlace', true], ['OnPatrol', false]])
  test(`Search_CopLocked${name}_TriesOtherWaysAsBefore`, async () => {
    // Arrange
    const stand = await duel({ level: 5, distance: 24 });
    const spot = { x: stand.player.x, y: stand.player.y };
    const left = () => Math.hypot(stand.cop.x - spot.x, stand.cop.y - spot.y);
    const frames = [];
    slipAway(stand);
    stand.runUntil(() => stand.cop.pace === 1.7 && (near ? left() < 4 : left() > 8 && stand.police.state.unseen > 8));
    lock(stand, stand.cop);

    // Act
    for (let i = 0; i < 24; i++) {
      stand.run(0.25);
      frames.push([stand.cop.yaw, stand.cops().includes(stand.cop)]);
    }

    // Assert
    matchesGolden(`police/search-locked-${near ? 'near' : 'patrol'}`, frames);
  });

test('Leave_WallBehindCop_GoesAlongItAsBefore', async () => {
  // Arrange
  const stand = await duel({ distance: 10 });
  slipAway(stand);
  stand.runUntil(() => stand.police.state.unseen > 15.9);
  stand.standOff(stand.cop, 8);
  const { x, y } = stand.cop;
  stand.game.inSol = (atX: number, atY: number) => atY < y - 1 || Math.abs(atX - x) > 3;
  const frames = [];

  // Act
  for (let second = 0; second < 15; second++) {
    stand.run(1);
    frames.push(snapshot(stand.cop));
  }

  // Assert
  matchesGolden('police/leave-corner', frames);
});

test('Sight_PlayerFurtherThan60Metres_IsNotSeen', async () => {
  // Arrange
  const stand = await duel();
  stand.runUntil(() => stand.alive().length === 2);
  stand.kill(stand.alive().find((other) => other !== stand.cop)!);
  stand.standOff(stand.cop, 90);

  // Act
  stand.run(2);

  // Assert
  assert.ok(stand.police.state.unseen > 1.5, `${stand.police.state.unseen}`);
});

test('Accuracy_PlayerTeleported_IsNotSpoiledForLong', async () => {
  // Arrange
  const stand = await duel();
  const { town, cop, player } = stand;
  const [x, y] = [cop.x, cop.y];
  town.weapon.state.tracers.length = 0;
  town.wounds.length = 0;

  // Act
  stand.run(200, (time: number) => {
    Object.assign(cop, { x, y });
    Object.assign(player, { x, y: y + (Math.floor(time / 1.5) % 2 ? 5 : -5) });
  });

  // Assert
  const share = town.wounds.length / town.weapon.state.tracers.length;
  assert.ok(share > 0.4, `${share}`);
});

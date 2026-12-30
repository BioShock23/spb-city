import assert from 'node:assert/strict';
import { beforeEach, test } from 'node:test';

import { createStreet } from '../support/car-street.ts';
import { createGame } from '../support/game.ts';
import type { GameDouble } from '../support/game.ts';
import { matchesGolden } from '../support/golden.ts';
import { startCrash } from '../support/subjects/car-crash.ts';
import { createWorld } from '../support/world.ts';
import type { Crash } from '../../src/car/crash.ts';
import type { WorldClock } from '../support/world.ts';
import type { CarState } from '../../src/engine/page/player/car-drive/state.ts';
import type { DetailTile } from '../../src/engine/page/tiles/tile-assembly/kit.ts';
import type { TrafficCar } from '../../src/engine/page/traffic/cars/car-record.ts';
import type { StruckCar, Wreck } from '../../src/car/wrecks.ts';
import type { StreetOptions } from '../support/car-street.ts';

interface SoundPlace {
  nearness: number;
  side: number;
}

interface Asked {
  from: number[];
  heading: number[];
  limit: number;
}

const { abs, hypot } = Math;
const OTHER_MASS = 0.8;
const AUDIO = { destination: 'speakers' };
const RED = 0.4;

let clock: WorldClock;
let game: GameDouble;
let people: ReturnType<typeof createCrowd>;
let crash: Crash;
let sound: ReturnType<typeof createSound>;
let street: ReturnType<typeof createStreet>;

const createCrowd = (target: unknown = null) => ({
  asked: [] as Asked[],
  hits: [] as { person: unknown; direction: number[]; force: number }[],
  trace(from: number[], heading: number[], limit: number) {
    this.asked.push({ from, heading, limit });
    return target && { target, distance: 1 };
  },
  hit(person: unknown, direction: number[], force: number) {
    this.hits.push({ person, direction, force });
  },
});

const createSound = () => ({
  outputs: [] as unknown[][],
  hits: [] as { power: number; place: SoundPlace }[],
  skids: [] as number[],
  hit(power: number, place: SoundPlace) {
    this.hits.push({ power, place });
  },
  skid(level: number) {
    this.skids.push(level);
  },
});

const start = async (options: Partial<StreetOptions> = {}) => {
  const createCrashSound = (...args: unknown[]) => {
    sound.outputs.push(args);
    return sound;
  };
  crash = await startCrash(game, { people, createCrashSound });
  street = createStreet(game, { crash, ...options });
};

const createPlayer = (overrides: object = {}) => ({ x: 0, y: 0, a: 0, w: 0, rollSpeed: 0, ...overrides }) as CarState;
const standing = (overrides: object = {}) => ({ x: 0, y: 4.4, z: -0.15, yaw: 0, kind: 1, colorSeed: RED, on: 1, ...overrides }) as Wreck;
const driving = (overrides: object = {}) => ({ ...standing(), speed: 8, ...overrides }) as unknown as TrafficCar & Wreck;
/** Удар носом игрока в машину впереди: нормаль смотрит от неё к игроку. */
const ram = (ref: StruckCar, speed: number, { car = createPlayer(), side = 0, across = 0 } = {}) => crash.strike(car, ref, across, speed, 0, -1, side, 2.2)!;
const run = (seconds: number) => {
  for (let i = 0; i < Math.round(seconds * 60); i++) {
    clock.frame();
    crash.step();
  }
};
const shove = (car: StruckCar, velocity: object) => {
  ram(car, 5);
  return Object.assign(crash.bodies.at(-1)!, { vx: 0, vy: 0, w: 0 }, velocity);
};
const emitted = () => game.log.filter(([name]) => name === 'DB.emit').length;

beforeEach(async () => {
  ({ clock } = createWorld());
  game = createGame();
  people = createCrowd();
  sound = createSound();
  await start();
});

test('Strike_StandingCar_PushesItAndSlowsPlayer', () => {
  // Arrange
  const car = standing();
  game.still.push(car);

  // Act
  const [vx, vy, hit] = ram(car, 10);

  // Assert
  assert.equal(hit, 10);
  assert.ok(vx === 0 && vy > 0 && vy < 5);
  assert.ok(car.vy > vy);
});

for (const [name, options, velocity] of [['Straight', {}, 0], ['OffCenter', { side: 0.8 }, 0], ['Sliding', { side: -0.6, across: 5 }, 0], ['Slow', {}, 0]] as const)
  test(`Strike_${name}_KeepsTotalMomentum`, () => {
    // Arrange
    const car = standing();
    game.still.push(car);
    const speed = name === 'Slow' ? 0.8 : 12;
    const across = options.across ?? velocity;

    // Act
    const [vx, vy] = ram(car, speed, options);

    // Assert
    assert.ok(abs(vx + car.vx * OTHER_MASS - across) < 1e-9);
    assert.ok(abs(vy + car.vy * OTHER_MASS - speed) < 1e-9);
  });

test('Strike_AnyHit_DoesNotAddEnergy', () => {
  // Arrange
  const car = standing();
  game.still.push(car);
  const player = createPlayer();
  const turning = (mass: number, w: number) => 1.3 * mass * w * w;

  // Act
  const [vx, vy] = ram(car, 12, { car: player, side: 0.8, across: 4 });

  // Assert
  const after = vx * vx + vy * vy + turning(1, player.w) + OTHER_MASS * (car.vx ** 2 + car.vy ** 2) + turning(OTHER_MASS, car.w);
  assert.ok(after < 12 * 12 + 4 * 4);
});

test('Strike_SlowHit_DoesNotBounce', () => {
  // Arrange
  const car = standing();
  game.still.push(car);

  // Act
  const [, vy] = ram(car, 0.8);

  // Assert
  assert.ok(abs(car.vy - vy) < 1e-9);
});

test('Strike_FastHit_BouncesWithRestitution', () => {
  // Arrange
  const car = standing();
  game.still.push(car);

  // Act
  const [, vy] = ram(car, 10);

  // Assert
  assert.ok(abs(car.vy - vy - 3) < 1e-9);
});

test('Strike_GlancingHit_FrictionIsLimited', () => {
  // Arrange
  const car = standing();
  game.still.push(car);

  // Act
  const [vx, vy] = ram(car, 5, { across: 30 });

  // Assert
  assert.ok(abs((30 - vx) / (5 - vy) - 0.35) < 1e-9);
});

test('Strike_OffCenter_SpinsBothCars', () => {
  // Arrange
  const car = standing();
  game.still.push(car);
  const player = createPlayer();

  // Act
  ram(car, 12, { car: player, side: 0.8 });

  // Assert
  assert.ok(player.w > 0 && car.w < 0);
});

test('Strike_PlayerSpinningFast_SpinIsLimited', () => {
  // Arrange
  const car = standing();
  game.still.push(car);
  const player = createPlayer({ w: 30 });

  // Act
  ram(car, 12, { car: player, side: 0.8 });

  // Assert
  assert.equal(player.w, 5);
});

test('Strike_FromSide_RocksPlayersBody', () => {
  // Arrange
  const car = standing({ x: 3, y: 0 });
  game.still.push(car);
  const player = createPlayer();

  // Act
  crash.strike(player, car, 30, 0, -1, 0, 1, 0);

  // Assert
  assert.equal(player.rollSpeed, -0.6);
});

test('Strike_MovingAway_ChangesNothing', () => {
  // Arrange
  const car = standing();
  game.still.push(car);

  // Act
  const result = ram(car, -5);

  // Assert
  assert.deepEqual(result, [0, -5, 0]);
  assert.deepEqual([car.vx, car.vy, emitted()], [0, 0, 0]);
});

test('Strike_StandingCarTwice_KeepsOneBody', () => {
  // Arrange
  const car = standing();
  game.still.push(car);

  // Act
  ram(car, 10);
  ram(car, 20);

  // Assert
  assert.deepEqual([crash.bodies.length, game.still.length], [1, 1]);
  assert.equal(crash.bodies[0], car);
});

test('Strike_StandingCar_RocksAndDamagesIt', () => {
  // Arrange
  const car = standing();
  game.still.push(car);

  // Act
  ram(car, 10);

  // Assert
  assert.equal(car.damage, 10);
  assert.ok(car.bodySway[1] < 0 && car.bodySway[5] > 0 && car.awake);
});

for (const [name, speed, bursts] of [['Weak', 1.9, 0], ['Medium', 3, 2], ['Strong', 14, 3]] as const)
  test(`Strike_${name}_ThrowsWreckageBursts${bursts}`, () => {
    // Arrange
    const car = standing();
    game.still.push(car);

    // Act
    ram(car, speed);

    // Assert
    assert.equal(emitted(), bursts);
  });

test('Strike_Strong_WreckageAsBefore', () => {
  // Arrange
  const car = standing();
  game.still.push(car);

  // Act
  ram(car, 11, { side: 0.4, across: 3 });

  // Assert
  matchesGolden('car/crash-wreckage', game.log);
});

test('Strike_DrivingCar_TakesItFromTrafficWithItsSpeed', () => {
  // Arrange
  const car = driving();
  game.cars.push({ x: 90, y: 90 } as TrafficCar, car);

  // Act
  const [, vy, hit] = ram(car, 18);

  // Assert
  assert.equal(hit, 10);
  assert.deepEqual(game.log[0], ['TF.kill', 1]);
  const [body] = crash.bodies;
  assert.ok(body.driver && body.vy > 8 && vy < 18 && game.still.includes(body));
  assert.deepEqual([body.colorSeed, body.kind, body.x, body.y], [car.colorSeed, car.kind, car.x, car.y]);
});

test('Strike_DrivingCarAgain_HitsSameBody', () => {
  // Arrange
  const car = driving();
  game.cars.push(car);
  ram(car, 18);

  // Act
  const result = ram(car, 30);

  // Assert
  assert.ok(result![2] > 10);
  assert.deepEqual([crash.bodies.length, game.log.filter(([name]) => name === 'TF.kill').length], [1, 1]);
});

for (const [name, car, speed] of [['Bus', { bus: 1 }, 20], ['Convoy', { convoyPlace: 0 }, 20], ['WeakTouch', {}, 9.1]] as const)
  test(`Strike_Driving${name}_LeavesItInTraffic`, () => {
    // Arrange
    const ref = driving(car);
    game.cars.push(ref);

    // Act
    const result = ram(ref, speed);

    // Assert
    assert.deepEqual([result, game.cars.length, crash.bodies.length], [null, 1, 0]);
  });

test('Strike_DrivingCarNoticeableTouch_TakesItFromTraffic', () => {
  // Arrange
  const ref = driving();
  game.cars.push(ref);

  // Act
  const result = ram(ref, 9.3);

  // Assert
  assert.ok(result && crash.bodies.length === 1);
});

test('Strike_CarNoLongerInTraffic_IsIgnored', () => {
  // Arrange
  const gone = driving();

  // Act
  const result = ram(gone, 20);

  // Assert
  assert.deepEqual([result, crash.bodies.length, game.log.length], [null, 0, 0]);
});

test('Strike_ParkedCar_MovesItFromParkingToStreet', () => {
  // Arrange
  const cell = street.park([50, -60, Math.PI, 1.25], [0, -4.4, Math.PI, RED]);

  // Act
  const result = ram(crash.parked(cell, 4), 10);

  // Assert
  const [body] = crash.bodies;
  assert.equal(result![2], 10);
  assert.deepEqual([body.x, body.y, body.yaw, body.colorSeed, body.lit], [0, 4.4, 0, RED, 0]);
  assert.ok(game.still.includes(body) && body.vy > 0 && !body.driver);
  assert.deepEqual([cell.park[0], cell.park[4], cell.drawnParkedCars![4], crash.version], [50, 1e9, 1e9, 1]);
});

test('Strike_ParkedOnSidewalk_StandsHigher', () => {
  // Arrange
  const cell = street.park([0, -4.4, 0, 0.5], [9, -4.4, 0, 1.5]);

  // Act
  ram(crash.parked(cell, 0), 10);
  ram(crash.parked(cell, 4), 10);

  // Assert
  const [road, sidewalk] = crash.bodies;
  assert.ok(abs(sidewalk.z - road.z - 0.14) < 1e-9 && sidewalk.colorSeed === 0.5);
});

test('Strike_SameParkedRefTwice_KeepsOneBody', () => {
  // Arrange
  const cell = street.park([0, -4.4, Math.PI, RED]);
  const ref = crash.parked(cell, 0);

  // Act
  ram(ref, 10);
  ram(ref, 20);

  // Assert
  assert.deepEqual([crash.bodies.length, crash.version], [1, 1]);
});

test('Step_ParkingLoadedAgain_HidesMovedCarAgain', () => {
  // Arrange
  const cell = street.park([0, -4.4, Math.PI, RED]);
  ram(crash.parked(cell, 0), 5);
  const fresh = street.park([0, -4.4, Math.PI, RED]);

  // Act
  run(0.1);

  // Assert
  assert.deepEqual([fresh.park[0], crash.version, crash.bodies.length], [1e9, 2, 1]);
});

for (const [name, change] of [['CellUnloaded', () => game.detailTiles.clear()], ['CellWithoutParking', () => game.detailTiles.set('0:0' as unknown as number, { o: [0, 0] } as unknown as DetailTile)], ['ParkingShorter', () => game.detailTiles.set('0:0' as unknown as number, { o: [0, 0], park: [] } as unknown as DetailTile)]] as const)
  test(`Step_${name}_KeepsVersion`, () => {
    // Arrange
    const cell = street.park([0, -4.4, Math.PI, RED]);
    ram(crash.parked(cell, 0), 5);
    change();
    game.detailTiles.forEach((other) => delete (other as { pk?: number[] }).pk);

    // Act
    run(0.1);

    // Assert
    assert.equal(crash.version, 1);
  });

test('Step_CellWithoutDrawnCopy_HidesCar', () => {
  // Arrange
  const cell = street.park([0, -4.4, Math.PI, RED]);
  delete cell.drawnParkedCars;

  // Act
  ram(crash.parked(cell, 0), 5);

  // Assert
  assert.deepEqual([cell.park[0], cell.drawnParkedCars], [1e9, undefined]);
});

test('Step_AfterHit_CarSlidesAndStops', () => {
  // Arrange
  const car = standing();
  game.still.push(car);
  ram(car, 12);

  // Act
  run(8);

  // Assert
  assert.ok(car.y > 6);
  assert.deepEqual([car.awake, car.vx, car.vy, car.w], [false, 0, 0, 0]);
});

test('Step_AfterOffCenterHit_MovesAsBefore', () => {
  // Arrange
  const car = driving({ yaw: 0.5 });
  game.cars.push(car);
  ram(car, 22, { side: 0.7, across: 4 });
  const [body] = crash.bodies;
  const path = [];

  // Act
  for (let i = 0; i < 40; i++) {
    run(0.1);
    path.push([body.x, body.y, body.z, body.yaw, body.vx, body.vy, body.w, body.lit, body.awake ? 1 : 0, ...body.bodySway]);
  }

  // Assert
  matchesGolden('car/crash-slide', path);
});

for (const [name, weather] of [['Wet', 'uWet'], ['Winter', 'uWinter']] as const)
  test(`Step_${name}Road_SlidesFarther`, async () => {
    // Arrange
    const slideFrom = () => {
      const car = standing();
      game.still.push(car);
      ram(car, 12);
      run(10);
      return car.y;
    };
    const dry = slideFrom();
    game = createGame();
    game.sharedUniforms[weather].value = 1;
    await start();

    // Act
    const slippery = slideFrom();

    // Assert
    assert.ok(slippery > dry + 0.5);
  });

test('Step_SidewaysSlide_BrakesHarderThanRolling', () => {
  // Arrange
  const [along, across] = [standing(), standing({ x: 40 })];
  game.still.push(along, across);
  shove(along, { vy: 6 });
  shove(across, { vx: 6 });

  // Act
  run(0.5);

  // Assert
  assert.ok(across.vx < along.vy - 0.3);
});

test('Step_IntoWall_StopsBeforeItAndBouncesBack', async () => {
  // Arrange
  await start({ walls: [{ x: 0, y: 12, length: 1, width: 20 }] });
  const car = standing();
  game.still.push(car);
  shove(car, { vy: 15 });

  // Act
  run(3);

  // Assert
  assert.ok(car.y + 2.2 < 11.2 && car.y > 4.4);
  assert.ok(game.log.length > 3);
});

test('Step_WallAfterAnotherCar_DoesNotPushThatCarAgain', async () => {
  // Arrange
  await start({ walls: [{ x: 60, y: 9, length: 1, width: 20 }] });
  const [first, touched, last] = [standing(), standing({ y: 8.7 }), standing({ x: 60 })];
  game.still.push(first, touched, last);
  shove(first, { vy: 6 });
  run(4);
  const place = [touched.x, touched.y];
  shove(last, { vy: 14 });

  // Act
  run(2);

  // Assert
  assert.ok(touched.body && last.y < 6);
  assert.deepEqual([touched.x, touched.y], place);
});

test('Strike_StoppedCar_MovesItAgain', () => {
  // Arrange
  const car = standing();
  game.still.push(car);
  shove(car, {});
  run(0.1);
  const { awake, y } = car;

  // Act
  ram(car, 10);
  run(0.5);

  // Assert
  assert.equal(awake, false);
  assert.ok(car.y > y + 0.5);
});

test('Step_DeepInsideWall_IsPushedOutGradually', async () => {
  // Arrange
  await start({ walls: [{ x: 0, y: 6, length: 3, width: 20 }] });
  const car = standing();
  game.still.push(car);
  shove(car, { vy: 0.1 });

  // Act
  run(1 / 60);

  // Assert
  assert.ok(car.y < 4.3 && car.y >= 4.4 - 4 * 0.4);
});

test('Step_IntoAnotherStandingCar_PushesIt', () => {
  // Arrange
  const [first, second] = [standing(), standing({ y: 10 })];
  game.still.push(first, second);
  shove(first, { vy: 14 });

  // Act
  run(3);

  // Assert
  assert.ok(second.y > 10.5 && second.body);
  assert.ok(second.y - first.y > 3.5);
});

test('Step_IntoDrivingCar_TakesItFromTraffic', () => {
  // Arrange
  const first = standing();
  game.still.push(first);
  game.cars.push(driving({ y: 10, speed: 0 }));
  shove(first, { vy: 14 });

  // Act
  run(2);

  // Assert
  assert.deepEqual([game.cars.length, crash.bodies.length], [0, 2]);
});

test('Step_IntoBus_StopsLikeAtWall', () => {
  // Arrange
  const first = standing();
  game.still.push(first);
  game.cars.push(driving({ y: 10, speed: 0, bus: 1 }));
  shove(first, { vy: 14 });

  // Act
  run(2);

  // Assert
  assert.deepEqual([game.cars.length, crash.bodies.length], [1, 1]);
  assert.ok(first.y < 6);
});

test('Step_IntoParkedCar_MovesItFromParking', () => {
  // Arrange
  const first = standing();
  game.still.push(first);
  const cell = street.park([0, -10, Math.PI, RED]);
  shove(first, { vy: 14 });

  // Act
  run(2);

  // Assert
  assert.deepEqual([cell.park[0], crash.bodies.length], [1e9, 2]);
});

test('Step_OwnCarParked_CanBeHitByOthers', async () => {
  // Arrange
  const own = standing({ y: 10 });
  await start({ own });
  const first = standing();
  game.still.push(first, own);
  shove(first, { vy: 14 });

  // Act
  run(2);

  // Assert
  assert.ok(own.body && own.y > 10.3);
});

test('Step_WhileBodyMoves_NamesItSelfOnlyInsideStep', async () => {
  // Arrange
  const seen = new Set();
  await start({ ground: () => (seen.add(crash.self), 0) });
  const car = standing();
  game.still.push(car);
  shove(car, { vy: 5 });

  // Act
  run(0.1);

  // Assert
  assert.deepEqual([[...seen], crash.self], [[car], null]);
});

test('Step_ManyTouchingCars_StaysCalm', () => {
  // Arrange
  const row = Array.from({ length: 5 }, (_, i) => standing({ y: i * 4.3 }));
  game.still.push(...row);
  shove(row[0], { vy: 10 });

  // Act
  run(10);

  // Assert
  assert.ok(crash.bodies.every((body) => !body.awake && hypot(body.x, body.y) < 40));
});

for (const [name, height] of [['Cliff', () => null], ['HighStep', (y: number) => (y > 6 ? 2 : 0)]] as const)
  test(`Step_${name}_TurnsCarBack`, async () => {
    // Arrange
    await start({ ground: (_: number, y: number) => (y > 6 ? height(y) : 0) });
    const car = standing();
    game.still.push(car);
    shove(car, { vy: 10 });

    // Act
    run(2);

    // Assert
    assert.ok(car.y <= 6 && car.z < 0.1);
  });

test('Step_LowCurb_LiftsCar', async () => {
  // Arrange
  await start({ ground: (_: number, y: number) => (y > 6 ? 0.15 : 0) });
  const car = standing();
  game.still.push(car);
  shove(car, { vy: 10 });

  // Act
  run(2);

  // Assert
  assert.ok(car.y > 6 && abs(car.z) < 0.01);
});

test('Step_PeopleInFront_AreThrown', async () => {
  // Arrange
  const person = {};
  people = createCrowd(person);
  await start();
  const car = standing({ z: 1 - 0.15 });
  game.ground = () => 1;
  game.still.push(car);
  shove(car, { vy: 10 });

  // Act
  run(1 / 60);

  // Assert
  assert.equal(people.hits.length, 3);
  assert.deepEqual([people.hits[0].person, people.hits[0].direction, people.hits[0].force], [person, [0, 0.25, -1], 2]);
  assert.deepEqual(people.asked.map(({ from }) => from[0]), [-0.9, 0, 0.9]);
  assert.ok(abs(people.asked[0].from[1] - 1.7) < 1e-6 && abs(people.asked[0].limit - 2.1 - 10 / 60) < 1e-6);
});

for (const [name, target, velocity, hits] of [['SlowCar', {}, 2.9, 0], ['LyingPerson', { body: {} }, 10, 0], ['NobodyThere', null, 10, 0]] as const)
  test(`Step_${name}_HitsNobody`, async () => {
    // Arrange
    people = createCrowd(target);
    await start();
    const car = standing();
    game.still.push(car);
    shove(car, { vy: velocity });

    // Act
    run(1 / 60);

    // Assert
    assert.equal(people.hits.length, hits);
  });

for (const [speed, force] of [[3.5, 1.2], [30, 4]] as const)
  test(`Step_PersonHitAt${speed}_ForceIs${force}`, async () => {
    // Arrange
    people = createCrowd({});
    await start();
    const car = standing();
    game.still.push(car);
    shove(car, { vy: speed });

    // Act
    run(1 / 60);

    // Assert
    assert.equal(people.hits[0].force, force);
  });

test('Step_PeopleNotReady_KeepsMoving', async () => {
  // Arrange
  people = undefined as unknown as typeof people;
  await start();
  const car = standing();
  game.still.push(car);
  shove(car, { vy: 10 });

  // Act
  run(1);

  // Assert
  assert.ok(car.y > 8);
});

test('Step_HeavyDamage_SmokesFromHood', () => {
  // Arrange
  const [broken, scratched] = [standing(), standing({ x: 50 })];
  game.still.push(broken, scratched);
  ram(broken, 9);
  ram(scratched, 8.9, { car: createPlayer({ x: 50 }), side: 50 });
  game.log.length = 0;

  // Act
  run(2);

  // Assert
  const puffs = game.log.filter(([name]) => name === 'DB.emit');
  assert.ok(puffs.length >= 17 && puffs.length <= 18);
  assert.ok(puffs.every(([, , x]) => abs(x as number) < 5));
});

test('Step_DrivenCarAfterCrash_FlashesHazards', () => {
  // Arrange
  game.cars.push(driving());
  ram(game.cars[0], 18);
  const lights = new Set();

  // Act
  for (let i = 0; i < 60; i++) {
    run(1 / 60);
    lights.add(crash.bodies[0].lit);
  }

  // Assert
  assert.deepEqual([...lights].sort(), [1, 7]);
});

test('Step_ParkedCarAfterCrash_StaysDark', () => {
  // Arrange
  const cell = street.park([0, -4.4, Math.PI, RED]);
  ram(crash.parked(cell, 0), 10);

  // Act
  run(0.5);

  // Assert
  assert.equal(crash.bodies[0].lit, 0);
});

test('Step_AfterHit_SwayFadesWithinLimits', () => {
  // Arrange
  const car = standing();
  game.still.push(car);
  ram(car, 25, { side: 0.8, across: 10 });
  const sways = [];

  // Act
  for (let i = 0; i < 300; i++) {
    run(1 / 60);
    sways.push(...[0, 2, 4].map((at) => abs(car.bodySway[at])));
  }

  // Assert
  assert.ok(Math.max(...sways) <= 0.11 && Math.max(...sways) > 0.02);
  assert.ok(Math.max(...sways.slice(-3)) < 1e-3);
});

test('Step_FarCar_IsForgotten', () => {
  // Arrange
  const [near, far] = [standing({ y: 219 }), standing({ y: 221 })];
  game.still.push(near, far);
  shove(near, {});
  shove(far, {});

  // Act
  run(1 / 60);

  // Assert
  assert.deepEqual([[...crash.bodies], [...game.still], far.body], [[near], [near], false]);
});

test('Step_FarOwnCar_StaysOnStreet', async () => {
  // Arrange
  const own = standing({ y: 300 });
  await start({ own });
  game.still.push(own);
  shove(own, {});

  // Act
  run(1 / 60);

  // Assert
  assert.deepEqual([crash.bodies.length, game.still], [0, [own]]);
});

test('Step_CarTakenFromStreet_IsForgottenEvenNearby', () => {
  // Arrange
  const car = standing();
  game.still.push(car);
  shove(car, {});
  game.still.length = 0;

  // Act
  run(1 / 60);

  // Assert
  assert.deepEqual([crash.bodies.length, car.body], [0, false]);
});

for (const [count, left] of [[40, 40], [41, 40]] as const)
  test(`Step_${count}MovedCars_Keeps${left}Nearest`, () => {
    // Arrange
    const cars = Array.from({ length: count }, (_, i) => standing({ x: (i % 7) * 10, y: 10 + i * 3 }));
    game.still.push(...cars);
    cars.forEach((car) => shove(car, {}));

    // Act
    run(1 / 60);

    // Assert
    assert.deepEqual([crash.bodies.length, crash.bodies.includes(cars[40])], [left, false]);
  });

test('Strike_ForgottenCar_BecomesBodyAgain', () => {
  // Arrange
  const car = standing({ y: 300 });
  game.still.push(car);
  shove(car, {});
  run(1 / 60);
  car.y = 4.4;
  game.still.push(car);

  // Act
  ram(car, 10);

  // Assert
  assert.deepEqual([[...crash.bodies], car.body], [[car], true]);
});

test('Step_TooSoon_WaitsForNextFrame', () => {
  // Arrange
  const car = standing();
  game.still.push(car);
  shove(car, { vy: 10 });
  run(1 / 60);
  const before = car.y;
  clock.frame(3);

  // Act
  crash.step();

  // Assert
  assert.equal(car.y, before);
});

test('Step_LongPause_MovesNoMoreThanShortStep', () => {
  // Arrange
  const car = standing();
  game.still.push(car);
  shove(car, { vy: 10 });
  clock.frame(5000);

  // Act
  crash.step();

  // Assert
  assert.ok(abs(car.y - 4.9) < 1e-6);
});

test('Step_BeforeWorldConnected_DoesNothing', async () => {
  // Arrange
  const lonely = await startCrash(game, { people, createCrashSound: () => sound });
  clock.frame();

  // Act
  lonely.step();

  // Assert
  assert.deepEqual([lonely.world, lonely.bodies], [null, []]);
});

test('Block_NoBodies_ReturnsNull', () => {
  // Act
  const place = crash.block(0, 0);

  // Assert
  assert.equal(place, null);
});

const near = (actual: number[] | null, expected: readonly number[]) => assert.ok(actual!.every((value: number, i: number) => abs(value - expected[i]) < 1e-9), `${actual} != ${expected}`);

for (const [name, point, expected] of [['Right', [0.5, 4.4], [1.25, 4.4]], ['Left', [-0.5, 4.4], [-1.25, 4.4]], ['Front', [0, 6.8], [0, 6.9]], ['Rear', [0, 2], [0, 1.9]], ['Center', [0, 4.4], [1.25, 4.4]]] as const)
  test(`Block_InsideMovedCar${name}_PushesToNearestSide`, () => {
    // Arrange
    const car = standing();
    game.still.push(car);
    shove(car, {});

    // Act
    const place = crash.block(...(point as unknown as [number, number]));

    // Assert
    near(place, expected);
  });

test('Block_InsideTurnedCar_PushesAcrossIt', () => {
  // Arrange
  const car = standing({ yaw: Math.PI / 2 });
  game.still.push(car);
  shove(car, {});

  // Act
  const place = crash.block(1, 4.6);

  // Assert
  near(place, [1, 5.65]);
});

for (const [name, point] of [['Beside', [1.3, 4.4]], ['Behind', [0, 1.8]], ['Far', [30, 30]]] as const)
  test(`Block_${name}MovedCar_ReturnsNull`, () => {
    // Arrange
    const car = standing();
    game.still.push(car);
    shove(car, {});

    // Act
    const place = crash.block(...(point as unknown as [number, number]));

    // Assert
    assert.equal(place, null);
  });

test('Crunch_Hit_PlaysOnceForSamePower', async () => {
  // Arrange
  await start({ audio: AUDIO });
  clock.frame(1000);

  // Act
  crash.crunch(0, 0, 8);
  crash.crunch(0, 0, 8);

  // Assert
  assert.deepEqual(sound.outputs, [[AUDIO, 'speakers']]);
  assert.deepEqual(sound.hits, [{ power: 0.5, place: { nearness: 1, side: 0 } }]);
});

test('Crunch_MuchStrongerHitRightAfter_PlaysToo', async () => {
  // Arrange
  await start({ audio: AUDIO });
  clock.frame(1000);
  crash.crunch(0, 0, 8);

  // Act
  crash.crunch(0, 0, 10.7);
  crash.crunch(0, 0, 15);

  // Assert
  assert.deepEqual(sound.hits.map(({ power }) => power), [0.5, 1]);
});

test('Crunch_AfterPause_PlaysWeakerHit', async () => {
  // Arrange
  await start({ audio: AUDIO });
  clock.frame(1000);
  crash.crunch(0, 0, 15);
  clock.frame(110);

  // Act
  crash.crunch(0, 0, 1);

  // Assert
  assert.deepEqual(sound.hits.map(({ power }) => power), [1, 0.04]);
});

test('Crunch_FartherHit_IsQuieterAndSideways', async () => {
  // Arrange
  await start({ audio: AUDIO });
  clock.frame(1000);

  // Act
  crash.crunch(20, 0, 8);

  // Assert
  const [{ place }] = sound.hits;
  assert.deepEqual([place.nearness, place.side], [0.5, 1]);
});

test('Crunch_PlayerTurnedRound_HearsFromOtherSide', async () => {
  // Arrange
  await start({ audio: AUDIO });
  game.player.yaw = Math.PI;
  clock.frame(1000);

  // Act
  crash.crunch(20, 0, 8);

  // Assert
  assert.ok(abs(sound.hits[0].place.side + 1) < 1e-9);
});

test('Crunch_VeryFar_IsNotPlayed', async () => {
  // Arrange
  await start({ audio: AUDIO });
  clock.frame(1000);

  // Act
  crash.crunch(200, 0, 15);

  // Assert
  assert.equal(sound.hits.length, 0);
});

test('Crunch_SoundOff_CreatesNothing', () => {
  // Arrange
  clock.frame(1000);

  // Act
  crash.crunch(0, 0, 8);

  // Assert
  assert.deepEqual([sound.outputs, sound.hits], [[], []]);
});

test('Step_BodyHitsWall_Crunches', async () => {
  // Arrange
  await start({ audio: AUDIO, walls: [{ x: 0, y: 9, length: 1, width: 20 }] });
  const car = standing();
  game.still.push(car);
  shove(car, { vy: 14 });

  // Act
  run(1);

  // Assert
  assert.ok(sound.hits.length >= 1 && sound.hits[0].power > 0.5);
});

for (const [speed, crunches] of [[2, 1], [1.2, 0]] as const)
  test(`Step_BodyTouchesWallAt${speed}_Crunches${crunches}Times`, async () => {
    // Arrange
    await start({ audio: AUDIO, walls: [{ x: 0, y: 7.7, length: 1, width: 20 }] });
    const car = standing();
    game.still.push(car);
    shove(car, { vy: speed });

    // Act
    run(0.2);

    // Assert
    assert.equal(sound.hits.length, crunches);
  });

test('Step_BodySlidesSideways_SquealsAndFallsSilent', async () => {
  // Arrange
  await start({ audio: AUDIO });
  const car = standing({ y: 3 });
  game.still.push(car);
  shove(car, { vx: 8 });

  // Act
  run(6);

  // Assert
  assert.equal(sound.skids[0], 0.5);
  assert.equal(sound.skids.at(-1), 0);
});

test('Step_BodySlidesInWinter_SquealsQuieter', async () => {
  // Arrange
  await start({ audio: AUDIO });
  game.sharedUniforms.uWinter.value = 1;
  const car = standing({ y: 3 });
  game.still.push(car);
  shove(car, { vx: 8 });

  // Act
  run(1 / 60);

  // Assert
  assert.ok(abs(sound.skids[0] - 0.15) < 1e-9);
});

test('Step_NobodySlides_DoesNotCreateSound', async () => {
  // Arrange
  await start({ audio: AUDIO });

  // Act
  run(0.5);

  // Assert
  assert.equal(sound.outputs.length, 0);
});

test('Strike_AnchoredCar_StaysOnPlace', () => {
  // Arrange
  const car = standing({ anchored: true });
  game.still.push(car);

  // Act
  const blow = ram(car, 12);

  // Assert
  assert.equal(blow, null);
  assert.deepEqual([car.y, crash.bodies.length], [4.4, 0]);
});

test('ClearParked_CarStandsInsideParked_HidesOnlyThatOne', () => {
  // Arrange
  const cell = { origin: [0, 0], park: [10, -10, Math.PI, RED, 13, -10, Math.PI, RED], drawnParkedCars: [10, -10, Math.PI, RED, 13, -10, Math.PI, RED] };
  game.detailTiles.set(game.tileOf(250, 250), cell as unknown as DetailTile);
  const { version } = crash;

  // Act
  crash.clearParked([standing({ x: 10.4, y: 11, anchored: true })]);

  // Assert
  assert.deepEqual([cell.park[0] > 1e6, cell.drawnParkedCars[0] > 1e6, cell.park[4]], [true, true, 13]);
  assert.ok(crash.version > version);
});

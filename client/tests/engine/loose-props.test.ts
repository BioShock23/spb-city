import assert from 'node:assert/strict';
import { test } from 'node:test';
import type { MockTracker } from 'node:test';

import { matchesGolden } from '../support/golden.ts';
import type { WorldContext } from '../../src/engine/page/player/on-foot.ts';
import type { DetailTile } from '../../src/engine/page/tiles/tile-assembly/kit.ts';
import type { LooseProps } from '../../src/engine/page/props/loose-bodies/create-loose-props.ts';
import type { StreetOptions } from '../support/loose-street.ts';
import { createLooseStreet, digest, drawn } from '../support/loose-street.ts';

const { createLooseProps } = await import('../../src/engine/page/props/loose-bodies/create-loose-props.ts');

const [URN, SCOOTER, CONE, CHAIR, TABLE, BALL, BOX, BOTTLE, MANNEQUIN, SNOWMAN] = Array(10).keys();
const [CLOD, GOAL, BOWL, PIN] = [13, 15, 16, 17];

const pins = Array.from({ length: 10 }, (_, index) => [PIN, 64 + (index % 4) * 0.35, -36 + Math.floor(index / 4) * 0.35, 0, 0.1]);
const clods = Array.from({ length: 4 }, (_, index) => [CLOD, 61.5 + index * 0.4, -38, 0.3, 0.5]);
const spots = [
  [URN, 59.4, -41, 0.2, 0.1],
  [URN, 62, -39, 1.2, 0.9],
  [SCOOTER, 57, -40, 0.6, 0.4],
  [CONE, 56, -43, 0, 0.5],
  [CHAIR, 60.8, -42, 2, 0.5],
  [TABLE, 61.6, -43, 1, 0.5],
  [BALL, 60.2, -42.4, 0, 0.5],
  [BOX, 55, -46, 0.1, 0.5],
  [BOX, 55.5, -46, 0.1, 0.5],
  [BOX, 55.25, -46, 0.1, 0.5],
  [BOTTLE, 61, -45, 0, 0.5],
  [MANNEQUIN, 57, -48, 0.7, 0.5],
  [SNOWMAN, 59, -38, 0.3, 0.5],
  [CLOD, 60.4, -41.5, 0.3, 0.5],
  [GOAL, 74, -40, 0, 0.5],
  [BOWL, 62, -33, 0, 0.5],
  ...pins,
];
const parked = [
  [66 + 250, -(-47 + 250), 0.3, 0],
  [48 + 250, -(-44 + 250), 1.8, 0],
];
const walker = (x: number, y: number, extra?: { yaw?: null; sit?: number }) => ({ x, y, z: 0, yaw: 0.5, speed: 1.2, seed: 1.1, sit: 0, ...extra });

/** У процессоров расходится последний бит дробных чисел, поэтому хеш считается по округлённым. */
const sameOnAnyProcessor = (value: number) => Math.round(value * 1e6) / 1e6 + 0;

const stand = (mock: MockTracker, options?: StreetOptions) => {
  const street = createLooseStreet(mock, { spots, parked, ...options });
  const props: LooseProps = createLooseProps(street.context as unknown as WorldContext);
  const samples: unknown[] = [];
  const run = (count: number, before?: (frame: number) => unknown) => {
    street.frames(count, () => props.step(1 / 60), before);
    samples.push({
      seen: props.seen(),
      awake: props.up,
      size: props.tris,
      vehicles: props.physics.vehicles.count,
      people: props.physics.people.count,
      ...drawn(props.mesh as unknown as Parameters<typeof drawn>[0]),
      bodies: digest(
        ...props.physics.bodies
          .filter((body) => body.on)
          .map(({ x, y, z, vx, vy, vz, spinX: wx, spinY: wy, spinZ: wz }) =>
            Float64Array.of(x, y, z, vx, vy, vz, wx, wy, wz).map(sameOnAnyProcessor),
          ),
      ),
      cloth: props.cloth.tris,
      placed: [...(street.tile.spotUnits ?? [])],
      home: spots.map((_, index) => props.home(street.tile as unknown as DetailTile, index)),
      first: props.units.map(([{ on, b }]) => [on, b[0].x, b[0].y, b[0].z]),
      pushed: [...props.push(61.6, -43.1, 0.15)],
      player: { ...street.player },
      walkers: street.walkers.map((person) => ({ ...person })),
    });
  };
  const launch = (kind: number, x: number, y: number, height: number, vx: number, vy: number, up: number) => {
    const { b } = props.units[kind].find(({ on }) => on)!;
    b[0].put(x, height, -y);
    b[0].wake();
    Object.assign(b[0], { vx, vy: up, vz: -vy });
  };
  const kickBall = (x: number, y: number, vx: number, vy: number, up = 1) => launch(BALL, x, y, 1.2, vx, vy, up);
  return { street, props, samples, run, launch, kickBall };
};
const toasts = ({ events }: { events: unknown[][] }) => events.filter(([, kind]) => kind === 'toast').map(([, , text]) => text);

test('Step_SummerStreetGetsWrecked_MatchesGolden', ({ mock }) => {
  // Arrange
  const { street, samples, run, kickBall } = stand(mock);
  street.walkers.push(walker(60.5, -34), walker(65, -44, { yaw: null }), walker(52, -40, { sit: 1 }));
  const taxi = { x: 38, y: -42.5, z: 0, yaw: Math.PI / 2, speed: 9, kind: 1, route: {} };
  street.cars.push(taxi, { x: 80, y: -68, z: 0, yaw: 1.6, speed: 0, k: 0, bus: 1 });
  street.still.push({ x: 60, y: -57, z: 0, yaw: 1.6, kind: 2, lit: 1 });
  street.trams.push({ distance: 30, speed: 5, z: 0, sections: [[45, -66, 1.57]] });
  const drive = () => (taxi.x += taxi.speed / 60);

  // Act
  run(20);
  run(60, () => {
    drive();
    Object.assign(street.player, { velocityY: 3, y: street.player.y + 0.05 });
  });
  street.player.velocityY = 0;
  run(120, (frame: number) => {
    drive();
    if (frame % 40 === 0) kickBall(61, -47, 14, 0, 0);
  });
  kickBall(74, -37, 0, -12, -1);
  run(90);
  kickBall(64.3, -39, 0, 16, -3);
  run(60, (frame: number) => frame === 30 && kickBall(64.9, -39, 0, 16, -3));
  run(200);
  run(400, (frame: number) => frame % 20 === 0 && frame < 200 && kickBall(pins[frame / 20][1], -39, 0, 17, -3));
  run(560);

  // Assert
  assert.ok(toasts(street).includes('Сработала сигнализация'));
  matchesGolden('engine/loose-summer', { samples, events: street.events });
});

test('Step_WinterClodsFall_MatchesGolden', ({ mock }) => {
  // Arrange
  const { street, samples, run, launch } = stand(mock, { conditions: { win: 1 }, spots: [...spots, ...clods] });
  street.walkers.push(walker(60, -37), walker(61.5, -36), walker(58.5, -36.5));

  // Act
  run(20);
  run(150, (frame: number) => frame % 50 === 0 && launch(CLOD, 60 + frame / 50, -40, 3, 0, 4, -2));
  run(150);
  street.conditions.win = 0;
  run(60);

  // Assert
  matchesGolden('engine/loose-winter', { samples, events: street.events });
});

test('Step_FloodWindAndModeChanges_MatchesGolden', ({ mock }) => {
  // Arrange
  const { street, props, samples, run, kickBall } = stand(mock, { conditions: { wet: 1 }, wind: [8, 5, 0.9], player: { y: 2 } });

  // Act
  run(30);
  for (let index = 0; index < 3; index++) {
    kickBall(58 + index, 4, 0, 9, 2);
    run(60);
  }
  street.player.y = -44;
  run(300);
  street.waterLevel = 0.4;
  run(20);
  for (const body of props.physics.bodies) if (body.on) body.wake();
  run(120);
  street.waterLevel = -1.6;
  street.rich = 0;
  run(60);
  street.driven = { x: 52, y: -46, a: Math.PI / 2, speed: 8, g: 0.15 };
  street.mode = 'car';
  run(60, () => (street.driven!.x += 8 / 60));
  street.mode = 'boat';
  run(10);
  street.mode = 'sub';
  run(5);
  street.mode = 'walk';
  street.rich = 1;
  street.player.x = 380;
  run(30);
  street.player.x = 60;
  run(40);

  // Assert
  matchesGolden('engine/loose-flood', { samples, events: street.events });
});

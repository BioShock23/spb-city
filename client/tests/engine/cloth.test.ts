import assert from 'node:assert/strict';
import { test } from 'node:test';
import type { MockTracker } from 'node:test';

import { matchesGolden } from '../support/golden.ts';
import type { WorldContext } from '../../src/engine/page/player/on-foot.ts';
import type { ClothSim } from '../../src/engine/page/props/cloth.ts';
import type { ClothRod } from '../../src/engine/page/props/cloth/parts.ts';
import type { StreetOptions } from '../support/loose-street.ts';
import { createLooseStreet, digest, drawn } from '../support/loose-street.ts';

const { createClothSim } = await import('../../src/engine/page/props/cloth.ts');

const LAUNDRY = [11, 62, -40, 0.4, 0.3];
const BANNER = [12, 77, -56, Math.PI / 2, 0.71];

/** мяч, который пролетает сквозь ткань */
interface FlyingBody {
  on: boolean;
  up: boolean;
  x: number;
  y: number;
  z: number;
  vx: number;
  vz: number;
  bodyType: { mass: number; boundingRadius: number };
}

interface ClothSample extends Record<string, unknown> {
  flaps: number;
}

const hang = (mock: MockTracker, options?: StreetOptions) => {
  const street = createLooseStreet(mock, { spots: [LAUNDRY, BANNER], ...options });
  const flaps: number[][] = [];
  const bodies: FlyingBody[] = [];
  const tables = [0, 1, 2].map((q) => ({
    on: true,
    variant: q * 4,
    b: [{ x: 58 + q * 3, y: 0.37, z: 42, rotation: Float64Array.from([1, 0, 0, 0, 1, 0, 0, 0, 1]) }],
  }));
  const cloth: ClothSim = createClothSim({
    ...street.context,
    bods: bodies,
    units: tables,
    flap: (body: FlyingBody, strength: number) => flaps.push([body.x, strength]),
  } as unknown as WorldContext);
  const samples: ClothSample[] = [];
  const run = (count: number, before?: () => void) => {
    street.frames(count, () => cloth.step(1 / 60, street.context.time()), before);
    samples.push({
      triangles: cloth.tris,
      mesh: cloth.mesh ? drawn(cloth.mesh as unknown as Parameters<typeof drawn>[0]) : null,
      corners: cloth.installations.map(({ tile: e, mount: m, sheets: s }) => [
        Boolean(e),
        m,
        s.map(({ on, positions: X }) => [on, ...X.slice(-3)]),
      ]),
      sheets: digest(...cloth.installations.flatMap(({ sheets: s }) => s.map(({ positions: X }) => X))),
      umbrellas: cloth.umbrellas.map(({ on, openness: f, opennessSpeed: vf, tiltX: tx, tiltZ: tz }) => [on, f, vf, tx, tz]),
      flaps: flaps.length,
    });
  };
  return { street, cloth, bodies, tables, samples, run };
};

test('Step_WindBlowsAndPlayerWalksThrough_MatchesGolden', ({ mock }) => {
  // Arrange
  const { street, cloth, bodies, samples, run } = hang(mock);
  bodies.push({ on: true, up: true, x: 60, y: 1, z: 38, vx: 1.5, vz: 1, bodyType: { mass: 0.4, boundingRadius: 0.11 } });

  // Act
  for (let part = 0; part < 8; part++)
    run(40, () => {
      street.player.x += 0.02;
      street.player.y += 0.02;
      bodies[0].x += 0.02;
    });

  // Assert
  assert.equal(cloth.installations.filter(({ tile: e }) => e).length, 2);
  matchesGolden('engine/cloth-walk', samples);
});

test('Step_StormWithRain_MatchesGolden', ({ mock }) => {
  // Arrange
  const { street, tables, samples, run } = hang(mock, { wind: [9, 4, 0.95], conditions: { wet: 1 } });

  // Act
  for (let part = 0; part < 6; part++) run(60);
  tables[1].b[0].rotation = Float64Array.from([1, 0, 0, 0, 0, -1, 0, 1, 0]);
  tables[2].on = false;
  street.wind = [1, 0, 0.1];
  for (let part = 0; part < 6; part++) run(60);

  // Assert
  assert.ok(samples.at(-1)!.flaps > 0);
  matchesGolden('engine/cloth-storm', samples);
});

test('Step_SeasonQualityAndDistanceChange_MatchesGolden', ({ mock }) => {
  // Arrange
  const { street, samples, run } = hang(mock);

  // Act
  run(40);
  street.conditions.win = 1;
  run(40);
  street.conditions.win = 0;
  street.rich = 0;
  run(60);
  street.player.x = 105;
  run(61);
  street.player.x = 82;
  street.player.y = -70;
  run(60);
  street.mode = 'sub';
  run(5);
  street.mode = 'walk';
  street.player.x = 900;
  run(60);

  // Assert
  matchesGolden('engine/cloth-changes', samples);
});

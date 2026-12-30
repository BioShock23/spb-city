import { TAU } from './garland-builder.ts';
import type { DecorationSpots } from './fir-trees.ts';
import type { GarlandBuilder } from './garland-builder.ts';
import type { Vec2 } from '../../../shared/math/vec3.ts';

const SCULPTURE_PLACES = [
  [-60, -120],
  [-400, 440],
  [-430, -610],
  [-95, 20],
  [1255, -660],
  [100, 1210],
];

/** светящийся парусник на подставке */
const addGlowingShip = (garland: GarlandBuilder) => {
  const { turnOrigin, addWire, addBulbLine } = garland;
  turnOrigin(0.6);
  addBulbLine(
    [
      [-6, 1.6, 0],
      [-5, 0.5, 0],
      [-2, 0.2, 0],
      [3, 0.2, 0],
      [5, 0.8, 0],
      [6.6, 2.6, 0],
    ],
    4,
    {
      bulbSpacing: 0.2,
      w: 0.7,
    },
  );
  addBulbLine(
    [
      [-6, 1.6, 0],
      [0, 1.4, 0],
      [6.6, 2.6, 0],
    ],
    4,
    {
      bulbSpacing: 0.2,
      w: 0.7,
    },
  );
  for (const [mastX, mastHeight] of [
    [-3.2, 7],
    [0.3, 8.6],
    [3.4, 6.6],
  ]) {
    addWire(
      [
        [mastX, 0.2, 0],
        [mastX, mastHeight, 0],
      ],
      0.06,
    );
    addBulbLine(
      [
        [mastX, 1, 0],
        [mastX, mastHeight, 0],
      ],
      0,
      {
        bulbSpacing: 0.25,
      },
    );
    for (const [level, halfYard] of [
      [0.38, 1.55],
      [0.64, 1.2],
      [0.88, 0.8],
    ]) {
      const yardY = 1 + (mastHeight - 1) * level;
      const sailDrop = (mastHeight - 1) * 0.2;
      addBulbLine(
        [
          [mastX - halfYard, yardY, 0],
          [mastX + halfYard, yardY, 0],
          [mastX + halfYard + 0.35, yardY - sailDrop * 0.6, 0],
          [mastX + halfYard, yardY - sailDrop, 0],
          [mastX - halfYard, yardY - sailDrop, 0],
          [mastX - halfYard + 0.35, yardY - sailDrop * 0.6, 0],
          [mastX - halfYard, yardY, 0],
        ],
        1,
        {
          bulbSpacing: 0.17,
          w: 0.6,
        },
      );
    }
    addBulbLine(
      [
        [mastX, mastHeight, 0],
        [mastX - 1.3, mastHeight + 0.3, 0],
      ],
      3,
      {
        bulbSpacing: 0.13,
      },
    );
  }
  for (let row = 0; row < 2; row++) {
    addBulbLine(
      [...Array(41)].map((unused, i) => [((i / 40) * 2 - 1) * 7.5, 0.16 + 0.14 * Math.sin(i * 1.1 + row * 2), row ? 0.9 : -0.9]),
      2,
      {
        bulbSpacing: 0.22,
        mode: 1,
        phasePerMeter: 0.12,
      },
    );
  }
  garland.builder.box(0, 0, 0, 11, 0.14, 0.9, 23, [60, 62, 68]);
};

/** шар из лампочек, в который можно войти */
const addGlowingBall = (garland: GarlandBuilder) => {
  const { addBulbLine, addStar } = garland;
  const ballY = 2.8830000000000005;
  for (let meridian = 0; meridian < 10; meridian++) {
    const angle = (meridian / 10) * Math.PI;
    const arc = [];
    for (let k = 0; k <= 28; k++) {
      const turn = (k / 28) * TAU;
      const radial = Math.cos(turn) * 3.1;
      if (Math.sin(turn) * 3.1 + ballY < 0.05) {
        if (arc.length) {
          addBulbLine(arc.splice(0), 0, {
            bulbSpacing: 0.24,
            w: 0.6,
          });
        }
        continue;
      }
      if (!(Math.abs(radial) < 1.15 && meridian == 0 && Math.sin(turn) < 0)) {
        arc.push([radial * Math.cos(angle), ballY + Math.sin(turn) * 3.1, radial * Math.sin(angle)]);
      }
    }
    if (arc.length) {
      addBulbLine(arc, meridian % 2 ? 0 : 4, {
        bulbSpacing: 0.24,
        mode: 1,
        phasePerMeter: 0.05,
        w: 0.6,
      });
    }
  }
  for (const latitude of [-0.6, -0.2, 0.2, 0.6]) {
    addBulbLine(
      [...Array(33)].map((unused, i) => [
        Math.cos((i / 32) * TAU) * 3.1 * Math.cos(latitude * 1.2),
        ballY + 3.1 * Math.sin(latitude * 1.2),
        Math.sin((i / 32) * TAU) * 3.1 * Math.cos(latitude * 1.2),
      ]),
      0,
      {
        bulbSpacing: 0.3,
        mode: 2,
      },
    );
  }
  addStar(0, ballY + 3.1 + 0.8, 0, 0.8, 10, 1, {
    bulbSpacing: 0.12,
  });
  garland.builder.lathe(
    0,
    0,
    0,
    [
      [3.1 * 0.5, 0],
      [3.1 * 0.5, 0.1],
    ],
    23,
    [60, 62, 68],
    {
      segments: 20,
    },
  );
};

const SCULPTURES = [addGlowingShip, addGlowingBall];

/** световые скульптуры на площадях: парусник и шар по очереди */
export function* addSculptures({ garland, findFreeSpot }: DecorationSpots) {
  let sculptureIndex = 0;
  for (const [x, y] of SCULPTURE_PLACES) {
    yield;
    const spot = findFreeSpot(x, y, 7);
    if (spot) {
      garland.setOrigin(...(spot as Vec2), 0);
      SCULPTURES[sculptureIndex++ % 2](garland);
    }
  }
}

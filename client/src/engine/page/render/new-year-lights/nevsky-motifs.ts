import { TAU } from './garland-builder.ts';
import type { GarlandBuilder } from './garland-builder.ts';

/** разведённый мост со звёздами */
const addDrawbridgeMotif = ({ addBulbLine, addStar }: GarlandBuilder, height: number) => {
  for (const side of [1, -1]) {
    addBulbLine(
      [
        [0, height, side * 10.5],
        [0, height, side * 6.6],
        [0, height + 4.6, side * 2.5],
      ],
      4,
      {
        mode: 1,
        phasePerMeter: 0.045,
      },
    );
    addBulbLine(
      [
        [0, height - 0.75, side * 10.5],
        [0, height - 0.75, side * 6.2],
        [0, height + 3.7, side * 2.2],
      ],
      0,
    );
    const outline = [];
    for (let i = 0; i <= 12; i++) {
      const t = i / 12;
      const spread = t < 0.45 ? 10.5 - (t / 0.45) * 3.9 : 6.6 - ((t - 0.45) / 0.55) * 4.1;
      const rise = t < 0.45 ? 0 : ((t - 0.45) / 0.55) * 4.6;
      outline.push([0, height + rise - (i % 2 ? 0.75 : 0), side * spread]);
    }
    addBulbLine(outline, 0, {
      bulbSpacing: 0.42,
    });
    addBulbLine(
      [
        [0, height + 0.05, side * 8.8],
        [0, height + 2.2, side * 8.8],
      ],
      0,
    );
    addStar(0, height + 2.6, side * 8.8, 0.5, 6, 1);
  }
  addStar(0, height + 5.4, 0, 1.35, 16, 1);
  for (let row = 0; row < 2; row++) {
    addBulbLine(
      [...Array(41)].map((unused, i) => [
        0,
        height - 1.5 - row * 0.55 + 0.2 * Math.sin(i * 0.9 + row * 2),
        ((i / 40) * 2 - 1) * (9.5 - row * 1.6),
      ]),
      row ? 2 : 6,
      {
        mode: 1,
        phasePerMeter: 0.09,
      },
    );
  }
};

/** парусник на волнах */
const addShipMotif = ({ addBulbLine, addStar }: GarlandBuilder, height: number) => {
  addBulbLine(
    [
      [0, height + 1.2, -4],
      [0, height + 0.2, -3.1],
      [0, height, -1.5],
      [0, height, 1.8],
      [0, height + 0.5, 3.2],
      [0, height + 1.5, 4.4],
    ],
    4,
    {
      bulbSpacing: 0.22,
    },
  );
  addBulbLine(
    [
      [0, height + 1.2, -4],
      [0, height + 0.95, 0],
      [0, height + 1.5, 4.4],
    ],
    4,
    {
      bulbSpacing: 0.22,
    },
  );
  for (const [mastZ, mastHeight] of [
    [-2.2, 4.6],
    [0.2, 5.6],
    [2.3, 4.3],
  ]) {
    addBulbLine(
      [
        [0, height + 1, mastZ],
        [0, height + mastHeight, mastZ],
      ],
      0,
      {
        bulbSpacing: 0.3,
      },
    );
    for (const [level, widthFactor] of [
      [0.42, 1],
      [0.68, 0.78],
      [0.9, 0.5],
    ]) {
      const yardY = height + 1 + (mastHeight - 1) * level;
      const halfYard = 1.05 * widthFactor;
      addBulbLine(
        [
          [0, yardY, mastZ - halfYard],
          [0, yardY + 0.05, mastZ + halfYard],
        ],
        1,
        {
          bulbSpacing: 0.2,
        },
      );
      addBulbLine(
        [
          [0, yardY, mastZ - halfYard],
          [0, yardY - 0.45, mastZ - halfYard - 0.3],
          [0, yardY - 1 * widthFactor, mastZ - halfYard],
        ],
        1,
        {
          bulbSpacing: 0.2,
        },
      );
      addBulbLine(
        [
          [0, yardY, mastZ + halfYard],
          [0, yardY - 0.45, mastZ + halfYard - 0.3],
          [0, yardY - 1 * widthFactor, mastZ + halfYard],
        ],
        1,
        {
          bulbSpacing: 0.2,
        },
      );
    }
    addBulbLine(
      [
        [0, height + mastHeight, mastZ],
        [0, height + mastHeight + 0.25, mastZ - 0.9],
      ],
      3,
      {
        bulbSpacing: 0.16,
      },
    );
  }
  for (let row = 0; row < 3; row++) {
    addBulbLine(
      [...Array(37)].map((unused, i) => [
        0,
        height - 0.45 - row * 0.45 + 0.17 * Math.sin(i * 1.05 + row * 1.7),
        ((i / 36) * 2 - 1) * (8.5 - row * 1.5),
      ]),
      row == 1 ? 6 : 2,
      {
        mode: 1,
        phasePerMeter: 0.1,
      },
    );
  }
  for (const side of [1, -1]) {
    addStar(0, height + 2.6, side * 7.6, 0.9, 12, 1);
    addStar(0, height + 1, side * 9.8, 0.55, 8, 0);
  }
};

/** шпиль и снежинки по бокам */
const addSpireMotif = ({ addBulbLine }: GarlandBuilder, height: number) => {
  addBulbLine(
    [
      [0, height, -0.9],
      [0, height + 1.6, -0.8],
      [0, height + 2, -0.35],
      [0, height + 6.4, 0],
      [0, height + 2, 0.35],
      [0, height + 1.6, 0.8],
      [0, height, 0.9],
    ],
    4,
    {
      bulbSpacing: 0.2,
      mode: 1,
      phasePerMeter: 0.12,
    },
  );
  addBulbLine(
    [
      [0, height, -0.9],
      [0, height, 0.9],
    ],
    4,
    {
      bulbSpacing: 0.2,
    },
  );
  addBulbLine(
    [
      [0, height + 1.6, -0.8],
      [0, height + 1.6, 0.8],
    ],
    4,
    {
      bulbSpacing: 0.2,
    },
  );
  for (const side of [1, -1]) {
    for (const [alongZ, offsetY, radius] of [
      [3.6, 2.1, 1.7],
      [7.4, 1.2, 1.15],
      [10.2, 0.6, 0.75],
    ]) {
      for (let ray = 0; ray < 6; ray++) {
        const angle = (ray / 6) * TAU + Math.PI / 6;
        const rayPoint = (distance: number, angleShift: number) => [
          0,
          height + offsetY + Math.sin(angle + angleShift) * distance,
          side * alongZ + Math.cos(angle + angleShift) * distance,
        ];
        addBulbLine([rayPoint(0.1, 0), rayPoint(radius, 0)], 1, {
          bulbSpacing: 0.2,
          mode: 3,
          phasePerMeter: 0.5 / radius,
        });
        addBulbLine([rayPoint(radius * 0.95, 0.32), rayPoint(radius * 0.62, 0), rayPoint(radius * 0.95, -0.32)], 2, {
          bulbSpacing: 0.2,
        });
      }
    }
  }
};

export const NEVSKY_MOTIFS = [addDrawbridgeMotif, addShipMotif, addSpireMotif];

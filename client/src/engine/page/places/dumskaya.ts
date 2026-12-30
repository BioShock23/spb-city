import { vectorLength } from '../../shared/math/vector-length.ts';
import { gripLibrary, makeWalkPose, namedPoses, walkCycleLength } from '../people/pose-library.ts';
import { DEGREE, addSignPanel, addSphereShape, addTubePath, createThoughtSign, linearColor, rampUpDown } from './scene-kit.ts';
import { runPose } from './police-scenes/kit.ts';
import { clampUnit, lerp, wrapDegrees } from '../../shared/math/scalar.ts';
import type { Scene } from './scene-engine.ts';
import type { PosedPerson } from '../people/figure.ts';
import type { PropShape } from '../../shared/geometry/prop-shape.ts';
import type { PersonSpec, Stage } from './scene-engine/stage.ts';
import type { Flag } from '../../shared/math/scalar.ts';
import type { SpeechSign } from './scene-kit.ts';

const DUMSKAYA_ANGLE = 31.6 * DEGREE;

export const dumskayaPoint = (along: number, across: number) => ({
  x: 684.55 + Math.sin(DUMSKAYA_ANGLE) * along + Math.cos(DUMSKAYA_ANGLE) * across,
  y: -645.9 + Math.cos(DUMSKAYA_ANGLE) * along - Math.sin(DUMSKAYA_ANGLE) * across,
});

export const DUMSKAYA_YAW = 121.6;

export const DUMSKAYA_OPPOSITE_YAW = 301.6;

export const dumskayaScenes: Scene[] = [];

/** прохожий, который обходит игрока */
export interface Dodger {
  dodgeOffset?: number;
}

export const dodgePlayerZ = (walker: Dodger, x: number, z: number, playerX: number, playerZ: number, dt: number) => {
  const proximity = 0.5 + 0.5 * Math.cos(Math.PI * Math.min(1, Math.abs(x - playerX) / 4.5));
  const dodgedZ = playerZ > 2.3 ? Math.max(0.8, Math.min(z, playerZ - 1.9 * proximity)) : Math.max(z, playerZ + 1.9 * proximity);
  const offset = playerZ > -1 && playerZ < 6 && proximity > 0 ? dodgedZ - z : 0;
  return z + (walker.dodgeOffset = (walker.dodgeOffset || 0) + (offset - (walker.dodgeOffset || 0)) * Math.min(1, dt * 3.5));
};

/** прохожий ночной улицы: ходит между a и b по своей полосе */
interface StreetWalker extends Dodger {
  a: number;
  b: number;
  z: number;
  speed: number;
  gaitPhase: number;
  heading: number;
  laneShift: number;
  man: PosedPerson;
  x?: number | null;
  previousZ?: number;
}

interface Reveller extends StreetWalker {
  weaveWidth: number;
  /** как сильно шатается */
  drunkenness: number;
  index: number;
}

interface Rusher extends StreetWalker {
  startOffset: number;
}

/** пара под руку идёт как один человек */
interface Couple extends Array<PosedPerson>, Dodger {
  heading?: number;
  gaitPhase?: number;
  x?: number;
}

const hashNoise = (seed: number) => {
  const wave = Math.sin(seed * 91.7 + 2.3) * 43758.5;
  return wave - Math.floor(wave);
};

export const headingTo = (fromX: number, fromZ: number, toX: number, toZ: number) => Math.atan2(toX - fromX, toZ - fromZ) / DEGREE;

export const isPlayerWithin = (scene: Stage, radius: number) =>
  vectorLength(scene.description.x - scene.player.x, scene.description.y - scene.player.y) < radius;

const maleLooks: PersonSpec[] = [
  {
    top: '#c8323c',
    pants: '#22252c',
  },
  {
    top: '#2f5bb7',
    pants: '#4a4d55',
  },
  {
    top: '#e9e4d8',
    pants: '#23304a',
  },
  {
    top: '#3a7a4a',
    pants: '#1d1f24',
    hat: 'cap',
    hatc: '#1d1f24',
  },
  {
    top: '#f2be2c',
    pants: '#33415c',
  },
  {
    top: '#17181c',
    pants: '#5a5f6a',
    beard: 1,
  },
  {
    top: '#7a4a9a',
    pants: '#22252c',
  },
];

const femaleLooks: PersonSpec[] = [
  {
    isFemale: 1,
    long: 1,
    top: '#d8347c',
    pants: '#17181c',
    hair: '#d9b46a',
  },
  {
    isFemale: 1,
    top: '#101114',
    skirt: 1,
    hair: '#7a2f1a',
    pants: '#d8a07c',
  },
  {
    isFemale: 1,
    long: 1,
    top: '#5fb7c4',
    pants: '#2b3346',
    hair: '#2a1a12',
  },
];

export const skinTones = ['#e6b794', '#d9a27c', '#edc3a4', '#c98f6c'];

const hairColors = ['#2a1a12', '#5a3a1e', '#8a6a3a', '#1a1614'];

export const randomLook = (seed: number, isWoman: Flag): PersonSpec => ({
  skin: skinTones[seed % 4],
  hair: hairColors[(seed * 3 + 1) % 4],
  height: isWoman ? 1.62 + 0.08 * hashNoise(seed) : 1.72 + 0.14 * hashNoise(seed + 9),
  ...(isWoman ? femaleLooks[seed % 3] : maleLooks[seed % 7]),
});

const flyerOfferGrip = (wiggle = 0) => ({
  handPoint: [-0.2 + 0.05 * wiggle, 1.17 + 0.03 * wiggle, 0.47],
  fingerDirection: [0.05, 0.12, 1],
  palmNormal: [1, 0, 0],
  elbowDirection: [-0.6, -1, -0.3],
});

const flyerStackGrip = gripLibrary.mirrorGrip({
  handPoint: [-0.15, 1.07, 0.25],
  fingerDirection: [0.35, 0.02, 1],
  palmNormal: [0, 1, 0.05],
  elbowDirection: [-0.5, -1, -0.4],
});

export const raisedPalmGrip = {
  handPoint: [-0.2, 1.3, 0.4],
  fingerDirection: [-0.05, 1, 0.12],
  palmNormal: [0.05, 0.1, 1],
  elbowDirection: [-0.7, -1, -0.2],
};

export const drinkGrip = (handY = 1.52) => ({
  handPoint: [-0.05, handY, 0.215],
  fingerDirection: [0.55, 0.75, 0.35],
  palmNormal: [0.55, 0.05, -0.8],
  elbowDirection: [-0.9, -0.7, 0.2],
});

const beckonGrip = {
  g: [-0.36, 1.36, 0.16],
  fingerDirection: [-0.35, 0.9, 0.2],
  palmNormal: [0.6, 0.1, -0.8],
  elbowDirection: [-0.8, -0.8, -0.2],
};

export const idleSwayPose = (time: number, seed: number) => ({
  ...namedPoses.relax,
  head: [0, 12 * Math.sin(time * 0.7 + seed), 3 * Math.sin(time * 0.5 + seed)],
  torso: [2, 4 * Math.sin(time * 0.4 + seed * 2), 2 * Math.sin(time * 0.9 + seed)],
});

const drawCrate = (painter: PropShape, crateX = 0) => {
  for (let plank = 0; plank < 3; plank++) {
    painter.box(crateX, 0.03 + plank * 0.15, 0, 0.5, 0.11, 0.4, linearColor('#8a6238'));
  }
  painter.box(crateX, 0, 0, 0.44, 0.46, 0.34, linearColor('#4a3018'));
};

const CRATE_HEIGHT = 0.46;

/** модели абсурдных подарков от баров */
const barGiftPainters = {
  can(painter: PropShape) {
    drawCrate(painter);
    painter.box(0, CRATE_HEIGHT, 0, 0.26, 0.34, 0.17, linearColor('#1f6fd8', 0.1));
    painter.box(0, CRATE_HEIGHT + 0.34, 0, 0.2, 0.05, 0.05, linearColor('#1f6fd8', 0.1));
    painter.cylinder(
      0.08,
      CRATE_HEIGHT + 0.34,
      0.05,
      [
        [0.03, 0],
        [0.03, 0.06],
      ],
      linearColor('#e8e8e8'),
      8,
    );
    painter.box(0, CRATE_HEIGHT + 0.08, 0.087, 0.2, 0.17, 0.004, linearColor('#f4f6fa'));
    painter.box(0, CRATE_HEIGHT + 0.14, 0.09, 0.16, 0.05, 0.004, linearColor('#d8202c'));
  },
  food(painter: PropShape) {
    drawCrate(painter);
    painter.cylinder(
      0,
      CRATE_HEIGHT,
      0,
      [
        [0.1, 0],
        [0.2, 0.03],
        [0.21, 0.035],
      ],
      linearColor('#f0eee6', 0.1),
      16,
    );
    addSphereShape(painter, -0.05, CRATE_HEIGHT + 0.07, 0.02, 0.07, linearColor('#7a8a2a'), 8, 0.7);
    addSphereShape(painter, 0.06, CRATE_HEIGHT + 0.06, -0.03, 0.06, linearColor('#a8702c'), 8, 0.7);
    addSphereShape(painter, 0.02, CRATE_HEIGHT + 0.06, 0.07, 0.05, linearColor('#5a7a2a'), 8, 0.7);
    addTubePath(
      painter,
      [
        [0, CRATE_HEIGHT + 0.12, 0],
        [0.05, CRATE_HEIGHT + 0.24, 0],
        [-0.04, CRATE_HEIGHT + 0.34, 0.01],
        [0.03, CRATE_HEIGHT + 0.46, 0],
      ],
      [0.02, 0.022, 0.018, 0.004],
      [0.45, 0.85, 0.15, 0.7],
      5,
    );
    addTubePath(
      painter,
      [
        [-0.09, CRATE_HEIGHT + 0.12, 0],
        [-0.13, CRATE_HEIGHT + 0.2, 0],
        [-0.07, CRATE_HEIGHT + 0.3, 0.01],
        [-0.12, CRATE_HEIGHT + 0.4, 0],
      ],
      [0.016, 0.018, 0.015, 0.004],
      [0.45, 0.85, 0.15, 0.7],
      5,
    );
  },
  coat(painter: PropShape) {
    painter.cylinder(
      0,
      0,
      0,
      [
        [0.2, 0],
        [0.2, 0.03],
        [0.025, 0.05],
        [0.02, 1.5],
      ],
      linearColor('#2a2622'),
      10,
    );
    painter.box(0, 1.38, 0, 0.4, 0.03, 0.03, linearColor('#8a6238'));
    painter.box(0, 0.72, 0, 0.46, 0.68, 0.13, linearColor('#7a2f2a'), 0.8);
    for (const side of [-1, 1]) {
      painter.box(side * 0.27, 0.78, 0, 0.12, 0.56, 0.12, linearColor('#7a2f2a'));
    }
    painter.box(0, 0.72, 0.067, 0.014, 0.66, 0.004, linearColor('#d8c060', 0.1));
    painter.box(0.1, 1.1, 0.072, 0.1, 0.07, 0.004, linearColor('#f4f2ea'));
  },
  cement(painter: PropShape) {
    painter.loft(
      [
        [-0.3, 0.02],
        [-0.27, 0.16],
        [0, 0.2],
        [0.27, 0.16],
        [0.3, 0.02],
      ].map(([x, sackHeight]) => [
        [x, 0, 0.2],
        [x, sackHeight * 0.8, 0.21],
        [x, sackHeight, 0.12],
        [x, sackHeight, -0.12],
        [x, sackHeight * 0.8, -0.21],
        [x, 0, -0.2],
      ]),
      linearColor('#b8b2a4'),
      1,
    );
    painter.loft(
      [
        [-0.29, 0.02],
        [-0.26, 0.15],
        [0, 0.19],
        [0.26, 0.15],
        [0.29, 0.02],
      ].map(([x, sackHeight]) => [
        [x + 0.03, 0.19, 0.18],
        [x + 0.03, 0.19 + sackHeight * 0.8, 0.2],
        [x + 0.03, 0.19 + sackHeight, 0.11],
        [x + 0.03, 0.19 + sackHeight, -0.11],
        [x + 0.03, 0.19 + sackHeight * 0.8, -0.2],
        [x + 0.03, 0.19, -0.18],
      ]),
      linearColor('#c4beb0'),
      1,
    );
    painter.box(0.03, 0.28, 0.19, 0.34, 0.07, 0.03, linearColor('#2c6a3a'));
  },
  loan(painter: PropShape) {
    drawCrate(painter);
    painter.box(0, CRATE_HEIGHT, 0, 0.3, 0.02, 0.4, linearColor('#6a4428'));
    painter.box(0, CRATE_HEIGHT + 0.02, 0.01, 0.25, 0.012, 0.34, linearColor('#fbfaf4'));
    for (let textLine = 0; textLine < 6; textLine++) {
      painter.box(-0.02, CRATE_HEIGHT + 0.033, -0.1 + textLine * 0.035, 0.17, 0.002, 0.009, linearColor('#55585f'));
    }
    painter.box(0, CRATE_HEIGHT + 0.03, -0.18, 0.09, 0.02, 0.03, linearColor('#b8bcc4', 0.1));
    painter.cylinder(
      0.1,
      CRATE_HEIGHT + 0.03,
      0.12,
      [
        [0.045, 0],
        [0.045, 0.002],
      ],
      linearColor('#2f5bb7'),
      12,
    );
  },
  sock(painter: PropShape) {
    painter.cylinder(
      0,
      0,
      0,
      [
        [0.18, 0],
        [0.18, 0.03],
        [0.02, 0.05],
        [0.018, 1.2],
      ],
      linearColor('#2a2622'),
      10,
    );
    painter.box(0.12, 1.18, 0, 0.28, 0.02, 0.02, linearColor('#2a2622'));
    addTubePath(
      painter,
      [
        [0.22, 1.16, 0],
        [0.22, 0.98, 0],
        [0.22, 0.86, 0.01],
        [0.24, 0.8, 0.06],
        [0.25, 0.79, 0.16],
      ],
      [0.05, 0.05, 0.05, 0.052, 0.035],
      linearColor('#d8347c'),
      9,
    );
    for (const stripeY of [1.08, 1, 0.92]) {
      painter.cylinder(
        0.22,
        stripeY,
        0,
        [
          [0.053, 0],
          [0.053, 0.025],
        ],
        linearColor('#f4f2ea'),
        9,
      );
    }
  },
  pills(painter: PropShape) {
    drawCrate(painter);
    painter.cylinder(
      -0.08,
      CRATE_HEIGHT,
      0,
      [
        [0.05, 0],
        [0.06, 0.17],
        [0.056, 0.17],
        [0.05, 0.03],
        [0, 0.03],
      ],
      [0.75, 0.88, 0.95, 0.1],
      12,
    );
    painter.cylinder(
      -0.08,
      CRATE_HEIGHT + 0.03,
      0,
      [
        [0.05, 0],
        [0.055, 0.1],
        [0, 0.1],
      ],
      [0.6, 0.8, 0.9, 0.1],
      12,
    );
    addSphereShape(painter, -0.08, CRATE_HEIGHT + 0.12, 0, 0.02, linearColor('#ffffff'), 6);
    painter.box(0.1, CRATE_HEIGHT, 0.02, 0.14, 0.05, 0.09, linearColor('#e8eef4'));
    painter.box(0.1, CRATE_HEIGHT + 0.015, 0.066, 0.12, 0.02, 0.003, linearColor('#d8202c'));
  },
  loo(painter: PropShape) {
    painter.cylinder(
      0,
      0,
      0.05,
      [
        [0.13, 0],
        [0.1, 0.12],
        [0.19, 0.34],
        [0.22, 0.38],
        [0.17, 0.38],
        [0.1, 0.25],
        [0, 0.22],
      ],
      linearColor('#f6f8fa', 0.1),
      16,
      0.9,
      1.15,
    );
    painter.box(0, 0.34, -0.24, 0.42, 0.4, 0.17, linearColor('#f6f8fa', 0.1));
    painter.box(0, 0.74, -0.24, 0.45, 0.035, 0.2, linearColor('#e8ecf0', 0.1));
    painter.cylinder(
      0,
      0.775,
      -0.24,
      [
        [0.03, 0],
        [0.03, 0.02],
      ],
      linearColor('#b8bcc4', 0.1),
      10,
    );
  },
  fish(painter: PropShape) {
    drawCrate(painter);
    for (const [fishX, fishZ, fishAngle] of [
      [-0.07, 0.05, 0.1],
      [0.06, -0.06, -0.12],
    ]) {
      const fishProfile = [
        [-0.2, 0.012],
        [-0.13, 0.03],
        [0, 0.045],
        [0.12, 0.035],
        [0.19, 0.008],
      ];
      painter.loft(
        fishProfile.map(([along, radius]) => {
          const ring = [];
          for (let i = 0; i < 8; i++) {
            const angle = (i / 8) * 2 * Math.PI;
            ring.push([
              fishX + along * Math.cos(fishAngle),
              CRATE_HEIGHT + 0.045 + Math.sin(angle) * radius,
              fishZ + along * Math.sin(fishAngle) + Math.cos(angle) * radius * 0.6,
            ]);
          }
          return ring;
        }),
        [0.5, 0.6, 0.68, 0.1],
        1,
      );
      painter.box(
        fishX + 0.22 * Math.cos(fishAngle),
        CRATE_HEIGHT + 0.01,
        fishZ + 0.22 * Math.sin(fishAngle),
        0.06,
        0.08,
        0.008,
        [0.35, 0.42, 0.5, 0.1],
      );
    }
  },
  pail(painter: PropShape) {
    drawCrate(painter);
    const zinc = linearColor('#8f98a2', 0.1);
    painter.cylinder(
      0,
      CRATE_HEIGHT + 0.02,
      0,
      [
        [0.1, 0],
        [0.15, 0.27],
        [0.156, 0.27],
        [0.156, 0.28],
        [0.14, 0.28],
        [0.094, 0],
      ],
      zinc,
      16,
    );
    addTubePath(
      painter,
      [
        [-0.15, CRATE_HEIGHT + 0.29, 0],
        [-0.12, CRATE_HEIGHT + 0.42, 0],
        [0, CRATE_HEIGHT + 0.48, 0],
        [0.12, CRATE_HEIGHT + 0.42, 0],
        [0.15, CRATE_HEIGHT + 0.29, 0],
      ],
      0.008,
      zinc,
      5,
    );
    painter.cylinder(
      0.2,
      CRATE_HEIGHT,
      0.12,
      [
        [0.098, 0],
        [0.098, 0.008],
        [0, 0.008],
      ],
      zinc,
      16,
    );
  },
  tyre(painter: PropShape) {
    for (const tyreY of [0]) {
      const tyreProfile = [];
      for (let i = 0; i <= 12; i++) {
        const angle = (i / 12) * 2 * Math.PI;
        tyreProfile.push([0.25 + Math.cos(angle) * 0.1, 0.1 + Math.sin(angle) * 0.1]);
      }
      painter.cylinder(0, tyreY, 0, tyreProfile, linearColor('#1a1a1c'), 18);
    }
    painter.cylinder(
      0,
      0.03,
      0,
      [
        [0.15, 0],
        [0.15, 0.12],
        [0, 0.12],
      ],
      linearColor('#9aa0a8', 0.1),
      14,
    );
  },
};

/** таблица баров: место, название, цвета, подарок, реплики */
const dumskayaBars: [number, number, string, string, string, string, string, string][] = [
  [
    -50,
    DUMSKAYA_YAW,
    'ДО МОСТОВ',
    '#2fd0ff',
    '#1d2c3a',
    'can',
    `\u0417\u0430\u0445\u043E\u0434\u0438! \u041A\u0430\u043D\u0438\u0441\u0442\u0440\u0430
\u043D\u0435\u0437\u0430\u043C\u0435\u0440\u0437\u0430\u0439\u043A\u0438
\u0432 \u043F\u043E\u0434\u0430\u0440\u043E\u043A`,
    `\u041F\u044F\u0442\u044C \u043B\u0438\u0442\u0440\u043E\u0432!
\u041F\u0430\u0445\u043D\u0435\u0442 \u044F\u0431\u043B\u043E\u043A\u043E\u043C`,
  ],
  [
    -30,
    DUMSKAYA_YAW,
    'МАМА НЕ ЗВОНИ',
    '#ff3d8e',
    '#341c2a',
    'food',
    `\u041A\u0430\u0436\u0434\u043E\u043C\u0443 \u0433\u043E\u0441\u0442\u044E \u2014
\u043F\u0438\u0449\u0435\u0432\u043E\u0435 \u043E\u0442\u0440\u0430\u0432\u043B\u0435\u043D\u0438\u0435
\u0432 \u043F\u043E\u0434\u0430\u0440\u043E\u043A!`,
    `\u0412\u0442\u043E\u0440\u043E\u0435 \u043E\u0442\u0440\u0430\u0432\u043B\u0435\u043D\u0438\u0435
\u0437\u0430 \u043F\u043E\u043B\u0446\u0435\u043D\u044B`,
  ],
  [
    20,
    DUMSKAYA_YAW,
    'ЗАВТРА НА РАБОТУ',
    '#ffb020',
    '#3a2a18',
    'coat',
    `\u0417\u0430\u0439\u0434\u0451\u0448\u044C \u2014 \u043F\u043E\u0434\u0430\u0440\u0438\u043C
\u0447\u0443\u0436\u0443\u044E \u043A\u0443\u0440\u0442\u043A\u0443`,
    `\u0422\u0432\u043E\u044E \u043F\u043E\u0434\u0430\u0440\u0438\u043C
\u0441\u043B\u0435\u0434\u0443\u044E\u0449\u0435\u043C\u0443`,
  ],
  [
    38,
    DUMSKAYA_YAW,
    'ТРЕТИЙ ТОСТ',
    '#46e070',
    '#1b3226',
    'cement',
    `\u041C\u0435\u0448\u043E\u043A \u0446\u0435\u043C\u0435\u043D\u0442\u0430
\u0437\u0430 \u0432\u0445\u043E\u0434!`,
    `\u0414\u043E\u043D\u0435\u0441\u0451\u0448\u044C \u0434\u043E \u0434\u043E\u043C\u0430 \u2014
\u0432\u0442\u043E\u0440\u043E\u0439 \u0432 \u043F\u043E\u0434\u0430\u0440\u043E\u043A`,
  ],
  [
    57,
    DUMSKAYA_YAW,
    'ГДЕ ПАСПОРТ?',
    '#ff5a3a',
    '#33201c',
    'loan',
    `\u0412\u0445\u043E\u0434 \u043F\u043E \u043F\u0430\u0441\u043F\u043E\u0440\u0442\u0443,
\u0432\u044B\u0445\u043E\u0434 \u0441 \u043A\u0440\u0435\u0434\u0438\u0442\u043E\u043C`,
    `\u0421\u0442\u0430\u0432\u043A\u0430 \u043E\u0442\u043B\u0438\u0447\u043D\u0430\u044F.
\u0414\u043B\u044F \u043D\u0430\u0441`,
  ],
  [
    -40,
    DUMSKAYA_OPPOSITE_YAW,
    'ПОЧТИ ТРЕЗВО',
    '#b05cff',
    '#271d3a',
    'sock',
    `\u041E\u0434\u0438\u043D \u043B\u0435\u0432\u044B\u0439 \u043D\u043E\u0441\u043E\u043A
\u043A\u0430\u0436\u0434\u043E\u043C\u0443 \u0433\u043E\u0441\u0442\u044E!`,
    `\u041F\u0440\u0430\u0432\u044B\u0439 \u2014 \u0432 \u0431\u0430\u0440\u0435
\u043D\u0430\u043F\u0440\u043E\u0442\u0438\u0432`,
  ],
  [
    -19,
    DUMSKAYA_OPPOSITE_YAW,
    'СОСЕДИ ТЕРПЯТ',
    '#ffd23a',
    '#33301a',
    'pills',
    `\u041F\u043E\u0445\u043C\u0435\u043B\u044C\u0435
\u0437\u0430 \u0441\u0447\u0451\u0442 \u0437\u0430\u0432\u0435\u0434\u0435\u043D\u0438\u044F!`,
    `\u0414\u043E\u0441\u0442\u0430\u0432\u0438\u043C \u043F\u0440\u044F\u043C\u043E
\u043A \u0443\u0442\u0440\u0443`,
  ],
  [
    3,
    DUMSKAYA_OPPOSITE_YAW,
    'ПОДВАЛ № 6',
    '#ff7a30',
    '#2c2420',
    'loo',
    `\u0422\u0443\u0430\u043B\u0435\u0442 \u043F\u043E\u0447\u0442\u0438
\u0440\u0430\u0431\u043E\u0442\u0430\u0435\u0442!
\u0417\u0430\u0445\u043E\u0434\u0438!`,
    `\u041E\u0447\u0435\u0440\u0435\u0434\u044C \u0434\u0432\u0438\u0433\u0430\u0435\u0442\u0441\u044F.
\u0418\u043D\u043E\u0433\u0434\u0430`,
  ],
  [
    25,
    DUMSKAYA_OPPOSITE_YAW,
    'КОРЮШКА И ТОЧКА',
    '#3fe0c8',
    '#17302e',
    'fish',
    `\u0421\u0435\u043B\u0451\u0434\u043A\u0430 \u0432 \u043A\u0430\u0440\u043C\u0430\u043D
\u043D\u0430 \u0432\u0445\u043E\u0434\u0435!`,
    'Карман нужен свой',
  ],
  [
    46,
    DUMSKAYA_OPPOSITE_YAW,
    'ЕЩЁ ПЯТЬ МИНУТ',
    '#ff4fd0',
    '#321a30',
    'pail',
    `\u0412\u0435\u0434\u0440\u043E \u0431\u0435\u0437 \u0434\u043D\u0430
\u043F\u0435\u0440\u0432\u044B\u043C \u0434\u0435\u0441\u044F\u0442\u0438
\u0433\u043E\u0441\u0442\u044F\u043C!`,
    `\u0414\u043D\u043E \u043E\u0442\u0434\u0435\u043B\u044C\u043D\u043E,
\u043F\u043E \u0430\u043A\u0446\u0438\u0438`,
  ],
  [
    -8.6,
    DUMSKAYA_YAW,
    '',
    '#ffb020',
    '',
    'tyre',
    `\u0417\u0438\u043C\u043D\u044F\u044F \u0440\u0435\u0437\u0438\u043D\u0430
\u0437\u0430 \u0432\u0445\u043E\u0434!`,
    'Одна. Лысая',
  ],
];

/** рисует витрину бара с полками и посетителями */
const barWindowTexture = (scene: Stage, seed: number, tintColor: string) =>
  scene.paintTexture(250, 190, (ctx, width: number, height) => {
    const glow = ctx.createLinearGradient(0, 0, 0, height);
    glow.addColorStop(0, '#5a2c12');
    glow.addColorStop(0.55, '#d8862c');
    glow.addColorStop(1, '#7a3a16');
    ctx.fillStyle = glow;
    ctx.fillRect(0, 0, width, height);
    for (let shelf = 0; shelf < 2; shelf++) {
      ctx.fillStyle = '#3a1c0c';
      ctx.fillRect(12, 46 + shelf * 34, width - 24, 4);
      for (let bottle = 0; bottle < 22; bottle++) {
        const noise = hashNoise(bottle * 7 + shelf * 31 + seed * 13);
        ctx.fillStyle = ['#2f7a4a', '#f2be6a', '#c8402c', '#e8e0c8', '#3a6ab0'][(noise * 5) | 0];
        ctx.fillRect(16 + bottle * 10, 46 + shelf * 34 - 14 - noise * 10, 6, 14 + noise * 10);
        ctx.fillRect(18 + bottle * 10, 46 + shelf * 34 - 19 - noise * 10, 2, 6);
      }
    }
    for (let lamp = 0; lamp < 4; lamp++) {
      const lampX = 34 + lamp * 60 + hashNoise(lamp + seed) * 14;
      ctx.fillStyle = '#ffe9b0';
      ctx.beginPath();
      ctx.arc(lampX, 18, 7, 0, 7);
      ctx.fill();
      ctx.fillRect(lampX - 0.5, 0, 1, 12);
    }
    ctx.fillStyle = '#2c140a';
    ctx.fillRect(0, 138, width, height);
    for (let guest = 0; guest < 6; guest++) {
      const headX = 20 + guest * 42 + hashNoise(guest * 3 + seed) * 16;
      const headY = 104 + hashNoise(guest + seed * 5) * 16;
      ctx.fillStyle = guest % 3 ? '#1c0f0a' : '#2a1620';
      ctx.beginPath();
      ctx.arc(headX, headY, 11, 0, 7);
      ctx.fill();
      ctx.beginPath();
      ctx.roundRect(headX - 19, headY + 11, 38, 80, 12);
      ctx.fill();
    }
    ctx.fillStyle = tintColor;
    ctx.globalAlpha = 0.16;
    ctx.fillRect(0, 0, width, height);
  });

const barFrameDark = [0.02, 0.018, 0.016, 0.1];

dumskayaBars.forEach(([along, yawAngle, barName, neonColor, wallColor, giftKind, greetingLine, secondLine], barIndex) => {
  const isOddBar = barIndex % 2;
  const isNameless = !barName;
  dumskayaScenes.push({
    id: 'dbar' + barIndex,
    title: barIndex ? 'Зазывала на Думской' : 'Заходи, канистра в подарок',
    words: ['думская', 'бар', 'зазывала', 'флаер', 'бары', 'промоутер', 'подарок'],
    ...dumskayaPoint(along, yawAngle == DUMSKAYA_YAW ? 0 : 11.05),
    yaw: yawAngle,
    cameraView: [1, 6.3, -0.5, -1, 3],
    clear: isNameless ? 0 : 2.6,
    see: 170,
    near: 30,
    r: 8,
    size: 9,
    len: 20,
    loop: 1,
    hidden: barIndex ? 1 : 0,
    note: 'Подарок настоящий. Бар тоже. Утро — на усмотрение гостя.',
    build(scene) {
      const barkerX = isNameless ? 0.35 : -0.15;
      if (!isNameless) {
        const neonRgb = linearColor(neonColor).slice(0, 3);
        const neonGlow = [...neonRgb, 0.95];
        const wall = linearColor(wallColor);
        const windowTexture = barWindowTexture(scene, barIndex, neonColor);
        scene.mesh(
          {
            z: -1.42,
          },
          (painter) => {
            painter.box(0, 0, 0, 5.1, 3.62, 0.4, wall);
            painter.box(0, 3.62, 0.04, 5.3, 0.12, 0.52, linearColor('#c9bfa8'));
            painter.box(0, 0, 0.03, 5.2, 0.34, 0.42, linearColor('#2a2724'));
            for (const x of [-2.46, 0.62, 2.46]) {
              painter.box(x, 0.34, 0.22, 0.17, x == 0.62 ? 2.3 : 3.05, 0.07, linearColor('#0f0e0d'));
            }
            painter.box(-0.92, 0.78, 0.2, 2.86, 1.72, 0.03, barFrameDark);
            for (const x of [-2.3, -0.92, 0.46]) {
              painter.box(x, 0.78, 0.235, 0.06, 1.72, 0.05, barFrameDark);
            }
            for (const railY of [0.76, 2.46]) {
              painter.box(-0.92, railY, 0.235, 2.86, 0.07, 0.06, barFrameDark);
            }
            painter.box(1.54, 0, 0.2, 1.24, 2.42, 0.03, [1, 0.62, 0.22, 0.7]);
            for (const x of [0.92, 2.16]) {
              painter.box(x, 0, 0.23, 0.08, 2.44, 0.1, barFrameDark);
            }
            painter.box(1.54, 2.4, 0.23, 1.32, 0.08, 0.1, barFrameDark);
            painter.box(1.54, 0, 0.42, 1.5, 0.12, 0.5, linearColor('#6a645c'));
            for (const x of [-2.36, 2.36]) {
              painter.box(x, 2.72, 0.235, 0.035, 0.74, 0.03, neonGlow);
            }
            for (const railY of [2.7, 3.44]) {
              painter.box(0, railY, 0.235, 4.76, 0.035, 0.03, neonGlow);
            }
          },
        );
        scene.panel(
          {
            x: -0.92,
            y: 0.82,
            z: -1.2,
            glow: 0.8,
          },
          2.7,
          1.62,
          windowTexture,
        );
        addSignPanel(
          scene,
          {
            x: 0,
            y: 2.77,
            z: -1.19,
            glow: 0.95,
          },
          4.5,
          0.64,
          barName,
          {
            background: '#0d0b0c',
            textColor: neonColor,
            pixelsPerMeter: 110,
          },
        );
        scene.mesh(
          {
            x: 0.95,
            z: -1.12,
            a: 62,
          },
          (painter) => {
            painter.box(0.55, 0.12, 0, 1.08, 2.24, 0.06, linearColor('#3c1f12'));
            painter.box(0.55, 1.2, 0, 0.6, 0.72, 0.07, [1, 0.7, 0.3, 0.7]);
            painter.box(1, 1, 0.06, 0.04, 0.22, 0.06, linearColor('#d8b050', 0.1));
          },
        );
        scene.mesh(
          {
            x: 2.78,
            y: 2.2,
            z: -0.62,
          },
          (painter) => {
            painter.box(0, 0.62, -0.2, 0.04, 0.04, 0.9, barFrameDark);
            painter.box(0, -0.05, 0.08, 0.07, 0.62, 0.56, linearColor('#0f0e0d'));
            for (const side of [-1, 1]) {
              painter.box(side * 0.045, 0.06, 0.02, 0.02, 0.34, 0.26, [1, 0.68, 0.12, 0.95]);
              painter.box(side * 0.045, 0.4, 0.02, 0.025, 0.09, 0.3, [1, 1, 0.95, 0.95]);
              painter.box(side * 0.045, 0.28, 0.2, 0.02, 0.035, 0.12, neonGlow);
              painter.box(side * 0.045, 0.1, 0.2, 0.02, 0.035, 0.12, neonGlow);
              painter.box(side * 0.045, 0.1, 0.25, 0.02, 0.21, 0.035, neonGlow);
            }
          },
        );
        if (isOddBar) {
          scene.mesh(
            {
              y: 2.5,
              z: -1.14,
            },
            (painter) => {
              for (let stripe = 0; stripe < 10; stripe++) {
                const stripeX = -2.3 + stripe * 0.31;
                painter.loft(
                  [
                    [
                      [stripeX, 0.17, 0],
                      [stripeX + 0.31, 0.17, 0],
                    ],
                    [
                      [stripeX, -0.06, 0.72],
                      [stripeX + 0.31, -0.06, 0.72],
                    ],
                    [
                      [stripeX, -0.2, 0.73],
                      [stripeX + 0.31, -0.2, 0.73],
                    ],
                  ].map((stripeFace) => [
                    ...stripeFace,
                    ...stripeFace
                      .slice()
                      .reverse()
                      .map((point) => [point[0], point[1] - 0.02, point[2]]),
                  ]),
                  stripe % 2 ? linearColor('#f0ead8') : linearColor(neonColor),
                  1,
                );
              }
            },
          );
        } else {
          scene.mesh(
            {
              z: -1,
            },
            (painter) => {
              for (let bulb = 0; bulb < 15; bulb++) {
                const spread = (bulb / 14) * 2 - 1;
                addSphereShape(
                  painter,
                  spread * 2.3,
                  2.62 - 0.1 * (1 - spread * spread),
                  0.12,
                  0.035,
                  bulb % 3 ? [1, 0.8, 0.4, 0.95] : neonGlow,
                  6,
                );
              }
            },
          );
        }
        scene.solid(0.95, -0.75, 0.35);
      }
      const isWoman = (barIndex + 1) % 2;
      const barker = scene.man({
        ...randomLook(barIndex + 3, isWoman),
        top: neonColor,
        x: barkerX,
        z: 0.35,
        rightHandPose: 1,
        leftHandPose: 0,
        ...(isNameless || isOddBar
          ? {
              hat: 'cap',
              hatc: neonColor,
            }
          : {}),
        vest: 0,
      });
      scene.mesh(
        {
          man: barker,
          hold: 'R',
        },
        (painter) => {
          painter.box(0.02, -0.135, -0.012, 0.004, 0.15, 0.105, linearColor('#fdfcf6'));
          painter.box(0.02, -0.09, -0.012, 0.006, 0.05, 0.09, linearColor(neonColor));
          painter.box(0.02, -0.17, -0.012, 0.006, 0.012, 0.08, linearColor('#33363c'));
        },
      );
      scene.mesh(
        {
          man: barker,
          hold: 'L',
        },
        (painter) => {
          painter.box(-0.045, -0.075, -0.012, 0.03, 0.15, 0.11, linearColor('#fdfcf6'));
          painter.box(-0.062, -0.05, -0.012, 0.004, 0.05, 0.095, linearColor(neonColor));
        },
      );
      scene.mesh(
        {
          x: barkerX - 0.82,
          z: 0.2,
          a: -12,
        },
        barGiftPainters[giftKind as keyof typeof barGiftPainters],
      );
      scene.solid(barkerX - 0.82, 0.2, 0.36);
      const greetingSpeech = createThoughtSign(scene, greetingLine, 2.15);
      const secondSpeech = createThoughtSign(scene, secondLine, 1.95);
      const timeShift = barIndex * 2.9;
      let barkerTime = timeShift * 3;
      let heading = 0;
      return {
        tick(time: number, dt) {
          if (time >= 0 || dt) {
            barkerTime += dt || 0;
          }
          const [playerX, playerZ] = scene.at(scene.player.x, scene.player.y);
          const playerDistance = vectorLength(playerX - barker.x, playerZ - barker.z);
          const isPlayerClose = playerDistance < 9 && playerZ > -0.6;
          const targetHeading = isPlayerClose
            ? clampUnit(headingTo(barker.x, barker.z, playerX, playerZ), -75, 75)
            : 48 * Math.sin(barkerTime * 0.55);
          heading += (targetHeading - heading) * Math.min(1, (dt || 0) * 4);
          const cycleTime = barkerTime % 9;
          const offering = rampUpDown(cycleTime, 0.3, 0.8, 2.3, 2.8) + rampUpDown(cycleTime, 3.4, 3.9, 5.2, 5.7);
          const beckoning = rampUpDown(cycleTime, 6.2, 6.7, 8.2, 8.7);
          barker.at(barkerX, 0.35, heading);
          const barkerPose = {
            torso: [3 + 7 * offering, -10 * beckoning, 0],
            head: [2, isPlayerClose ? 0 : 10 * Math.sin(barkerTime * 0.9), 4 * Math.sin(barkerTime * 1.3)],
            leftLeg: [5, 5],
            rightLeg: [-4, 5],
            leftKnee: 4,
            rightKnee: 6,
            leftGrip: flyerStackGrip,
            rightGrip:
              beckoning > 0.02
                ? {
                    ...flyerOfferGrip(),
                    handPoint: [0, 1, 2].map((axis) =>
                      lerp(
                        flyerOfferGrip().handPoint[axis] - (axis == 2 ? 0.14 : 0),
                        beckonGrip.g[axis] + (axis == 1 ? 0.05 * Math.sin(barkerTime * 9) : 0),
                        beckoning,
                      ),
                    ),
                    fingerDirection: [0, 1, 2].map((axis) =>
                      lerp(flyerOfferGrip().fingerDirection[axis], beckonGrip.fingerDirection[axis], beckoning),
                    ),
                    palmNormal: [0, 1, 2].map((axis) => lerp(flyerOfferGrip().palmNormal[axis], beckonGrip.palmNormal[axis], beckoning)),
                    elbowDirection: beckonGrip.elbowDirection,
                  }
                : {
                    ...flyerOfferGrip(Math.sin(barkerTime * 5)),
                    handPoint: [
                      flyerOfferGrip().handPoint[0],
                      flyerOfferGrip().handPoint[1] - 0.06 * (1 - offering) + 0.012 * Math.sin(barkerTime * 6) * offering,
                      flyerOfferGrip().handPoint[2] - 0.14 * (1 - offering),
                    ],
                  },
          };
          barker.pose(barkerPose);
          const headPos = barker.head();
          const isAudible = playerDistance < 13 ? 1 : 0;
          const speechTime = (barkerTime + timeShift) % 11;
          greetingSpeech.show(headPos.x - 1.35, headPos.y - 0.28, headPos.z + 0.5, isAudible * rampUpDown(speechTime, 0.4, 0.7, 4.8, 5.1));
          secondSpeech.show(headPos.x - 1.25, headPos.y - 0.2, headPos.z + 0.5, isAudible * rampUpDown(speechTime, 5.8, 6.1, 9.4, 9.7));
        },
      };
    },
  });
});

export const pingPong = (travel: number, from: number, to: number) => {
  const span = to - from;
  const wrapped = ((travel % (2 * span)) + 2 * span) % (2 * span);
  return wrapped < span ? [from + wrapped, 1] : [to - (wrapped - span), -1];
};

dumskayaScenes.push({
  id: 'dumskaya',
  title: 'Думская не ложится',
  words: ['думская', 'бары', 'ночная жизнь', 'пьяные', 'вечеринка', 'пятница'],
  ...dumskayaPoint(0, 0),
  yaw: DUMSKAYA_YAW,
  cameraView: [-26, 3.4, -14, 1.6, 2],
  see: 190,
  near: 60,
  r: 34,
  size: 85,
  len: 40,
  loop: 1,
  note: 'Здесь всегда вечер пятницы. Даже в среду в десять утра.',
  build(scene) {
    const revellers = [
      [-60, -14, 1.7, 0.75, 0.5, 1],
      [14, 64, 1.5, 0.62, 0.55, 1.25],
      [-62, -22, 2.5, 0.9, 0.35, 0.7],
      [24, 70, 2.4, 0.8, 0.45, 0.9],
      [-46, -12, 1.9, 0.5, 0.5, 1.35],
      [12, 50, 2.1, 0.95, 0.4, 0.8],
      [30, 72, 1.3, 0.55, 0.35, 1.1],
    ].map(([fromX, toX, laneZ, speed, weaveWidth, drunkenness], index): Reveller => ({
      a: fromX,
      b: toX,
      z: laneZ,
      speed,
      weaveWidth,
      drunkenness,
      index,
      gaitPhase: 0,
      man: scene.man({
        ...randomLook(index, index % 3 == 1),
        x: fromX,
        z: laneZ,
        solid: false,
      }),
      x: null,
      heading: 90,
      laneShift: 0,
    }));
    for (const reveller of revellers) {
      scene.solid(() => [reveller.man.x, reveller.man.z, 0.3]);
    }
    const couple: Couple = [0, 1].map((index) =>
      scene.man({
        ...randomLook(index + 5, index),
        x: 0,
        z: 2.2,
        solid: false,
      }),
    );
    const rushers = [
      [-64, 68, 4.3, 3, 0],
      [-58, 72, 3.7, 2.8, 40],
      [-66, 60, 4.6, 3.2, 85],
      [-66, 60, 4.6, 3.2, 81.2],
    ].map(([fromX, toX, speed, laneZ, startOffset], index): Rusher => ({
      a: fromX,
      b: toX,
      speed,
      z: laneZ,
      startOffset,
      gaitPhase: 0,
      heading: 90,
      laneShift: 0,
      man: scene.man(
        index == 3
          ? {
              top: '#f4f2ea',
              pants: '#17181c',
              vest: '#17181c',
              hair: '#2a1a12',
              solid: false,
            }
          : {
              ...randomLook(index + 1, index == 1),
              solid: false,
            },
      ),
    }));
    scene.mesh(
      {
        man: rushers[0].man,
        hold: 'head',
      },
      (painter) => {
        painter.box(0, 0.1, 0, 0.34, 0.02, 0.34, linearColor('#ff6a1a'));
        painter.cylinder(
          0,
          0.12,
          0,
          [
            [0.13, 0],
            [0.03, 0.46],
            [0, 0.46],
          ],
          linearColor('#ff6a1a'),
          14,
        );
        painter.cylinder(
          0,
          0.24,
          0,
          [
            [0.105, 0],
            [0.078, 0.1],
          ],
          linearColor('#ffffff'),
          14,
        );
      },
    );
    scene.mesh(
      {
        man: rushers[1].man,
        hold: 'R',
      },
      (painter) => {
        for (const shoeZ of [-0.03, 0.04]) {
          painter.box(0, -0.09, shoeZ, 0.05, 0.03, 0.05, linearColor('#d8202c', 0.1));
          painter.box(-0.06, -0.12, shoeZ, 0.14, 0.025, 0.05, linearColor('#d8202c', 0.1));
          painter.cylinder(
            0.02,
            -0.2,
            shoeZ,
            [
              [0.006, 0],
              [0.012, 0.1],
            ],
            linearColor('#d8202c', 0.1),
            5,
          );
        }
      },
    );
    scene.mesh(
      {
        man: rushers[3].man,
        hold: 'R',
      },
      (painter) => {
        painter.box(0.02, -0.3, 0, 0.004, 0.36, 0.09, linearColor('#fdfcf6'));
        for (let textLine = 0; textLine < 8; textLine++) {
          painter.box(0.02, -0.16 - textLine * 0.04, 0, 0.006, 0.01, 0.07, linearColor('#33363c'));
        }
      },
    );
    const leaningMan = scene.man({
      ...randomLook(4, 0),
      x: -21.6,
      z: -1.02,
      a: 0,
    });
    const phoneWoman = scene.man({
      ...randomLook(5, 1),
      x: 30.2,
      z: -0.95,
      a: 8,
      phone: 1,
    });
    const swayingPair = [0, 1].map((index) =>
      scene.man({
        ...randomLook(index * 2 + 2, index),
        x: -39.4 + index * 1.3,
        z: 1,
      }),
    );
    const phraseSpeeches = [
      ['Я в порядке', 'где порядок?'],
      [
        `\u041C\u044B \u0441 \u044D\u0442\u043E\u0439 \u0443\u043B\u0438\u0446\u0435\u0439
\u043D\u0430 \xAB\u0442\u044B\xBB`,
      ],
      [
        `\u041C\u043E\u0441\u0442\u044B! \u041C\u043E\u0441\u0442\u044B
\u0440\u0430\u0437\u0432\u043E\u0434\u044F\u0442!`,
      ],
      ['А счёт?!'],
      [
        `\u0422\u0430\u043A\u0441\u0438 \u0434\u043E \u0434\u043E\u043C\u0430 \u2014
9 900. \u041F\u0435\u0448\u043A\u043E\u043C \u2014
\u0432\u043E\u0441\u0435\u043C\u044C \u043B\u0435\u0442`,
      ],
      [
        `\u0414\u043E\u043C\u043E\u0439 \u2014 \u044D\u0442\u043E
\u043A\u0443\u0434\u0430?`,
      ],
      [
        `\u042F \u044D\u0442\u0443 \u043F\u0435\u0441\u043D\u044E
\u043F\u0438\u0441\u0430\u043B!`,
      ],
    ].map((lines) =>
      createThoughtSign(
        scene,
        lines.join(`
`),
        2.2,
      ),
    );
    let crowdTime = 0;
    const walkers: StreetWalker[] = [...revellers, ...rushers];
    const moveWalker = (walker: StreetWalker, x: number, z: number, targetHeading: number, dt: number, turnRate: number) => {
      const previousX = walker.x ?? x;
      const previousZ = walker.previousZ ?? z;
      const movedX = x - previousX;
      walker.x = x;
      walker.previousZ = z;
      walker.heading += wrapDegrees(targetHeading - walker.heading) * Math.min(1, dt * turnRate);
      return movedX;
    };
    return {
      tick(time: number, dt: number) {
        dt = dt || 0;
        if (time < 0 && !isPlayerWithin(scene, 150) && crowdTime > 0) {
          return;
        }
        crowdTime += dt;
        const [playerX, playerZ] = scene.at(scene.player.x, scene.player.y);
        for (const walker of walkers) {
          let push = 0;
          for (const other of walkers) {
            if (other != walker) {
              const dx = walker.man.x - other.man.x;
              const dz = walker.man.z - other.man.z;
              if (Math.abs(dx) < 2.2 && Math.abs(dz) < 0.75 && !(rushers.indexOf(walker as Rusher) > 1 && rushers.indexOf(other as Rusher) > 1)) {
                push += (dz || (walker.speed > other.speed ? 0.1 : -0.1)) > 0 ? 0.8 : -0.8;
              }
            }
          }
          const isRusher = walker.speed > 3;
          walker.laneShift += ((isRusher || push ? push : 0) - walker.laneShift) * Math.min(1, dt * (isRusher ? 5 : 2));
          walker.laneShift = clampUnit(walker.laneShift, -0.8, 0.8);
        }
        for (const reveller of revellers) {
          const phase = reveller.index * 1.9;
          const travel =
            reveller.speed * (crowdTime - (1.35 / 0.8) * Math.cos(0.8 * crowdTime + phase) * reveller.drunkenness) + reveller.index * 17;
          const [x, direction] = pingPong(travel, reveller.a, reveller.b);
          const paceFactor = 1 + 1.35 * reveller.drunkenness * Math.sin(0.8 * crowdTime + phase);
          const z = clampUnit(
            reveller.z +
              reveller.weaveWidth * Math.sin(0.55 * crowdTime + phase) +
              0.32 * Math.sin(1.7 * crowdTime + phase) +
              reveller.laneShift,
            0.95,
            3.3,
          );
          const heading = direction * 90 + direction * -34 * Math.cos(0.55 * crowdTime + phase) * reveller.weaveWidth;
          const movedX = moveWalker(reveller, x, z, heading, dt, 2.4);
          reveller.gaitPhase += (movedX * direction) / walkCycleLength / (reveller.man.heightScale || 1);
          const wobble = reveller.drunkenness;
          const walkPose = makeWalkPose(reveller.gaitPhase, 0.75 + 0.12 * wobble);
          const stumble = Math.max(0, Math.sin(crowdTime * 0.43 + phase) - 0.86) * 7;
          reveller.man.at(x, dodgePlayerZ(reveller, x, z, playerX, playerZ, dt), reveller.heading).pose({
            ...walkPose,
            roll: 12 * wobble * Math.sin(crowdTime * 1.9 + phase),
            tilt: 9 * wobble * Math.sin(crowdTime * 1.3 + phase * 2) - 4 * stumble,
            torso: [
              walkPose.torso[0] + 12 * wobble + 12 * wobble * Math.sin(crowdTime * 0.83 + phase) + 16 * stumble,
              walkPose.torso[1] + 14 * wobble * Math.sin(crowdTime * 1.1 + phase),
              14 * wobble * Math.sin(crowdTime * 1.5 + phase + 1),
            ],
            head: [
              10 + 16 * Math.sin(crowdTime * 0.7 + phase),
              24 * Math.sin(crowdTime * 0.9 + phase),
              18 * wobble * Math.sin(crowdTime * 1.3 + phase),
            ],
            leftArm: [walkPose.leftArm[0] * 0.5 - 8 * wobble, 20 + 34 * wobble * (0.5 + 0.5 * Math.sin(crowdTime * 1.9 + phase)), 0],
            rightArm: [walkPose.rightArm[0] * 0.5 - 8 * wobble, 20 + 34 * wobble * (0.5 - 0.5 * Math.sin(crowdTime * 1.9 + phase)), 0],
            leftElbow: 18,
            rightElbow: 22,
            leftKnee: walkPose.leftKnee + 12 * wobble,
            rightKnee: walkPose.rightKnee + 12 * wobble,
          });
        }
        {
          const travel = 0.7 * (crowdTime - 1.2 * Math.cos(0.7 * crowdTime));
          const [coupleX, direction] = pingPong(travel, -4, 26);
          const coupleZ = dodgePlayerZ(couple, coupleX, 2.35 + 0.35 * Math.sin(0.5 * crowdTime), playerX, playerZ, dt);
          const targetHeading = direction * 90 - direction * 16 * Math.cos(0.5 * crowdTime);
          const coupleState = couple;
          coupleState.heading =
            (coupleState.heading ?? targetHeading) +
            wrapDegrees(targetHeading - (coupleState.heading ?? targetHeading)) * Math.min(1, dt * 2.2);
          coupleState.gaitPhase = (coupleState.gaitPhase || 0) + ((coupleX - (coupleState.x ?? coupleX)) * direction) / walkCycleLength;
          coupleState.x = coupleX;
          const headingCos = Math.cos(coupleState.heading * DEGREE);
          const headingSin = Math.sin(coupleState.heading * DEGREE);
          const sway = 7 * Math.sin(crowdTime * 1.6);
          couple.forEach((partner, partnerIndex) => {
            const side = partnerIndex ? -0.27 : 0.27;
            const walkPose = makeWalkPose(coupleState.gaitPhase!, 0.75);
            partner.at(coupleX + headingCos * side, coupleZ - headingSin * side, coupleState.heading).pose({
              ...walkPose,
              roll: sway,
              torso: [6, 0, 5 * Math.sin(crowdTime * 1.6) + (partnerIndex ? -5 : 5)],
              head: [-6, partnerIndex ? -18 : 18, 8 * Math.sin(crowdTime * 1.6)],
              ...(partnerIndex
                ? {
                    leftArm: [16, 74, 0],
                    leftElbow: 52,
                    rightArm: [walkPose.rightArm[0] * 0.5, 24, 0],
                  }
                : {
                    rightArm: [16, 74, 0],
                    rightElbow: 52,
                    leftArm: [walkPose.leftArm[0] * 0.5, 24, 0],
                  }),
            });
          });
        }
        rushers.forEach((rusher, rusherIndex) => {
          const [x, direction] = pingPong(rusher.speed * crowdTime + rusher.startOffset, rusher.a, rusher.b);
          const z = clampUnit(rusher.z + 0.25 * Math.sin(crowdTime * 0.8 + rusherIndex * 2) + rusher.laneShift * 0.9, 1.5, 3.75);
          const movedX = moveWalker(rusher, x, z, direction * 90, dt, 7);
          rusher.gaitPhase += Math.abs(movedX) / 2.1;
          const runPose2 = {
            ...runPose(rusher.gaitPhase),
          };
          runPose2.leftLeg = [runPose2.leftLeg[0] * 0.78, runPose2.leftLeg[1]];
          runPose2.rightLeg = [runPose2.rightLeg[0] * 0.78, runPose2.rightLeg[1]];
          rusher.man.at(x, dodgePlayerZ(rusher, x, z, playerX, playerZ, dt), rusher.heading).pose(
            rusherIndex == 0
              ? {
                  ...runPose2,
                  leftArm: [-30 * Math.sin(rusher.gaitPhase * 2 * Math.PI), 70, 0],
                  rightArm: [30 * Math.sin(rusher.gaitPhase * 2 * Math.PI), 70, 0],
                  leftElbow: 20,
                  rightElbow: 20,
                  head: [-6, 0, 0],
                }
              : rusherIndex == 3
                ? {
                    ...runPose2,
                    rightArm: [128 + 10 * Math.sin(crowdTime * 8), 14, 0],
                    rightElbow: 24,
                  }
                : runPose2,
          );
        });
        leaningMan.pose({
          ...namedPoses.relax,
          tilt: -7,
          torso: [4, 0, 3 * Math.sin(crowdTime * 0.4)],
          head: [34 + 4 * Math.sin(crowdTime * 1.1), 14, 12],
          leftLeg: [13, 5],
          rightLeg: [9, 5],
          rightGrip: gripLibrary.crossedArmRight,
          leftGrip: gripLibrary.crossedArmLeft,
        });
        phoneWoman.pose({
          ...namedPoses.phone,
          head: [
            24 + 6 * rampUpDown(crowdTime % 8, 3, 3.4, 5, 5.4),
            0,
            8 * Math.sin(crowdTime * 2) * rampUpDown(crowdTime % 8, 3, 3.4, 5, 5.4),
          ],
        });
        swayingPair.forEach((pairMember, index) => {
          const swayPhase = crowdTime * 7.4 + index * Math.PI;
          const sway = Math.sin(swayPhase / 2);
          pairMember.at(-39.4 + index * 1.3, 1 + 0.1 * sway, (index ? -70 : 70) + 22 * Math.sin(crowdTime * 0.9 + index)).pose({
            torso: [5 + 4 * Math.sin(swayPhase), 12 * sway, 7 * sway],
            head: [7 * Math.sin(swayPhase), 0, -6 * sway],
            leftLeg: [13 + 6 * sway, 6],
            rightLeg: [13 - 6 * sway, 6],
            leftKnee: 20 + 12 * Math.max(0, sway),
            rightKnee: 20 + 12 * Math.max(0, -sway),
            leftArm: [30 + 16 * sway, 26, 0],
            rightArm: [30 - 16 * sway, 26, 0],
            leftElbow: 92,
            rightElbow: 92,
            roll: 2 * sway,
          });
        });
        const sayPhrase = (speech: SpeechSign, speaker: PosedPerson, from: number, to: number, period: number, shift = 0) => {
          const headPos = speaker.head();
          const distance = vectorLength(headPos.x - playerX, headPos.z - playerZ);
          speech.show(
            headPos.x,
            headPos.y + 0.3,
            headPos.z + 0.1,
            distance < 17 && distance > 3.4 ? rampUpDown((crowdTime + shift) % period, from, from + 0.25, to - 0.25, to) : 0,
          );
        };
        sayPhrase(phraseSpeeches[0], revellers[0].man, 1, 4.2, 9);
        sayPhrase(phraseSpeeches[1], couple[0], 5, 8.4, 11);
        sayPhrase(phraseSpeeches[2], rushers[1].man, 0, 5, 6);
        sayPhrase(phraseSpeeches[3], rushers[3].man, 0, 4, 5);
        sayPhrase(phraseSpeeches[4], phoneWoman, 1, 5.6, 9);
        sayPhrase(phraseSpeeches[5], revellers[1].man, 2, 5.4, 10);
        sayPhrase(phraseSpeeches[6], swayingPair[0], 3, 6, 11);
      },
    };
  },
});

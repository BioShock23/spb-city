import {
  LEAF_LIGHT,
  VAN_BODY_COLOR,
  VAN_GLASS_COLOR,
  VAN_STRIPE_COLOR,
  addPoliceCar,
  addVanWheels,
  buildOfficer,
  phoneScrollPose,
  poseFacingPlayer,
  posedWith,
  sipCoffeePose,
  yawnStretchPose,
} from './kit.ts';
import { attachMeshToHand, createThoughtSign } from '../scene-kit.ts';
import { namedPoses } from '../../people/pose-library.ts';
import { smoothStepPose } from '../../people/pose-math.ts';
import type { Scene } from '../scene-engine.ts';
import type { Pose } from '../../people/pose-library.ts';
import type { PosedPerson } from '../../people/figure.ts';

/** поза на месте или поза от времени */
type Posture = Pose | ((time: number) => Pose);

const relaxedSitPose = posedWith('sit', {
  leftLeg: [80, 9],
  rightLeg: [80, 9],
  torso: [-10, 0, 0],
});

/** сценка: полиция обжилась в автобусе у Гостиного двора */
export const gostinkaPoliceScene: Scene = {
  id: 'gostinka',
  title: 'Прописались у Гостиного двора',
  words: 'полиция менты бобик гостиный двор невский садовая',
  x: 1041,
  y: -553,
  yaw: 45,
  see: 240,
  near: 60,
  r: 30,
  size: 24,
  dist: 9.5,
  clear: 12,
  note: 'Гостиный двор. Кажется, они тут прописаны: бельё сохнет, фикус полит, чайник на подходе.',
  build(stage) {
    const wipeFeetBubble = createThoughtSign(
      stage,
      `\u041D\u043E\u0433\u0438
\u0432\u044B\u0442\u0438\u0440\u0430\u0439\u0442\u0435!`,
      2.1,
    );
    const teaBubble = createThoughtSign(stage, 'Чай будете?', 2.1);
    const passBubble = createThoughtSign(
      stage,
      `\u041D\u0435\u0442? \u0422\u043E\u0433\u0434\u0430
\u043F\u0440\u043E\u0445\u043E\u0434\u0438\u0442\u0435`,
      2.1,
    );
    const flashCar = addPoliceCar(stage, 'bobik', {
      x: -5.2,
      z: -0.6,
      a: -72,
    });
    stage.mesh(
      {
        x: 4.4,
        z: -2.6,
        a: -90,
      },
      (busMesh) => {
        const section = (z: number, halfWidth: number, bottomY: number, topY: number) => [
          [halfWidth, bottomY, z],
          [halfWidth, topY - 0.5, z],
          [halfWidth - 0.1, topY - 0.1, z],
          [halfWidth * 0.6, topY, z],
          [-halfWidth * 0.6, topY, z],
          [-halfWidth + 0.1, topY - 0.1, z],
          [-halfWidth, topY - 0.5, z],
          [-halfWidth, bottomY, z],
        ];
        busMesh.loft(
          [
            section(-4.2, 1.16, 0.45, 2.86),
            section(-4.1, 1.2, 0.4, 2.92),
            section(3.7, 1.2, 0.4, 2.92),
            section(4, 1.16, 0.42, 2.8),
            section(4.15, 1.1, 0.5, 1.7),
          ],
          VAN_BODY_COLOR,
          1,
        );
        for (const side of [1, -1]) {
          busMesh.box(side * 1.203, 0.98, -0.1, 0.012, 0.24, 7.9, VAN_STRIPE_COLOR);
          for (let i = 0; i < 6; i++) {
            const z = -3.35 + i * 1.2;
            busMesh.box(side * 1.2, 1.42, z, 0.02, 0.86, 1.02, VAN_GLASS_COLOR);
            for (let i = 0; i < 4; i++) {
              busMesh.box(side * 1.23, 1.42, z - 0.38 + i * 0.25, 0.018, 0.86, 0.018, [0.3, 0.31, 0.33, 0.1]);
            }
          }
          busMesh.box(side * 0.75, 0.72, 4.12, 0.26, 0.16, 0.06, [1, 0.95, 0.8, 0.9]);
        }
        busMesh.loft(
          [
            [
              [-1, 1.5, 4.17],
              [1, 1.5, 4.17],
              [1, 1.5, 4.1],
              [-1, 1.5, 4.1],
            ],
            [
              [-0.98, 2.5, 4.07],
              [0.98, 2.5, 4.07],
              [0.98, 2.5, 4],
              [-0.98, 2.5, 4],
            ],
          ],
          VAN_GLASS_COLOR,
          1,
        );
        addVanWheels(busMesh, 1.16, [-2.5, 2.4], 0.46);
        busMesh.box(0, 0.42, 4.15, 2.1, 0.2, 0.1, [0.1, 0.1, 0.11, 0]);
      },
    );
    const signTexture = stage.paintTexture(512, 96, (painter, width: number, height) => {
      painter.fillStyle = '#1b3f94';
      painter.font = '800 84px Arial';
      painter.textAlign = 'center';
      painter.fillText('ПОЛИЦИЯ', width / 2, 76, width - 10);
    });
    stage.panel(
      {
        x: 6.55,
        y: 0.52,
        z: -1.385,
      },
      2.2,
      0.42,
      signTexture,
    );
    stage.mesh({}, (campMesh) => {
      campMesh.box(-1.5, 2.35, -1.3, 3.5, 0.025, 0.025, [0.75, 0.75, 0.72, 0]);
      for (const [x, color, clothWidth, clothHeight] of [
        [-2.75, [0.42, 0.55, 0.75, 0], 0.52, 0.72],
        [-1.75, [0.42, 0.55, 0.75, 0], 0.52, 0.72],
        [-1.12, [0.7, 0.7, 0.68, 0], 0.14, 0.4],
        [-0.88, [0.7, 0.7, 0.68, 0], 0.14, 0.4],
        [-0.35, [0.6, 0.04, 0.05, 0], 0.44, 0.4],
      ] as [number, number[], number, number][]) {
        campMesh.box(x, 2.35 - clothHeight, -1.3, clothWidth, clothHeight, 0.03, color);
        if (clothWidth > 0.5) {
          for (const side of [1, -1]) {
            campMesh.box(x + side * 0.35, 2.35 - 0.34, -1.3, 0.24, 0.24, 0.03, color);
          }
        }
      }
      campMesh.box(1.1, 0, 1.1, 1.1, 0.025, 0.65, [0.12, 0.05, 0.035, 0]);
      campMesh.cylinder(
        -3.1,
        0,
        0.9,
        [
          [0.17, 0],
          [0.24, 0.4],
          [0.25, 0.42],
        ],
        [0.32, 0.11, 0.05, 0],
        10,
      );
      campMesh.cylinder(
        -3.1,
        0.4,
        0.9,
        [
          [0.03, 0],
          [0.02, 0.9],
        ],
        [0.1, 0.07, 0.04, 0],
        5,
      );
      for (let i = 0; i < 13; i++) {
        const angle = i * 2.4;
        const y = 0.75 + i * 0.075;
        const radius = 0.14 + 0.16 * Math.sin((i / 12) * 3.14);
        campMesh.cylinder(
          -3.1 + Math.cos(angle) * radius,
          y,
          0.9 + Math.sin(angle) * radius,
          [
            [0, 0],
            [0.13, 0.05],
            [0, 0.13],
          ],
          i % 2 ? LEAF_LIGHT : [0.04, 0.13, 0.04, 0],
          5,
          1,
          0.5,
        );
      }
      for (const side of [1, -1]) {
        for (const z of [0.2, -0.2]) {
          campMesh.box(2.7 + side * 0.22, 0, 0.75 + z, 0.025, 0.44, 0.025, [0.4, 0.4, 0.42, 0.1]);
        }
      }
      campMesh.box(2.7, 0.43, 0.75, 0.5, 0.035, 0.46, [0.05, 0.1, 0.25, 0]);
      campMesh.box(2.7, 0.47, 0.52, 0.5, 0.5, 0.03, [0.05, 0.1, 0.25, 0]);
      campMesh.box(3.6, 0, 1, 0.42, 0.4, 0.42, [0.25, 0.16, 0.08, 0]);
      campMesh.cylinder(
        1.95,
        0,
        -0.5,
        [
          [0.17, 0],
          [0.17, 0.03],
          [0.018, 0.05],
          [0.018, 1.5],
        ],
        [0.12, 0.1, 0.08, 0.1],
        8,
      );
      campMesh.cylinder(
        1.95,
        1.45,
        -0.5,
        [
          [0.27, 0],
          [0.15, 0.34],
        ],
        [0.95, 0.5, 0.16, 0.7],
        12,
      );
      campMesh.cylinder(
        3.6,
        0.4,
        1,
        [
          [0.1, 0],
          [0.11, 0.05],
          [0.08, 0.17],
          [0.02, 0.2],
        ],
        [0.6, 0.62, 0.65, 0.1],
        9,
      );
      campMesh.cylinder(
        3.74,
        0.47,
        1,
        [
          [0.02, 0],
          [0.015, 0.09],
        ],
        [0.6, 0.62, 0.65, 0.1],
        5,
      );
    });
    const matTexture = stage.paintTexture(256, 140, (painter, width: number, height: number) => {
      painter.fillStyle = '#6b2f22';
      painter.fillRect(0, 0, width, height);
      painter.strokeStyle = '#d8b27a';
      painter.lineWidth = 8;
      painter.strokeRect(10, 10, width - 20, height - 20);
      painter.fillStyle = '#f0d8a8';
      painter.textAlign = 'center';
      painter.font = '800 44px Arial';
      painter.fillText('ДОБРО', width / 2, 64);
      painter.fillText('ПОЖАЛОВАТЬ', width / 2, 110, 210);
    });
    stage.panel(
      {
        x: 1.1,
        y: 0.035,
        z: 1.42,
        pitch: -90,
      },
      1.1,
      0.65,
      matTexture,
    );
    const officers = ([
      [-2.1, 1.5, -50, sipCoffeePose],
      [-0.9, 1.75, 48, namedPoses.crossed],
      [1.1, 0.35, -6, yawnStretchPose],
      [2.7, 0.8, -6, () => relaxedSitPose],
      [-5.3, 2, 8, () => phoneScrollPose],
    ] as [number, number, number, Posture][]).map(([x, z, yaw, posture], i): [PosedPerson, number, number, number, Posture] => [
      buildOfficer(
        stage,
        {
          x,
          z,
          phone: i == 4,
          rightHandPose: i ? undefined : 1,
        },
        i,
      ),
      x,
      z,
      yaw,
      posture,
    ]);
    attachMeshToHand(stage, officers[0][0], 'R', (mugMesh) =>
      mugMesh.cylinder(
        0,
        -0.05,
        0,
        [
          [0.03, 0],
          [0.04, 0.1],
          [0.04, 0.105],
        ],
        [0.5, 0.05, 0.04, 0.1],
        8,
      ),
    );
    return {
      tick(time: number) {
        flashCar(false);
        const elapsed = Math.max(0, time);
        officers.forEach(([officer, x, z, yaw, posture], i) => {
          officer.at(x, z, yaw);
          const attention = i == 4 ? smoothStepPose(Math.sin(elapsed * 0.4), 0.3, 0.6) : i == 0 ? 0.4 : 1;
          poseFacingPlayer(stage, officer, typeof posture == 'function' ? posture(elapsed + i * 2.3) : posture, time < 0 ? 0 : attention);
        });
        const cycle = time < 4 ? -1 : (time - 4) % 19;
        const windowAmount = (from: number, to: number) => smoothStepPose(cycle, from, from + 0.25) * (1 - smoothStepPose(cycle, to - 0.25, to));
        wipeFeetBubble.show(1.1, 2, 0.5, windowAmount(1.5, 5.5));
        teaBubble.show(-2.1, 2.05, 1.6, windowAmount(7, 10));
        passBubble.show(-2.1, 2.05, 1.6, windowAmount(11.5, 15));
      },
    };
  },
};

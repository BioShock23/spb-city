import {
  HIDDEN_PLACE,
  addSphereShape,
  addTubePath,
  createThoughtSign,
  ellipseRing,
  linearColor,
  loopTime,
  poseWithHands,
  rampUpDown,
  setBoneOnActor,
  walkAlongPath,
} from '../scene-kit.ts';
import { blendPoses, makeWalkPose, namedPoses } from '../../people/pose-library.ts';
import { smoothStepPose } from '../../people/pose-math.ts';
import { clampUnit, lerp } from '../../../shared/math/scalar.ts';
import type { Scene } from '../scene-engine.ts';
import type { Bone, Stage } from '../scene-engine/stage.ts';
import type { PropShape } from '../../../shared/geometry/prop-shape.ts';
import type { PosedPerson } from '../../people/figure.ts';
import type { Pose } from '../../people/pose-library.ts';
import type { PersonPlace } from '../../people/figure.ts';

/** ряженый в костюме голубя */
const buildPigeonMan = (stage: Stage, placement: PersonPlace) => {
  const grey = linearColor('#8f97a3');
  const neckGreen = linearColor('#2f6b5c', 0.1);
  const neckPurple = linearColor('#6a4a78', 0.1);
  const orange = linearColor('#e07b1e');
  const pigeonMan = stage.man({
    ...placement,
    top: '#8f97a3',
    pants: '#7d8590',
    shoes: '#d8707a',
    hat: 'none',
    hair: '#8f97a3',
    glove: '#8f97a3',
    height: 1.72,
  });
  stage.mesh(
    {
      man: pigeonMan,
      hold: 'head',
    },
    (headMesh: PropShape) => {
      addSphereShape(headMesh, 0, 0.06, -0.01, 0.29, grey, 14, 1.02);
      addSphereShape(headMesh, 0, -0.2, 0, 0.25, neckGreen, 12, 0.5);
      addSphereShape(headMesh, 0, -0.3, 0, 0.29, neckPurple, 12, 0.35);
      headMesh.cylinder(
        0,
        0.02,
        0.26,
        [
          [0.075, 0],
          [0.07, 0.05],
          [0, 0.06],
        ],
        [0.85, 0.83, 0.8, 0],
        8,
      );
      for (const side of [-1, 1]) {
        addSphereShape(headMesh, side * 0.2, 0.13, 0.18, 0.085, linearColor('#ff8a1f'), 10);
        addSphereShape(headMesh, side * 0.225, 0.135, 0.215, 0.045, [0.01, 0.01, 0.01, 0.1], 8);
      }
    },
  );
  stage.mesh(
    {
      man: pigeonMan,
      hold: 'head',
      y: -0.02,
      z: 0.25,
      pitch: 90,
    },
    (beakMesh) =>
      beakMesh.loft(
        [ellipseRing(0, 0, 0, 0.075, 0.06, 8), ellipseRing(0.12, 0, 0.005, 0.06, 0.045, 8), ellipseRing(0.27, 0, 0.05, 0.012, 0.012, 8)],
        orange,
        1,
      ),
  );
  stage.mesh(
    {
      man: pigeonMan,
      hold: 'back',
    },
    (bodyMesh) => {
      bodyMesh.loft(
        [
          ellipseRing(-0.52, 0, 0.13, 0.14, 0.12, 12),
          ellipseRing(-0.4, 0, 0.14, 0.32, 0.3, 12),
          ellipseRing(-0.12, 0, 0.17, 0.41, 0.37, 12),
          ellipseRing(0.1, 0, 0.14, 0.33, 0.3, 12),
          ellipseRing(0.24, 0, 0.12, 0.2, 0.18, 12),
        ],
        grey,
        1,
      );
      for (let i = -1; i < 2; i++) {
        bodyMesh.box(i * 0.13, -0.62, -0.32, 0.15, 0.3, 0.05, linearColor(i ? '#4b5260' : '#59616f'), 1, 1);
      }
    },
  );
  for (const side of ['L', 'R'] as const) {
    const sideSign = side == 'L' ? 1 : -1;
    stage.mesh(
      {
        man: pigeonMan,
        hold: side,
      },
      (wingMesh) => {
        wingMesh.box(sideSign * 0.03, -0.12, -0.1, 0.045, 0.62, 0.42, linearColor('#a4acb7'));
        wingMesh.box(sideSign * 0.035, -0.2, -0.14, 0.05, 0.16, 0.5, linearColor('#3f4654'));
        wingMesh.box(sideSign * 0.035, 0.1, -0.12, 0.05, 0.07, 0.46, linearColor('#3f4654'));
      },
    );
  }
  return pigeonMan;
};

const waddlePose = (phase: number, arms?: Pose) => ({
  ...makeWalkPose(phase, 0.8, arms),
  roll: Math.sin(phase * 6.283) * 9,
});

export const pigeonsScene: Scene = {
  id: 'pigeons',
  title: 'Люди-голуби у арки Главного штаба',
  words: ['голуби', 'ряженые', 'пётр и екатерина', 'фото с голубем'],
  x: 62,
  y: -78,
  yaw: 330,
  dist: 10,
  clear: 9,
  note: 'Обнимут бесплатно, отпустят за пятьсот. Настоящие голуби рядом берут булкой.',
  build(stage) {
    const passerby = stage.man({
      x: 0,
      z: 0,
      top: '#d8322a',
      pants: '#c8b48a',
      shoes: '#f0f0f0',
      hat: 'cap',
      hatc: '#f2c21a',
      height: 1.7,
    });
    stage.mesh(
      {
        man: passerby,
        hold: 'back',
      },
      (backpackMesh) => backpackMesh.box(0, -0.25, -0.1, 0.34, 0.5, 0.2, linearColor('#1f6fb5')),
    );
    const leftPigeonMan = buildPigeonMan(stage, {
      x: -2.6,
      z: -0.3,
    });
    const rightPigeonMan = buildPigeonMan(stage, {
      x: 2.6,
      z: -0.3,
    });
    const peter = stage.man({
      x: 3.9,
      z: -1.6,
      a: -20,
      height: 2.08,
      top: '#1f5a38',
      coat: 1,
      pants: '#e8e2d2',
      shoes: '#111111',
      hair: '#1b130e',
      belt: '#d9b13b',
    });
    const gold = linearColor('#d9b13b', 0.1);
    stage.mesh(
      {
        man: peter,
        hold: 'head',
      },
      (hatMesh) => {
        const black = linearColor('#15161a');
        hatMesh.loft(
          [
            [0.27, 0],
            [0.29, 0.05],
            [0.12, 0.06],
            [0.1, 0.17],
          ].map(([radius, y], i) => {
            const ring = [];
            for (let i2 = 0; i2 < 18; i2++) {
              const angle = (i2 / 18) * 2 * Math.PI;
              const cornerWave = i < 2 ? 1 + 0.16 * Math.cos(3 * (angle - Math.PI / 2)) : 1;
              ring.push([
                Math.cos(angle) * radius * cornerWave,
                0.06 + y + (i == 1 ? 0.09 * (1 - Math.cos(3 * (angle - Math.PI / 2))) : 0),
                Math.sin(angle) * radius * cornerWave,
              ]);
            }
            return ring;
          }),
          black,
          1,
        );
        for (const side of [-1, 1]) {
          hatMesh.box(side * 0.045, -0.055, 0.1, 0.075, 0.018, 0.02, linearColor('#1b130e'), 1, 0.6);
        }
        hatMesh.loft([ellipseRing(-0.22, 0, -0.07, 0.11, 0.07), ellipseRing(0.05, 0, -0.03, 0.105, 0.1)], linearColor('#1b130e'));
      },
    );
    stage.mesh(
      {
        man: peter,
        hold: 'back',
      },
      (uniformMesh) => {
        uniformMesh.box(0, -0.33, 0.265, 0.03, 0.55, 0.03, gold);
        for (let i = 0; i < 4; i++) {
          for (const side of [-1, 1]) {
            uniformMesh.box(side * 0.06, -0.25 + i * 0.13, 0.265, 0.05, 0.03, 0.03, gold);
          }
        }
        for (const side of [-1, 1]) {
          uniformMesh.box(side * 0.2, 0.1, 0.13, 0.12, 0.05, 0.2, gold);
        }
        uniformMesh.box(0, 0.12, 0.24, 0.14, 0.16, 0.05, [0.95, 0.95, 0.93, 0]);
      },
    );
    for (const side of ['L', 'R'] as const) {
      stage.mesh(
        {
          man: peter,
          hold: side,
        },
        (cuffMesh) =>
          cuffMesh.cylinder(
            0,
            0.05,
            0,
            [
              [0.065, 0],
              [0.075, 0.12],
            ],
            linearColor('#b3202a'),
            8,
          ),
      );
    }
    const catherine = stage.man({
      x: -4.1,
      z: -1.5,
      a: 20,
      isFemale: 1,
      height: 1.72,
      top: '#6fb4dd',
      skirt: 1,
      hair: '#f2efe8',
      skin: '#efc9ae',
      phone: 1,
    });
    stage.mesh(
      {
        man: catherine,
        hold: 'hip',
      },
      (gownMesh) => {
        gownMesh.loft(
          [
            ellipseRing(-0.93, 0, 0, 0.85, 0.7, 18),
            ellipseRing(-0.6, 0, 0, 0.8, 0.64, 18),
            ellipseRing(-0.15, 0, 0, 0.55, 0.42, 18),
            ellipseRing(0.06, 0, 0, 0.17, 0.13, 18),
          ],
          linearColor('#6fb4dd'),
        );
        gownMesh.loft([ellipseRing(-0.94, 0, 0, 0.87, 0.72, 18), ellipseRing(-0.84, 0, 0, 0.85, 0.69, 18)], linearColor('#f6f1e4'));
        gownMesh.box(0, -0.9, 0.62, 0.4, 0.9, 0.06, linearColor('#f6e6b8'), 1, 0.5);
      },
    );
    stage.mesh(
      {
        man: catherine,
        hold: 'head',
      },
      (wigMesh) => {
        const wigColor = linearColor('#f4f1ea');
        addSphereShape(wigMesh, 0, 0.16, -0.04, 0.15, wigColor, 10, 1.25);
        for (const side of [-1, 1]) {
          for (let i = 0; i < 3; i++) {
            addSphereShape(wigMesh, side * 0.1, -0.02 - i * 0.075, -0.02, 0.045, wigColor, 6);
          }
        }
        wigMesh.box(0, 0.3, 0.03, 0.12, 0.05, 0.05, gold);
      },
    );
    const terminal = stage.bone(HIDDEN_PLACE);
    stage.mesh(
      {
        bone: terminal,
      },
      (terminalMesh) => {
        terminalMesh.box(0, 0, 0, 0.19, 0.34, 0.07, linearColor('#20242c'));
        terminalMesh.box(0, 0.17, 0.037, 0.15, 0.13, 0.01, [0.35, 1, 0.55, 0.95]);
        for (let i = 0; i < 9; i++) {
          terminalMesh.box(((i % 3) - 1) * 0.045, 0.03 + ((i / 3) | 0) * 0.04, 0.037, 0.03, 0.025, 0.01, linearColor('#e6e6e6'));
        }
      },
    );
    const flash = stage.bone(HIDDEN_PLACE);
    stage.mesh(
      {
        bone: flash,
      },
      (flashMesh) => {
        for (let i = 0; i < 8; i++) {
          addTubePath(
            flashMesh,
            [
              [0, 0, 0],
              [Math.cos((i * Math.PI) / 4) * 0.9, Math.sin((i * Math.PI) / 4) * 0.9, 0],
            ],
            [0.09, 0.005],
            [1, 1, 0.9, 0.95],
            4,
          );
        }
        addSphereShape(flashMesh, 0, 0, 0, 0.2, [1, 1, 0.95, 0.95], 8);
      },
    );
    const priceBubble = createThoughtSign(
      stage,
      `\u0421 \u0432\u0430\u0441
\u043F\u044F\u0442\u044C\u0441\u043E\u0442!`,
      2,
    );
    const eachBubble = createThoughtSign(stage, 'За каждого!', 2.1);
    const pigeons: Bone[] = [];
    for (let i = 0; i < 5; i++) {
      const pigeon = stage.bone();
      stage.mesh(
        {
          bone: pigeon,
        },
        (pigeonMesh) => {
          const grey = linearColor('#6f7785');
          addSphereShape(pigeonMesh, 0, 0.12, 0, 0.09, grey, 7, 0.8, 0.8, 1.4);
          addSphereShape(pigeonMesh, 0, 0.23, 0.1, 0.045, linearColor('#2f6b5c', 0.1), 6);
          pigeonMesh.box(0, 0.22, 0.15, 0.015, 0.015, 0.03, linearColor('#e07b1e'));
          pigeonMesh.box(0, 0.1, -0.15, 0.07, 0.02, 0.12, linearColor('#3f4654'));
        },
      );
      pigeons.push(pigeon);
    }
    const offerPose = poseWithHands('belt', {
      root: 1,
      handPoint: [-0.14, 1.27, 0.42],
      fingerDirection: [0.12, 1, -0.15],
      palmNormal: [0, 0.1, 1],
      elbowDirection: [-0.6, -1, -0.1],
    });
    const escapeRoute = [
      [0, 0],
      [1.5, 2.4],
      [7.5, 3.2],
      [13, 2.2],
    ];
    return {
      tick(time: number) {
        time = loopTime(time, 19);
        const elapsed = Math.max(0, time);
        const approach = smoothStepPose(elapsed, 0.5, 2.6);
        const hugging = rampUpDown(elapsed, 2.4, 3, 6.8, 7.1);
        const escapeTime = elapsed - 7;
        const hugPose = {
          leftArm: [78, 34, 0],
          rightArm: [78, 34, 0],
          leftElbow: 30,
          rightElbow: 30,
          torso: [6, 0, 0],
        };
        if (escapeTime <= 0) {
          for (const [pigeonMan, side] of [
            [leftPigeonMan, -1],
            [rightPigeonMan, 1],
          ] as [PosedPerson, number][]) {
            pigeonMan.at(side * lerp(2.6, 0.62, approach), lerp(-0.3, 0, approach), -side * lerp(20, 70, approach));
            pigeonMan.pose(
              approach > 0.01 && approach < 0.99
                ? waddlePose(elapsed * 1.6, hugPose)
                : blendPoses(
                    {
                      leftArm: [20, 60, 0],
                      rightArm: [20, 60, 0],
                      leftElbow: 10,
                      rightElbow: 10,
                      roll: 4 * Math.sin(elapsed * 4),
                    },
                    hugPose,
                    Math.max(hugging, approach > 0.5 ? 1 : 0),
                  ),
            );
          }
          passerby.at(0, 0, 0).pose(
            blendPoses(
              blendPoses(
                namedPoses.relax,
                {
                  leftArm: [0, 14, 0],
                  rightArm: [0, 14, 0],
                  head: [0, Math.sin(elapsed * 5) * 30, 0],
                },
                approach,
              ),
              {
                ...namedPoses.hands,
                head: [-12, Math.sin(elapsed * 9) * 20, 0],
              },
              smoothStepPose(elapsed, 5.4, 5.9),
            ),
          );
        } else {
          if (
            walkAlongPath(
              passerby,
              escapeRoute,
              escapeTime * 4.6,
              {
                leftArm: [150, 20, 0],
                rightArm: [150, 20, 0],
                leftElbow: 20,
                rightElbow: 20,
                torso: [14, 0, 0],
              },
              1.5,
            )
          ) {
            passerby.at(0, -60);
          }
          for (const [pigeonMan, side, delay] of [
            [leftPigeonMan, -1, 1.6],
            [rightPigeonMan, 1, 0.8],
          ] as [PosedPerson, number, number][]) {
            const chaseRoute = [
              [side * 0.62, 0],
              [1.5 + side * 0.5, 2.2],
              [7.5 + side * 0.4, 3.1 + side * 0.5],
            ];
            const chased = clampUnit(escapeTime - 0.3, 0, 99) * 2.9 - delay * 0.4;
            if (chased > 0 && !walkAlongPath(pigeonMan, chaseRoute, chased)) {
              pigeonMan.pose(
                waddlePose(chased / 1.1, {
                  leftArm: [70, 40, 0],
                  rightArm: [70, 40, 0],
                  leftElbow: 10,
                  rightElbow: 10,
                }),
              );
            } else {
              pigeonMan.pose({
                leftArm: [30, 30, 0],
                rightArm: [30, 30, 0],
                leftElbow: 70,
                rightElbow: 70,
                torso: [20, 0, 0],
              });
            }
          }
        }
        const peterStep = smoothStepPose(elapsed, 4.8, 5.6) * (1 - smoothStepPose(elapsed, 14, 15));
        peter
          .at(lerp(3.9, 1.9, peterStep), lerp(-1.6, 0.7, peterStep), lerp(-20, -50, peterStep))
          .pose(
            peterStep > 0.02 && peterStep < 0.98 ? makeWalkPose(peterStep * 1.6, 1) : blendPoses(namedPoses.belt, offerPose, peterStep),
          );
        if (peterStep > 0.5) {
          setBoneOnActor(terminal, peter, {
            x: -0.13,
            y: 1.12,
            z: 0.465,
            pitch: -12,
            scale: 1.25,
          });
        } else {
          terminal.set(HIDDEN_PLACE);
        }
        catherine.pose({
          ...namedPoses.phone,
          head: [24, elapsed > 5 && elapsed < 7 ? 40 : 0, 0],
        });
        flash.set(
          elapsed > 3.9 && elapsed < 4.15
            ? {
                x: -1.1,
                y: 1.6,
                z: 1.6,
                scale: 1.3 * Math.sin(((elapsed - 3.9) / 0.25) * Math.PI),
              }
            : HIDDEN_PLACE,
        );
        priceBubble.show(1.9, 2.4, 0.7, rampUpDown(elapsed, 5.6, 5.9, 8.6, 9));
        eachBubble.show(1.9, 2.4, 0.7, rampUpDown(elapsed, 9.3, 9.6, 12, 12.4));
        pigeons.forEach((pigeon, i) => {
          const peck = Math.max(0, Math.sin(elapsed * 2.2 + i * 2));
          pigeon.set({
            x: -1.5 + i * 0.75 + 0.2 * Math.sin(elapsed * 0.5 + i),
            z: 2.6 + (i % 2) * 0.7,
            a: i * 70 + 20 * Math.sin(elapsed * 0.6 + i),
            pitch: peck > 0.6 ? 35 : 0,
          });
        });
      },
    };
  },
};

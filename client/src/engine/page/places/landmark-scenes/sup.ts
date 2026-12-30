import { createShaft, poseWithHands } from '../scene-kit.ts';
import {
  HIDDEN_PLACEMENT,
  PAPER_WHITE,
  addBoneMesh,
  addIceHole,
  glossColor,
  isWinterTime,
  makeCueTrigger,
  playSceneSound,
} from '../street-scene-kit.ts';
import { blendPoses, namedPoses } from '../../people/pose-library.ts';
import { smoothStepPose } from '../../people/pose-math.ts';
import type { Scene } from '../scene-engine.ts';
import type { Bone, PersonSpec } from '../scene-engine/stage.ts';
import type { DrawProp, PropShape } from '../../../shared/geometry/prop-shape.ts';
import type { PosedPerson } from '../../people/figure.ts';
import type { HoldPlace } from '../scene-engine/stage.ts';

/** гребец, которого двигает тик: у него есть доска и весло */
interface PaddleCrew {
  b: Bone;
  man: PosedPerson;
  paddle: Bone;
  index: number;
}

export const supScene: Scene = {
  id: 'sup',
  win: 2,
  title: 'Карнавал на сапах',
  words: 'фонтанка sup сапборд костюмы',
  x: 1263.5,
  y: 292.5,
  yaw: 245,
  z: -2.2,
  see: 260,
  near: 60,
  r: 34,
  size: 40,
  dist: 8.3,
  pitch: -17,
  note: 'Фонтанка SUP: в 2026-м по рекам проплыли 11 тысяч человек в костюмах. Адмиралтейство тоже пыталось',
  build(stage) {
    const paddleStroke = (strokePhase: number) => createShaft([-0.2, 1, 0.36 + 0.06 * strokePhase], [0.26, 1, -0.1 - 0.26 * strokePhase]);
    const isWinter = isWinterTime(stage);
    if (isWinter) {
      addIceHole(stage, 2.55, 1.5, 1.05);
    }
    const cue = makeCueTrigger();
    const paddlingPose = {
      ...namedPoses.stand,
      leftLeg: [6, 9],
      rightLeg: [-6, 9],
      leftKnee: 14,
      rightKnee: 14,
      torso: [10, 0, 0],
    };
    const paddlers = ([
      [
        '#ff2d8a',
        {
          top: '#b31217',
          pants: '#b31217',
          beard: 1,
          hair: '#f2f2ee',
          hat: 'beanie',
          hatc: '#b31217',
          belt: '#111111',
          fat: 0.7,
        },
      ],
      [
        '#ffd21c',
        {
          top: '#efe9da',
          pants: '#2a2320',
          beard: 1,
          vest: '#7a1f1f',
          hat: 'none',
        },
      ],
      [
        '#22b8d6',
        {
          top: '#f1f3f5',
          pants: '#f1f3f5',
          shoes: '#c9ced3',
          glove: '#d95b1a',
          fat: 0.4,
        },
      ],
      [
        '#7bd13a',
        {
          isFemale: 1,
          top: '#8b3fb0',
          skirt: 2,
          skirtc: '#8b3fb0',
          hair: '#eeeae0',
          long: 1,
        },
      ],
      [
        '#ff7a1c',
        {
          top: '#e8b62c',
          pants: '#f3efe2',
        },
      ],
    ] as [string, PersonSpec][]).map(([boardColor, look], i) => {
      const boardBone =
        i == 0 || i == 3
          ? 0
          : addBoneMesh(stage, (painter) =>
              painter.loft(
                [
                  [-1.75, 0.12, 0.1],
                  [-1.55, 0.3, 0.06],
                  [-0.8, 0.42, 0.03],
                  [0.5, 0.42, 0.03],
                  [1.3, 0.32, 0.05],
                  [1.75, 0.1, 0.14],
                ].map(([z, halfWidth, rocker]) => [
                  [-halfWidth, rocker, z],
                  [halfWidth, rocker, z],
                  [halfWidth, 0.16 + rocker * 0.5, z],
                  [-halfWidth, 0.16 + rocker * 0.5, z],
                ]),
                glossColor(boardColor, 0.1),
                1,
              ),
            );
      if (boardBone) {
        stage.mesh(
          {
            bone: boardBone,
          },
          (painter) => {
            painter.box(0, 0.175, 0, 0.5, 0.012, 1.7, glossColor('#e9e7e0'));
            if (isWinter) {
              for (const side of [-1, 1]) {
                painter.box(side * 0.2, -0.2, 0, 0.03, 0.12, 2.5, glossColor('#c9d2d8', 0.1));
                painter.box(side * 0.2, -0.14, 1.32, 0.03, 0.16, 0.2, glossColor('#c9d2d8', 0.1));
                for (const z of [-0.9, 0, 0.9]) {
                  painter.box(side * 0.2, -0.1, z, 0.06, 0.18, 0.12, glossColor('#3a3f45'));
                }
              }
            }
          },
        );
      }
      if (i == 0 || i == 3) {
        return {
          index: i,
        };
      }
      const paddler = stage.man({
        ...look,
        height: i == 4 ? 2.35 : 2.05,
        y: 0,
        solid: false,
        rightHandPose: 1,
        leftHandPose: 1,
      });
      const paddle = addBoneMesh(stage, (painter) => {
        painter.cylinder(
          0,
          -1.1,
          0,
          [
            [0.016, 0],
            [0.016, 1.9],
          ],
          glossColor('#222222'),
          6,
        );
        painter.box(0, -1.5, 0, 0.19, 0.45, 0.03, glossColor(boardColor, 0.1));
      });
      return {
        b: boardBone,
        man: paddler,
        paddle,
        index: i,
      };
    });
    const dressPaddler = (paddlerIndex: number, bodyPart: HoldPlace, build: DrawProp) =>
      stage.mesh(
        {
          man: paddlers[paddlerIndex].man,
          hold: bodyPart,
        },
        build,
      );
    dressPaddler(1, 'head', (painter: PropShape) => {
      painter.loft(
        [
          [
            [-0.3, 0.02, -0.05],
            [0, 0.02, 0.19],
            [0.3, 0.02, -0.05],
            [0, 0.02, -0.17],
          ],
          [
            [-0.26, 0.2, -0.02],
            [0, 0.12, 0.17],
            [0.26, 0.2, -0.02],
            [0, 0.24, -0.14],
          ],
        ],
        glossColor('#141416'),
        1,
      );
      painter.box(0, 0.09, 0.165, 0.09, 0.08, 0.02, glossColor(PAPER_WHITE));
      painter.box(0.03, -0.005, 0.098, 0.05, 0.035, 0.015, glossColor('#111111'));
    });
    dressPaddler(2, 'head', (painter: PropShape) => {
      painter.cylinder(
        0,
        -0.2,
        0.01,
        [
          [0.15, 0],
          [0.2, 0.1],
          [0.21, 0.2],
          [0.17, 0.34],
          [0.08, 0.41],
          [0, 0.42],
        ],
        glossColor('#f4f6f8', 0.1),
        16,
      );
      painter.box(0, -0.09, 0.17, 0.27, 0.19, 0.08, [0.6, 0.35, 0.05, 0.3]);
    });
    dressPaddler(2, 'back', (painter: PropShape) => painter.box(0, -0.25, -0.08, 0.42, 0.6, 0.2, glossColor('#dfe3e6')));
    dressPaddler(4, 'back', (painter: PropShape) => {
      painter.box(0, -0.42, 0.13, 0.96, 0.6, 0.6, glossColor('#e8b62c'));
      for (let i = 0; i < 7; i++) {
        for (const z of [-0.19, 0.45]) {
          painter.cylinder(
            -0.42 + i * 0.14,
            -0.42,
            z,
            [
              [0.03, 0],
              [0.026, 0.52],
            ],
            glossColor(PAPER_WHITE),
            7,
          );
        }
      }
      painter.box(0, 0.16, 0.13, 1.04, 0.07, 0.68, glossColor(PAPER_WHITE));
    });
    dressPaddler(4, 'head', (painter: PropShape) => {
      painter.box(0, 0.1, 0, 0.42, 0.05, 0.42, glossColor(PAPER_WHITE));
      painter.box(0, 0.14, 0, 0.32, 0.26, 0.32, glossColor('#e8b62c'));
      for (let i = 0; i < 4; i++) {
        for (const side of [-1, 1]) {
          painter.cylinder(
            -0.15 + i * 0.1,
            0.14,
            side * 0.18,
            [
              [0.018, 0],
              [0.018, 0.26],
            ],
            glossColor(PAPER_WHITE),
            6,
          );
          painter.cylinder(
            side * 0.18,
            0.14,
            -0.15 + i * 0.1,
            [
              [0.018, 0],
              [0.018, 0.26],
            ],
            glossColor(PAPER_WHITE),
            6,
          );
        }
      }
      painter.box(0, 0.4, 0, 0.4, 0.04, 0.4, glossColor(PAPER_WHITE));
      painter.cylinder(
        0,
        0.44,
        0,
        [
          [0.17, 0],
          [0.13, 0.1],
          [0.07, 0.16],
          [0.055, 0.2],
          [0, 1.5],
        ],
        [0.85, 0.55, 0.1, 0.1],
        10,
      );
      painter.box(0, 1.92, 0, 0.02, 0.12, 0.24, [0.85, 0.55, 0.1, 0.1]);
    });
    const catBone = addBoneMesh(stage, (unusedPainter) => 0, HIDDEN_PLACEMENT);
    stage.put('cat', {
      bone: catBone,
    });
    const splashDrops: Bone[] = [];
    for (let i = 0; i < 14; i++) {
      splashDrops.push(
        addBoneMesh(
          stage,
          (painter) =>
            painter.cylinder(
              0,
              0,
              0,
              [
                [0, 0],
                [0.09, 0.08],
                [0.06, 0.2],
                [0, 0.34],
              ],
              glossColor('#dfeef5', 0.1),
              6,
            ),
          HIDDEN_PLACEMENT,
        ),
      );
    }
    return {
      tick(time: number) {
        const sceneTime = Math.max(0, time);
        for (const crew of paddlers) {
          if (crew.index == 0 || crew.index == 3) {
            continue;
          }
          const { b: board, man: paddler, paddle, index: i } = crew as PaddleCrew;
          const driftSpeed = [0, 0.16, 0.12, 0, 0][i];
          const startX = [0, -4.2, 1.1, 0, -1.5][i];
          const laneZ = [0, 1.6, -0.9, 0, 3][i] - 0.3 * Math.sin(sceneTime * 0.3 + i);
          const strokePhase = sceneTime * (1.5 + 0.1 * i) + i * 2;
          const driftX = startX + ((sceneTime * driftSpeed) % 26) * 1 - ((sceneTime * driftSpeed > 26) as boolean, 0) + ((i == 4) as boolean, 0);
          const boardY = isWinter ? 0.24 : 0.03 * Math.sin(sceneTime * 1.7 + i * 2);
          const boardHeading = -90 + 4 * Math.sin(sceneTime * 0.6 + i);
          const boardRoll = (isWinter ? 0.6 : 2.5) * Math.sin(sceneTime * 1.9 + i);
          let boardX = time < 0 ? startX : Math.min(driftX, isWinter && i == 1 ? -0.4 : 14);
          let fall = 0;
          if (i == 4) {
            boardX = startX + Math.min(sceneTime, 7) * 0.22;
            fall = smoothStepPose(sceneTime, 7.2, 8.3);
            const wobble = smoothStepPose(sceneTime, 4, 7) * (1 - fall) * 16 * Math.sin(sceneTime * 6);
            board.set({
              x: boardX,
              z: laneZ,
              y: boardY,
              a: boardHeading,
              scale: 1.25,
              roll: boardRoll + wobble * 0.5,
            });
            const grip = paddleStroke(Math.sin(strokePhase));
            const inWater = smoothStepPose(sceneTime, 6.2, 6.8);
            if (fall < 1) {
              const wobblePose = {
                ...paddlingPose,
                roll: wobble + fall * 96,
                free: 1,
              };
              paddler.at(boardX - 0.1 + fall * 2.6, laneZ - fall * 1.5, boardHeading, 0.16 + boardY - fall * fall * 1.1).pose(
                blendPoses(
                  poseWithHands(wobblePose, grip.gripRight(-0.12), grip.gripLeft(0.62)),
                  {
                    ...wobblePose,
                    leftArm: [40, 70 + 20 * Math.sin(sceneTime * 9), 0],
                    rightArm: [40, 70 - 20 * Math.sin(sceneTime * 9), 0],
                    leftElbow: 10,
                    rightElbow: 10,
                  },
                  inWater,
                ),
              );
            } else {
              paddler.at(boardX + 2.5, laneZ - 1.5, boardHeading + 50, -1.75 + 0.09 * Math.sin(sceneTime * 1.6)).pose({
                ...namedPoses.reach,
                leftArm: [165, 34 + 14 * Math.sin(sceneTime * 7), 0],
                rightArm: [165, 34 - 14 * Math.sin(sceneTime * 7), 0],
                free: 1,
              });
            }
            if (sceneTime < 6.4) {
              grip.set(paddle, paddler);
            } else {
              paddle.set({
                x: boardX + 0.4,
                z: laneZ + 1.3,
                y: 0.02,
                pitch: 90,
                a: -60,
              });
            }
          } else {
            board.set({
              x: boardX,
              z: laneZ,
              y: boardY,
              a: boardHeading,
              roll: boardRoll,
              scale: 1.15,
            });
            const stroke = Math.sin(strokePhase);
            paddler.at(boardX - 0.1, laneZ, boardHeading, 0.17 + boardY).pose(
              poseWithHands(
                {
                  ...paddlingPose,
                  free: 1,
                  roll: boardRoll * 0.5,
                  torso: [12 + 5 * stroke, 8 * stroke, 0],
                },
                paddleStroke(stroke).gripRight(-0.12),
                paddleStroke(stroke).gripLeft(0.62),
              ),
            );
            paddleStroke(stroke).set(paddle, paddler);
          }
          if (i == 1) {
            catBone.set({
              x: boardX + 1.25,
              z: laneZ,
              y: 0.2 + boardY,
              a: -90,
              scale: 1.6,
            });
          }
        }
        const splashT = sceneTime - 8.05;
        cue(time, 's', 8, () => playSceneSound(stage, (sound) => sound.bump(0.35)));
        splashDrops.forEach((drop, i) => {
          const angle = i * 2.4;
          const splashSpeed = 1.2 + (i % 4) * 0.35;
          drop.set(
            splashT > 0 && splashT < 1.4 && time > 0
              ? {
                  x: 2.55 + Math.cos(angle) * splashSpeed * splashT * 0.9,
                  z: 1.5 + Math.sin(angle) * splashSpeed * splashT * 0.9,
                  y: Math.max(-0.4, (3 + (i % 3)) * splashT - 4.9 * splashT * splashT),
                  scale: 1.7,
                }
              : HIDDEN_PLACEMENT,
          );
        });
      },
    };
  },
};

// @ts-nocheck
import {
  DEGREE,
  HIDDEN_PLACE,
  addSignPanel,
  addSphereShape,
  addTubePath,
  createThoughtSign,
  linearColor,
  loopTime,
  rampUpDown,
} from '../scene-kit.ts';
import { TAU, addHardHat, clampNonNegative, createStretchRod, normalizeVector, rejectFromAxis } from '../roadside-gags/kit.ts';
import { lowReachGrip } from '../roadside-gags.ts';
import { manLocalToScene } from '../roadside-gags/six.ts';
import { smoothStepPose } from '../../people/pose-math.ts';
import { composePose, handPoses } from '../../people/hand-poses.ts';
import { blendPoses, namedPoses } from '../../people/pose-library.ts';
import { lerp } from '../../../shared/math/scalar.ts';
import type { Scene } from '../scene-engine.ts';

export const raskopScene: Scene = {
  id: 'raskop',
  title: 'Археологи нашли прошлый ремонт',
  words: ['археологи', 'раскопки', 'ремонт', 'теплотрасса', 'трубы', 'коломна', 'репина'],
  x: -1981,
  y: -2690,
  yaw: 180,
  cameraView: [0.1, 8.2, 0.1, -1, 0],
  size: 20,
  clear: 7.5,
  note: 'Теплотрассу вскрывают каждое лето. Культурный слой: асфальт, асфальт, каска, асфальт.',
  build(stage) {
    const soilDark = linearColor('#6b4a34');
    const soilLight = linearColor('#8a6a4a');
    const steel = linearColor('#8d949a', 0.1);
    stage.mesh({}, (painter) => {
      painter.cylinder(
        0,
        0.012,
        0.3,
        [
          [2.3, 0],
          [0, 0.006],
        ],
        linearColor('#0d0906'),
        22,
        1,
        0.56,
      );
      for (let i = 0; i < 34; i++) {
        const angle = (i / 34) * TAU;
        addSphereShape(
          painter,
          Math.cos(angle) * 2.5,
          0.02,
          0.3 + Math.sin(angle) * 1.46,
          0.16 + 0.05 * (i % 3),
          i % 2 ? soilDark : soilLight,
          6,
          0.7,
        );
      }
      for (const [postX, postZ] of [
        [-2.9, -1.4],
        [2.9, -1.4],
        [-2.9, 2],
        [2.9, 2],
      ]) {
        painter.box(postX, 0, postZ, 0.05, 0.55, 0.05, linearColor('#e8e0c8'));
      }
      for (const [from, to] of [
        [
          [-2.9, -1.4],
          [2.9, -1.4],
        ],
        [
          [-2.9, -1.4],
          [-2.9, 2],
        ],
        [
          [2.9, -1.4],
          [2.9, 2],
        ],
      ]) {
        addTubePath(
          painter,
          [
            [from[0], 0.48, from[1]],
            [to[0], 0.48, to[1]],
          ],
          0.012,
          linearColor('#f4f4f0'),
          4,
        );
      }
      addTubePath(
        painter,
        [
          [-1.5, -0.3, -0.35],
          [-1.5, 0.5, -0.35],
          [-1.2, 0.75, -0.35],
          [-0.55, 0.75, -0.35],
        ],
        0.17,
        linearColor('#a8722e'),
        10,
      );
      addTubePath(
        painter,
        [
          [-0.58, 0.75, -0.35],
          [-0.45, 0.75, -0.35],
        ],
        0.23,
        steel,
        10,
      );
      for (let i = 0; i < 9; i++) {
        addSphereShape(
          painter,
          3.9 + Math.cos(i * 2.4) * 0.13 * i ** 0.6,
          0.5 - 0.05 * i + 0.02 * i,
          -0.4 + Math.sin(i * 2.4) * 0.13 * i ** 0.6,
          0.36,
          i % 2 ? soilDark : soilLight,
          7,
          0.8,
        );
      }
    });
    for (const [signX, signZ, signHeading, signText] of [
      [-3.5, 0.9, 14, 'XVIII ВЕК'],
      [-1.75, -1.75, 4, 'XX ВЕК'],
      [3.6, 1.1, -14, '2019 ГОД'],
    ] as [number, number, number, string][]) {
      stage.mesh(
        {
          x: signX,
          z: signZ,
        },
        (painter) => painter.box(0, 0, -0.03, 0.05, 0.95, 0.04, linearColor('#8a6a42')),
      );
      addSignPanel(
        stage,
        {
          x: signX,
          y: 0.7,
          z: signZ,
          a: signHeading,
        },
        1.25,
        0.42,
        signText,
        {
          background: '#f4eeda',
          textColor: '#3a2414',
          edge: '#3a2414',
        },
      );
    }
    const professor = stage.man({
      x: -2.9,
      z: -0.6,
      a: 60,
      top: '#8a6a42',
      coat: 2,
      pants: '#4a4034',
      beard: 1,
      hair: '#d8d4c8',
      hat: 'none',
      height: 1.74,
    });
    const student = stage.man({
      x: 1.6,
      z: 1.55,
      a: -150,
      isFemale: 1,
      top: '#7a9a5a',
      pants: '#6a5a42',
      long: 1,
      hair: '#a8522a',
      glove: '#f4f4f0',
      rightHandPose: 1,
    });
    const diggers = [
      [1, -1.35],
      [2.3, -1.1],
    ].map(([x, z], i) =>
      stage.man({
        x,
        z,
        a: -10,
        top: ['#c8a25a', '#5a7a9a'][i],
        pants: '#4a4a42',
        hat: i ? 'cap' : 'beanie',
        hatc: i ? '#c9b48a' : '#c8302a',
        beard: i,
        glove: '#d8c9a0',
        rightHandPose: 1,
        leftHandPose: 1,
      }),
    );
    const fossilWorker = stage.man({
      x: -0.1,
      z: 0.35,
      a: 0,
      top: '#8f887c',
      vest: '#a8987a',
      stripe: '#b8b2a4',
      pants: '#7a746a',
      skin: '#b0a494',
      hair: '#a8a296',
      beard: 1,
      glove: '#8f887c',
      solid: false,
    });
    addHardHat(stage, fossilWorker, '#a89a70');
    stage.mesh(
      {
        man: professor,
        hold: 'head',
      },
      (painter) => {
        painter.cylinder(
          0,
          0.03,
          0,
          [
            [0.24, 0],
            [0.24, 0.02],
            [0.12, 0.03],
            [0.1, 0.15],
            [0, 0.16],
          ],
          linearColor('#d8c49a'),
          14,
        );
        for (const side of [-1, 1]) {
          addTubePath(
            painter,
            [
              [side * 0.035 - 0.028, 0, 0.108],
              [side * 0.035 + 0.028, 0, 0.108],
            ],
            0.026,
            [0.03, 0.03, 0.04, 0.3],
            7,
          );
        }
      },
    );
    const brushBone = stage.bone();
    const helmetBone = stage.bone(HIDDEN_PLACE);
    const boardBone = stage.bone(HIDDEN_PLACE);
    const drawRopes = [0, 1].map(() => createStretchRod(stage, 0.018, linearColor('#d8c48a'), 5));
    stage.mesh(
      {
        bone: brushBone,
        x: -0.206,
        y: 0.815,
        z: 0.018,
      },
      (painter) => {
        addTubePath(
          painter,
          [
            [0, 0, -0.09],
            [0, 0, 0.1],
          ],
          0.014,
          linearColor('#8a4a2a'),
          6,
        );
        addTubePath(
          painter,
          [
            [0, 0, 0.09],
            [0, 0, 0.12],
          ],
          0.024,
          steel,
          6,
        );
        painter.box(0, -0.045, 0.165, 0.03, 0.09, 0.1, linearColor('#e8dcc0'));
      },
    );
    stage.mesh(
      {
        bone: helmetBone,
      },
      (painter) => {
        painter.cylinder(
          0,
          -0.06,
          0,
          [
            [0.2, 0],
            [0.19, 0.07],
            [0.155, 0.16],
            [0.07, 0.215],
            [0, 0.22],
          ],
          linearColor('#ff7a1a', 0.1),
          14,
        );
        painter.box(0, -0.05, 0.2, 0.24, 0.02, 0.12, linearColor('#ff7a1a', 0.1));
      },
    );
    stage.mesh(
      {
        bone: boardBone,
      },
      (painter) => {
        painter.box(0, 0, -0.03, 2.5, 1.25, 0.05, linearColor('#8a4a22'));
        for (const side of [-0.95, 0.95]) {
          painter.box(side, 1.25, -0.03, 0.05, 0.1, 0.05, steel);
        }
      },
    );
    addSignPanel(
      stage,
      {
        bone: boardBone,
        y: 0.06,
      },
      2.36,
      1.13,
      `\u0420\u0415\u041C\u041E\u041D\u0422 \u0422\u0415\u041F\u041B\u041E\u0422\u0420\u0410\u0421\u0421\u042B
\u041E\u041A\u041E\u041D\u0427\u0410\u041D\u0418\u0415 \u0420\u0410\u0411\u041E\u0422
\u041C\u0410\u0419 2019`,
      {
        background: '#c9b684',
        textColor: '#3a0f06',
        edge: '#7a4a24',
      },
    );
    const steamPuffs = [...Array(7)].map((unused, i) => {
      const bone = stage.bone(HIDDEN_PLACE);
      stage.mesh(
        {
          bone,
        },
        (painter) => {
          const steamColor = [0.8, 0.82, 0.84, 0];
          addSphereShape(painter, 0, 0, 0, 0.24, steamColor, 8);
          addSphereShape(painter, 0.17, 0.06, 0.04, 0.17, steamColor, 7);
        },
      );
      return bone;
    });
    const dustPuffs = [...Array(7)].map(() => {
      const bone = stage.bone(HIDDEN_PLACE);
      stage.mesh(
        {
          bone,
        },
        (painter) => addSphereShape(painter, 0, 0, 0, 0.2, linearColor('#a89a86'), 7, 0.8),
      );
      return bone;
    });
    const helmetBubble = createThoughtSign(
      stage,
      `\u041A\u0430\u0441\u043A\u0430!
\u041F\u043E\u0437\u0434\u043D\u0438\u0439 \u0430\u0441\u0444\u0430\u043B\u044C\u0442`,
      2.5,
    );
    const sameRepairBubble = createThoughtSign(stage, 'Это же ТОТ ремонт', 3);
    const lunchOverBubble = createThoughtSign(stage, 'Обед кончился?', 2.6);
    const pipesBubble = createThoughtSign(stage, 'Трубы привезли?', 2.7);
    const notYetBubble = createThoughtSign(stage, 'Нет ещё', 1.7);
    const lieDownBubble = createThoughtSign(stage, 'Тогда полежу', 2.4);
    return {
      tick(time: number) {
        time = loopTime(time, 33);
        const clock = clampNonNegative(time);
        const isBrushing = clock < 4.2 || clock > 30;
        const liftHelmet = smoothStepPose(clock, 4.4, 5.4);
        const putHelmetAside = smoothStepPose(clock, 8, 8.8);
        const liftBoard = smoothStepPose(clock, 9, 12.6);
        const lowerBoard = smoothStepPose(clock, 28.4, 30.6);
        const boardRaise = liftBoard * (1 - lowerBoard);
        const riseUp = smoothStepPose(clock, 15.4, 17);
        const lieBack = smoothStepPose(clock, 26, 28);
        const workerY = lerp(-2.4, -0.62, riseUp - lieBack);
        const amazement = rampUpDown(clock, 15.6, 16, 17.4, 18.4);
        const helmetGrip = {
          root: 1,
          handPoint: [-0.285, 1.52, 0.24],
          fingerDirection: [0.1, 0.9, 0.3],
          palmNormal: [1, 0.05, 0],
          elbowDirection: [-0.8, -0.8, 0.1],
        };
        student.at(2.35, 1.35 + 0.25 * amazement, -140).pose(
          isBrushing || (clock > 8.8 && clock < 15)
            ? composePose(
                {
                  ...namedPoses.kneel,
                  torso: [46, 0, 0],
                  head: [10, 0, 0],
                },
                handPoses.grip(
                  0,
                  [-0.06 + 0.11 * Math.sin(clock * 4.5), 0.36, 0.56 + 0.05 * Math.sin(clock * 9)],
                  normalizeVector([0.15, -0.75, 0.65]),
                  rejectFromAxis([0.9, -0.1, 0], normalizeVector([0.15, -0.75, 0.65])),
                  [-0.8, -0.3, -0.4],
                  {
                    root: 1,
                  },
                ),
                handPoses.toLeftHand({
                  ...lowReachGrip,
                  handPoint: [-0.14, 0.42, 0.24],
                }),
              )
            : clock < 8.8
              ? blendPoses(
                  composePose('kneel', lowReachGrip, handPoses.toLeftHand(lowReachGrip)),
                  composePose(
                    {
                      ...namedPoses.kneel,
                      torso: [-4, 0, 0],
                      head: [-14, 0, 0],
                    },
                    helmetGrip,
                    handPoses.toLeftHand(helmetGrip),
                  ),
                  liftHelmet * (1 - putHelmetAside),
                )
              : blendPoses(
                  composePose('kneel', lowReachGrip, handPoses.toLeftHand(lowReachGrip)),
                  composePose(
                    {
                      ...namedPoses.kneel,
                      torso: [-14, 0, 0],
                    },
                    handPoses.handOnCheek,
                    handPoses.toLeftHand(handPoses.handOnCheek),
                  ),
                  amazement,
                ),
        );
        const rightHand = student.hand('R');
        const leftHand = student.hand('L');
        brushBone.set(isBrushing || (clock > 8.8 && clock < 15) ? student.boneMatrices[14].clone() : HIDDEN_PLACE);
        helmetBone.set(
          clock > 4.4 && clock < 8.8
            ? {
                x: (rightHand.x + leftHand.x) / 2,
                y: (rightHand.y + leftHand.y) / 2 - 0.04,
                z: (rightHand.z + leftHand.z) / 2,
                a: 140,
                scale: 1.35,
              }
            : {
                x: -2.1,
                y: 0.08,
                z: 1.7,
                a: 30,
                scale: 1.2,
              },
        );
        const isPulling = (clock > 8.6 && clock < 14.8) || (clock > 27.6 && clock < 31) ? 1 : 0;
        const effort = isPulling * (0.5 + 0.5 * Math.sin(clock * 5)) * (liftBoard < 1 || lowerBoard > 0 ? 1 : 0.2);
        const boardCenterX = 1.15;
        const boardY = lerp(-1.6, 0.55, boardRaise);
        const boardTilt = boardRaise > 0.02 ? 3 * Math.sin(clock * 2.1) : 0;
        const ropeEnds: number[][][] = [];
        diggers.forEach((digger, i) => {
          const boardCorner = [
            boardCenterX + (i ? 0.95 : -0.95) * Math.cos(boardTilt * DEGREE),
            boardY + 1.33 + (i ? 0.95 : -0.95) * Math.sin(boardTilt * DEGREE),
            -0.48,
          ];
          const hands = manLocalToScene(digger, [0, 1.12 - 0.05 * effort, 0.3 - 0.1 * effort]);
          const pullDirection = normalizeVector(boardCorner.map((value, k) => value - hands[k]));
          const upperHand = hands.map((value, k) => value + pullDirection[k] * 0.22);
          ropeEnds[i] = [hands.map((value, k) => value - pullDirection[k] * 0.07), boardCorner];
          digger.pose(
            isPulling
              ? {
                  tilt: -8 - 6 * effort,
                  rightGrip: handPoses.hold(digger, 0, upperHand, pullDirection, [1, 0, 0], [-0.8, -1, -0.2]),
                  leftGrip: handPoses.hold(digger, 1, hands, pullDirection, [-1, 0, 0], [0.8, -1, -0.3]),
                  leftLeg: [20, 6],
                  rightLeg: [-8, 6],
                  leftKnee: 16,
                  rightKnee: 16,
                  head: [-6, 0, 0],
                }
              : blendPoses(
                  i
                    ? {
                        ...namedPoses.crossed,
                        head: [14, 0, 0],
                      }
                    : {
                        ...namedPoses.belt,
                        head: [16, 0, 0],
                      },
                  i
                    ? composePose(
                        {
                          torso: [-18, 0, 0],
                          rightLeg: [-24, 4],
                        },
                        handPoses.handOnHead,
                        handPoses.toLeftHand(handPoses.handOnHead),
                      )
                    : composePose(
                        {
                          torso: [-18, 0, 0],
                          rightLeg: [-24, 4],
                        },
                        handPoses.stopHand,
                        handPoses.toLeftHand(handPoses.stopHand),
                      ),
                  amazement,
                ),
          );
        });
        boardBone.set(
          boardRaise > 0.01
            ? {
                x: boardCenterX,
                y: boardY,
                z: -0.45,
                roll: boardTilt,
              }
            : HIDDEN_PLACE,
        );
        drawRopes.forEach((drawRope, i) => (boardRaise > 0.01 && isPulling ? drawRope(ropeEnds[i][0], ropeEnds[i][1]) : drawRope()));
        professor.at(-2.9 + ((clock > 5 && clock < 8.6) as boolean, 0), -0.6, 60).pose(
          clock > 5 && clock < 8.4
            ? composePose('relax', handPoses.showHand)
            : clock > 12.4 && clock < 15.4
              ? composePose(
                  {
                    ...namedPoses.relax,
                    head: [-6, 0, 0],
                  },
                  handPoses.handOnCheek,
                  handPoses.toLeftHand(handPoses.handOnCheek),
                )
              : clock > 22.4 && clock < 25
                ? composePose(
                    {
                      ...namedPoses.relax,
                      head: [8, 14 * Math.sin(clock * 6), 0],
                    },
                    handPoses.shrugHand,
                    handPoses.toLeftHand(handPoses.shrugHand),
                  )
                : blendPoses(
                    composePose(
                      {
                        ...namedPoses.relax,
                        head: [10, 0, 0],
                      },
                      handPoses.handOnChin,
                      handPoses.toLeftHand(handPoses.handOnBelly),
                    ),
                    composePose(
                      {
                        ...namedPoses.relax,
                        torso: [-20, 0, 0],
                        rightLeg: [-26, 4],
                      },
                      handPoses.handOnHeart,
                      handPoses.toLeftHand(handPoses.stopHand),
                    ),
                    amazement,
                  ),
        );
        fossilWorker.at(-0.35, 0.45, clock > 20 && clock < 25 ? -40 : 0, 0);
        fossilWorker.y = workerY;
        fossilWorker.pose(
          clock < 17.6
            ? {
                leftArm: [lerp(166, 60, smoothStepPose(clock, 16.6, 17.6)), 20, 0],
                rightArm: [lerp(166, 60, smoothStepPose(clock, 16.6, 17.6)), 20, 0],
                leftElbow: 20,
                rightElbow: 20,
                head: [-14, 0, 0],
                free: 0,
              }
            : clock < 19.4
              ? composePose(
                  {
                    ...namedPoses.relax,
                    head: [0, 18 * Math.sin(clock * 4), 0],
                  },
                  handPoses.handOnHead,
                )
              : clock < 23
                ? composePose(
                    {
                      ...namedPoses.relax,
                      head: [-8, 0, 0],
                    },
                    handPoses.shrugHand,
                    handPoses.toLeftHand(handPoses.shrugHand),
                  )
                : composePose(
                    {
                      ...namedPoses.relax,
                      head: [-4, 0, 10],
                    },
                    handPoses.handOnCheek,
                    handPoses.toLeftHand(handPoses.handOnBelly),
                  ),
        );
        fossilWorker.y = workerY;
        dustPuffs.forEach((puff, i) => {
          const t = (clock - 15.6 - i * 0.08) / 1.4;
          const angle = i * 0.9;
          puff.set(
            t > 0 && t < 1
              ? {
                  x: -0.35 + Math.cos(angle) * (0.4 + 0.9 * t),
                  y: 0.1 + 0.9 * t,
                  z: 0.45 + Math.sin(angle) * (0.3 + 0.6 * t),
                  scale: (0.5 + 1.2 * t) * (1 - smoothStepPose(t, 0.4, 1)),
                }
              : HIDDEN_PLACE,
          );
        });
        steamPuffs.forEach((puff, i) => {
          const t = (clock * 0.42 + i / 7) % 1;
          puff.set({
            x: -0.45 + 0.12 * t - 0.7 * t * t,
            y: 0.78 + 2.2 * t,
            z: -0.35 - 0.3 * t,
            scale: (0.35 + 1.3 * t) * (1 - smoothStepPose(t, 0.55, 1)),
            a: i * 60,
          });
        });
        helmetBubble.show(-2.7, 2.05, -0.3, 1.05 * rampUpDown(clock, 5.4, 5.7, 8.6, 8.9));
        sameRepairBubble.show(-2.7, 2.05, -0.3, 1.05 * rampUpDown(clock, 12.6, 12.9, 15.2, 15.5));
        lunchOverBubble.show(-0.35, 1.4, 0.8, 1.1 * rampUpDown(clock, 17.4, 17.7, 19.8, 20.1));
        pipesBubble.show(-0.35, 1.4, 0.8, 1.1 * rampUpDown(clock, 20.4, 20.7, 22.6, 22.9));
        notYetBubble.show(-2.7, 2.05, -0.3, 1.1 * rampUpDown(clock, 22.8, 23.1, 24.6, 24.9));
        lieDownBubble.show(-0.35, 1.4, 0.8, 1.1 * rampUpDown(clock, 24.6, 24.9, 26.8, 27.1));
      },
    };
  },
};

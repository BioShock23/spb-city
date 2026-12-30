// @ts-nocheck
import {
  HIDDEN_PLACE,
  addSphereShape,
  createThoughtSign,
  linearColor,
  loopTime,
  mirrorHandPose,
  poseWithHands,
  rampUpDown,
  tossInArc,
} from '../scene-kit.ts';
import { smoothStepPose } from '../../people/pose-math.ts';
import { legendNoise, lyingPose } from './kit.ts';
import { blendPoses, namedPoses } from '../../people/pose-library.ts';
import { clampUnit, lerp } from '../../../shared/math/scalar.ts';
import type { Scene } from '../scene-engine.ts';
import type { Bone } from '../scene-engine/stage.ts';

export const grifonScene: Scene = {
  id: 'grifon',
  title: 'Студент просит грифонов о зачёте',
  words: ['банковский мост', 'грифоны', 'зачётка', 'сессия', 'студент', 'экзамен'],
  x: 515.87,
  y: -773.2,
  yaw: 319.7,
  cameraView: [0.15, 5.8, 0, -1, 1],
  clear: 7,
  note: 'Примета студентов соседнего экономического вуза: монетка грифону под лапу. Ставка растёт вместе с программой.',
  build(stage) {
    const student = stage.man({
      x: 0,
      z: -0.3,
      a: 0,
      top: '#2f7fd0',
      pants: '#23262e',
      hat: 'hood',
      height: 1.76,
    });
    stage.mesh(
      {
        man: student,
        hold: 'back',
      },
      (backpack) => {
        backpack.box(0, -0.25, -0.12, 0.36, 0.5, 0.22, linearColor('#e0701e'));
        backpack.box(0, -0.2, -0.25, 0.26, 0.24, 0.06, linearColor('#c05a14'));
      },
    );
    const grades = ['2', '3', '4', '5'];
    const gradeColors = ['#c8201c', '#d07a10', '#2a6fc0', '#1d8a3c'];
    const gradeSheets = grades.map((grade, i) => {
      const bone = stage.bone(HIDDEN_PLACE);
      stage.mesh(
        {
          bone,
        },
        (frame) => {
          frame.box(0, -0.03, -0.03, 1.42, 1, 0.05, linearColor('#1c2f5e'));
          frame.box(0, 0, -0.005, 1.34, 0.94, 0.012, linearColor('#f6f2e4'));
        },
      );
      stage.panel(
        {
          bone,
          z: 0.006,
          y: 0,
        },
        1.32,
        0.92,
        stage.paintTexture(328, 230, (ctx, width: number, height: number) => {
          ctx.fillStyle = '#f6f2e4';
          ctx.fillRect(0, 0, width, height);
          ctx.fillStyle = '#17181a';
          ctx.textAlign = 'center';
          ctx.font = '800 34px Arial';
          ctx.fillText('ВЫСШАЯ МАТЕМАТИКА', width / 2, 46, width * 0.92);
          ctx.fillStyle = gradeColors[i];
          ctx.font = '900 176px Arial';
          ctx.fillText(grade, width / 2, height - 20);
        }),
      );
      return bone;
    });
    const griffinEyes: Bone[] = [];
    for (const side of [-1, 1]) {
      for (let colorIndex = 0; colorIndex < 2; colorIndex++) {
        const bone = stage.bone(HIDDEN_PLACE);
        stage.mesh(
          {
            bone,
          },
          (eyes) => {
            for (const eyeSide of [-1, 1]) {
              addSphereShape(
                eyes,
                side * 1.6 + eyeSide * 0.09,
                2.145,
                -0.69,
                0.04,
                colorIndex ? [0.2, 1, 0.3, 0.95] : [1, 0.12, 0.05, 0.95],
                8,
              );
            }
          },
        );
        griffinEyes.push(bone);
      }
    }
    const coins: Bone[] = [];
    for (let i = 0; i < 30; i++) {
      const bone = stage.bone(HIDDEN_PLACE);
      stage.mesh(
        {
          bone,
        },
        (coin) =>
          coin.cylinder(
            0,
            0,
            0,
            [
              [0, 0],
              [0.075, 0],
              [0.075, 0.02],
              [0, 0.02],
            ],
            linearColor(i % 3 ? '#e8b830' : '#cfd4d8', 0.1),
            10,
          ),
      );
      coins.push(bone);
    }
    const sheetHoldPose = {
      handPoint: [-0.36, 1.74, 0.16],
      fingerDirection: [0, 0.15, -1],
      palmNormal: [0, 1, 0.15],
      elbowDirection: [-1, -0.6, 0.3],
    };
    const payments = [
      [2.4, 2],
      [6.2, 8],
      [10.4, 20],
    ];
    const pleaseBubble = createThoughtSign(stage, 'Ну пожалуйста', 2.5);
    const reactionBubbles = [
      createThoughtSign(stage, 'Мало', 1.3),
      createThoughtSign(stage, 'Ещё', 1.2),
      createThoughtSign(stage, 'Уже лучше', 2),
    ];
    const passedBubble = createThoughtSign(stage, 'Сдано!!!', 2);
    const onlyCreditBubble = createThoughtSign(
      stage,
      `\u042D\u0442\u043E \u0431\u044B\u043B
\u0442\u043E\u043B\u044C\u043A\u043E \u0437\u0430\u0447\u0451\u0442`,
      2.4,
    );
    return {
      tick(clock: number) {
        clock = loopTime(clock, 27);
        const time = Math.max(0, clock);
        const gradeIndex = time < 4 ? 0 : time < 8.2 ? 1 : time < 12.6 ? 2 : time < 19.6 ? 3 : 0;
        const joy = rampUpDown(time, 13.2, 13.6, 18.6, 19);
        const collapse = smoothStepPose(time, 20.4, 21.2) * (1 - smoothStepPose(time, 25, 26.2));
        const hopping = joy * Math.abs(Math.sin(time * 6));
        student.at(joy * 0.35 * Math.sin(time * 3), -0.35, joy > 0.1 ? (time - 13.2) * 220 * (time < 16.5 ? 1 : 0) : 0, hopping * 0.45);
        let pose = blendPoses(
          poseWithHands(
            {
              ...namedPoses.kneel,
              head: [-22, 0, 0],
              torso: [4 + 8 * Math.sin(time * 2), 0, 0],
            },
            sheetHoldPose,
            mirrorHandPose(sheetHoldPose),
          ),
          {
            rightGrip: sheetHoldPose,
            leftGrip: mirrorHandPose(sheetHoldPose),
            head: [-14, 0, 0],
            leftLeg: [20 * hopping, 8],
            rightLeg: [-10, 8],
            leftKnee: 50 * hopping,
          },
          joy,
        );
        for (const [payTime] of payments) {
          pose = blendPoses(
            pose,
            {
              ...namedPoses.kneel,
              rightArm: [60, -40, 0],
              leftGrip: mirrorHandPose(sheetHoldPose),
              rightElbow: 10,
              torso: [24, -14, 0],
            },
            rampUpDown(time, payTime - 0.4, payTime, payTime + 0.3, payTime + 0.8),
          );
        }
        student.pose(
          blendPoses(
            pose,
            {
              ...lyingPose,
              tilt: 80,
              dy: 0.12,
            },
            collapse,
          ),
        );
        const leftHand = student.hand('L');
        const rightHand = student.hand('R');
        const flipping = [4, 8.2, 12.6, 19.6].reduce(
          (strongest, flipTime) => Math.max(strongest, rampUpDown(time, flipTime - 0.18, flipTime, flipTime, flipTime + 0.18)),
          0,
        );
        gradeSheets.forEach((sheet, i) =>
          sheet.set(
            i == gradeIndex
              ? {
                  x:
                    collapse > 0.5
                      ? 0.2
                      : ((leftHand.x + rightHand.x) / 2) *
                          (1 -
                            Math.min(
                              1,
                              payments.reduce(
                                (strongest, [payTime]) =>
                                  Math.max(strongest, rampUpDown(time, payTime - 0.4, payTime, payTime + 0.3, payTime + 0.8)),
                                0,
                              ),
                            )) +
                        payments.reduce(
                          (strongest, [payTime]) =>
                            Math.max(strongest, rampUpDown(time, payTime - 0.4, payTime, payTime + 0.3, payTime + 0.8)),
                          0,
                        ) *
                          leftHand.x,
                  y: lerp(Math.max(leftHand.y, 1.1) + 0.02, 0.35, collapse),
                  z: 0 + 0.4 * collapse,
                  a: 0,
                  pitch: lerp(-8, -60, collapse),
                  roll: 4 * Math.sin(time * 3),
                  scale: [Math.max(0.03, 1 - flipping), 1, 1],
                }
              : HIDDEN_PLACE,
          ),
        );
        let coinIndex = 0;
        payments.forEach(([payTime, coinCount], waveIndex) => {
          for (let i = 0; i < coinCount; i++) {
            const flight = clampUnit((time - payTime - i * 0.05) / 0.8);
            const side = i % 2 ? 1 : -1;
            const x = side * (1.4 + 0.25 * legendNoise(coinIndex));
            const z = -0.5 + 0.3 * legendNoise(coinIndex + 50);
            if (flight >= 1 && time < 25) {
              coins[coinIndex].set({
                x,
                y: 0.93 + 0.02 * (coinIndex % 3),
                z: -0.75 - 0.3 * legendNoise(coinIndex + 20),
                a: coinIndex * 50,
              });
            } else {
              tossInArc(coins[coinIndex], [0, 1.5, -0.2], [x, 0.95, z - 0.4], flight, 0.7, {
                pitch: time * 700,
              });
            }
            coinIndex++;
          }
        });
        const isPassed = gradeIndex == 3;
        griffinEyes.forEach((eyes, i) => eyes.set((i % 2 == 1) == isPassed && clock >= 0 ? {} : HIDDEN_PLACE));
        pleaseBubble.show(-0.2, 2.5, 0.1, rampUpDown(time, 0.6, 0.9, 2.1, 2.3));
        reactionBubbles.forEach((bubble, i) =>
          bubble.show(
            i % 2 ? -1.35 : 1.35,
            3.3,
            -0.3,
            rampUpDown(time, [3.4, 7.4, 11.9][i], [3.6, 7.6, 12.1][i], [5.4, 9.6, 13][i], [5.7, 9.9, 13.3][i]),
          ),
        );
        passedBubble.show(0.1, 2.75 + hopping * 0.4, 0.1, joy);
        onlyCreditBubble.show(1.2, 3.3, -0.3, rampUpDown(time, 19.4, 19.7, 24.6, 25));
      },
    };
  },
};

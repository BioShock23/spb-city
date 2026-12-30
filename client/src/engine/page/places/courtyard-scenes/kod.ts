// @ts-nocheck
import { DEGREE, HIDDEN_PLACE, addSphereShape, createThoughtSign, linearColor, loopTime, rampUpDown } from '../scene-kit.ts';
import { clampNonNegative } from '../roadside-gags/kit.ts';
import { smoothStepPose } from '../../people/pose-math.ts';
import { blendPoses, makeWalkPose, namedPoses } from '../../people/pose-library.ts';
import { composePose, handPoses } from '../../people/hand-poses.ts';
import { clampUnit, lerp } from '../../../shared/math/scalar.ts';
import type { Scene } from '../scene-engine.ts';
import type { PropShape } from '../../../shared/geometry/prop-shape.ts';
import type { Stage } from '../scene-engine/stage.ts';

/** голубь из костей: тело, голова с клевком, крылья */
const createPigeon = (stage: Stage, breastColor = '#6f7884') => {
  const bodyBone = stage.bone();
  const headBone = stage.bone();
  const wingBones = [stage.bone(), stage.bone()];
  const featherColor = linearColor(breastColor);
  const wingColor = linearColor('#3a4048');
  const footColor = linearColor('#d86a4a');
  stage.mesh(
    {
      bone: bodyBone,
    },
    (painter: PropShape) => {
      addSphereShape(painter, 0, 0.2, 0, 0.11, featherColor, 10, 1, 0.95, 1.5);
      painter.box(0, 0.2, -0.23, 0.12, 0.03, 0.2, wingColor, 0.7, 1);
      for (const side of [-1, 1]) {
        painter.cylinder(
          side * 0.04,
          0,
          0.01,
          [
            [0.01, 0],
            [0.012, 0.13],
          ],
          footColor,
          5,
        );
        painter.box(side * 0.04, 0, 0.035, 0.045, 0.01, 0.08, footColor);
      }
    },
  );
  stage.mesh(
    {
      bone: headBone,
    },
    (painter: PropShape) => {
      addSphereShape(painter, 0, -0.02, 0, 0.065, linearColor('#3f7a68', 0.1), 8, 1.3);
      addSphereShape(painter, 0, 0.09, 0.02, 0.058, featherColor, 8);
      painter.cylinder(
        0,
        0.08,
        0.07,
        [
          [0.016, -0.01],
          [0.016, 0.012],
        ],
        linearColor('#22252a'),
        5,
        1,
        2.4,
      );
      for (const side of [-1, 1]) {
        addSphereShape(painter, side * 0.045, 0.105, 0.045, 0.014, [1, 0.35, 0.05, 0.1], 5);
      }
    },
  );
  wingBones.forEach((wingBone, wingIndex) =>
    stage.mesh(
      {
        bone: wingBone,
      },
      (painter) => {
        const side = wingIndex ? -1 : 1;
        painter.loft(
          [
            [
              [0, 0, 0.12],
              [0, 0.02, 0],
              [0, 0, -0.14],
            ],
            [
              [side * 0.16, 0.01, 0.1],
              [side * 0.16, 0.03, 0],
              [side * 0.16, 0.01, -0.16],
            ],
            [
              [side * 0.34, 0, 0.02],
              [side * 0.34, 0.01, -0.05],
              [side * 0.34, 0, -0.14],
            ],
          ],
          wingColor,
          1,
        );
      },
    ),
  );
  return {
    set(x: number, y: number, z: number, heading = 0, scale = 1, peck = 0, flap = null) {
      const radians = heading * DEGREE;
      const localPoint = (right: number, up: number, forward: number) => ({
        x: x + (right * Math.cos(radians) + forward * Math.sin(radians)) * scale,
        y: y + up * scale,
        z: z + (forward * Math.cos(radians) - right * Math.sin(radians)) * scale,
        a: -heading,
        scale,
      });
      bodyBone.set({
        x,
        y,
        z,
        a: -heading,
        scale,
      });
      headBone.set({
        ...localPoint(0, 0.33 - 0.16 * peck, 0.14 + 0.07 * peck),
        pitch: 70 * peck,
      });
      wingBones.forEach((wingBone, wingIndex) => {
        const side = wingIndex ? -1 : 1;
        wingBone.set(
          flap === null
            ? {
                ...localPoint(side * 0.1, 0.23, -0.02),
                roll: -side * 78,
                scale: scale * 0.75,
              }
            : {
                ...localPoint(side * 0.07, 0.27, 0),
                roll: side * (55 * Math.sin(flap)),
              },
        );
      });
    },
  };
};

export const kodScene: Scene = {
  id: 'kod',
  title: 'Код от двора знает только голубь',
  words: ['домофон', 'код', 'голубь', 'курьер', 'ворота', 'доставка', 'двор'],
  x: 1655,
  y: -1248.4,
  yaw: 119.8,
  cameraView: [0.3, 6.8, 0.2, -2, 1],
  size: 18,
  clear: 7,
  note: 'Навигатор привёл, клиент не отвечает, код сменили вчера. Местные в курсе, но молчат.',
  build(stage) {
    const wallOchre = linearColor('#c9a06a');
    const trimWhite = linearColor('#efe7d6');
    const ironBlack = linearColor('#1c2426');
    stage.mesh(
      {
        z: -4.8,
      },
      (painter) => {
        for (const side of [-1, 1]) {
          painter.box(side * 3.05, 0, 0.45, 2.7, 4.4, 1.05, wallOchre);
          painter.box(side * 3.05, 0, 0.5, 2.76, 0.6, 1.1, linearColor('#8d8578'));
          painter.box(side * 1.72, 0, 1, 0.2, 3, 0.1, trimWhite);
          painter.box(side * 3.2, 1.5, 1, 1.1, 1.6, 0.04, trimWhite);
          painter.box(side * 3.2, 1.6, 1.02, 0.9, 1.4, 0.03, [0.03, 0.04, 0.05, 0.3]);
        }
        painter.box(0, 3, 0.45, 3.5, 1.4, 1.05, wallOchre);
        painter.box(0, 3, 1, 3.6, 0.2, 0.1, trimWhite);
        painter.box(0, 4.4, 0.5, 9.1, 0.25, 1.3, trimWhite);
        painter.box(0, 0, 0.02, 3.5, 3, 0.04, linearColor('#141210'));
        painter.box(0, 0.012, 0.4, 3.4, 0.01, 0.9, linearColor('#2a2622'));
      },
    );
    const gateLeaves = [-1, 1].map((side) => {
      const gateBone = stage.bone({
        x: side * 1.62,
        z: -3.8499999999999996,
      });
      stage.mesh(
        {
          bone: gateBone,
        },
        (painter) => {
          for (let i = 0; i < 7; i++) {
            painter.box(-side * (0.1 + i * 0.24), 0.08, 0, 0.045, 2.6 + 0.02 * i * (6 - i), 0.045, ironBlack);
          }
          for (const barY of [0.2, 1.2, 2.5]) {
            painter.box(-side * 0.82, barY, 0, 1.6, 0.06, 0.05, ironBlack);
          }
        },
      );
      return gateBone;
    });
    stage.mesh(
      {
        x: 2.02,
        y: 1.05,
        z: -4.8 + 1.02,
      },
      (painter) => {
        painter.box(0, 0, 0, 0.52, 0.78, 0.08, linearColor('#8d949a', 0.1));
        painter.box(0, 0.56, 0.045, 0.4, 0.15, 0.01, [0.02, 0.06, 0.03, 0]);
        for (let i = 0; i < 9; i++) {
          painter.box(-0.13 + (i % 3) * 0.13, 0.1 + ((i / 3) | 0) * 0.14, 0.045, 0.1, 0.1, 0.02, linearColor('#e8e8e2'));
        }
        painter.box(0, -0.08, 0.1, 0.6, 0.04, 0.26, linearColor('#5c6066', 0.1));
      },
    );
    const redLamp = stage.bone(HIDDEN_PLACE);
    const greenLamp = stage.bone(HIDDEN_PLACE);
    stage.mesh(
      {
        bone: redLamp,
      },
      (painter) => painter.box(2.02, 1.62, -4.8 + 1.07, 0.38, 0.13, 0.02, [1, 0.08, 0.04, 0.95]),
    );
    stage.mesh(
      {
        bone: greenLamp,
      },
      (painter) => painter.box(2.02, 1.62, -4.8 + 1.07, 0.38, 0.13, 0.02, [0.1, 1, 0.2, 0.95]),
    );
    const courier = stage.man({
      x: 1.7,
      z: -2.9,
      a: 150,
      top: '#f2b705',
      pants: '#22252b',
      hat: 'cap',
      hatc: '#22252b',
      height: 1.8,
    });
    stage.mesh(
      {
        man: courier,
        hold: 'back',
      },
      (painter) => {
        const bagOrange = linearColor('#f28a1e');
        painter.box(0, -0.52, -0.16, 0.56, 0.6, 0.42, bagOrange);
        painter.box(0, 0.05, -0.16, 0.58, 0.04, 0.44, linearColor('#22252b'));
        for (const side of [-1, 1]) {
          painter.box(side * 0.13, -0.2, 0.27, 0.05, 0.42, 0.02, linearColor('#22252b'));
        }
      },
    );
    const unusedBone = stage.bone(HIDDEN_PLACE);
    const heroPigeon = createPigeon(stage);
    const pigeonFlock = [0, 1, 2, 3].map((i) => createPigeon(stage, ['#8a919b', '#4a5058', '#a89a8a', '#6f7884'][i]));
    const dizzyStars = [0, 1, 2, 3].map((i) => {
      const bone = stage.bone(HIDDEN_PLACE);
      stage.mesh(
        {
          bone,
        },
        (painter) => {
          const starYellow = [1, 0.85, 0.1, 0.95];
          painter.box(0, -0.09, 0, 0.05, 0.18, 0.03, starYellow);
          painter.box(0, -0.025, 0, 0.18, 0.05, 0.03, starYellow);
        },
      );
      return bone;
    });
    const wrongCodeBubble = createThoughtSign(stage, 'Не тот код', 2.1);
    const askCodeBubble = createThoughtSign(
      stage,
      `\u0423\u0432\u0430\u0436\u0430\u0435\u043C\u044B\u0439,
\u043A\u0430\u043A\u043E\u0439 \u043A\u043E\u0434?`,
      2.5,
    );
    const cooBubble = createThoughtSign(stage, 'Курлык', 1.6);
    const beepBubble = createThoughtSign(stage, 'ПИ-ПИ-ПИ', 2);
    const thanksBubble = createThoughtSign(stage, 'Спасибо…', 1.8);
    return {
      tick(time: number) {
        time = loopTime(time, 30);
        const clock = clampNonNegative(time);
        const gateOpen = smoothStepPose(clock, 16.2, 17.2) * (1 - smoothStepPose(clock, 20.3, 20.75));
        const slamShake = clock > 20.7 ? Math.exp(-(clock - 20.7) * 5) * 4 * Math.sin(clock * 50) : 0;
        gateLeaves.forEach((gateLeaf, i) =>
          gateLeaf.set({
            x: (i ? 1 : -1) * 1.62,
            z: -4.8 + 0.95,
            a: (i ? -1 : 1) * (74 * gateOpen + slamShake),
          }),
        );
        const isWrongCode = clock < 8.4 && clock % 2.6 > 1.7 && clock % 2.6 < 2.4;
        redLamp.set(isWrongCode || (clock > 21.4 && clock < 22.2) ? {} : HIDDEN_PLACE);
        greenLamp.set(clock > 15.9 && clock < 20.4 ? {} : HIDDEN_PLACE);
        const kneeGrip = {
          root: 1,
          handPoint: [-0.135, 0.8, 0.185],
          fingerDirection: [0.3, -0.7, 0.62],
          palmNormal: [0.1, -0.62, -0.78],
          elbowDirection: [-1, -0.1, -0.3],
        };
        const isTyping = clock < 8.4 && clock % 2.6 < 1.7;
        const turnToPigeon = smoothStepPose(clock, 8.6, 9.6);
        const goToGate = smoothStepPose(clock, 19.6, 20.6);
        const walkBack = smoothStepPose(clock, 24.6, 26.4);
        const courierX = lerp(lerp(lerp(1.75, 2.9, turnToPigeon), 0.2, goToGate), 1.75, walkBack);
        const courierZ = lerp(lerp(lerp(-3.1, -2.3, turnToPigeon), -3.3, goToGate), -3.1, walkBack);
        const knockback = clock > 20.6 ? Math.exp(-(clock - 20.6) * 1.3) : 0;
        courier
          .at(
            courierX,
            courierZ + (clock > 20.65 ? 0.55 * (1 - Math.exp(-(clock - 20.65) * 6)) * (1 - walkBack) : 0),
            clock < 8.6 ? 166 : clock < 19.4 ? -140 : clock < 24.6 ? 180 : walkBack < 1 ? 90 : 166,
          )
          .pose(
            clock < 8.6
              ? {
                  ...namedPoses.relax,
                  torso: [7, 0, 0],
                  head: [clock % 2.6 > 1.7 ? 16 : 4, 0, 0],
                  rightGrip: handPoses.to(
                    courier,
                    [
                      2.02 + 0.13 * Math.round(Math.sin(Math.floor(clock * 4.8) * 2.4)),
                      1.3 + 0.14 * Math.round(Math.cos(Math.floor(clock * 4.8) * 1.7)),
                      -4.8 + 1.02 + (isTyping ? 0.14 + 0.05 * Math.abs(Math.sin(clock * 15)) : 0.26),
                    ],
                    [0, 0.12, 1],
                    [0.25, -1, 0.12],
                    [-0.6, -1, -0.3],
                  ),
                }
              : clock < 19.4
                ? clock < 16
                  ? composePose(
                      {
                        torso: [34, 0, 0],
                        head: [6, 0, 0],
                        leftKnee: 22,
                        rightKnee: 22,
                        leftLeg: [14, 4],
                        rightLeg: [10, 4],
                      },
                      kneeGrip,
                      handPoses.toLeftHand(kneeGrip),
                    )
                  : {
                      ...namedPoses.relax,
                      head: [-6, 0, 0],
                    }
                : clock < 20.6
                  ? makeWalkPose(clock * 2.2, 1.3)
                  : clock < 24.6
                    ? blendPoses(
                        clock > 21.6
                          ? composePose(
                              {
                                ...namedPoses.relax,
                                head: [18, 0, 0],
                              },
                              handPoses.handOnHead,
                            )
                          : namedPoses.relax,
                        composePose(
                          {
                            tilt: -14,
                            head: [-20, 0, 0],
                            leftLeg: [8, 4],
                            rightLeg: [-6, 4],
                          },
                          handPoses.stopHand,
                          handPoses.toLeftHand(handPoses.stopHand),
                        ),
                        knockback,
                      )
                    : walkBack < 1
                      ? makeWalkPose(clock * 1.4, 0.9)
                      : {
                          ...namedPoses.relax,
                        },
          );
        dizzyStars.forEach((star, i) =>
          star.set(
            clock > 20.7 && clock < 23
              ? {
                  x: courierX + Math.cos(clock * 5 + (i * Math.PI) / 2) * 0.34,
                  y: 1.98,
                  z: courierZ + 0.55 + Math.sin(clock * 5 + (i * Math.PI) / 2) * 0.34,
                  a: 40 * i,
                  roll: clock * 200,
                  scale: 1.1,
                }
              : HIDDEN_PLACE,
          ),
        );
        const pigeonSize = 1.65;
        const hopOut = smoothStepPose(clock, 6.4, 8.8);
        const flyToKeypad = clampUnit((clock - 12.6) / 1.2);
        const flyDown = clampUnit((clock - 16.4) / 0.9);
        const walkThrough = clampUnit((clock - 17.4) / 2.4);
        const comeBack = clampUnit((clock - 24.4) / 3.6);
        let pigeonX = lerp(-1.2, 2, hopOut);
        let pigeonY = 0;
        let pigeonZ = lerp(-1.2, -1.6, hopOut);
        let pigeonHeading = clock < 6.4 ? 60 : clock < 8.8 ? 95 : 170;
        let peck = clock < 6.4 ? rampUpDown(clock % 1.8, 0.2, 0.45, 0.55, 0.8) : 0;
        let flap = null;
        const keypadX = 2.02;
        const keypadY = 1.01;
        const keypadZ = -4.8 + 1.14;
        if (flyToKeypad > 0) {
          const eased = flyToKeypad * flyToKeypad * (3 - 2 * flyToKeypad);
          pigeonX = lerp(2, keypadX, eased);
          pigeonY = keypadY * eased + 0.5 * Math.sin(eased * Math.PI);
          pigeonZ = lerp(-1.6, keypadZ, eased);
          pigeonHeading = 180;
          if (flyToKeypad < 1) {
            flap = clock * 34;
          } else {
            peck = clock < 15.8 ? rampUpDown((clock - 13.9) % 0.45, 0.05, 0.15, 0.2, 0.35) * (clock > 13.9 ? 1 : 0) * 0.55 : 0;
          }
        }
        if (flyDown > 0) {
          const eased = flyDown * flyDown * (3 - 2 * flyDown);
          pigeonX = lerp(keypadX, 0.4, eased);
          pigeonY = keypadY * (1 - eased) + 0.25 * Math.sin(eased * Math.PI);
          pigeonZ = lerp(keypadZ, -2.6, eased);
          pigeonHeading = -60;
          if (flyDown < 1) {
            flap = clock * 34;
          }
        }
        if (walkThrough > 0) {
          pigeonX = lerp(0.4, 0, walkThrough);
          pigeonZ = lerp(-2.6, -4.8 + 0.15, walkThrough);
          pigeonY = 0;
          pigeonHeading = 180;
        }
        let pigeonScale = pigeonSize;
        if (walkThrough >= 1) {
          pigeonScale = comeBack > 0 ? pigeonSize : 0.0001;
          pigeonX = 0;
          pigeonZ = -4.8 + 0.15;
          if (comeBack > 0) {
            pigeonX = lerp(0.12, -1.2, smoothStepPose(comeBack, 0.3, 1));
            pigeonZ = lerp(-4.8 + 0.15, -1.2, comeBack);
            pigeonHeading = comeBack < 1 ? -30 : 60;
          }
        }
        const isHopping = (clock > 6.4 && clock < 8.8) || (walkThrough > 0 && walkThrough < 1) || (comeBack > 0 && comeBack < 1);
        heroPigeon.set(
          pigeonX,
          pigeonY + (isHopping ? 0.02 * Math.abs(Math.sin(clock * 16)) : 0),
          pigeonZ,
          pigeonHeading,
          pigeonScale,
          isHopping ? 0.25 + 0.25 * Math.sin(clock * 16) : peck,
          flap,
        );
        pigeonFlock.forEach((pigeon, i) => {
          const scare = rampUpDown(clock, 20.55, 20.7, 21.6, 22.4);
          const flockX = [-2.6, -3.3, 3.6, -2][i];
          const flockZ = [-0.6, -2, -0.8, -2.4][i];
          pigeon.set(
            flockX,
            scare * 1.5 * (1 + ((0.3 * i) % 1)),
            flockZ,
            [40, 100, -70, 150][i] + clock * (scare > 0 ? 60 : 0),
            1.4,
            rampUpDown((clock + i * 0.7) % 2.1, 0.2, 0.4, 0.5, 0.8),
            scare > 0.03 ? clock * 36 + i : null,
          );
        });
        wrongCodeBubble.show(1.6, 2.1, -2.6, 1.1 * (rampUpDown(clock, 2, 2.2, 3.6, 3.9) + rampUpDown(clock, 4.8, 5, 6.4, 6.7)));
        askCodeBubble.show(2.9, 2, -2, 1.05 * rampUpDown(clock, 9.6, 9.9, 12.3, 12.6));
        cooBubble.show(1.9, 0.85, -1.3, 1.1 * (rampUpDown(clock, 11, 11.2, 12.4, 12.6) + rampUpDown(clock, 17.5, 17.7, 19.2, 19.4) * 0));
        beepBubble.show(1.9, 2, -4.8 + 1.6, 1.05 * rampUpDown(clock, 14, 14.2, 15.8, 16.1));
        thanksBubble.show(0.2, 2.15, -2.6, 1.1 * rampUpDown(clock, 22, 22.3, 24.2, 24.6));
      },
    };
  },
};

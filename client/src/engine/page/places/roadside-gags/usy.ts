// @ts-nocheck
import { DEGREE, HIDDEN_PLACE, addTubePath, createThoughtSign, linearColor, loopTime, rampUpDown } from '../scene-kit.ts';
import { TAU, addWheel, clampNonNegative, createStretchRod, twoHandShaftGrip } from './kit.ts';
import { smoothStepPose } from '../../people/pose-math.ts';
import { blendPoses, namedPoses } from '../../people/pose-library.ts';
import { composePose, handPoses } from '../../people/hand-poses.ts';
import { lerp } from '../../../shared/math/scalar.ts';
import type { Scene } from '../scene-engine.ts';

export const usyScene: Scene = {
  id: 'usy',
  title: 'Троллейбус: рога на удочку',
  words: ['троллейбус', 'рога', 'усы', 'удочка', 'водитель', 'балтийский вокзал', 'провода'],
  x: -761,
  y: -3466,
  yaw: 180,
  cameraView: [-0.6, 14, -0.6, 0, 5],
  size: 30,
  clear: 12,
  near: 55,
  r: 34,
  note: 'Рога слетели. По инструкции их ставят на место, про наживку там ничего не сказано.',
  build(stage) {
    const trolleyBlue = linearColor('#1f6fb5', 0.1);
    const trolleyWhite = linearColor('#eef0ea', 0.1);
    const glass = [0.02, 0.03, 0.04, 0.3];
    const dark = linearColor('#22252a');
    const trolleybusBone = stage.bone();
    const cabinLightBone = stage.bone(HIDDEN_PLACE);
    stage.mesh(
      {
        bone: trolleybusBone,
      },
      (painter) => {
        painter.box(0, 0.36, 0, 10.4, 0.95, 2.4, trolleyBlue);
        painter.box(0, 1.31, 0, 10.4, 0.14, 2.44, trolleyWhite);
        painter.box(0, 1.45, 0, 10.3, 1.15, 2.34, glass);
        painter.box(0, 2.6, 0, 10.4, 0.42, 2.4, trolleyWhite, 0.99, 0.94);
        painter.box(1, 3.02, 0, 4.4, 0.22, 1.3, linearColor('#c9cdc8'));
        for (const x of [-5.1, -3.4, -1.7, 0, 1.7, 3.4, 5.1]) {
          for (const side of [-1, 1]) {
            painter.box(x, 1.4, side * 1.18, 0.12, 1.25, 0.05, trolleyWhite);
          }
        }
        for (const x of [-3.3, 3.2]) {
          for (const side of [-1, 1]) {
            addWheel(painter, x, 0.48, side * 1.06, 0.48, 0.3);
          }
        }
        for (const side of [-1, 1]) {
          painter.box(-5.21, 0.75, side * 0.85, 0.03, 0.2, 0.34, [1, 0.95, 0.8, 0.8]);
          painter.box(5.21, 0.8, side * 0.95, 0.03, 0.3, 0.18, [0.9, 0.05, 0.03, 0.8]);
        }
        for (const doorX of [-4.2, 0.3]) {
          painter.box(doorX, 0.45, 1.215, 1.15, 2, 0.03, dark);
          for (const leafOffset of [-0.28, 0.28]) {
            painter.box(doorX + leafOffset, 0.6, 1.24, 0.5, 1.7, 0.01, glass);
          }
        }
        painter.box(-5.2, 2.62, 0, 0.05, 0.32, 1.5, dark);
        addTubePath(
          painter,
          [
            [1.6, 3.2, -0.3],
            [1.6, 3.45, -0.3],
          ],
          0.09,
          dark,
        );
        addTubePath(
          painter,
          [
            [1.6, 3.2, 0.3],
            [1.6, 3.45, 0.3],
          ],
          0.09,
          dark,
        );
      },
    );
    const routeSignTexture = stage.paintTexture(330, 70, (ctx, canvasWidth: number, canvasHeight: number) => {
      ctx.fillStyle = '#101114';
      ctx.fillRect(0, 0, canvasWidth, canvasHeight);
      ctx.fillStyle = '#ffb52e';
      ctx.font = '800 52px Arial';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('17  В ПАРК', canvasWidth / 2, canvasHeight / 2 + 3);
    });
    stage.panel(
      {
        bone: trolleybusBone,
        x: -2,
        y: 2.63,
        z: 1.2,
        glow: 0.9,
      },
      1.9,
      0.38,
      routeSignTexture,
    );
    stage.mesh(
      {
        bone: cabinLightBone,
      },
      (painter) => {
        for (const x of [-4.25, -2.55, -0.85, 0.85, 2.55, 4.25]) {
          painter.box(x, 1.5, 1.185, 1.5, 1, 0.02, [1, 0.82, 0.45, 0.8]);
        }
      },
    );
    stage.mesh({}, (painter) => {
      for (const x of [-9, 9]) {
        painter.cylinder(
          x,
          0,
          -1.9,
          [
            [0.16, 0],
            [0.13, 0.3],
            [0.09, 6.4],
          ],
          linearColor('#4a5a55'),
          8,
        );
        addTubePath(
          painter,
          [
            [x, 6.2, -1.9],
            [x, 6.05, 0.5],
          ],
          0.04,
          linearColor('#4a5a55'),
          5,
        );
      }
      for (const z of [-0.3, 0.3]) {
        addTubePath(
          painter,
          [
            [-13, 5.75 + 0.28, z],
            [-9, 5.75 + 0.08, z],
            [0, 5.75, z],
            [9, 5.75 + 0.08, z],
            [13, 5.75 + 0.28, z],
          ],
          0.022,
          linearColor('#17181a'),
          5,
        );
      }
    });
    const trolleyPoles = [-0.3, 0.3].map((z) => {
      const bone = stage.bone();
      stage.mesh(
        {
          bone,
        },
        (painter) => {
          addTubePath(
            painter,
            [
              [0, 0, 0],
              [6, 0, 0],
            ],
            [0.045, 0.03],
            linearColor('#c9b23a', 0.1),
            6,
          );
          painter.box(6.05, -0.05, 0, 0.25, 0.14, 0.1, linearColor('#b5602a', 0.1));
        },
      );
      return bone;
    });
    const driver = stage.man({
      x: -1.2,
      z: 0.1,
      a: 90,
      y: 3.02,
      level: 3,
      top: '#2a5a8a',
      pants: '#22252b',
      hat: 'cap',
      hatc: '#1c2b4a',
      vest: '#ff6a13',
      stripe: '#e8e8e0',
      beard: 1,
      fat: 0.3,
      rightHandPose: 1,
      leftHandPose: 1,
      solid: false,
    });
    const rodBone = stage.bone();
    const fishingLine = createStretchRod(stage, 0.012, [0.95, 0.95, 0.9, 2], 4);
    const bootBone = stage.bone(HIDDEN_PLACE);
    stage.mesh(
      {
        bone: rodBone,
      },
      (painter) => {
        painter.cylinder(
          0,
          -0.4,
          0,
          [
            [0.025, 0],
            [0.022, 0.4],
            [0.01, 3],
          ],
          linearColor('#8a4a1c'),
          6,
        );
        addTubePath(
          painter,
          [
            [0, 0.1, -0.05],
            [0, 0.1, 0.06],
          ],
          0.07,
          linearColor('#c9ced3', 0.1),
          8,
        );
      },
    );
    stage.mesh(
      {
        bone: bootBone,
      },
      (painter) => {
        painter.cylinder(
          0,
          -0.62,
          0,
          [
            [0.1, 0],
            [0.1, 0.6],
          ],
          linearColor('#3a5a2a', 0.1),
          9,
        );
        painter.box(0, -0.66, 0.09, 0.2, 0.13, 0.36, linearColor('#3a5a2a', 0.1));
      },
    );
    const sparks = [0, 1, 2, 3, 4, 5, 6].map((i) => {
      const bone = stage.bone(HIDDEN_PLACE);
      stage.mesh(
        {
          bone,
        },
        (painter) => {
          const sparkColor = [1, 0.9, 0.35, 0.95];
          painter.box(0, -0.09, 0, 0.035, 0.18, 0.035, sparkColor);
          painter.box(-0.09, -0.017, 0, 0.18, 0.035, 0.035, sparkColor);
        },
      );
      return bone;
    });
    const flashBone = stage.bone(HIDDEN_PLACE);
    stage.mesh(
      {
        bone: flashBone,
      },
      (painter) => {
        for (let i = 0; i < 9; i++) {
          const angle = (i / 9) * TAU;
          addTubePath(
            painter,
            [
              [0, 0, 0],
              [Math.cos(angle) * 0.75, Math.sin(angle) * 0.75, 0],
            ],
            [0.09, 0.01],
            [0.75, 0.9, 1, 0.95],
            4,
          );
        }
      },
    );
    const passengers = ([
      ['#c8302a', 1, -4.6, 2.7],
      ['#5a6a3a', 0, -3.4, 3.1],
      ['#7a5a9a', 1, -2.2, 2.8],
      ['#8a8f98', 0, 3.6, 2.9],
      ['#e0a81e', 1, 4.6, 2.6],
    ] as [string, number, number, number][]).map(([topColor, isFemale, x, z], i) =>
      stage.man({
        x,
        z,
        a: 180 + x * 4,
        isFemale,
        top: topColor,
        pants: '#2b2e36',
        hat: i == 0 ? 'beanie' : i == 1 ? 'cap' : 'none',
        hatc: '#f2ece0',
        fat: i % 2 ? 0.4 : 0.1,
        skirt: i == 0 ? 1 : 0,
        phone: i == 4 ? 1 : 0,
        hair: ['#dddddd', '#3a2414', '#c8a050', '#2a1a10', '#6a3a1c'][i],
      }),
    );
    const biteBubble = createThoughtSign(stage, 'Клюёт!', 1.8);
    const bootBubble = createThoughtSign(stage, 'Сапог…', 1.7);
    const hookItBubble = createThoughtSign(stage, 'Подсекай!', 2.2);
    const letsGoBubble = createThoughtSign(stage, 'Поехали!', 2.1);
    return {
      tick(time: number) {
        time = loopTime(time, 27);
        const clock = clampNonNegative(time);
        const powerOnTime = 17;
        const departed = smoothStepPose(clock, 23.2, 24);
        const driveOffset =
          (clock > powerOnTime + 1 ? 0.9 * smoothStepPose(clock, 18.4, 22.6) : 0) * (1 - smoothStepPose(clock, 24.6, 26.6));
        const jerk = rampUpDown(clock, 22.8, 23, 23.2, 23.6) * Math.sin(clock * 50) * 0.04;
        trolleybusBone.set({
          x: -driveOffset,
          y: jerk,
        });
        cabinLightBone.set(
          clock > powerOnTime && clock < 23.1 && !(clock < 17.7 && Math.sin(clock * 46) > 0)
            ? {
                x: -driveOffset,
              }
            : HIDDEN_PLACE,
        );
        const polesOnWire = smoothStepPose(clock, 14.6, 16.8) * (1 - smoothStepPose(clock, 23.1, 23.6));
        const swingTime = clock < 24 ? clock : clock - 27;
        const swingDamping = clock > 23 ? Math.exp(-(clock - 23.4) * 0.35) : Math.exp(-(clock + 3.6) * 0.35);
        const wirePitch = 22;
        const swayPitch = 40 + 13 * swingDamping * Math.sin(swingTime * 3.3);
        const poleShake = rampUpDown(clock, 13.2, 13.8, 14.4, 14.9) * 7 * Math.sin(clock * 22);
        const rightPolePitch = lerp(swayPitch, wirePitch, polesOnWire) + poleShake;
        const rightPoleYaw = lerp(24 * swingDamping * Math.sin(swingTime * 2.1) + 10, 0, polesOnWire);
        const poleBase = [1.6 - driveOffset, 3.45, 0.3];
        const poleTip = [
          poleBase[0] + 6 * Math.cos(rightPolePitch * DEGREE) * Math.cos(rightPoleYaw * DEGREE),
          poleBase[1] + 6 * Math.sin(rightPolePitch * DEGREE),
          poleBase[2] + 6 * Math.cos(rightPolePitch * DEGREE) * Math.sin(rightPoleYaw * DEGREE),
        ];
        trolleyPoles[0].set({
          x: 1.6 - driveOffset,
          y: 3.45,
          z: -0.3,
          roll: wirePitch,
        });
        trolleyPoles[1].set({
          x: poleBase[0],
          y: poleBase[1],
          z: poleBase[2],
          roll: rightPolePitch,
          a: rightPoleYaw,
        });
        const firstCast = rampUpDown(clock, 2, 2.7, 3, 3.3);
        const secondCast = rampUpDown(clock, 10.2, 10.9, 11.2, 11.5);
        const fishing = smoothStepPose(clock, 5, 6.4) * (1 - smoothStepPose(clock, 8.8, 9.6));
        const hookAttempt = rampUpDown(clock, 12, 12.6, 16, 16.8);
        const rodAngle = lerp(
          lerp(lerp(38, -30, firstCast + secondCast), 4, fishing),
          -12 + 5 * Math.sin(clock * 18) * (clock < 16 ? 1 : 0),
          hookAttempt,
        );
        const driverX = -1.2 - driveOffset + ((clock > 8.8 && clock < 9.8) as boolean, 0);
        const castSwing = firstCast + secondCast;
        const cheer = smoothStepPose(clock, 17, 17.3) * (1 - smoothStepPose(clock, 22.5, 22.8));
        const heldRodAngle = lerp(rodAngle, 20, cheer);
        const rodGripPoint = (angle: number, handPoint: number[]) => [
          handPoint[0],
          handPoint[1] - 0.34 * Math.cos(angle * DEGREE),
          handPoint[2] - 0.34 * Math.sin(angle * DEGREE),
        ];
        const lowerHand = [
          -0.05,
          lerp(lerp(1.26, 1.62, castSwing), 1.34, hookAttempt),
          lerp(lerp(0.4, 0.26, castSwing), 0.36, hookAttempt),
        ];
        const raisedHand = [-0.3, 2 + 0.05 * Math.sin(clock * 9), 0.16];
        driver.at(driverX, 0.1, 90, 3.24).pose(
          blendPoses(
            {
              ...twoHandShaftGrip(lowerHand, rodGripPoint(rodAngle, lowerHand)),
              torso: [lerp(8, -16, Math.max(hookAttempt, castSwing)), 0, 0],
              leftLeg: [18, 6],
              rightLeg: [-16, 6],
              leftKnee: lerp(12, 34, hookAttempt),
              rightKnee: 14,
              head: [lerp(4, -22, hookAttempt), 0, 0],
            },
            {
              ...namedPoses.relax,
              head: [-10, 0, 0],
              rightGrip: twoHandShaftGrip(raisedHand, rodGripPoint(20, raisedHand)).rightGrip,
              leftGrip: {
                ...handPoses.toLeftHand(handPoses.raisedFist),
                handPoint: [0.36, 1.8 + 0.07 * Math.sin(clock * 9 + 2), 0.1],
              },
            },
            cheer,
          ),
        );
        const rightHand = driver.hand('R');
        const rodTransform = {
          x: rightHand.x,
          y: rightHand.y,
          z: rightHand.z,
          a: -90,
          pitch: heldRodAngle,
        };
        rodBone.set(rodTransform);
        const rodRad = rodTransform.pitch * DEGREE;
        const rodTip = [rightHand.x + 2.6 * Math.sin(rodRad), rightHand.y + 2.6 * Math.cos(rodRad), rightHand.z];
        let hookPoint;
        if (clock < 3) {
          hookPoint = [rodTip[0] + 0.1 * Math.sin(clock * 3), rodTip[1] - 1, rodTip[2]];
        } else if (clock < 9.8) {
          const cast = smoothStepPose(clock, 3, 3.9);
          hookPoint = [
            lerp(rodTip[0], 5.6, cast * (1 - fishing)),
            lerp(rodTip[1] - 1, lerp(0.75, rodTip[1] - 1.5, fishing), cast),
            lerp(rodTip[2], lerp(1.9, 0.4, fishing), cast),
          ];
          hookPoint[0] = lerp(hookPoint[0], rodTip[0] + 0.35 * Math.sin(clock * 2.6), fishing);
        } else if (clock < 11.2) {
          hookPoint = [rodTip[0] + 0.1 * Math.sin(clock * 3), rodTip[1] - 1, rodTip[2]];
        } else if (clock < 17) {
          const toPole = smoothStepPose(clock, 11.2, 12);
          hookPoint = [
            lerp(rodTip[0], poleTip[0], toPole),
            lerp(rodTip[1] - 1, poleTip[1], toPole) + Math.sin(toPole * Math.PI) * 0.6,
            lerp(rodTip[2], poleTip[2], toPole),
          ];
        } else {
          hookPoint = null;
        }
        if (hookPoint) {
          fishingLine(rodTip, hookPoint);
        } else {
          fishingLine();
        }
        bootBone.set(
          clock > 4.6 && clock < 9.7 && hookPoint
            ? {
                x: hookPoint[0],
                y: hookPoint[1],
                z: hookPoint[2],
                roll: 20 * Math.sin(clock * 2.6) * fishing,
                scale: 1.25 * (1 - smoothStepPose(clock, 9.3, 9.7)),
                a: clock * 40,
              }
            : HIDDEN_PLACE,
        );
        const sinceHooked = clock - 16.8;
        const flashAmount = rampUpDown(clock, 16.7, 16.8, 16.95, 17.25) + rampUpDown(clock, 23, 23.1, 23.2, 23.5);
        flashBone.set(
          flashAmount > 0.02
            ? {
                x: poleTip[0],
                y: poleTip[1],
                z: poleTip[2] + 0.15,
                scale: 1.2 * flashAmount,
                roll: clock * 300,
              }
            : HIDDEN_PLACE,
        );
        sparks.forEach((spark, i) => {
          const age =
            clock > 23 && clock < 24.4 ? clock - 23.05 : clock > 16.8 && clock < 18 ? sinceHooked : ((clock * 1.3 + i * 0.7) % 4.6) - 3.6;
          const t = age - i * 0.02;
          spark.set(
            t > 0 && t < 0.95
              ? {
                  x: 6.9 - driveOffset + Math.cos(i * 2.1) * t * 1.5,
                  y: 5.75 + (1.6 + (i % 3) * 0.5) * t - 4.9 * t * t,
                  z: 0.3 + Math.sin(i * 2.4) * t * 1.3,
                  scale: 1 - t * 0.7,
                  roll: t * 400,
                }
              : HIDDEN_PLACE,
          );
        });
        const applause = rampUpDown(clock, 17.2, 17.6, 20, 20.8);
        passengers.forEach((passenger, i) =>
          passenger.pose(
            applause > 0.1
              ? blendPoses(
                  namedPoses.up,
                  {
                    ...namedPoses.hands,
                    leftArm: [150 + 18 * Math.sin(clock * 9 + i), 24, 0],
                    rightArm: [150 - 18 * Math.sin(clock * 9 + i), 24, 0],
                  },
                  applause,
                )
              : i == 1
                ? {
                    ...namedPoses.crossed,
                    head: [-34, 0, 0],
                  }
                : i == 3
                  ? composePose(
                      {
                        ...namedPoses.up,
                        head: [-26, 0, 0],
                      },
                      handPoses.shadeEyes,
                    )
                  : i == 4
                    ? composePose(
                        {
                          ...namedPoses.up,
                          torso: [-10, 0, 0],
                          head: [-18, 0, 0],
                        },
                        handPoses.shiftGrip(handPoses.cameraGripRight, 0, 0.12, -0.02),
                        handPoses.shiftGrip(handPoses.cameraGripLeft, 0, 0.12, -0.02),
                      )
                    : {
                        ...namedPoses.up,
                        head: [-38, 14 * Math.sin(clock + i), 0],
                      },
          ),
        );
        biteBubble.show(-1.2, 5.35, 0.4, 1.4 * rampUpDown(clock, 4.2, 4.5, 5.6, 5.9));
        bootBubble.show(-1.4, 5.35, 0.4, 1.4 * rampUpDown(clock, 6.5, 6.8, 8.6, 9));
        hookItBubble.show(-3.4, 2.1, 3.1, 1.4 * rampUpDown(clock, 12.2, 12.5, 15.4, 15.8));
        letsGoBubble.show(-1.4, 5.35, 0.4, 1.4 * rampUpDown(clock, 17.6, 17.9, 20.6, 21));
      },
    };
  },
};

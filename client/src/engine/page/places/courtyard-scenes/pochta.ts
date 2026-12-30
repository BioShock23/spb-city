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
import { clampNonNegative } from '../roadside-gags/kit.ts';
import { mirroredRaisedGrips } from '../roadside-gags.ts';
import { composePose, handPoses } from '../../people/hand-poses.ts';
import { smoothStepPose } from '../../people/pose-math.ts';
import { blendPoses, makeWalkPose, namedPoses } from '../../people/pose-library.ts';
import { clampUnit, lerp } from '../../../shared/math/scalar.ts';
import type { Scene } from '../scene-engine.ts';
import type { Bone } from '../scene-engine/stage.ts';
import type { Grip } from '../../people/pose-library.ts';

export const pochtaScene: Scene = {
  id: 'pochta',
  title: 'Интернет ловит только у ящика',
  words: ['интернет', 'связь', 'почтовый ящик', 'письмо', 'вайфай', 'глушат', 'телефон'],
  x: 1470,
  y: -955,
  yaw: 180,
  cameraView: [0, 9.6, 0, 0, 4],
  size: 20,
  clear: 8,
  note: 'Две полоски связи есть только у почтового ящика. Он и сам не знал, что умеет.',
  build(stage) {
    const boxBlue = linearColor('#2360b8', 0.1);
    const trimWhite = linearColor('#f4f4f0');
    const mailboxBone = stage.bone();
    stage.mesh({}, (painter) => {
      painter.box(0, 0, 0, 0.7, 0.1, 0.5, linearColor('#6a6c70'));
      painter.box(0, 0.1, 0, 0.12, 0.75, 0.12, linearColor('#4a4e55', 0.1));
    });
    stage.mesh(
      {
        bone: mailboxBone,
      },
      (painter) => {
        painter.box(0, 0.8, 0, 0.78, 0.95, 0.5, boxBlue);
        painter.box(0, 1.75, 0, 0.86, 0.09, 0.58, linearColor('#1a4a94', 0.1), 0.9, 0.85);
        painter.box(0, 1.5, 0.255, 0.5, 0.05, 0.03, linearColor('#101418'));
        painter.box(0, 1.56, 0.27, 0.56, 0.04, 0.07, trimWhite);
      },
    );
    addSignPanel(
      stage,
      {
        bone: mailboxBone,
        y: 1.02,
        z: 0.262,
      },
      0.62,
      0.34,
      'ПИСЬМА',
      {
        background: '#f4f4f0',
        textColor: '#2360b8',
      },
    );
    const signalIcons = ['#3ad05a', '#e8231a'].map((color) =>
      [0, 1, 2, 3].map((bar) => {
        const bone = stage.bone(HIDDEN_PLACE);
        stage.mesh(
          {
            bone,
          },
          (painter) => {
            const glowColor = [...linearColor(color).slice(0, 3), 0.95];
            if (!bar) {
              return addSphereShape(painter, 0, 0, 0, 0.17, glowColor, 10);
            }
            const arcPoints = [];
            for (let i = 0; i <= 12; i++) {
              const angle = (45 + i * 7.5) * DEGREE;
              arcPoints.push([Math.cos(angle) * bar * 0.42, Math.sin(angle) * bar * 0.42, 0]);
            }
            addTubePath(painter, arcPoints, 0.085, glowColor, 6);
          },
        );
        return bone;
      }),
    );
    const crowd = [
      [0, 0, 0, 0, 0],
      [-1.25, 0.35, 30, 1, 0],
      [1.2, 0.45, -30, 0, 0],
      [-2.3, 0.1, 50, 0, 0],
      [2.3, 0.2, -50, 1, 0],
      [-3.3, 0.6, 60, 1, 0],
      [3.4, 0.7, -60, 0, 0],
    ].map(([x, z, heading, isWoman], i) => ({
      x,
      z,
      a: heading,
      man: stage.man({
        x,
        z,
        a: heading,
        isFemale: isWoman,
        height: [1.7, 1.64, 1.86, 1.78, 1.6, 1.68, 1.74][i],
        top: ['#e8a81e', '#e0467a', '#3a7a4a', '#2f5bb7', '#7a5a9a', '#e8502a', '#5a7a9a'][i],
        wear: (['tee', 'puff', 'plaid', 'zip', 'coat', 'knit', 'shirt'] as const)[i],
        pants: '#2b2e36',
        hat: (['none', 'beanie', 'none', 'cap', 'none', 'platok', 'kepka'] as const)[i],
        hatc: '#f2ece0',
        hair: ['#3a2414', '#c8a050', '#22252b', '#8a8f98', '#6a3a1c', '#dddddd', '#3a2414'][i],
        long: isWoman,
        beard: i == 2,
        rightHandPose: 2,
        solid: i > 0,
      }),
    }));
    crowd.forEach(({ man }) =>
      handPoses.attachToHand(stage, man, 0, {}, (painter) => {
        painter.box(0.03, -0.185, 0, 0.014, 0.2, 0.095, linearColor('#101114', 0.1));
        painter.box(0.038, -0.175, 0, 0.004, 0.18, 0.083, [0.55, 0.8, 1, 0.95]);
        painter.box(0.021, -0.17, 0.022, 0.006, 0.035, 0.035, linearColor('#c9ced3', 0.1));
      }),
    );
    const kid = stage.man({
      x: 2.3,
      z: 0.2,
      a: -50,
      height: 1.3,
      top: '#7ad03a',
      pants: '#2f5bb7',
      hat: 'cap',
      hatc: '#e8502a',
      solid: false,
    });
    const tabletBone = stage.bone();
    stage.mesh(
      {
        bone: tabletBone,
      },
      (painter) => {
        painter.box(0, 0, 0, 0.24, 0.34, 0.02, linearColor('#101114', 0.1));
        painter.box(0, 0.02, 0.012, 0.21, 0.29, 0.004, [0.55, 0.8, 1, 0.95]);
      },
    );
    const granny = stage.man({
      x: 7,
      z: 1.5,
      a: -90,
      isFemale: 1,
      height: 1.56,
      wear: 'coat',
      top: '#8a4a6a',
      coat: 1,
      skirt: 1,
      hat: 'platok',
      hatc: '#f2c81e',
      hair: '#dddddd',
      fat: 0.7,
      solid: false,
    });
    const letterBone = stage.bone(HIDDEN_PLACE);
    const replyBone = stage.bone(HIDDEN_PLACE);
    for (const [bone, color] of [
      [letterBone, '#f4eeda'],
      [replyBone, '#ffffff'],
    ] as [Bone, string][]) {
      stage.mesh(
        {
          bone,
        },
        (painter) => {
          painter.box(0, -0.14, 0, 0.44, 0.28, 0.015, linearColor(color));
          addTubePath(
            painter,
            [
              [-0.21, 0.13, 0.012],
              [0, -0.02, 0.014],
              [0.21, 0.13, 0.012],
            ],
            0.009,
            linearColor('#c8302a'),
            4,
          );
          painter.box(0.15, 0.05, 0.012, 0.07, 0.07, 0.004, linearColor('#2f6fd0'));
        },
      );
    }
    const leftBubble = createThoughtSign(stage, 'Левее!', 1.7);
    const rightBubble = createThoughtSign(stage, 'Правее!', 1.8);
    const catchingBubble = createThoughtSign(
      stage,
      `\u041B\u043E\u0432\u0438\u0442!
99 %`,
      1.7,
    );
    const lostBubble = createThoughtSign(stage, 'Пропал!', 1.8);
    const excuseBubble = createThoughtSign(stage, 'Разрешите', 2);
    const answeredBubble = createThoughtSign(stage, 'Уже ответили', 2.4);
    return {
      tick(time: number) {
        time = loopTime(time, 30);
        const clock = clampNonNegative(time);
        const signalBars =
          clock < 9 ? 1 + Math.round(0.5 + 0.5 * Math.sin(clock * 3)) : clock < 14.6 ? (clock < 10 ? 2 : 3) : clock < 21 ? 0 : 1;
        const isJammed = clock > 14.6 && clock < 21;
        const boxShake = rampUpDown(clock, 16.6, 16.8, 18.6, 19) * Math.sin(clock * 60) * 0.05;
        mailboxBone.set({
          x: boxShake,
        });
        signalIcons.forEach((icons, colorIndex) =>
          icons.forEach((icon, bar) =>
            icon.set(
              (colorIndex == 1) == isJammed && (isJammed ? Math.sin(clock * 9) > -0.2 : bar <= signalBars)
                ? {
                    y: 4.25 + 0.06 * Math.sin(clock * 3),
                    z: -0.1,
                    scale: 1.15 + (signalBars == 3 ? 0.12 * Math.sin(clock * 8) : 0),
                  }
                : HIDDEN_PLACE,
            ),
          ),
        );
        const sweep = Math.sin(clock * 1.25);
        const crowdLean = clock < 9 ? 22 * sweep * smoothStepPose(clock, 0.5, 1.6) : 0;
        const celebrate = rampUpDown(clock, 10, 10.3, 14.4, 14.7);
        const despair = rampUpDown(clock, 14.7, 15.1, 20.6, 21.4);
        const leftGrips = [
          0,
          handPoses.toLeftHand(handPoses.handOnHip),
          0,
          handPoses.toLeftHand(handPoses.shadeEyes),
          handPoses.toLeftHand(handPoses.handOnHip),
          0,
          0,
        ];
        crowd.forEach(({ x, z, a: heading, man }, i) => {
          const isOnBox = i == 0;
          const baseY = isOnBox ? 1.84 : 0;
          const lean = crowdLean + (i - 3) * 0.8 * Math.sin(clock * 2);
          man.y = baseY + (celebrate > 0.3 && !isOnBox ? Math.abs(Math.sin(clock * 7 + i)) * 0.16 * celebrate : 0);
          man
            .at(x + (isOnBox ? boxShake : crowdLean * 0.012), z, isOnBox ? 0 : heading * (1 - Math.min(1, Math.abs(crowdLean) / 12)), man.y)
            .pose(
              despair > 0.4 && !isOnBox
                ? composePose(
                    {
                      ...namedPoses.relax,
                      torso: [22, 0, 0],
                      head: [28, 0, 0],
                    },
                    handPoses.phoneGripAt([-0.075, 1.2, 0.29], handPoses.eyePoint, [-0.55, -1, -0.25]),
                    0,
                    {
                      leftArm: [16, 4, 0],
                      leftElbow: 8,
                    },
                  )
                : {
                    free: 1,
                    roll: lean,
                    rightGrip: handPoses.phoneGripAt(
                      [-0.22 - 0.05 * (i % 2), 1.95 + 0.04 * (i % 3), 0.24],
                      [-0.16, 1.8, -0.25],
                      [-1, -0.5, 0.1],
                      -45,
                    ),
                    ...(celebrate > 0.3 && !isOnBox
                      ? {
                          leftGrip: handPoses.toLeftHand(handPoses.raisedFist),
                        }
                      : leftGrips[i]
                        ? {
                            leftGrip: leftGrips[i] as Grip,
                          }
                        : {}),
                    leftArm: [isOnBox ? 14 : 16, isOnBox ? 64 : 22, 0],
                    leftElbow: isOnBox ? 16 : 24,
                    leftLeg: isOnBox && !despair ? [44 * Math.cos(clock * 2), 10] : [4, 8],
                    rightLeg: [-2, 8],
                    leftKnee: isOnBox ? 50 : 6,
                    rightKnee: 4,
                    head: [-24, 0, 0],
                  },
            );
        });
        const carrier = crowd[4].man;
        const tabletGrips = mirroredRaisedGrips(0.185, despair > 0.4 ? 1.22 : 1.9, despair > 0.4 ? 0.34 : 0.24);
        kid.at(carrier.x + 0.02 + crowdLean * 0.026, carrier.z - 0.03, -20, 1);
        kid.y = 1.02 + (carrier.y || 0) - 0.004 * Math.abs(crowdLean);
        kid.pose({
          ...namedPoses.sit,
          roll: crowdLean * 1.1,
          dy: 0,
          rightGrip: tabletGrips[0],
          leftGrip: tabletGrips[1],
          head: [despair > 0.4 ? 20 : -20, 0, 0],
        });
        const leftHand = kid.hand('L');
        const rightHand = kid.hand('R');
        tabletBone.set({
          x: (leftHand.x + rightHand.x) / 2,
          y: (leftHand.y + rightHand.y) / 2 - 0.13,
          z: (leftHand.z + rightHand.z) / 2 - 0.02,
          roll: -crowdLean,
        });
        const grannySpot =
          clock < 16
            ? [lerp(6.5, 0.35, smoothStepPose(clock, 11.2, 15.4)), 1.35]
            : clock < 24.8
              ? [0.35, 1.35]
              : [lerp(0.35, 6.5, smoothStepPose(clock, 24.8, 29.4)), 1.35];
        const isGrannyWalking = (clock > 11.2 && clock < 15.3) || (clock > 24.8 && clock < 29.4);
        const letterGrip = {
          handPoint: [-0.12, 1.16, 0.34],
          fingerDirection: [0.1, 0.75, 0.65],
          palmNormal: [0.95, 0, -0.2],
          elbowDirection: [-0.6, -1, -0.3],
        };
        const bothHandsGrips = mirroredRaisedGrips(0.29, 1.2, 0.36);
        granny.at(grannySpot[0], grannySpot[1], isGrannyWalking ? (clock < 16 ? -90 : 90) : clock < 19 || clock < 21 ? 186 : 10);
        granny.pose(
          isGrannyWalking
            ? {
                ...makeWalkPose(grannySpot[0] * 1.3, 0.6),
                ...(clock < 16
                  ? {
                      rightGrip: letterGrip,
                    }
                  : {
                      rightGrip: bothHandsGrips[0],
                      leftGrip: bothHandsGrips[1],
                    }),
              }
            : clock < 16.6
              ? blendPoses(
                  composePose('relax', letterGrip),
                  composePose('relax', handPoses.to(granny, [0.3, 1.42, 0.86], [0, 0.1, 1], [0.9, -0.3, 0], [-0.8, -1, -0.3])),
                  smoothStepPose(clock, 15.4, 16.2),
                )
              : clock > 19.2
                ? {
                    ...composePose('relax', bothHandsGrips[0], bothHandsGrips[1]),
                    head: [18, 0, 0],
                  }
                : {
                    ...namedPoses.relax,
                    head: [0, 0, 0],
                  },
        );
        const grannyRightHand = granny.hand('R');
        const grannyLeftHand = granny.hand('L');
        const handsMiddle = [
          (grannyRightHand.x + grannyLeftHand.x) / 2,
          (grannyRightHand.y + grannyLeftHand.y) / 2,
          (grannyRightHand.z + grannyLeftHand.z) / 2,
        ];
        letterBone.set(
          clock > 11 && clock < 16.2
            ? {
                x: grannyRightHand.x,
                y: grannyRightHand.y + 0.16,
                z: grannyRightHand.z + 0.02,
                scale: 1.2,
              }
            : clock < 16.7 && clock > 16.2
              ? {
                  x: lerp(grannyRightHand.x, 0, smoothStepPose(clock, 16.2, 16.6)),
                  y: lerp(grannyRightHand.y + 0.06, 1.53, smoothStepPose(clock, 16.2, 16.6)),
                  z: lerp(grannyRightHand.z, 0.2, smoothStepPose(clock, 16.2, 16.7)),
                  pitch: -70,
                  scale: 1.2 * (1 - smoothStepPose(clock, 16.5, 16.7) * 0.6),
                }
              : HIDDEN_PLACE,
        );
        const throwShare = clampUnit((clock - 18.6) / 0.75);
        replyBone.set(
          clock > 18.6 && clock < 29.4
            ? throwShare < 1
              ? {
                  x: lerp(0, handsMiddle[0], throwShare),
                  y: lerp(1.5, 1.2, throwShare) + 1.5 * 4 * throwShare * (1 - throwShare) * 0.6,
                  z: lerp(0.35, handsMiddle[2], throwShare),
                  roll: throwShare * 360,
                  scale: 1.2,
                }
              : {
                  x: handsMiddle[0],
                  y: handsMiddle[1] + 0.04,
                  z: handsMiddle[2] - 0.02 * (clock < 21 ? -1 : 1),
                  a: isGrannyWalking ? -90 : 0,
                  pitch: -8,
                  scale: 1.2,
                }
            : HIDDEN_PLACE,
        );
        leftBubble.show(-2.6, 2.65, 1, 1.3 * rampUpDown(clock, 1.6, 1.8, 3.2, 3.4));
        rightBubble.show(2.7, 2.95, 1, 1.3 * rampUpDown(clock, 4, 4.2, 5.8, 6));
        (leftBubble.b as { dirty?: boolean }).dirty;
        catchingBubble.show(-1.9, 2.75, 1, 1.45 * rampUpDown(clock, 10.2, 10.4, 12.4, 12.7));
        lostBubble.show(-2, 2.6, 1, 1.45 * rampUpDown(clock, 14.9, 15.1, 17, 17.3));
        excuseBubble.show(grannySpot[0] + 0.4, 2, 1.6, 1.15 * rampUpDown(clock, 12.8, 13.1, 15, 15.3));
        answeredBubble.show(grannySpot[0] + 0.5, 2, 1.6, 1.3 * rampUpDown(clock, 20.8, 21.1, 24.6, 24.9));
      },
    };
  },
};

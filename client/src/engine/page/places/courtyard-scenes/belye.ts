import { DEGREE, HIDDEN_PLACE, addSphereShape, addTubePath, createThoughtSign, linearColor, loopTime, rampUpDown } from '../scene-kit.ts';
import { TAU, clampNonNegative, createStretchRod, normalizeVector, rejectFromAxis } from '../roadside-gags/kit.ts';
import { lerpPoint } from '../roadside-gags/six.ts';
import { composePose, handPoses } from '../../people/hand-poses.ts';
import { smoothStepPose } from '../../people/pose-math.ts';
import { blendPoses, namedPoses } from '../../people/pose-library.ts';
import { clampUnit, lerp } from '../../../shared/math/scalar.ts';
import type { Scene } from '../scene-engine.ts';
import type { Flag } from '../../../shared/math/scalar.ts';

export const belyeScene: Scene = {
  id: 'belye',
  title: 'Бельё уехало вместе с хозяйкой',
  words: ['бельё', 'верёвка', 'прищепки', 'ветер', 'двор', 'капелла', 'простыня'],
  x: 322.5,
  y: 37,
  yaw: 90,
  cameraView: [0.2, 9, 0.1, 0, 5],
  size: 20,
  clear: 7,
  note: 'Простыня в петербургском дворе — это парус. Прищепки здесь выдают вместе с ключами.',
  build(stage) {
    const poleBrown = linearColor('#7a5a3a');
    const metalGrey = linearColor('#9aa0a6', 0.1);
    stage.mesh({}, (painter) => {
      for (const side of [-1, 1]) {
        painter.cylinder(
          side * 5,
          0,
          0,
          [
            [0.1, 0],
            [0.075, 3.6],
          ],
          poleBrown,
          8,
        );
        painter.box(side * 5, 3.25, -0.17, 0.09, 0.09, 0.6, poleBrown);
        addTubePath(
          painter,
          [
            [side * 5, 3.3, -0.2],
            [side * 5, 3.3, -0.16],
          ],
          0.17,
          metalGrey,
          12,
        );
        for (const legSide of [-1, 1]) {
          addTubePath(
            painter,
            [
              [side * 5, 1.4, 0],
              [side * 5 + legSide * 0, 0, legSide * 0.9],
            ],
            0.035,
            poleBrown,
            5,
          );
        }
      }
    });
    const drawRopeLeft = createStretchRod(stage, 0.014, linearColor('#e8e4d8'), 4);
    const drawRopeRight = createStretchRod(stage, 0.014, linearColor('#e8e4d8'), 4);
    const drawRopeBack = createStretchRod(stage, 0.014, linearColor('#e8e4d8'), 4);
    const makeLaundry = (width: number, height: number, color: string, stripeColor?: string) => {
      const segments = [0, 1, 2].map(() => stage.bone());
      segments.forEach((bone, i) =>
        stage.mesh(
          {
            bone,
          },
          (painter) => {
            for (let i = 0; i < 6; i++) {
              painter.box(
                ((i - 5 / 2) * width) / 6,
                -height / 3 - 0.01,
                0.03 * Math.sin(i * 1.7),
                width / 6 + 0.01,
                height / 3 + 0.02,
                0.022,
                linearColor(stripeColor && i % 2 ? stripeColor : color),
              );
            }
            if (i == 0) {
              for (const side of [-0.42, 0.42]) {
                painter.box(side * width, -0.05, 0, 0.03, 0.14, 0.06, linearColor('#e8a81e'));
              }
            }
          },
        ),
      );
      return {
        height,
        set(x: number, y: number, z: number, angles: number[], isVisible: Flag = 1) {
          let segmentY = y;
          let segmentZ = z;
          segments.forEach((bone, i) => {
            if (!isVisible) {
              return bone.set(HIDDEN_PLACE);
            }
            bone.set({
              x,
              y: segmentY,
              z: segmentZ,
              pitch: -angles[i],
            });
            segmentY -= (height / 3) * Math.cos(angles[i] * DEGREE);
            segmentZ += (height / 3) * Math.sin(angles[i] * DEGREE);
          });
        },
      };
    };
    const laundry = ([
      [1.9, 1.7, '#f4f4f0'],
      [0.75, 0.9, '#c8302a', '#f4f4f0'],
      [0.7, 1.2, '#5a7ac0'],
      [1.5, 1.5, '#f2d8e0', '#e0a0b8'],
      [0.8, 0.8, '#7a9a4a'],
      [0.6, 1.1, '#f2b705'],
    ] as [number, number, string, string?][]).map((spec) => makeLaundry(...spec));
    const laundryOffsets = [0, 2.4, 3.9, -2.3, -3.9, 5.2];
    const hostess = stage.man({
      x: -3.2,
      z: 0.55,
      a: 180,
      isFemale: 1,
      height: 1.62,
      top: '#e0467a',
      coat: 1,
      skirt: 1,
      skirtc: '#e0467a',
      fat: 0.75,
      hair: '#8a3a1c',
      shoes: '#5a9ac0',
      rightHandPose: 1,
      leftHandPose: 1,
      solid: false,
    });
    stage.mesh(
      {
        man: hostess,
        hold: 'head',
      },
      (painter) => {
        for (let i = 0; i < 7; i++) {
          const angle = (i / 7) * TAU;
          addTubePath(
            painter,
            [
              [Math.cos(angle) * 0.075 - 0.05, 0.08, Math.sin(angle) * 0.09 - 0.02],
              [Math.cos(angle) * 0.075 + 0.05, 0.08, Math.sin(angle) * 0.09 - 0.02],
            ],
            0.038,
            linearColor('#5a9ac0'),
            6,
          );
        }
      },
    );
    const neighbor = stage.man({
      x: 4.1,
      z: 1.15,
      a: -100,
      top: '#f4f4f0',
      pants: '#33415c',
      beard: 1,
      hair: '#8a8f98',
      fat: 0.7,
      sleeve: 0,
    });
    const spareGlass = stage.bone(HIDDEN_PLACE);
    for (const glassBone of [
      {
        boneIndex: neighbor.firstBone + 14,
      },
      spareGlass,
    ]) {
      stage.mesh(
        {
          bone: glassBone,
          x: -0.166,
          y: 0.815,
          z: 0.018,
        },
        (painter) => {
          addTubePath(
            painter,
            [
              [0, 0, -0.07],
              [0, 0, 0.01],
            ],
            [0.047, 0.05],
            linearColor('#8d949a', 0.1),
            12,
          );
          addTubePath(
            painter,
            [
              [0, 0, 0.005],
              [0, 0, 0.085],
            ],
            [0.044, 0.047],
            linearColor('#c9d8dc', 0.1),
            12,
          );
          addTubePath(
            painter,
            [
              [0, 0, 0.07],
              [0, 0, 0.0862],
            ],
            0.041,
            linearColor('#8a4a1c', 0.1),
            12,
          );
          addTubePath(
            painter,
            [
              [0.045, 0, -0.055],
              [0.082, 0, -0.045],
              [0.082, 0, -0.005],
              [0.045, 0, 0.005],
            ],
            0.007,
            linearColor('#8d949a', 0.1),
            5,
          );
        },
      );
    }
    const makeSipGrip = (lift: number) => {
      const axis = normalizeVector([0.05, 1 - 0.25 * lift, -0.62 * lift]);
      return handPoses.grip(
        0,
        lerpPoint([-0.075, 1.2, 0.3], [-0.055, 1.525, 0.185], lift),
        axis,
        rejectFromAxis([0.85, 0, -0.5], axis),
        [-0.8, -1, 0.1],
      );
    };
    stage.mesh(
      {
        x: -4.1,
        z: 0.9,
      },
      (painter) => {
        painter.cylinder(
          0,
          0,
          0,
          [
            [0.25, 0],
            [0.34, 0.32],
          ],
          linearColor('#5a9ac0', 0.1),
          14,
        );
        addSphereShape(painter, 0, 0.34, 0, 0.27, linearColor('#f4f4f0'), 8, 0.5);
      },
    );
    stage.mesh(
      {
        x: 4.5,
        z: 1.7,
      },
      (painter) => {
        painter.box(0, 0.62, 0, 0.8, 0.05, 0.6, poleBrown);
        for (const side of [-1, 1]) {
          for (const legSide of [-1, 1]) {
            painter.box(side * 0.35, 0, legSide * 0.25, 0.05, 0.62, 0.05, poleBrown);
          }
        }
        addSphereShape(painter, -0.15, 0.76, 0, 0.12, linearColor('#c9a227', 0.1), 8);
        painter.cylinder(
          0.2,
          0.67,
          0.05,
          [
            [0.14, 0],
            [0.16, 0.03],
          ],
          linearColor('#f4f4f0'),
          10,
        );
        for (let i = 0; i < 4; i++) {
          addSphereShape(painter, 0.16 + 0.06 * (i % 2), 0.73, 0.02 + 0.06 * (i >> 1), 0.05, linearColor('#c98a3a'), 6);
        }
      },
    );
    const leaves = [...Array(10)].map((unused, i) => {
      const bone = stage.bone(HIDDEN_PLACE);
      stage.mesh(
        {
          bone,
        },
        (painter) => painter.box(0, 0, 0, 0.13, 0.015, 0.09, linearColor(['#c9a227', '#8aa03a', '#d8702a'][i % 3]), 0.5, 1),
      );
      return bone;
    });
    const oopsBubble = createThoughtSign(stage, 'Ой-ой-ой!', 1.9);
    const teaBubble = createThoughtSign(stage, 'О, Люда! Чаю?', 2.4);
    const sinceFlewBubble = createThoughtSign(stage, 'Раз уж прилетела…', 2.7);
    const saltBubble = createThoughtSign(stage, 'За солью зайду-у-у!', 2.8);
    return {
      tick(time: number) {
        time = loopTime(time, 28);
        const clock = clampNonNegative(time);
        const flyOut = smoothStepPose(clock, 4.6, 7.8);
        const flyBack = smoothStepPose(clock, 17.6, 20.8);
        const travel = flyOut - flyBack;
        const bounce =
          (clock > 7.6 && clock < 9.6 ? Math.exp(-(clock - 7.6) * 2.2) * 0.25 * Math.sin((clock - 7.6) * 8) : 0) -
          (clock > 20.6 && clock < 22.6 ? Math.exp(-(clock - 20.6) * 2.2) * 0.25 * Math.sin((clock - 20.6) * 8) : 0);
        const ropeShift = 6 * travel + bounce;
        const gust = rampUpDown(clock, 3.8, 4.6, 6.6, 8.2) - rampUpDown(clock, 16.8, 17.6, 19.6, 21.2);
        const windStrength = Math.abs(gust);
        const pulleyX = -3.1 + ropeShift;
        const sag = rampUpDown(clock, 4.5, 4.9, 7.6, 8.1) + rampUpDown(clock, 17.5, 17.9, 20.6, 21.1);
        const pulleyY = 2.62 - 0.24 * sag;
        const pulleyPoint = [pulleyX, pulleyY, 0];
        drawRopeLeft([-5, 3.45, 0], pulleyPoint);
        drawRopeRight(pulleyPoint, [5, 3.45, 0]);
        drawRopeBack([-5, 3.13, -0.3], [5, 3.13, -0.3]);
        laundry.forEach((cloth, i) => {
          const loopPosition = (((laundryOffsets[i] + ropeShift + 5) % 20) + 20) % 20;
          const isFront = loopPosition < 10;
          const clothX = isFront ? -5 + loopPosition : 5 - (loopPosition - 10);
          const isNearHostess = Math.abs(Math.abs(clothX) - 5) < 0.3;
          const clothY = isFront
            ? clothX < pulleyX
              ? lerp(3.45, pulleyY, (clothX + 5) / (pulleyX + 5))
              : lerp(pulleyY, 3.45, (clothX - pulleyX) / (5 - pulleyX))
            : 3.13;
          const flutterPhase = clock * (5 + 3 * windStrength);
          const swayAngles = [0, 1, 2].map(
            (k) =>
              6 * Math.sin(clock * 1.3 + i) +
              windStrength * (38 + 12 * k) +
              windStrength * (10 + 7 * k) * Math.sin(flutterPhase + i * 1.3 - k * 1.1) +
              4 * Math.sin(clock * 2.2 + i - k) * (1 - windStrength),
          );
          cloth.set(
            clothX,
            clothY - 0.02,
            isFront ? 0 : -0.3,
            isFront ? swayAngles : swayAngles.map((angle) => angle * 0.7),
            !isNearHostess,
          );
        });
        const isHanging = sag > 0.35;
        const flightDirection = gust > 0 ? 1 : -1;
        const isAtHome = clock < 4.5 || clock > 21;
        const hang = isHanging ? lerp(0, 0.62, clampUnit(sag)) : 0;
        hostess.y = 0;
        if (isHanging) {
          hostess.at(pulleyX, 0.12, gust > 0 ? -90 : 90, 0);
          const side = gust > 0 ? -1 : 1;
          const handPoint = (offset: number) => [pulleyX + side * offset, pulleyY, 0];
          hostess.pose({
            rightGrip: handPoses.hold(hostess, 0, handPoint(0.13), [-side, 0, 0], [1, 0, 0], [-1, -0.3, 0.2]),
            leftGrip: handPoses.hold(hostess, 1, handPoint(-0.02), [-side, 0, 0], [-1, 0, 0], [1, -0.3, 0.2]),
            tilt: 0,
            roll: 0,
            torso: [6, 0, 0],
            head: [-14, 0, 0],
            leftLeg: [-34 - 14 * Math.sin(clock * 13), 8],
            rightLeg: [-34 + 14 * Math.sin(clock * 13), 8],
            leftKnee: 34,
            rightKnee: 44,
            free: 1,
            dy: ((pulleyY - 1.79) / hostess.heightScale) * smoothStepPose(sag, 0.3, 0.75) + 0.04 * Math.sin(clock * 6),
          });
        } else {
          const isVisiting = clock > 8 && clock < 17.5;
          hostess.at(pulleyX, isVisiting ? 0.75 : 0.5, isVisiting ? 70 : 180);
          hostess.pose(
            isVisiting
              ? {
                  ...namedPoses.relax,
                  rightGrip: makeSipGrip(rampUpDown(clock % 2.6, 0.4, 0.9, 1.4, 1.9)),
                  head: [clock % 2.6 > 0.6 && clock % 2.6 < 1.7 ? -10 : 4, 0, 0],
                }
              : composePose(
                  {
                    head: [-24, 0, 0],
                    torso: [-6, 0, 0],
                  },
                  {
                    ...handPoses.raisedHand,
                    handPoint: [-0.17, 1.97 + 0.03 * Math.sin(clock * 4), 0.2],
                    fingerDirection: [0, 0.9, 0.45],
                  },
                  handPoses.toLeftHand({
                    ...handPoses.raisedHand,
                    handPoint: [-0.17, 1.97 - 0.03 * Math.sin(clock * 4), 0.2],
                    fingerDirection: [0, 0.9, 0.45],
                  }),
                ),
          );
        }
        spareGlass.set(clock > 8.6 && clock < 17.5 && !isHanging ? hostess.boneMatrices[14].clone() : HIDDEN_PLACE);
        {
          const greeting = rampUpDown(clock, 7.4, 7.7, 9.2, 9.5) + rampUpDown(clock, 17.2, 17.5, 20.8, 21.1);
          neighbor.pose(
            blendPoses(
              {
                ...namedPoses.relax,
                rightGrip: makeSipGrip(rampUpDown((clock + 1) % 3.2, 0.4, 0.9, 1.4, 1.9) * (1 - greeting)),
                head: [0, clock < 8 ? -10 + 16 * Math.sin(clock * 0.6) : 0, 0],
              },
              {
                ...namedPoses.relax,
                rightGrip: makeSipGrip(0),
                leftGrip: {
                  ...handPoses.toLeftHand(handPoses.waveHand),
                  handPoint: [0.38 + 0.07 * Math.sin(clock * 10), 1.72, 0.2],
                  fingerDirection: [0.1 + 0.3 * Math.sin(clock * 10), 1, 0.05],
                },
              },
              greeting,
            ),
          );
        }
        leaves.forEach((leaf, i) => {
          const t = (clock * 0.55 + i * 0.137) % 1;
          const windSide = gust >= 0 ? 1 : -1;
          leaf.set(
            windStrength > 0.05
              ? {
                  x: windSide * (-6 + 12 * t),
                  y: 0.4 + ((i * 0.37) % 1) * 2.6 + 0.3 * Math.sin(clock * 4 + i),
                  z: 0.9 - ((i * 0.61) % 1) * 2,
                  pitch: clock * 300 + i * 50,
                  roll: clock * 210,
                  scale: Math.min(1, windStrength * 1.5) * 1.1,
                }
              : HIDDEN_PLACE,
          );
        });
        oopsBubble.show(pulleyX, 3, 0.5, 1.15 * rampUpDown(clock, 5, 5.2, 7.2, 7.5));
        teaBubble.show(4, 2.1, 1.2, 1.1 * rampUpDown(clock, 8.2, 8.5, 11, 11.4));
        sinceFlewBubble.show(2.5, 2.05, 0.9, 1.1 * rampUpDown(clock, 11.6, 11.9, 14.6, 15));
        saltBubble.show(pulleyX + 0.2, 3, 0.5, 1.15 * rampUpDown(clock, 18, 18.2, 20.8, 21.2));
      },
    };
  },
};

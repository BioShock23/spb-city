import { Matrix4, Quaternion, Vector3 } from 'three';
import { DEGREE, addSphereShape, addTubePath, createThoughtSign, linearColor, loopTime, rampUpDown } from '../scene-kit.ts';
import { handPoses } from '../scene-kit/hand-poses.ts';
import { makeHandPose } from '../scene-kit/kit.ts';
import { cheerPose, makeRunPose } from './kit.ts';
import { smoothStepPose } from '../../people/pose-math.ts';
import { blendPoses, namedPoses } from '../../people/pose-library.ts';
import { clampUnit, lerp } from '../../../shared/math/scalar.ts';
import type { Scene } from '../scene-engine.ts';
import type { Bone } from '../scene-engine/stage.ts';
import type { Vec3 } from '../../../shared/math/vec3.ts';

const upAxis = new Vector3(0, 1, 0);

const stretchStart = new Vector3();

const stretchDirection = new Vector3();

const stretchRotation = new Quaternion();

const stretchScale = new Vector3();

const stretchMatrix = new Matrix4();

const stretchBetween = (bone: Bone, fromPoint: number[], toPoint: number[]) => {
  stretchStart.set(...(fromPoint as Vec3));
  stretchDirection.set(...(toPoint as Vec3)).sub(stretchStart);
  const span = stretchDirection.length() || 0.001;
  bone.set(
    stretchMatrix
      .compose(stretchStart, stretchRotation.setFromUnitVectors(upAxis, stretchDirection.divideScalar(span)), stretchScale.set(1, span, 1))
      .clone(),
  );
};

export const zmeykorScene: Scene = {
  id: 'zmeykor',
  title: 'Змей-корюшка унёс папу',
  words: ['воздушный змей', 'марсово поле', 'корюшка', 'ветер', 'папа', 'улетел'],
  x: 914,
  y: 600,
  yaw: 196,
  cameraView: [0, 14, 0, -1, 17],
  clear: 12,
  size: 45,
  near: 90,
  r: 55,
  len: 31,
  note: 'Марсово поле, ветер семь метров в секунду. Змей на вырост, папа взят для веса.',
  build(stage) {
    const smeltBone = stage.bone();
    const tailBone = stage.bone();
    const finBone = stage.bone();
    const smeltBlue = linearColor('#8fb4c8', 0.1);
    const finBlue = linearColor('#3a5f7a', 0.1);
    const bellyWhite = linearColor('#e8eef0', 0.1);
    stage.mesh(
      {
        bone: smeltBone,
      },
      (smeltBody) => {
        const getSection = (x: number, halfHeight: number, halfWidth: number, offsetY = 0) => {
          const ring = [];
          for (let i = 0; i < 12; i++) {
            const angle = (i / 12) * 2 * Math.PI;
            ring.push([x, offsetY + Math.sin(angle) * halfHeight, Math.cos(angle) * halfWidth]);
          }
          return ring;
        };
        smeltBody.loft(
          [
            getSection(3.2, 0.1, 0.08, -0.05),
            getSection(2.9, 0.32, 0.18),
            getSection(2.2, 0.62, 0.28),
            getSection(1, 0.86, 0.34),
            getSection(-0.4, 0.8, 0.3),
            getSection(-1.8, 0.5, 0.2),
            getSection(-2.7, 0.24, 0.1),
          ],
          smeltBlue,
          1,
        );
        smeltBody.loft(
          [
            getSection(2.3, 0.3, 0.3, -0.3),
            getSection(1, 0.5, 0.35, -0.38),
            getSection(-0.4, 0.46, 0.31, -0.36),
            getSection(-1.8, 0.26, 0.2, -0.24),
          ],
          bellyWhite,
          1,
        );
        for (let i = 0; i < 4; i++) {
          addTubePath(
            smeltBody,
            [
              [1.2 - i * 0.9, 0.5 - i * 0.05, 0.3 - i * 0.03],
              [1 - i * 0.9, 0, 0.36 - i * 0.03],
              [1.2 - i * 0.9, -0.4, 0.33 - i * 0.03],
            ],
            0.03,
            finBlue,
            4,
          );
        }
        for (const side of [-1, 1]) {
          addSphereShape(smeltBody, 2.35, 0.16, side * 0.24, 0.2, linearColor('#ffffff'), 10, 1, 1, 0.5);
          addSphereShape(smeltBody, 2.38, 0.16, side * 0.33, 0.1, [0.01, 0.01, 0.01, 0.1], 8, 1, 1, 0.5);
        }
        smeltBody.loft(
          [
            [
              [0.9, 0.8, -0.03],
              [-0.5, 0.75, -0.03],
              [-0.5, 0.75, 0.03],
              [0.9, 0.8, 0.03],
            ],
            [
              [0.1, 1.55, -0.02],
              [-0.5, 1.45, -0.02],
              [-0.5, 1.45, 0.02],
              [0.1, 1.55, 0.02],
            ],
          ],
          finBlue,
          1,
        );
      },
    );
    stage.mesh(
      {
        bone: tailBone,
      },
      (tail) => {
        for (const side of [-1, 1]) {
          tail.loft(
            [
              [
                [0, 0, -0.05],
                [0, side * 0.22, -0.05],
                [0, side * 0.22, 0.05],
                [0, 0, 0.05],
              ],
              [
                [-1.3, side * 0.55, -0.02],
                [-1.45, side * 1.25, -0.02],
                [-1.45, side * 1.25, 0.02],
                [-1.3, side * 0.55, 0.02],
              ],
            ],
            finBlue,
            1,
          );
        }
        for (let ribbonIndex = 0; ribbonIndex < 3; ribbonIndex++) {
          const ribbon = [];
          for (let i = 0; i <= 8; i++) {
            ribbon.push([
              -1.2 - i * 0.42,
              (ribbonIndex - 1) * 0.5 + 0.2 * Math.sin(i * 1.1 + ribbonIndex),
              0.1 * Math.cos(i + ribbonIndex),
            ]);
          }
          addTubePath(tail, ribbon, 0.05, linearColor(['#ff3b6a', '#f2c21a', '#2fae6e'][ribbonIndex]), 4);
        }
      },
    );
    stage.mesh(
      {
        bone: finBone,
      },
      (fin) => {
        fin.loft(
          [
            [
              [0, 0, -0.04],
              [0.5, 0, -0.04],
              [0.5, 0, 0.04],
              [0, 0, 0.04],
            ],
            [
              [-0.5, -0.75, -0.02],
              [0, -0.8, -0.02],
              [0, -0.8, 0.02],
              [-0.5, -0.75, 0.02],
            ],
          ],
          finBlue,
          1,
        );
      },
    );
    const stringBone = stage.bone();
    stage.mesh(
      {
        bone: stringBone,
      },
      (string) =>
        string.cylinder(
          0,
          0,
          0,
          [
            [0.022, 0],
            [0.022, 1],
          ],
          linearColor('#f2f0e6'),
          5,
        ),
    );
    const dad = stage.man({
      x: 0,
      z: 0,
      top: '#e8502a',
      pants: '#31405e',
      shoes: '#ffffff',
      beard: 1,
      rightHandPose: 1,
      leftHandPose: 1,
      height: 1.82,
    });
    const son = stage.man({
      x: -2,
      z: 0.5,
      top: '#f2c21a',
      pants: '#2f7fd0',
      hat: 'cap',
      hatc: '#e0202a',
      leftHandPose: 1,
      height: 1.2,
    });
    const mom = stage.man({
      x: -3.4,
      z: 0.4,
      isFemale: 1,
      top: '#ff6fa8',
      coat: 1,
      long: 1,
      hair: '#5a2a14',
      pants: '#33363b',
      height: 1.68,
    });
    stage.mesh(
      {
        x: -4.2,
        z: -0.6,
      },
      (picnic) => {
        for (let i = 0; i < 5; i++) {
          for (let j = 0; j < 4; j++) {
            picnic.box(-1 + i * 0.5, 0.01, -0.75 + j * 0.5, 0.5, 0.02, 0.5, linearColor((i + j) % 2 ? '#d8302a' : '#f4f0e6'));
          }
        }
        picnic.box(0.4, 0.03, 0.2, 0.55, 0.35, 0.4, linearColor('#a8743a'));
        addSphereShape(picnic, -0.4, 0.16, 0.1, 0.14, linearColor('#3f8f3a'), 8);
        picnic.cylinder(
          -0.7,
          0.03,
          0.4,
          [
            [0.09, 0],
            [0.09, 0.26],
            [0.04, 0.3],
          ],
          linearColor('#e8e8e4', 0.1),
          8,
        );
      },
    );
    const holdingBubble = createThoughtSign(stage, 'Держу!', 1.6);
    const cantHoldBubble = createThoughtSign(stage, 'НЕ ДЕРЖУ!', 2.3);
    const dadWhereBubble = createThoughtSign(stage, 'Пап, ты куда?', 2.2);
    const lunchBubble = createThoughtSign(stage, 'Обед остынет!', 2.3);
    const againBubble = createThoughtSign(stage, 'ЕЩЁ РАЗ!', 2);
    const hangPose = {
      rightGrip: makeHandPose('R', [-0.03, 2, 0.03], [0, 1, 0]),
      leftGrip: makeHandPose('L', [0.03, 1.92, 0.03], [0, 1, 0]),
      free: 1,
    };
    const pullDirection = [0.52, 0.74, 0];
    const hangDrops = [2.02, 1.35, 1.87];
    return {
      tick(clock: number) {
        clock = loopTime(clock, 31);
        const time = Math.max(0, clock);
        const getKiteSway = (at: number) => 3.6 * Math.sin((at - 5) * 0.72) * smoothStepPose(at, 5.2, 8.5) * (1 - smoothStepPose(at, 21.5, 25));
        const sway = getKiteSway(time);
        const swayVelocity = (getKiteSway(time + 0.1) - getKiteSway(time - 0.1)) / 0.2;
        const climb = 1.35 * smoothStepPose(time, 5, 6.6) + 1.5 * smoothStepPose(time, 10.4, 12.2) + 1.9 * smoothStepPose(time, 14.6, 16.6);
        const landing = smoothStepPose(time, 22.4, 26.2);
        const altitude = Math.max(0, climb * (1 - landing) + 0.12 * Math.sin(time * 2.3) * clampUnit(climb) * (1 - landing));
        const tug = rampUpDown(time, 3.6, 4.6, 5, 6);
        const dadSwing = -clampUnit(swayVelocity * 7, -22, 22);
        const sonSwing = -clampUnit(((getKiteSway(time - 0.25 + 0.1) - getKiteSway(time - 0.25 - 0.1)) / 0.2) * 9, -26, 26);
        const momSwing = -clampUnit(((getKiteSway(time - 0.5 + 0.1) - getKiteSway(time - 0.5 - 0.1)) / 0.2) * 11, -30, 30);
        const airborne = clampUnit(altitude * 4);
        const getKick = (phase: number) => ({
          leftLeg: [16 * Math.sin(time * 7 + phase), 6],
          rightLeg: [-16 * Math.sin(time * 7 + phase), 6],
          leftKnee: 22,
          rightKnee: 22,
        });
        const dadBaseX = sway;
        const dadHandY = lerp(1.62, altitude + hangDrops[0], airborne);
        const dadZ = lerp(0.45, 0, airborne);
        const dadX = dadBaseX + Math.sin(dadSwing * DEGREE) * hangDrops[0] * airborne;
        const dadY = dadHandY - Math.cos(dadSwing * DEGREE) * hangDrops[0];
        dad.at(dadX, 0, 0, airborne > 0.02 ? lerp(0, dadY, airborne) : 0).pose(
          blendPoses(
            {
              tilt: -16 - 12 * tug,
              rightGrip: makeHandPose('R', [-0.02, 1.38, 0.44], pullDirection),
              leftGrip: makeHandPose('L', [0.09, 1.53, 0.44], pullDirection),
              leftLeg: [22, 6],
              rightLeg: [10, 6],
              leftKnee: 6,
              rightKnee: 18,
              torso: [4, 0, 4 * Math.sin(time * 3)],
              head: [-24, 0, 0],
            },
            {
              ...hangPose,
              roll: dadSwing,
              ...getKick(0),
              head: [time < 12 ? 24 : -10, 0, 0],
            },
            airborne,
          ),
        );
        if (landing >= 1) {
          dad.pose({
            ...namedPoses.sit,
            free: 0,
            dy: 0,
            torso: [10, 0, 0],
            leftLeg: [88, 10],
            rightLeg: [88, 10],
            leftKnee: 10,
            rightKnee: 10,
            head: [10 * Math.sin(time * 6), 0, 0],
          });
        }
        const kiteX = dadBaseX + 2.6 + 0.5 * Math.sin(time * 0.9);
        const kiteY = dadHandY + 5 + 0.6 * Math.sin(time * 1.3) + tug * 0.7 - landing * 1.2;
        const kiteZ = -0.6;
        const kiteRoll = 8 * Math.sin(time * 1.7) + 10 * tug;
        smeltBone.set({
          x: kiteX,
          y: kiteY,
          z: kiteZ,
          roll: kiteRoll,
          a: 7 * Math.sin(time),
          scale: 1.4,
        });
        const cosRoll = Math.cos(kiteRoll * DEGREE);
        const sinRoll = Math.sin(kiteRoll * DEGREE);
        tailBone.set({
          x: kiteX - 3.7 * cosRoll,
          y: kiteY - 3.7 * sinRoll,
          z: kiteZ,
          a: 28 * Math.sin(time * 5),
          roll: kiteRoll,
          scale: 1.4,
        });
        finBone.set({
          x: kiteX + 1 * cosRoll,
          y: kiteY - 0.85 + 1 * sinRoll,
          z: kiteZ + 0.4,
          scale: 1.4,
          roll: kiteRoll,
          pitch: -20 + 26 * Math.sin(time * 5),
        });
        {
          const hand = dad.hand('R');
          stretchBetween(stringBone, [hand.x, hand.y, hand.z], [kiteX + 0.5, kiteY - 1.1, kiteZ]);
        }
        const sonAloft = smoothStepPose(time, 9.9, 10.35) * (1 - smoothStepPose(time, 24.2, 25.2));
        const momAloft = smoothStepPose(time, 14.1, 14.55) * (1 - smoothStepPose(time, 23.4, 24.4));
        const sonRunX = lerp(-2.1, sway - 0.9, smoothStepPose(time, 6, 7.5));
        const dadHangX = dadX;
        const dadFeetY = dadY + 0.12;
        const sonHangX = dadHangX + Math.sin(sonSwing * DEGREE) * hangDrops[1];
        const sonHangY = dadFeetY - Math.cos(sonSwing * DEGREE) * hangDrops[1];
        const sonGroundX = time > 24 ? lerp(-1.3, 0, sonAloft) : sonRunX;
        son.at(
          lerp(sonGroundX, sonHangX, sonAloft),
          lerp(0.55, 0.02, sonAloft),
          sonAloft > 0.5 ? 0 : time < 6 || time > 25 ? 12 : swayVelocity > 0 ? 90 : -90,
          Math.max(0, sonHangY) * sonAloft,
        );
        son.pose(
          sonAloft > 0.5
            ? {
                ...hangPose,
                roll: sonSwing,
                ...getKick(2),
              }
            : time > 25.2
              ? {
                  ...cheerPose,
                  leftKnee: 20,
                  rightKnee: 20,
                  dy: 0.18 * Math.abs(Math.sin(time * 7)),
                }
              : time > 6.2
                ? makeRunPose(time * 2.6, {
                    rightArm: [140 + 14 * Math.sin(time * 9), 14, 0],
                    head: [-30, 0, 0],
                  })
                : {
                    ...namedPoses.relax,
                    rightGrip: handPoses.shadeEyes,
                    head: [-26, 0, 0],
                    dy: 0.08 * Math.abs(Math.sin(time * 6)),
                  },
        );
        const momHangX = sonHangX + Math.sin(momSwing * DEGREE) * hangDrops[2];
        const momHangY = Math.max(0, sonHangY) + 0.12 - Math.cos(momSwing * DEGREE) * hangDrops[2];
        const momGroundX = time < 12 ? -3.2 : lerp(-3.2, sway - 1.2, smoothStepPose(time, 12, 14));
        mom
          .at(
            lerp(time > 24 ? -2.5 : momGroundX, momHangX, momAloft),
            lerp(0.5, 0.04, momAloft),
            momAloft > 0.5 ? 0 : time < 12 || time > 24.4 ? 30 : swayVelocity > 0 ? 90 : -90,
            Math.max(0, momHangY) * momAloft,
          )
          .pose(
            momAloft > 0.5
              ? {
                  ...hangPose,
                  roll: momSwing,
                  ...getKick(4),
                }
              : time > 12 && time < 14.5
                ? makeRunPose(time * 2, {
                    rightArm: [130, 14, 0],
                  })
                : time > 24.4
                  ? {
                      ...namedPoses.belt,
                    }
                  : blendPoses(
                      namedPoses.relax,
                      {
                        rightArm: [120, 20, 0],
                        rightElbow: 30,
                      },
                      rampUpDown(time, 11, 11.4, 13, 13.4),
                    ),
          );
        holdingBubble.show(-0.2, 2.35, 0.5, rampUpDown(time, 1.2, 1.5, 4, 4.3));
        cantHoldBubble.show(dadX + 1.2, dadY + 2.3, 0.4, rampUpDown(time, 5.6, 5.8, 8.2, 8.5) * 1.25);
        dadWhereBubble.show(sonGroundX, 1.75, 0.9, rampUpDown(time, 7, 7.3, 9.4, 9.7));
        lunchBubble.show(
          lerp(momGroundX, momHangX, momAloft) - 1.2,
          2.3 + Math.max(0, momHangY) * momAloft,
          0.8,
          rampUpDown(time, 12.2, 12.5, 16.6, 16.9) * 1.15,
        );
        againBubble.show(-1.2, 2, 0.9, rampUpDown(time, 25.6, 25.9, 29.6, 29.9) * 1.25);
      },
    };
  },
};

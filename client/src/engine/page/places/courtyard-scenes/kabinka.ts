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
import { TAU, addWheel, clampNonNegative, createStretchRod } from '../roadside-gags/kit.ts';
import { mirroredRaisedGrips } from '../roadside-gags.ts';
import { smoothStepPose } from '../../people/pose-math.ts';
import { vectorLength } from '../../../shared/math/vector-length.ts';
import { composePose, handPoses } from '../../people/hand-poses.ts';
import { makeWalkPose, namedPoses } from '../../people/pose-library.ts';
import { lerp } from '../../../shared/math/scalar.ts';
import type { Scene } from '../scene-engine.ts';
import type { HatKind } from '../../people/body/outfit.ts';

export const kabinkaScene: Scene = {
  id: 'kabinka',
  title: 'Кран поднял занятую кабинку',
  words: ['кран', 'кабинка', 'туалет', 'занято', 'стройка', 'аттракцион', 'очередь'],
  x: 2584,
  y: -3021,
  yaw: 180,
  cameraView: [-0.2, 12.6, -0.2, 0, 9],
  size: 32,
  clear: 13,
  near: 65,
  r: 36,
  note: 'Перед подъёмом полагается постучать. В инструкции крановщика этого пункта нет.',
  build(stage) {
    const craneYellow = linearColor('#f2b01e', 0.1);
    const darkSteel = linearColor('#1c1e22');
    const glass = [0.03, 0.04, 0.06, 0.3];
    const cabinBlue = linearColor('#1f7fc0', 0.1);
    const cabinWhite = linearColor('#eef0ec', 0.1);
    const boomBaseX = 6.2;
    const boomBaseY = 2.1;
    const craneZ = -1.4;
    stage.mesh({}, (painter) => {
      painter.box(6.6, 0.6, craneZ, 5.6, 0.7, 2.2, craneYellow);
      painter.box(8.6, 1.3, craneZ, 1.5, 1.25, 2.1, craneYellow, 0.9, 0.96);
      painter.box(8.72, 1.62, craneZ, 1.3, 0.66, 2.14, glass, 0.9, 0.98);
      for (const wheelX of [4.7, 6.1, 8.7]) {
        for (const side of [-1, 1]) {
          addWheel(painter, wheelX, 0.5, craneZ + side * 0.95, 0.5, 0.34);
        }
      }
      for (const legX of [4, 7.4]) {
        for (const side of [-1, 1]) {
          painter.box(legX, 0.4, craneZ + side * 1.4, 0.22, 0.18, 1.1, darkSteel);
          painter.box(legX, 0, craneZ + side * 1.9, 0.5, 0.1, 0.5, darkSteel);
          painter.box(legX, 0, craneZ + side * 1.9, 0.14, 0.5, 0.14, darkSteel);
        }
      }
      painter.box(5.6, 1.3, craneZ + 0.85, 1.2, 1.35, 0.85, craneYellow);
      painter.box(5.5, 1.7, craneZ + 0.87, 1.05, 0.75, 0.88, glass);
      for (let i = 0; i < 9; i++) {
        painter.box(-7.4 + i * 1.5, 0, -4.3, 1.44, 2, 0.06, linearColor(i % 2 ? '#2f6f4a' : '#e8e6dc'));
      }
    });
    const boomBone = stage.bone();
    const jibBone = stage.bone();
    const drawCable = createStretchRod(stage, 0.025, darkSteel, 5);
    const hookBone = stage.bone();
    stage.mesh(
      {
        bone: boomBone,
      },
      (painter) => {
        painter.box(3, -0.3, 0, 6.4, 0.6, 0.6, craneYellow);
        for (let i = 0; i < 6; i++) {
          painter.box(0.6 + i, -0.31, 0.3, 0.5, 0.62, 0.02, linearColor('#17181a'), 0.6, 1);
        }
      },
    );
    stage.mesh(
      {
        bone: jibBone,
      },
      (painter) => {
        painter.box(0.4, -0.2, 0, 7, 0.4, 0.42, cabinWhite);
        painter.cylinder(
          3.85,
          -0.2,
          0,
          [
            [0.2, 0],
            [0.2, 0.4],
          ],
          darkSteel,
          10,
        );
      },
    );
    stage.mesh(
      {
        bone: hookBone,
      },
      (painter) => {
        painter.box(0, -0.1, 0, 0.2, 0.34, 0.2, craneYellow);
        for (const slingX of [-0.5, 0.5]) {
          for (const slingZ of [-0.5, 0.5]) {
            addTubePath(
              painter,
              [
                [0, -0.1, 0],
                [slingX, -0.75, slingZ],
              ],
              0.014,
              darkSteel,
              4,
            );
          }
        }
      },
    );
    const cabinBone = stage.bone();
    const doorBone = stage.bone();
    stage.mesh(
      {
        bone: cabinBone,
      },
      (painter) => {
        painter.box(0, 0, 0, 1.3, 0.12, 1.3, darkSteel);
        for (const side of [-1, 1]) {
          painter.box(side * 0.6, 0.12, 0, 0.08, 2.15, 1.24, cabinBlue);
        }
        painter.box(0, 0.12, -0.6, 1.2, 2.15, 0.08, cabinBlue);
        for (const side of [-1, 1]) {
          painter.box(side * 0.56, 0.12, 0.6, 0.1, 2.15, 0.08, cabinBlue);
        }
        painter.box(0, 2.05, 0.6, 1.1, 0.22, 0.08, cabinBlue);
        painter.box(0, 2.27, 0, 1.4, 0.16, 1.4, cabinWhite, 0.8, 0.8);
        painter.box(0, 0.12, -0.3, 1.1, 0.42, 0.5, cabinWhite);
      },
    );
    stage.mesh(
      {
        bone: doorBone,
      },
      (painter) => {
        painter.box(0.51, 0, 0, 1.02, 1.9, 0.05, linearColor('#2a93da', 0.1));
        painter.box(0.9, 0.9, 0.04, 0.08, 0.14, 0.04, cabinWhite);
        for (let i = 0; i < 4; i++) {
          painter.box(0.5, 1.55 + i * 0.06, 0.03, 0.5, 0.025, 0.02, darkSteel);
        }
      },
    );
    addSignPanel(
      stage,
      {
        bone: doorBone,
        x: 0.5,
        y: 1.12,
        z: 0.032,
      },
      0.86,
      0.24,
      'ТУАЛЕТ',
      {
        background: '#ffffff',
        textColor: '#1f5f9a',
      },
    );
    addSignPanel(
      stage,
      {
        bone: doorBone,
        x: 0.5,
        y: 0.8,
        z: 0.032,
      },
      0.5,
      0.17,
      'ЗАНЯТО',
      {
        background: '#d8231a',
        textColor: '#ffffff',
      },
    );
    const occupant = stage.man({
      x: 0,
      z: 0,
      a: 0,
      top: '#f4f4f0',
      shorts: 1,
      pants: '#e0467a',
      hair: '#3a2414',
      must: 1,
      fat: 0.4,
      solid: false,
    });
    const newspaperBone = stage.bone();
    stage.mesh(
      {
        bone: newspaperBone,
      },
      (painter) => {
        for (const side of [-1, 1]) {
          painter.box(side * 0.17, -0.2, 0, 0.33, 0.44, 0.012, linearColor(side > 0 ? '#e8e4d8' : '#dcd8cc'));
          for (let i = 0; i < 5; i++) {
            painter.box(side * 0.17, -0.13 + i * 0.065, 0.01, 0.26, 0.02, 0.004, linearColor('#8a8880'));
          }
        }
      },
    );
    const paperSegments = 16;
    const paperRibbon = [...Array(paperSegments)].map((unused, i) => createStretchRod(stage, 0.055, linearColor('#ffffff'), 4));
    const queue = [0, 1, 2, 3, 4].map((i) =>
      stage.man({
        x: -2.4 - i * 1.15,
        z: 0.5 + 0.15 * (i % 2),
        a: 90,
        isFemale: i % 2,
        top: ['#ff6a13', '#7a5a9a', '#3a7a4a', '#e0467a', '#2f5bb7'][i],
        vest: i == 0 ? '#c8d400' : undefined,
        stripe: '#f4f4e8',
        pants: '#2b2e36',
        hat: i == 0 ? 'helmet' : (['none', 'kepka', 'none', 'beanie'] as HatKind[])[i - 1],
        hatc: '#f2c81e',
        hair: ['#3a2414', '#c8a050', '#8a8f98', '#22252b', '#6a3a1c'][i],
        skirt: i == 3 ? 1 : 0,
      }),
    );
    const signaller = stage.man({
      x: 2.6,
      z: 1.6,
      a: -120,
      top: '#ff6a13',
      vest: '#c8d400',
      stripe: '#f4f4e8',
      pants: '#33415c',
      hat: 'helmet',
      hatc: '#ffffff',
      beard: 1,
      fat: 0.8,
    });
    const signBone = stage.bone();
    stage.mesh(
      {
        x: -3.6,
        z: -1.5,
      },
      (painter) => {
        for (const side of [-1, 1]) {
          painter.box(side * 1.4, 0, -0.06, 0.1, 3.4, 0.1, darkSteel);
        }
      },
    );
    addSignPanel(
      stage,
      {
        bone: signBone,
        y: -0.55,
        z: 0.02,
      },
      3.1,
      1.1,
      'РЕМОНТ. ИДЁТ ПОДЪЁМ',
      {
        background: '#f2c81e',
        textColor: '#17181a',
        edge: '#17181a',
      },
    );
    addSignPanel(
      stage,
      {
        bone: signBone,
        y: -0.55,
        z: -0.02,
        a: 180,
      },
      3.1,
      1.1,
      `\u0410\u0422\u0422\u0420\u0410\u041A\u0426\u0418\u041E\u041D
\u043E\u0434\u0438\u043D \u043A\u0440\u0443\u0433 \u2014 100 \u20BD`,
      {
        background: '#e0467a',
        textColor: '#ffffff',
        edge: '#ffffff',
      },
    );
    const dustPuffs = [...Array(7)].map(() => {
      const bone = stage.bone(HIDDEN_PLACE);
      stage.mesh(
        {
          bone,
        },
        (painter) => addSphereShape(painter, 0, 0, 0, 0.35, linearColor('#b8ae9c'), 7, 0.7),
      );
      return bone;
    });
    const dizzyStars = [0, 1, 2, 3].map(() => {
      const bone = stage.bone(HIDDEN_PLACE);
      stage.mesh(
        {
          bone,
        },
        (painter) => {
          const starYellow = [1, 0.85, 0.1, 0.95];
          painter.box(0, -0.1, 0, 0.05, 0.2, 0.03, starYellow);
          painter.box(0, -0.025, 0, 0.2, 0.05, 0.03, starYellow);
        },
      );
      return bone;
    });
    const liftBubble = createThoughtSign(stage, 'Вира!', 1.6);
    const personInsideBubble = createThoughtSign(stage, 'Там человек!', 2.3);
    const occupiedBubble = createThoughtSign(stage, 'ЗАНЯТО!!!', 2.4);
    const lowerBubble = createThoughtSign(stage, 'Майна! Майна!', 2.4);
    const nextBubble = createThoughtSign(stage, 'Я следующий!', 2.4);
    const againBubble = createThoughtSign(stage, 'Ещё круг!', 2);
    stage
      .solid(() => stage.cabinSolid || [0, 0, 0.9])
      .solid(5, craneZ, 1.5)
      .solid(7.4, craneZ, 1.5);
    return {
      tick(time: number) {
        time = loopTime(time, 33);
        const clock = clampNonNegative(time);
        const lift = smoothStepPose(clock, 2.2, 7.5) * (1 - smoothStepPose(clock, 17, 21.4));
        const liftHeight = 5.1 * lift;
        const swingAmplitude = lift < 0.02 ? 0 : Math.min(1, lift * 1.4) * (10 + 9 * rampUpDown(clock, 8.6, 10, 14, 17));
        const swing = swingAmplitude * Math.sin(clock * 1.55 - 2.2) * (clock > 2.2 ? 1 : 0);
        const unusedAngle = 34 + 22 * smoothStepPose(clock, 1.8, 7.5) * (1 - smoothStepPose(clock, 17, 21.4));
        const tipX = lerp(0, -1.4, lift);
        const tipY = 8.4 + 1.6 * lift;
        const dx = tipX - boomBaseX;
        const dy = tipY - boomBaseY;
        const unusedZ = -1.4;
        const boomLength = vectorLength(dx, dy);
        const boomAngle = Math.atan2(dy, dx) / DEGREE;
        boomBone.set({
          x: boomBaseX,
          y: boomBaseY,
          z: craneZ,
          roll: boomAngle,
        });
        jibBone.set({
          x: boomBaseX + (dx / boomLength) * (boomLength - 3.85),
          y: boomBaseY + (dy / boomLength) * (boomLength - 3.85),
          z: craneZ,
          roll: boomAngle,
        });
        const unusedDepth = lerp(0, craneZ, 1);
        const cableLength = tipY - (liftHeight + 3.15);
        const hookX = tipX + cableLength * Math.sin(swing * DEGREE);
        const hookY = tipY - cableLength * Math.cos(swing * DEGREE);
        const unusedHookPoint = [hookX, hookY - 3.15, craneZ + 1.4];
        const tilt = swing * 0.55;
        const tiltCos = Math.cos(tilt * DEGREE);
        const tiltSin = Math.sin(tilt * DEGREE);
        const cabinPoint = (x: number, y: number) => [hookX + x * tiltCos - (y - 3.15) * tiltSin, hookY + (y - 3.15) * tiltCos + x * tiltSin];
        const cabinBase = cabinPoint(0, 0);
        const unusedZero = 0;
        stage.cabinSolid = liftHeight < 1.8 ? [cabinBase[0], craneZ, 0.95] : [0, -60, 0.1];
        cabinBone.set({
          x: cabinBase[0],
          y: cabinBase[1],
          z: craneZ,
          roll: tilt,
        });
        hookBone.set({
          x: hookX,
          y: hookY,
          z: craneZ,
          roll: tilt,
        });
        drawCable([tipX, tipY, craneZ], [hookX, hookY, craneZ]);
        const doorOpen = smoothStepPose(clock, 8.2, 8.7) * (1 - smoothStepPose(clock, 29.4, 30.2));
        const doorAngle = doorOpen * (108 + (lift > 0.5 ? 16 * Math.sin(clock * 2.4) : 0));
        const hinge = cabinPoint(-0.51, 0.14);
        doorBone.set({
          x: hinge[0],
          y: hinge[1],
          z: craneZ + 0.62,
          a: doorAngle,
          roll: tilt,
        });
        const isInside = clock < 22.6 || clock > 29.2;
        const dizziness = rampUpDown(clock, 22.6, 23, 27.6, 28.2);
        if (isInside) {
          const seat = cabinPoint(0, 0.1);
          occupant.at(seat[0], craneZ - 0.22, 0, seat[1]);
          occupant.y = seat[1];
          const waveSwing = Math.sin(clock * 12);
          const paperGrips = mirroredRaisedGrips(0.3, 1.24, 0.36);
          occupant.pose({
            ...composePose(
              'sit',
              clock > 8.8 && clock < 16.6
                ? {
                    ...handPoses.waveHand,
                    handPoint: [-0.34 + 0.08 * waveSwing, 1.72, 0.24],
                    fingerDirection: [-0.1 - 0.3 * waveSwing, 1, 0.05],
                  }
                : paperGrips[0],
              clock > 8.8 && clock < 16.6
                ? {
                    handPoint: [0.17, 1.16, 0.32],
                    fingerDirection: [-0.4, 0.1, 0.9],
                    palmNormal: [-0.6, 0.5, -0.2],
                    elbowDirection: [0.7, -1, -0.2],
                  }
                : paperGrips[1],
            ),
            roll: -tilt,
            head: [clock > 8.6 && clock < 17 ? 16 : 14, 0, 0],
          });
        } else {
          const walkX =
            clock < 25.6
              ? lerp(cabinBase[0], 1, smoothStepPose(clock, 22.6, 25))
              : clock < 27.8
                ? 1
                : lerp(1, cabinBase[0], smoothStepPose(clock, 27.8, 29.2));
          const walkZ =
            clock < 25.6
              ? lerp(craneZ + 0.6, 0.9, smoothStepPose(clock, 22.6, 24.6))
              : clock < 27.8
                ? 0.9
                : lerp(0.9, craneZ + 0.5, smoothStepPose(clock, 27.8, 29.2));
          occupant.y = 0;
          occupant.at(walkX + 0.12 * Math.sin(clock * 4) * dizziness, walkZ, clock < 25.4 ? 50 : clock < 27.8 ? 10 : 200, 0).pose({
            ...(clock < 25.2 || clock > 27.8 ? makeWalkPose(clock * 1.7, 0.7) : namedPoses.relax),
            roll: clock < 26 ? 9 * Math.sin(clock * 4) : 0,
            leftArm: clock > 25.8 && clock < 27.8 ? [164, 16, 0] : [14, 44 + 14 * Math.sin(clock * 4), 0],
            rightArm: clock > 25.8 && clock < 27.8 ? [164, 16, 0] : [14, 44 - 14 * Math.sin(clock * 4), 0],
            leftElbow: 24,
            rightElbow: 24,
          });
        }
        const leftHand = occupant.hand('L');
        const rightHand = occupant.hand('R');
        newspaperBone.set(
          isInside && !(clock > 8.8 && clock < 16.6)
            ? {
                x: (leftHand.x + rightHand.x) / 2,
                y: (leftHand.y + rightHand.y) / 2 + 0.04,
                z: (leftHand.z + rightHand.z) / 2 - 0.025,
                pitch: -6,
                roll: tilt,
              }
            : isInside
              ? {
                  x: leftHand.x,
                  y: leftHand.y - 0.12,
                  z: leftHand.z + 0.02,
                  roll: 14,
                  pitch: -10,
                  scale: [0.5, 1, 1],
                }
              : HIDDEN_PLACE,
        );
        const paperShow = smoothStepPose(clock, 9, 12) * (1 - smoothStepPose(clock, 20.4, 21.6));
        const paperAnchor = cabinPoint(0.3, 0.5);
        let previousPoint = [paperAnchor[0], paperAnchor[1], craneZ + 0.65];
        paperRibbon.forEach((ribbon, i) => {
          if (paperShow * paperSegments <= i) {
            return ribbon();
          }
          const t = i / paperSegments;
          const point = [
            previousPoint[0] + 0.33 + 0.12 * Math.sin(clock * 3 - i * 0.5),
            previousPoint[1] - 0.2 + 0.24 * Math.sin(clock * 4 - i * 0.7) - 0.1 * t,
            previousPoint[2] + 0.1 * Math.cos(clock * 3 - i * 0.6),
          ];
          point[1] = Math.max(0.05, point[1]);
          ribbon(previousPoint, point);
          previousPoint = point;
        });
        dustPuffs.forEach((puff, i) => {
          const angle = (i / 7) * TAU;
          const t = (clock - 21.2) / 1.1;
          puff.set(
            t > 0 && t < 1
              ? {
                  x: cabinBase[0] + Math.cos(angle) * (0.7 + 1.2 * t),
                  y: 0.1 + 0.4 * t,
                  z: craneZ + Math.sin(angle) * (0.7 + 0.9 * t),
                  scale: (0.5 + t) * (1 - smoothStepPose(t, 0.4, 1)),
                }
              : HIDDEN_PLACE,
          );
        });
        dizzyStars.forEach((star, i) => {
          const angle = clock * 5 + (i * TAU) / 4;
          const headPosition = occupant.head();
          star.set(
            dizziness > 0.1 && clock < 26
              ? {
                  x: headPosition.x + Math.cos(angle) * 0.42,
                  y: headPosition.y + 0.32,
                  z: headPosition.z + Math.sin(angle) * 0.42,
                  a: clock * 200,
                  scale: dizziness,
                }
              : HIDDEN_PLACE,
          );
        });
        const signFlip = smoothStepPose(clock, 23.4, 24.2) * (1 - smoothStepPose(clock, 31.6, 32.6));
        signBone.set({
          x: -3.6,
          y: 2.9,
          z: -1.4,
          pitch: 0,
          a: 180 * signFlip,
        });
        const holdItGrip = {
          hip: 1,
          handPoint: [-0.015, 0.865, 0.175],
          fingerDirection: [0.42, -0.88, 0.05],
          palmNormal: [0.05, 0.05, -1],
          elbowDirection: [-1, -0.3, -0.2],
        };
        const moveGrip = handPoses.shiftGrip;
        queue.forEach((onlooker, i) => {
          const isGawking = clock > 8 && clock < 17;
          const isCheering = rampUpDown(clock, 24.4, 24.8, 29, 29.6);
          onlooker.pose(
            isCheering > 0.2
              ? {
                  ...(i % 2
                    ? {
                        rightGrip: handPoses.raisedFist,
                        leftArm: [12, 16, 0],
                        leftElbow: 60,
                      }
                    : {
                        leftArm: [166, 14, 0],
                        rightArm: [166, 14, 0],
                        leftElbow: 10,
                        rightElbow: 10,
                      }),
                  dy: Math.abs(Math.sin(clock * 6 + i)) * 0.2,
                  free: 1,
                }
              : clock > 3.6 && clock < 20
                ? {
                    ...namedPoses.relax,
                    head: [-36 * lift, 0, 0],
                    ...(isGawking
                      ? [
                          {
                            rightGrip: {
                              handPoint: [-0.27, 1.86, 0.36],
                              fingerDirection: [0.05, 0.85, 0.5],
                              palmNormal: [0.9, -0.1, 0.1],
                              elbowDirection: [-1, -0.6, 0],
                            },
                          },
                          {
                            rightGrip: handPoses.handOnCheek,
                            leftGrip: handPoses.toLeftHand(handPoses.handOnCheek),
                          },
                          {
                            rightGrip: moveGrip(handPoses.shadeEyes, 0, 0.05, -0.07),
                          },
                          {
                            rightGrip: handPoses.handAtMouth,
                            leftGrip: handPoses.toLeftHand(handPoses.handAtMouth),
                          },
                          {
                            rightGrip: moveGrip(handPoses.handOnHead, 0, 0.01, -0.05),
                          },
                        ][i]
                      : {}),
                    torso: [-8 * lift, 0, 0],
                  }
                : {
                    leftLeg: [8, -6],
                    rightLeg: [-4, -6],
                    leftKnee: 20 + 16 * Math.sin(clock * 8 + i),
                    rightKnee: 20 - 16 * Math.sin(clock * 8 + i),
                    torso: [10, 0, 0],
                    rightGrip: holdItGrip,
                    leftGrip: {
                      ...handPoses.toLeftHand(holdItGrip),
                      handPoint: [0.015, 0.895, 0.205],
                    },
                  },
          );
          const hop = isCheering > 0.2 ? Math.abs(Math.sin(clock * 6 + i)) * 0.22 : 0;
          onlooker.y = hop;
        });
        signaller.pose(
          clock < 7.6
            ? composePose('belt', {
                ...handPoses.raisedHand,
                handPoint: [-0.27 + 0.05 * Math.sin(clock * 7), 1.98, 0.1 + 0.05 * Math.cos(clock * 7)],
              })
            : clock < 21
              ? composePose(
                  {
                    ...namedPoses.relax,
                    head: [-24, 0, 0],
                  },
                  {
                    handPoint: [-0.36, 1.36 + 0.26 * Math.abs(Math.sin(clock * 5)), 0.42],
                    fingerDirection: [-0.25, 0.1, 1],
                    palmNormal: [0.1, -1, 0.1],
                    elbowDirection: [-1, -0.7, -0.1],
                  },
                  clock < 14.2 ? handPoses.toLeftHand(handPoses.handOnHead) : handPoses.toLeftHand(handPoses.handAtMouth),
                )
              : {
                  ...namedPoses.belt,
                },
        );
        liftBubble.show(2.6, 2.2, 1.8, 1.3 * rampUpDown(clock, 1, 1.3, 3.4, 3.7));
        personInsideBubble.show(-3.6, 2.2, 0.9, 1.35 * rampUpDown(clock, 4.8, 5.1, 7.8, 8.1));
        occupiedBubble.show(cabinBase[0] + 0.2, liftHeight + 3.2, craneZ + 1.3, 1.55 * rampUpDown(clock, 8.8, 9, 13.6, 14));
        lowerBubble.show(2.6, 2.2, 1.8, 1.3 * rampUpDown(clock, 14.4, 14.7, 18, 18.4));
        nextBubble.show(-2.6, 2.2, 0.9, 1.35 * rampUpDown(clock, 24.6, 24.9, 27.4, 27.7));
        againBubble.show(1, 2.2, 1.3, 1.35 * rampUpDown(clock, 26, 26.3, 28, 28.3));
      },
    };
  },
};

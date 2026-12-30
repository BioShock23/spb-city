// @ts-nocheck
import {
  HIDDEN_PLACE,
  addSignPanel,
  addSphereShape,
  addTubePath,
  attachToManBone,
  createThoughtSign,
  ellipseRing,
  linearColor,
  loopTime,
  rampUpDown,
} from '../scene-kit.ts';
import { TAU, addWheel, clampNonNegative, normalizeVector, rejectFromAxis } from '../roadside-gags/kit.ts';
import { manLocalToScene } from '../roadside-gags/six.ts';
import { mirroredRaisedGrips } from '../roadside-gags.ts';
import { smoothStepPose } from '../../people/pose-math.ts';
import { blendPoses, makeWalkPose, namedPoses } from '../../people/pose-library.ts';
import { composePose, handPoses } from '../../people/hand-poses.ts';
import { lerp } from '../../../shared/math/scalar.ts';
import type { Scene } from '../scene-engine.ts';

export const shortyScene: Scene = {
  id: 'shorty',
  title: 'Приехал из Москвы в шортах',
  words: ['москвич', 'шорты', 'туча', 'дождь', 'московский вокзал', 'сапсан', 'лето', 'зонт'],
  x: 2493,
  y: -1110,
  yaw: -101,
  cameraView: [0.3, 9.4, 0.2, 0, 2],
  size: 20,
  clear: 8,
  near: 50,
  note: 'Четыре часа в поезде, и лето остаётся в Бологом. Тучу выдают на выходе, лично в руки.',
  build(stage) {
    const stationStone = linearColor('#d8d2c4');
    stage.mesh(
      {
        x: -4.6,
        z: -1.5,
      },
      (painter) => {
        for (const side of [-1, 1]) {
          painter.box(side * 1.35, 0, 0, 0.45, 3.3, 0.5, stationStone);
          painter.box(side * 1.35, 0, 0, 0.55, 0.35, 0.6, linearColor('#8d8578'));
        }
        painter.box(0, 3.3, 0, 3.4, 0.3, 0.7, stationStone);
      },
    );
    addSignPanel(
      stage,
      {
        x: -4.6,
        y: 2.35,
        z: -1.2,
        glow: 0,
      },
      2.3,
      0.85,
      `\u0412\u042B\u0425\u041E\u0414 \u0412 \u0413\u041E\u0420\u041E\u0414
\u0422\u0430\u043C +11`,
      {
        background: '#0f4f8f',
        textColor: '#ffffff',
      },
    );
    const muscovite = stage.man({
      x: -4,
      z: 0.4,
      a: 90,
      top: '#e8502a',
      sleeve: 0,
      skirt: 0,
      pants: '#d8a888',
      shoes: '#f2ece0',
      hair: '#3a2414',
      height: 1.82,
      fat: 0.2,
      rightHandPose: 1,
    });
    const unusedBone = stage.bone();
    const unusedSpare = stage.bone();
    stage.mesh(
      {
        man: muscovite,
        hold: 'hip',
      },
      (painter) => {
        painter.loft([ellipseRing(-0.42, 0.1, 0, 0.1, 0.11), ellipseRing(-0.1, 0.09, 0, 0.115, 0.125)], linearColor('#2f9fd0'));
        painter.loft([ellipseRing(-0.42, -0.1, 0, 0.1, 0.11), ellipseRing(-0.1, -0.09, 0, 0.115, 0.125)], linearColor('#2f9fd0'));
        painter.loft([ellipseRing(-0.14, 0, 0, 0.2, 0.15), ellipseRing(0.06, 0, 0, 0.2, 0.15)], linearColor('#2f9fd0'));
        const ringPoints = [];
        for (let i = 0; i <= 16; i++) {
          const angle = (i / 16) * TAU;
          ringPoints.push([Math.cos(angle) * 0.38, 0.12, Math.sin(angle) * 0.33]);
        }
        for (let i = 0; i < 16; i++) {
          addTubePath(painter, [ringPoints[i], ringPoints[i + 1]], 0.12, linearColor(i % 4 < 2 ? '#ffffff' : '#f2d01e', 0.1), 8);
        }
      },
    );
    stage.mesh(
      {
        man: muscovite,
        hold: 'head',
      },
      (painter) => {
        painter.box(0, -0.02, 0.1, 0.19, 0.06, 0.03, [0.02, 0.02, 0.03, 0.1]);
        painter.cylinder(
          0,
          0.05,
          0,
          [
            [0.26, 0],
            [0.25, 0.02],
            [0.12, 0.03],
            [0.1, 0.14],
            [0, 0.15],
          ],
          linearColor('#f2e2a8'),
          14,
        );
      },
    );
    stage.mesh(
      {
        man: muscovite,
        hold: 'back',
      },
      (painter) => {
        for (let i = 0; i < 7; i++) {
          addSphereShape(
            painter,
            -0.12 + (i % 3) * 0.12,
            -0.05 - 0.12 * ((i / 3) | 0),
            0.265,
            0.045,
            linearColor(['#ffe21f', '#ffffff'][i % 2]),
            6,
            1,
            1,
            0.4,
          );
        }
      },
    );
    const suitcaseBone = stage.bone();
    stage.mesh(
      {
        bone: suitcaseBone,
      },
      (painter) => {
        painter.box(0, 0.08, 0, 0.46, 0.66, 0.26, linearColor('#7ad03a', 0.1));
        painter.box(0, 0.74, -0.08, 0.24, 0.34, 0.03, linearColor('#9aa0a6', 0.1));
        for (const wheelX of [-0.17, 0.17]) {
          addWheel(painter, wheelX, 0.05, 0, 0.05, 0.2);
        }
      },
    );
    const sunBone = stage.bone();
    const cloudBone = stage.bone();
    stage.mesh(
      {
        bone: sunBone,
      },
      (painter) => {
        const sunColor = [1, 0.72, 0.08, 0.95];
        addSphereShape(painter, 0, 0, 0, 0.42, sunColor, 14);
        for (let i = 0; i < 10; i++) {
          const angle = (i / 10) * TAU;
          addTubePath(
            painter,
            [
              [Math.cos(angle) * 0.52, Math.sin(angle) * 0.52, 0],
              [Math.cos(angle) * 0.78, Math.sin(angle) * 0.78, 0],
            ],
            [0.06, 0.015],
            sunColor,
            5,
          );
        }
      },
    );
    stage.mesh(
      {
        bone: cloudBone,
      },
      (painter) => {
        const cloudColors = [linearColor('#5d6672'), linearColor('#6d7785'), linearColor('#525a66')];
        [
          [0, 0, 0, 0.62],
          [-0.62, -0.06, 0.05, 0.46],
          [0.64, -0.05, 0, 0.5],
          [-0.28, 0.3, -0.05, 0.48],
          [0.34, 0.32, 0, 0.44],
          [-1.05, -0.14, 0, 0.28],
          [1.08, -0.12, 0.05, 0.3],
          [0, -0.1, 0.3, 0.44],
        ].forEach(([x, y, z, radius], i) => addSphereShape(painter, x, y, z, radius, cloudColors[i % 3], 11, 0.8));
        for (const side of [-1, 1]) {
          painter.box(side * 0.24, 0, 0.7, 0.2, 0.05, 0.04, linearColor('#22252a'), 0.9, 1);
        }
        addTubePath(
          painter,
          [
            [-0.2, -0.22, 0.68],
            [0, -0.14, 0.72],
            [0.2, -0.22, 0.68],
          ],
          0.025,
          linearColor('#22252a'),
          5,
        );
      },
    );
    const raindrops = [...Array(30)].map(() => {
      const bone = stage.bone(HIDDEN_PLACE);
      stage.mesh(
        {
          bone,
        },
        (painter) =>
          painter.cylinder(
            0,
            0,
            0,
            [
              [0.018, 0],
              [0.004, 0.24],
            ],
            linearColor('#8fc0ea', 0.1),
            5,
          ),
      );
      return bone;
    });
    const puddleBone = stage.bone(HIDDEN_PLACE);
    stage.mesh(
      {
        bone: puddleBone,
      },
      (painter) =>
        painter.cylinder(
          0,
          0.012,
          0,
          [
            [1, 0],
            [0, 0.004],
          ],
          [0.06, 0.09, 0.12, 0.1],
          20,
          1.15,
          0.7,
        ),
    );
    const lightningBone = stage.bone(HIDDEN_PLACE);
    stage.mesh(
      {
        bone: lightningBone,
      },
      (painter) => {
        const lightningColor = [1, 0.9, 0.3, 0.95];
        painter.loft(
          [
            [
              [0, 0, 0],
              [0.16, 0, 0],
              [0.16, 0, 0.03],
              [0, 0, 0.03],
            ],
            [
              [-0.12, -0.42, 0],
              [0.06, -0.42, 0],
              [0.06, -0.42, 0.03],
              [-0.12, -0.42, 0.03],
            ],
          ],
          lightningColor,
          1,
        );
        painter.loft(
          [
            [
              [-0.06, -0.38, 0],
              [0.2, -0.38, 0],
              [0.2, -0.38, 0.03],
              [-0.06, -0.38, 0.03],
            ],
            [
              [-0.08, -0.95, 0],
              [-0.06, -0.95, 0],
              [-0.06, -0.95, 0.03],
              [-0.08, -0.95, 0.03],
            ],
          ],
          lightningColor,
          1,
        );
      },
    );
    const umbrellaBone = stage.bone(HIDDEN_PLACE);
    stage.mesh(
      {
        bone: umbrellaBone,
      },
      (painter) => {
        painter.cylinder(
          0,
          -0.1,
          0,
          [
            [0.016, 0],
            [0.016, 1.25],
          ],
          linearColor('#5a3a22'),
          6,
        );
        for (let i = 0; i < 8; i++) {
          const angle = (i * Math.PI) / 4;
          const nextAngle = angle + Math.PI / 4;
          const canopyColor = linearColor(i % 2 ? '#ffffff' : '#e8231a');
          painter.loft(
            [
              [
                [0, 1.2, 0],
                [0, 1.2, 0],
                [0, 1.2, 0],
              ],
              [
                [0, 1.18, 0],
                [Math.cos(angle) * 0.6, 1.05, Math.sin(angle) * 0.6],
                [Math.cos(nextAngle) * 0.6, 1.05, Math.sin(nextAngle) * 0.6],
              ],
              [
                [0, 1.18, 0],
                [Math.cos(angle) * 0.95, 0.8, Math.sin(angle) * 0.95],
                [Math.cos(nextAngle) * 0.95, 0.8, Math.sin(nextAngle) * 0.95],
              ],
            ],
            canopyColor,
          );
        }
      },
    );
    const local = stage.man({
      x: 3.1,
      z: 0.2,
      a: -60,
      top: '#4a5560',
      coat: 1,
      pants: '#22252b',
      hat: 'none',
      beard: 1,
      height: 1.78,
    });
    const newspaperBone = stage.bone();
    stage.mesh(
      {
        bone: newspaperBone,
      },
      (painter) => {
        painter.box(-0.17, -0.2, 0, 0.33, 0.44, 0.01, linearColor('#e8e4d8'), 1, 1);
        painter.box(0.17, -0.2, 0.02, 0.33, 0.44, 0.01, linearColor('#dcd8cc'));
        for (let i = 0; i < 6; i++) {
          for (const side of [-1, 1]) {
            painter.box(side * 0.17, -0.14 + i * 0.055, 0.02 + (side > 0 ? 0.012 : -0.012), 0.26, 0.02, 0.004, linearColor('#8a8880'));
          }
        }
      },
    );
    const raincoatBone = stage.bone(HIDDEN_PLACE);
    const hoodBone = stage.bone(HIDDEN_PLACE);
    stage.mesh(
      {
        bone: raincoatBone,
      },
      (painter) =>
        painter.loft(
          [
            ellipseRing(0.72, 0, 0, 0.52, 0.44, 14),
            ellipseRing(1.1, 0, 0, 0.42, 0.34, 14),
            ellipseRing(1.4, 0, 0, 0.29, 0.2, 14),
            ellipseRing(1.52, 0, 0, 0.12, 0.12, 14),
          ],
          linearColor('#f2c81e', 0.1),
          1,
        ),
    );
    stage.mesh(
      {
        bone: hoodBone,
      },
      (painter) =>
        painter.loft(
          [
            ellipseRing(1.5, 0, -0.02, 0.13, 0.13),
            ellipseRing(1.64, 0, -0.05, 0.15, 0.14),
            ellipseRing(1.8, 0, -0.05, 0.13, 0.13),
            ellipseRing(1.9, 0, -0.03, 0.05, 0.06),
          ],
          linearColor('#f2c81e', 0.1),
          1,
        ),
    );
    const heatBubble = createThoughtSign(
      stage,
      `\u0412 \u041C\u043E\u0441\u043A\u0432\u0435
\u043F\u043B\u044E\u0441 \u0442\u0440\u0438\u0434\u0446\u0430\u0442\u044C!`,
      2.6,
    );
    const whatBubble = createThoughtSign(stage, 'Это что?!', 1.9);
    const summerBubble = createThoughtSign(stage, 'Это лето', 1.9);
    const takeItBubble = createThoughtSign(
      stage,
      `\u0414\u0435\u0440\u0436\u0438, \u043C\u0435\u0441\u0442\u043D\u044B\u043C
\u0431\u0443\u0434\u0435\u0448\u044C`,
      2.5,
    );
    const crackBubble = createThoughtSign(stage, 'КРАК!', 1.5);
    return {
      tick(time: number) {
        time = loopTime(time, 34);
        const clock = clampNonNegative(time);
        const touristX =
          clock < 4
            ? lerp(-4.4, -0.2, clock / 4)
            : clock < 9.2
              ? -0.2
              : clock < 10.4
                ? lerp(-0.2, -2.2, smoothStepPose(clock, 9.2, 10.4))
                : clock < 11
                  ? -2.2
                  : clock < 12.8
                    ? lerp(-2.2, 0.9, smoothStepPose(clock, 11, 12.8))
                    : clock < 27.6
                      ? 0.9
                      : lerp(0.9, -4.4, smoothStepPose(clock, 27.6, 33.4));
        const walking =
          clock < 4 ? 1 : clock > 9.2 && clock < 10.4 ? -1 : clock > 11 && clock < 12.8 ? 1 : clock > 27.6 && clock < 33.4 ? -1 : 0;
        const wearsRaincoat = clock > 23.6 && clock < 33.6;
        const touristXAt = (moment: number) =>
          moment < 9.2
            ? -0.2
            : moment < 10.4
              ? lerp(-0.2, -2.2, smoothStepPose(moment, 9.2, 10.4))
              : moment < 11
                ? -2.2
                : moment < 12.8
                  ? lerp(-2.2, 0.9, smoothStepPose(moment, 11, 12.8))
                  : 0.9;
        const cloudLock = smoothStepPose(clock, 5.2, 7.2);
        const cloudLeave = smoothStepPose(clock, 25, 27.4);
        const cloudDrop = smoothStepPose(clock, 16, 17.4) * (1 - smoothStepPose(clock, 23, 24.2));
        const cloudX = lerp(lerp(7.4, touristXAt(clock - 0.55), cloudLock), 7.4, cloudLeave);
        const cloudY = lerp(3.35, 2.42, cloudDrop) + 0.06 * Math.sin(clock * 2);
        const cloudScale = lerp(1, 0.42, cloudDrop);
        cloudBone.set({
          x: cloudX,
          y: cloudY,
          z: 0.35,
          scale: cloudScale * (1 + 0.05 * Math.sin(clock * 3)),
          roll: 3 * Math.sin(clock * 1.7),
        });
        const sunScale = 1 - smoothStepPose(clock, 6.3, 7) + smoothStepPose(clock, 26.6, 27.6);
        sunBone.set({
          x: lerp(touristX - 0.1, -3.6, smoothStepPose(clock, 6.2, 7) * (1 - smoothStepPose(clock, 26.4, 26.6))),
          y: 4.15 + 0.1 * Math.sin(clock * 2) + 1.2 * smoothStepPose(clock, 6.3, 7) * (1 - smoothStepPose(clock, 26.4, 26.6)),
          z: 0.2,
          scale: Math.max(0.001, sunScale),
          roll: clock * 25,
        });
        const isRaining = clock > 7 && clock < 25.2;
        raindrops.forEach((drop, i) => {
          const fall = (clock * (1.5 + cloudDrop * 1.2) + i * 0.618) % 1;
          const offsetX = (((i * 0.37) % 1) - 0.5) * 2 * cloudScale * 0.98;
          const offsetZ = (((i * 0.71) % 1) - 0.5) * 0.9 * cloudScale;
          const startY = cloudY - 0.35 * cloudScale;
          const endY = clock > 13.6 && cloudDrop < 0.2 && clock < 16 ? cloudY - 0.75 : 0.05;
          drop.set(
            isRaining
              ? {
                  x: cloudX + offsetX + 0,
                  y: lerp(startY, endY, fall * fall * 0.6 + fall * 0.4),
                  z: 0.4 + offsetZ,
                  scale: lerp(1, 0.62, cloudDrop),
                }
              : HIDDEN_PLACE,
          );
        });
        puddleBone.set(
          clock > 7.6
            ? {
                x: 0.6,
                z: 0.5,
                scale: Math.max(0.001, 1.35 * smoothStepPose(clock, 7.6, 14) * (1 - smoothStepPose(clock, 28, 33))),
              }
            : HIDDEN_PLACE,
        );
        const flash = rampUpDown(clock, 18.6, 18.65, 18.85, 19);
        lightningBone.set(
          flash > 0.05
            ? {
                x: cloudX,
                y: cloudY - 0.05,
                z: 0.55,
                scale: 0.9,
              }
            : HIDDEN_PLACE,
        );
        const swimRingGrip = {
          handPoint: [-0.37, 1.205, 0.13],
          fingerDirection: [0.05, -0.12, 1],
          palmNormal: [0.1, -1, -0.1],
          elbowDirection: [-1, -0.3, -0.6],
        };
        const headCoverGrip = {
          handPoint: [-0.05, 1.885, 0],
          fingerDirection: [0.75, 0.15, 0.55],
          palmNormal: [0.1, -1, 0.1],
          elbowDirection: [-1, 0.1, 0.4],
        };
        const umbrellaOpen = smoothStepPose(clock, 13.2, 14) * (1 - smoothStepPose(clock, 21.8, 22.6));
        const jolt = clock > 18.6 && clock < 20 ? Math.sin(clock * 60) * 8 * (20 - clock) : 0;
        muscovite.at(touristX, 0.4, walking ? walking * 90 : clock < 9 ? 20 : clock > 19.6 && clock < 27 ? 50 : 0).pose(
          walking
            ? {
                ...makeWalkPose(touristX * (clock > 9 && clock < 13 ? 1 : 0.7), clock > 9 && clock < 13 ? 1.35 : 1),
                ...(clock > 9 && clock < 13
                  ? {
                      leftGrip: handPoses.toLeftHand(headCoverGrip),
                      rightElbow: 80,
                    }
                  : {
                      leftGrip: handPoses.toLeftHand(swimRingGrip),
                      rightGrip: handPoses.grip(
                        0,
                        [-0.25, 0.93, -0.33],
                        [0.1, 0.5, 0.86],
                        rejectFromAxis([0.2, -0.8, 0.5], normalizeVector([0.1, 0.5, 0.86])),
                        [-0.4, -0.2, -1],
                        {
                          root: 1,
                        },
                      ),
                    }),
                torso: [clock > 27 ? 10 : 2, 0, 0],
              }
            : clock < 6.6
              ? {
                  leftArm: [96 * smoothStepPose(clock, 4, 4.6), 78 * smoothStepPose(clock, 4, 4.6), 0],
                  rightArm: [96 * smoothStepPose(clock, 4, 4.6), 78 * smoothStepPose(clock, 4, 4.6), 0],
                  leftElbow: 10,
                  rightElbow: 10,
                  torso: [-10, 0, 0],
                  head: [-22, 0, 0],
                }
              : umbrellaOpen > 0.05
                ? composePose(
                    {
                      ...namedPoses.relax,
                      head: [cloudDrop > 0.4 ? -30 : -8, jolt, 0],
                      roll: jolt * 0.4,
                    },
                    handPoses.grip(0, [-0.13, 1.29, 0.27], [0, 1, 0.03], [0.85, 0, -0.5], [-0.8, -1, -0.2]),
                    handPoses.toLeftHand(swimRingGrip),
                  )
                : {
                    ...composePose('relax', swimRingGrip, handPoses.toLeftHand(swimRingGrip)),
                    head: [clock < 9 ? -34 : 4, 0, 0],
                  },
        );
        const rightHand = muscovite.hand('R');
        umbrellaBone.set(
          umbrellaOpen > 0.02
            ? {
                x: rightHand.x,
                y: rightHand.y,
                z: rightHand.z,
                scale: [Math.max(0.1, umbrellaOpen), 1, Math.max(0.1, umbrellaOpen)],
                roll: jolt,
              }
            : HIDDEN_PLACE,
        );
        suitcaseBone.set(
          clock < 4 || clock > 27.6
            ? {
                x: touristX - walking * 0.86,
                y: 0.02 * Math.abs(Math.sin(clock * 20)),
                z: 0.4 + walking * 0.25,
                roll: -walking * 30,
              }
            : {
                x: lerp(-0.82, 0.1, smoothStepPose(clock, 11, 12.8)),
                y: 0,
                z: -0.3,
                a: 20,
              },
        );
        attachToManBone(raincoatBone, muscovite, 1, wearsRaincoat);
        attachToManBone(hoodBone, muscovite, 2, wearsRaincoat);
        const handover = rampUpDown(clock, 21.6, 22.6, 23.6, 24.4);
        const paperGrips = mirroredRaisedGrips(0.31, 1.2, 0.37);
        local.at(lerp(3.1, 1.95, handover), 0.2 + 0.3 * handover, -70).pose(
          handover > 0.05
            ? blendPoses(namedPoses.relax, composePose('relax', handPoses.giveHand), handover)
            : {
                ...composePose('relax', paperGrips[0], paperGrips[1]),
                head: [clock > 8.6 && clock < 13 ? 0 : 18, 0, 0],
              },
        );
        const leftHand = local.hand('L');
        const paperSpot = manLocalToScene(local, [0, 1.24, 0.345]);
        newspaperBone.set(
          handover > 0.05
            ? {
                x: leftHand.x,
                y: leftHand.y - 0.16,
                z: leftHand.z,
                a: 160,
                scale: [0.45, 1, 1],
              }
            : {
                x: paperSpot[0],
                y: paperSpot[1],
                z: paperSpot[2],
                a: 70,
                pitch: -8,
              },
        );
        heatBubble.show(touristX, 2.35, 0.8, 1.15 * rampUpDown(clock, 1.4, 1.7, 5.4, 5.8));
        whatBubble.show(touristX - 1.75, 1.85, 0.6, 1.25 * rampUpDown(clock, 7.8, 8.1, 10.2, 10.5));
        summerBubble.show(3, 2.05, 0.4, 1.25 * rampUpDown(clock, 12.2, 12.5, 15, 15.4));
        crackBubble.show(cloudX + 1.1, 3, 0.7, 1.3 * rampUpDown(clock, 18.6, 18.7, 20, 20.3));
        takeItBubble.show(3.75, 1.95, 1, 1.15 * rampUpDown(clock, 22.2, 22.5, 25.6, 26));
      },
    };
  },
};

// @ts-nocheck
import { addSphereShape, addTubePath, createThoughtSign, ellipseRing, linearColor } from '../scene-kit.ts';
import {
  createPropBone,
  createPuffCloud,
  getShowWindow,
  hideBone,
  mirrorGrip,
  paperWhite,
  placeBone,
  relaxPose,
  shrugHands,
  walkRoute,
} from '../gag-kit.ts';
import { namedPoses } from '../../people/pose-library.ts';
import { smoothStepPose } from '../../people/pose-math.ts';
import { handPoses } from '../../people/hand-poses.ts';
import type { Scene } from '../scene-engine.ts';

/** сценка «Петергоф дома»: прорыв трубы, Самсон во дворе */
export const homePeterhofGag: Scene = {
  id: 'petergof',
  title: 'Петергоф дома',
  words: 'фонтан прорвало трубу самсон двор шезлонг авария',
  x: 9605,
  y: -2795,
  yaw: -115,
  see: 320,
  near: 60,
  clear: 14,
  r: 36,
  size: 34,
  cameraView: [0, 11.5, 0, 0, 10],
  note: 'Прорвало трубу. Аварийная обещала быть до вечера, соседи попросили не спешить',
  build(stage) {
    const waterBlue = linearColor('#bfe0ec', 0.12);
    const puddleDark = linearColor('#3d5a66', 0.14);
    const gold = linearColor('#e0a92c', 0.14);
    stage.mesh({}, (painter) => {
      const paintPuddle = (radius: number, y: number, color: number[]) => {
        const outline = [];
        for (let i = 0; i < 36; i++) {
          const angle = (i / 36) * 2 * Math.PI;
          const wavyRadius = radius * (1 + 0.06 * Math.sin(angle * 4) + 0.05 * Math.sin(angle * 7 + 1));
          outline.push([Math.cos(angle) * wavyRadius, y, Math.sin(angle) * wavyRadius * 0.72]);
        }
        painter.loft([outline, outline.map(() => [0, y + 0.003, 0])], color);
      };
      paintPuddle(4.3, 0.035, linearColor('#3d3a36'));
      paintPuddle(3.9, 0.05, puddleDark);
      for (let i = 0; i < 13; i++) {
        const angle = i * 0.483 + 0.2;
        const stretch = 1 + 0.2 * Math.sin(i * 5);
        painter.box(
          Math.cos(angle) * stretch,
          0,
          Math.sin(angle) * stretch * 0.8,
          0.55,
          0.22 + 0.12 * (i % 3),
          0.42,
          linearColor(i % 2 ? '#4b4c50' : '#5c5d61'),
        );
      }
      painter.cylinder(
        0,
        0,
        0,
        [
          [0.34, 0],
          [0.34, 0.42],
          [0.28, 0.42],
          [0.28, 0.1],
          [0, 0.1],
        ],
        linearColor('#7a4a30', 0.05),
        14,
      );
      painter.cylinder(
        2.3,
        0,
        -1.5,
        [
          [0.42, 0],
          [0.42, 0.62],
          [0.3, 0.72],
          [0, 0.72],
        ],
        linearColor('#5c5d61'),
        12,
      );
    });
    const dropCount = 210;
    const waterDrops = Array.from(
      {
        length: dropCount,
      },
      (unused, i) =>
        createPropBone(stage, (painter) =>
          painter.cylinder(
            0,
            -0.1,
            0,
            [
              [0, 0],
              [0.06, 0.05],
              [0.075, 0.12],
              [0, 0.22],
            ],
            i % 4 ? waterBlue : linearColor('#ffffff', 0.1),
            5,
          ),
        ),
    );
    const splashes = createPuffCloud(stage, 8, '#e6f2f6');
    const samson = stage.man({
      x: 2.3,
      z: -1.5,
      y: 0.7,
      a: -40,
      top: '#e0a92c',
      pants: '#e0a92c',
      skin: '#e6b84a',
      hair: '#c98f1c',
      shoes: '#e0a92c',
      beard: 1,
      height: 1.86,
      solid: false,
    });
    const crocodileBody = createPropBone(stage, (painter) => {
      painter.loft(
        [
          [-0.75, 0.03, 0.03],
          [-0.45, 0.08, 0.09],
          [-0.05, 0.17, 0.18],
          [0.35, 0.16, 0.17],
          [0.62, 0.12, 0.12],
        ].map(([z, radiusX, radiusY]) => ellipseRing(0, 0, 0, radiusX, radiusY, 10).map((point) => [point[0], point[2], z])),
        linearColor('#3f9a4a', 0.12),
        1,
      );
      for (const side of [-1, 1]) {
        addTubePath(
          painter,
          [
            [side * 0.12, -0.05, 0.25],
            [side * 0.32, -0.14, 0.32],
          ],
          0.05,
          linearColor('#3f9a4a', 0.12),
        );
        addTubePath(
          painter,
          [
            [side * 0.12, -0.05, -0.2],
            [side * 0.32, -0.14, -0.14],
          ],
          0.05,
          linearColor('#3f9a4a', 0.12),
        );
      }
    });
    const crocodileJaws = [1, -1].map((jawSide) =>
      createPropBone(stage, (painter) => {
        painter.loft(
          [
            [0, 0.12],
            [0.3, 0.1],
            [0.55, 0.06],
          ].map(([z, halfWidth]) => [
            [-halfWidth, 0, z],
            [halfWidth, 0, z],
            [halfWidth * 0.8, jawSide * 0.07, z],
            [-halfWidth * 0.8, jawSide * 0.07, z],
          ]),
          linearColor(jawSide > 0 ? '#3f9a4a' : '#7ac06a', 0.12),
          1,
        );
        for (let i = 0; i < 4; i++) {
          for (const side of [-1, 1]) {
            painter.box(side * 0.08, jawSide > 0 ? -0.04 : 0, 0.12 + i * 0.11, 0.02, 0.045, 0.03, paperWhite);
          }
        }
        if (jawSide > 0) {
          for (const side of [-1, 1]) {
            addSphereShape(painter, side * 0.07, 0.09, 0.05, 0.045, linearColor('#f2be2c'), 6);
          }
        }
      }),
    );
    const loungerSpots: [number, number, number, string][] = [
      [-4.6, 2.1, 64, '#e0508a'],
      [-3.2, 3.6, 44, '#2f6fb5'],
      [4.7, 2.3, -62, '#f2be2c'],
    ];
    const sunbathers = loungerSpots.map(([x, z, heading, color], i) => {
      stage.mesh(
        {
          x,
          z,
          a: -heading,
        },
        (painter) => {
          const fabric = linearColor(color);
          painter.box(0, 0.3, 0.35, 0.62, 0.05, 1.15, fabric);
          painter.loft(
            [
              [
                [-0.31, 0.3, -0.2],
                [0.31, 0.3, -0.2],
                [0.31, 0.35, -0.2],
                [-0.31, 0.35, -0.2],
              ],
              [
                [-0.31, 0.95, -0.72],
                [0.31, 0.95, -0.72],
                [0.31, 0.99, -0.68],
                [-0.31, 0.99, -0.68],
              ],
            ],
            fabric,
            1,
          );
          for (const side of [-1, 1]) {
            for (const legZ of [-0.2, 0.8]) {
              painter.box(side * 0.28, 0, legZ, 0.05, 0.3, 0.05, paperWhite);
            }
          }
        },
      );
      const skinColor = '#d8a888';
      return stage.man({
        lite: 1,
        x: x + Math.sin((heading * Math.PI) / 180) * 0.02,
        z: z + Math.cos((heading * Math.PI) / 180) * 0.02,
        a: heading,
        y: -0.1,
        isFemale: i != 1,
        fat: i == 1 ? 0.9 : 0.2,
        height: i ? 1.76 : 1.62,
        top: i == 1 ? skinColor : ['#c4392a', 0, '#2f8f8a'][i],
        pants: i == 1 ? '#c4392a' : skinColor,
        sleeve: 0,
        shoes: skinColor,
        skin: skinColor,
        hat: i == 0 ? 'top' : 0,
        hatc: '#e6cf96',
        hair: ['#6a3a22', '#3a2a1e', '#d9b45a'][i],
        pose: {
          ...namedPoses.sit,
          tilt: -22,
          leftLeg: [92, 8],
          rightLeg: [92, 8],
          leftKnee: 10,
          rightKnee: 10,
        },
      });
    });
    const umbrella = createPropBone(stage, (painter) => {
      painter.cylinder(
        0,
        0,
        0,
        [
          [0.03, 0],
          [0.03, 2.3],
        ],
        paperWhite,
        6,
      );
      for (let i = 0; i < 8; i++) {
        const startAngle = (i / 8) * 2 * Math.PI;
        const endAngle = ((i + 1) / 8) * 2 * Math.PI;
        painter.loft(
          [
            [
              [Math.cos(startAngle) * 1.25, 2, Math.sin(startAngle) * 1.25],
              [Math.cos(endAngle) * 1.25, 2, Math.sin(endAngle) * 1.25],
              [Math.cos(endAngle) * 1.2, 1.96, Math.sin(endAngle) * 1.2],
            ],
            [
              [0, 2.45, 0],
              [0, 2.45, 0],
              [0, 2.41, 0],
            ],
          ],
          linearColor(i % 2 ? '#ffffff' : '#d8452f'),
        );
      }
    });
    placeBone(umbrella, -4.8, 0, 3.4, 0, 0, 5);
    const plumber = stage.man({
      top: '#d8641f',
      vest: '#e8e000',
      stripe: '#eeeeee',
      pants: '#2b3040',
      hat: 'cap',
      hatc: '#d8641f',
      beard: 1,
      solid: false,
    });
    const plumberMate = stage.man({
      top: '#d8641f',
      vest: '#e8e000',
      stripe: '#eeeeee',
      pants: '#2b3040',
      hat: 'cap',
      hatc: '#d8641f',
      fat: 0.5,
      solid: false,
    });
    const valveWheel = createPropBone(stage, (painter) => {
      for (let i = 0; i < 14; i++) {
        const angle = (i / 14) * 2 * Math.PI;
        const nextAngle = ((i + 1) / 14) * 2 * Math.PI;
        addTubePath(
          painter,
          [
            [Math.cos(angle) * 0.3, 0, Math.sin(angle) * 0.3],
            [Math.cos(nextAngle) * 0.3, 0, Math.sin(nextAngle) * 0.3],
          ],
          0.035,
          linearColor('#c4291f', 0.1),
          5,
        );
      }
      for (let spoke = 0; spoke < 2; spoke++) {
        painter.box(0, -0.02, 0, spoke ? 0.6 : 0.05, 0.04, spoke ? 0.05 : 0.6, linearColor('#c4291f', 0.1));
      }
    });
    stage.mesh(
      {
        x: -2,
        z: -2.5,
      },
      (painter) =>
        painter.cylinder(
          0,
          0,
          0,
          [
            [0.09, 0],
            [0.09, 0.85],
          ],
          linearColor('#5c5d61', 0.1),
          8,
        ),
    );
    const shutOffBubble = createThoughtSign(stage, 'Перекрывай!', 2.2);
    const ehBubble = createThoughtSign(stage, 'Э-э-э!', 1.6);
    const returnSamsonBubble = createThoughtSign(stage, 'Верни Самсона!', 2.5);
    const untilFridayBubble = createThoughtSign(
      stage,
      `\u041B\u0430\u0434\u043D\u043E,
\u0434\u043E \u043F\u044F\u0442\u043D\u0438\u0446\u044B`,
      2.2,
    );
    const unusedOne = 1;
    const unusedZero = 0;
    stage.solid(0, 0, 1);
    const getPressure = (time: number) =>
      time < 0 ? 1 : 1 - 0.93 * smoothStepPose(time, 9.2, 11) + 1 * smoothStepPose(time, 16, 17.2) - 0.07 * smoothStepPose(time, 16, 17.2);
    const behindHeadGrip = {
      handPoint: [-0.055, 1.67, -0.1],
      fingerDirection: [0.9, 0.15, -0.1],
      palmNormal: [0.1, 0.15, 1],
      elbowDirection: [-1, 0.35, 0.25],
    };
    return {
      tick(time: number) {
        const clock = time < 0 ? 0 : time % 31;
        const elapsed = Math.max(0, time);
        const unusedScale = clock < 27 ? 1.18 : 1;
        waterDrops.forEach((drop, i) => {
          const isMainJet = i < 110;
          const jetDropCount = isMainJet ? 110 : dropCount - 110;
          const jetIndex = isMainJet ? i : i - 110;
          const flightPeriod = isMainJet ? 2.35 : 1.35;
          const age = ((elapsed / flightPeriod + (jetIndex / jetDropCount) * (isMainJet ? 1 : 3)) % 1) * flightPeriod;
          const pressure = getPressure(clock - age > 0 ? clock - age : clock);
          const launchSpeed = (isMainJet ? 11.2 : 6.2) * Math.sqrt(pressure);
          if (pressure < 0.12 && jetIndex % 3) {
            return hideBone(drop);
          }
          const angle = isMainJet ? jetIndex * 2.4 : (Math.floor((jetIndex / jetDropCount) * 12) / 12) * 2 * Math.PI + 0.26;
          const spreadSpeed = isMainJet ? 0.22 + (0.5 * ((jetIndex * 7) % 10)) / 10 : 2.5;
          const vx = Math.cos(angle) * spreadSpeed * Math.sqrt(pressure);
          const vz = Math.sin(angle) * spreadSpeed * 0.72 * Math.sqrt(pressure);
          const height = 0.4 + launchSpeed * age - 4.9 * age * age;
          if (height < 0.04) {
            return hideBone(drop);
          }
          drop.set({
            x: vx * age,
            y: height,
            z: vz * age,
            scale: [1.2, 1.2 + Math.abs(launchSpeed - 9.8 * age) * 0.09, 1.2],
          });
        });
        splashes.forEach((splash, i) => {
          const angle = i * 0.785;
          const pressure = getPressure(clock);
          placeBone(
            splash,
            Math.cos(angle) * 0.5 + 0.1 * Math.sin(elapsed * 9 + i),
            0.35 + 0.12 * Math.sin(elapsed * 11 + i * 2),
            Math.sin(angle) * 0.42,
            0,
            0,
            0,
            (0.2 + 0.07 * Math.sin(elapsed * 8 + i)) * Math.sqrt(pressure) + 0.02,
          );
        });
        const wobble = Math.sin(elapsed * 2.2);
        samson.pose({
          ...relaxPose,
          leftLeg: [30, 14],
          rightLeg: [-14, 12],
          leftKnee: 34,
          rightKnee: 14,
          torso: [10, -18, 0],
          leftArm: [92, 18 + 4 * wobble, 0],
          rightArm: [78, 10 + 4 * wobble, 0],
          leftElbow: 42,
          rightElbow: 52,
          head: [4, 14, 0],
          ...(getPressure(clock) < 0.4
            ? {
                head: [30, 0, 0],
                torso: [24, 0, 0],
              }
            : {}),
        });
        const leftHand = samson.hand('L');
        const rightHand = samson.hand('R');
        const handsX = (leftHand.x + rightHand.x) / 2;
        const handsY = (leftHand.y + rightHand.y) / 2;
        const handsZ = (leftHand.z + rightHand.z) / 2;
        placeBone(crocodileBody, handsX + 0.4, handsY - 0.35, handsZ + 0.02, -125, -28);
        const jawHinge = [handsX - 0.1, handsY - 0.02, handsZ + 0.32];
        const jawOpening = 26 + 9 * wobble;
        crocodileJaws.forEach((jaw, i) =>
          placeBone(jaw, handsX - 0.02, handsY - 0.02, handsZ + 0.2, -125, -28 + (i ? jawOpening : -jawOpening)),
        );
        sunbathers.forEach((sunbather, i) => {
          const alarm = getShowWindow(clock, 10.6, 15.6);
          sunbather.pose({
            ...namedPoses.sit,
            tilt: -22 + 14 * alarm,
            leftLeg: [92, 8],
            rightLeg: [92, 8],
            leftKnee: 10,
            rightKnee: 10,
            ...(alarm > 0.1
              ? {
                  leftArm: [130, 30 + 14 * Math.sin(clock * 9 + i), 0],
                  rightArm: [130, 30 - 14 * Math.sin(clock * 9 + i), 0],
                  leftElbow: 20,
                  rightElbow: 20,
                }
              : {
                  leftGrip: mirrorGrip(behindHeadGrip),
                  rightGrip:
                    i == 1
                      ? handPoses.handOnBelly
                      : i
                        ? {
                            ...handPoses.shadeEyes,
                            handPoint: [-0.05, 1.76, 0.12],
                          }
                        : behindHeadGrip,
                }),
            head: [-6, 8 * Math.sin(clock * 0.8 + i), 0],
          });
        });
        walkRoute(
          plumber,
          clock,
          [
            [0, -8.6, -3.4, 90],
            [2, -8.6, -3.4],
            [6.2, -2.4, -2.98, 35],
            [24.5, -2.4, -2.98, 35],
            [29, -8.6, -3.4, 90],
          ],
          relaxPose,
        );
        if (clock >= 6.2 && clock < 24.5) {
          const wheelLocal = handPoses.toManLocal(plumber, [-2, 0.93, -2.5]);
          const wheelTurn = 0.55 * Math.sin(clock * 6) * (getShowWindow(clock, 8.4, 11.4) + getShowWindow(clock, 15.4, 18));
          const handRadius = 0.3 / plumber.heightScale;
          const handOffset = [-handRadius * Math.cos(wheelTurn), handRadius * Math.sin(wheelTurn)];
          const wheelGrip = {
            root: 1,
            fingerDirection: [0.1, -0.35, 1],
            palmNormal: [0, -1, -0.35],
            elbowDirection: [-1, -0.2, -0.3],
          };
          plumber.pose({
            ...relaxPose,
            torso: [24, 0, 0],
            rightGrip: {
              ...wheelGrip,
              handPoint: [wheelLocal[0] + handOffset[0], wheelLocal[1], wheelLocal[2] + handOffset[1]],
            },
            leftGrip: {
              ...wheelGrip,
              fingerDirection: [-0.1, -0.35, 1],
              elbowDirection: [1, -0.2, -0.3],
              handPoint: [wheelLocal[0] - handOffset[0], wheelLocal[1], wheelLocal[2] - handOffset[1]],
            },
            head: [-16, clock > 11.6 && clock < 15 ? 26 * Math.sin(clock * 2) : 0, 0],
          });
        }
        walkRoute(
          plumberMate,
          clock,
          [
            [0, -9.6, -2.6, 90],
            [2, -9.6, -2.6],
            [6.8, -3.4, -1.6, 70],
            [24.5, -3.4, -1.6, 70],
            [29.4, -9.6, -2.6, 90],
          ],
          clock < 17
            ? {
                ...namedPoses.belt,
                head: [-14, 0, 0],
              }
            : {
                ...relaxPose,
                ...shrugHands,
                head: [-20, 0, 0],
              },
        );
        valveWheel.set({
          x: -2,
          y: 0.9,
          z: -2.5,
          a: 260 * (smoothStepPose(clock, 8.6, 11) - smoothStepPose(clock, 15.6, 17.4)),
        });
        shutOffBubble.show(-3.2, 2.15, -1.5, getShowWindow(clock, 6.8, 9.2));
        ehBubble.show(-3.6, 1.55, 3.2, getShowWindow(clock, 11, 13));
        returnSamsonBubble.show(4.2, 1.6, 2.4, getShowWindow(clock, 12.6, 15.6));
        untilFridayBubble.show(-3.1, 2.15, -1.4, getShowWindow(clock, 18, 21.6));
      },
    };
  },
};

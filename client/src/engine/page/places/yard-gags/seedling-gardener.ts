import { HIDDEN_PLACE, addSphereShape, addTubePath, createThoughtSign, ellipseRing, linearColor } from '../scene-kit.ts';
import {
  addGroundSlab,
  carryHands,
  createCueTrigger,
  createPropBone,
  darkGrey,
  getShowWindow,
  inkBlack,
  makeClapPose,
  makeHoldTrayPose,
  metalGrey,
  mirrorGrip,
  placeBone,
  placeMan,
  relaxPose,
  throwBone,
  withNearbyAudio,
} from '../gag-kit.ts';
import { smoothStepPose } from '../../people/pose-math.ts';
import { makeWalkPose, walkCycleLength } from '../../people/pose-library.ts';
import { handPoses } from '../../people/hand-poses.ts';
import { clampUnit, lerp } from '../../../shared/math/scalar.ts';
import type { Scene } from '../scene-engine.ts';
import type { PosedPerson } from '../../people/figure.ts';

/** сценка «Дачник с рассадой»: стопка ящиков проходит габарит лимбо */
export const seedlingGardenerGag: Scene = {
  id: 'rassada',
  title: 'Дачник с рассадой',
  words: 'дачник рассада электричка девяткино помидоры лимбо',
  x: 7190,
  y: 12302,
  yaw: -163,
  pad: [13, 3.2, 0, 0],
  clear: 11,
  near: 26,
  r: 30,
  cameraView: [0.3, 9, 0.2, 0, 8],
  note: 'Май, электричка. Рассаду провозят только лежа, зато всю сразу',
  build(stage) {
    const steelGrey = linearColor('#b9bec2', 0.06);
    const frameBlue = linearColor('#2f5b87', 0.08);
    const leafGreens = ['#4f8f3a', '#5fa544', '#3f7a30'].map((color) => linearColor(color));
    addGroundSlab(stage, 13, 3.2, '#77787c');
    stage.mesh({}, (painter) => {
      for (const side of [-1, 1]) {
        painter.box(0, 0.03, side, side < 0 ? 0.5 : 0.12, 2.1, side < 0 ? 0.16 : 0.12, side < 0 ? steelGrey : linearColor('#f2be2c', 0.06));
      }
      painter.box(0, 2.13, 0, 0.62, 0.55, 2.3, frameBlue);
      for (let i = 0; i < 4; i++) {
        painter.box(0, 0.2 + i * 0.5, 1, 0.13, 0.25, 0.13, inkBlack);
      }
      addTubePath(
        painter,
        [
          [-2.6, 0.95, -1],
          [-0.2, 0.95, -1],
        ],
        0.04,
        metalGrey,
      );
      addTubePath(
        painter,
        [
          [0.2, 0.95, -1],
          [2.6, 0.95, -1],
        ],
        0.04,
        metalGrey,
      );
      for (const x of [-2.6, -1.4, 1.4, 2.6]) {
        painter.box(x, 0, -1, 0.06, 0.95, 0.06, metalGrey);
      }
    });
    stage.solid(0, -1, 0.4);
    stage.solid(0, 1, 0.4);
    stage.panel(
      {
        x: 3.6,
        y: 2,
        z: -1.3,
      },
      3.3,
      0.7,
      stage.paintTexture(560, 120, (ctx, canvasWidth: number, canvasHeight) => {
        ctx.fillStyle = '#20427a';
        ctx.fillRect(0, 0, canvasWidth, canvasHeight);
        ctx.fillStyle = '#fff';
        ctx.textAlign = 'center';
        ctx.font = '800 66px Arial,sans-serif';
        ctx.fillText('К ЭЛЕКТРИЧКАМ →', canvasWidth / 2, 84, canvasWidth - 24);
      }),
    );
    stage.mesh({}, (painter) => {
      for (const side of [-1, 1]) {
        painter.box(3.6 + side * 1.3, 0, -1.36, 0.08, 2.1, 0.06, darkGrey);
      }
      painter.box(3.6, 1.97, -1.33, 3.36, 0.76, 0.03, darkGrey);
    });
    stage.panel(
      {
        x: 0,
        y: 2.2,
        z: 1.16,
      },
      0.6,
      0.42,
      stage.paintTexture(120, 84, (ctx, canvasWidth: number, canvasHeight) => {
        ctx.fillStyle = '#fff';
        ctx.fillRect(0, 0, canvasWidth, canvasHeight);
        ctx.fillStyle = '#c4121a';
        ctx.textAlign = 'center';
        ctx.font = '800 46px Arial';
        ctx.fillText('2,1 м', canvasWidth / 2, 58);
      }),
    );
    const crateCount = 8;
    const crateStep = 0.44;
    const crates = Array.from(
      {
        length: crateCount,
      },
      (unused, i) =>
        createPropBone(stage, (painter) => {
          const wood = linearColor(['#c9a06a', '#b98a52', '#d8b27a'][i % 3]);
          for (const side of [-1, 1]) {
            painter.box(side * 0.36, 0, 0, 0.03, 0.13, 0.5, wood);
            painter.box(0, 0, side * 0.25, 0.75, 0.13, 0.03, wood);
          }
          painter.box(0, 0, 0, 0.72, 0.03, 0.5, wood);
          painter.box(0, 0.03, 0, 0.7, 0.07, 0.47, linearColor('#3a2818'));
          for (let column = 0; column < 4; column++) {
            for (let row = 0; row < 2; row++) {
              const plantX = -0.26 + column * 0.175;
              const plantZ = -0.12 + row * 0.24;
              const stemHeight = 0.22 + 0.08 * ((column * 3 + row * 5 + i) % 3) * 0.5;
              const leafColor = leafGreens[(column + row + i) % 3];
              painter.box(plantX, 0.1, plantZ, 0.014, stemHeight, 0.014, leafColor);
              for (let leafIndex = 0; leafIndex < 4; leafIndex++) {
                const angle = leafIndex * 1.7 + column;
                const leafLength = 0.11;
                painter.loft(
                  [
                    [
                      [plantX, 0.14 + stemHeight * 0.25 * leafIndex, plantZ],
                      [plantX + 0.004, 0.14 + stemHeight * 0.25 * leafIndex, plantZ],
                      [plantX, 0.145 + stemHeight * 0.25 * leafIndex, plantZ],
                    ],
                    [
                      [
                        plantX + Math.cos(angle) * leafLength * 0.6 - Math.sin(angle) * 0.035,
                        0.18 + stemHeight * 0.25 * leafIndex,
                        plantZ + Math.sin(angle) * leafLength * 0.6 + Math.cos(angle) * 0.035,
                      ],
                      [
                        plantX + Math.cos(angle) * leafLength * 0.6 + Math.sin(angle) * 0.035,
                        0.18 + stemHeight * 0.25 * leafIndex,
                        plantZ + Math.sin(angle) * leafLength * 0.6 - Math.cos(angle) * 0.035,
                      ],
                      [
                        plantX + Math.cos(angle) * leafLength * 0.6,
                        0.185 + stemHeight * 0.25 * leafIndex,
                        plantZ + Math.sin(angle) * leafLength * 0.6,
                      ],
                    ],
                    [
                      [plantX + Math.cos(angle) * leafLength, 0.16 + stemHeight * 0.25 * leafIndex, plantZ + Math.sin(angle) * leafLength],
                      [plantX + Math.cos(angle) * leafLength, 0.16 + stemHeight * 0.25 * leafIndex, plantZ + Math.sin(angle) * leafLength],
                      [plantX + Math.cos(angle) * leafLength, 0.162 + stemHeight * 0.25 * leafIndex, plantZ + Math.sin(angle) * leafLength],
                    ],
                  ],
                  leafColor,
                );
              }
              if ((column + row + i) % 4 == 0) {
                addSphereShape(
                  painter,
                  plantX + 0.05,
                  0.2 + stemHeight * 0.4,
                  plantZ + 0.03,
                  0.035,
                  linearColor(i == 5 ? '#f2be2c' : '#d8301f', 0.12),
                  6,
                );
              }
            }
          }
        }),
    );
    const gardener = stage.man({
      top: '#c9b48a',
      pants: '#5a6a4a',
      shoes: '#2f4a3a',
      hair: '#8a8a8a',
      beard: 1,
      height: 1.78,
      solid: false,
    });
    const panamaBone = stage.bone(HIDDEN_PLACE);
    const stationAttendant = stage.man({
      x: 2.7,
      z: 0.55,
      a: -70,
      isFemale: 1,
      height: 1.68,
      top: '#20427a',
      skirt: 1,
      skirtc: '#20427a',
      legs: '#c9a58a',
      hat: 'cap',
      hatc: '#c4291f',
      hair: '#c4562a',
    });
    const passengerMan = stage.man({
      x: -3.4,
      z: -1.9,
      a: 20,
      top: '#7a2f3a',
      pants: '#23262e',
      height: 1.8,
    });
    const passengerWoman = stage.man({
      x: -2.5,
      z: -2.1,
      a: -10,
      isFemale: 1,
      top: '#f2be2c',
      pants: '#2b3a55',
      long: 1,
    });
    const fallingLeaves = Array.from(
      {
        length: 12,
      },
      () => createPropBone(stage, (painter) => painter.box(0, 0, 0, 0.09, 0.01, 0.05, leafGreens[0])),
    );
    stage.mesh(
      {
        bone: panamaBone,
      },
      (painter) => {
        painter.loft(
          [
            ellipseRing(0.05, 0, 0, 0.2, 0.21),
            ellipseRing(0.06, 0, 0, 0.09, 0.1),
            ellipseRing(0.17, 0, 0, 0.075, 0.085),
            ellipseRing(0.18, 0, 0, 0.02, 0.02),
          ],
          linearColor('#f4f2ea'),
          1,
        );
      },
    );
    const carefulTomatoesBubble = createThoughtSign(
      stage,
      `\u041E\u0441\u0442\u043E\u0440\u043E\u0436\u043D\u043E,
\u043F\u043E\u043C\u0438\u0434\u043E\u0440\u044B!`,
      2.4,
    );
    const tooTallBubble = createThoughtSign(stage, 'Высоковато…', 2.1);
    const oopsBubble = createThoughtSign(stage, 'Опа!', 1.4);
    const ticketPerBushBubble = createThoughtSign(
      stage,
      `\u0417\u0430 \u043A\u0430\u0436\u0434\u044B\u0439
\u043A\u0443\u0441\u0442 \u0431\u0438\u043B\u0435\u0442!`,
      2.3,
    );
    const fireCue = createCueTrigger();
    const unusedZero = 0;
    const trayGrip = makeHoldTrayPose(1.1, 0.42);
    return {
      tick(time: number) {
        const clock = time < 0 ? 0 : time % 30;
        fireCue(clock, 'x', 4.1, () => withNearbyAudio(stage, (sound) => sound.bump(0.8)));
        const route = [
          [0, -8.6],
          [4.1, -0.72],
          [4.6, -1.25],
          [7.6, -1.25],
          [8.6, -1.7],
          [14.8, 2],
          [16, 2],
          [20.2, 2],
          [25, 9.6],
          [30, 9.6],
        ];
        let x = route[0][1];
        let walked = 0;
        let isWalking = false;
        for (let i = 0; i < route.length - 1; i++) {
          const [startTime, startX] = route[i];
          const [endTime, endX] = route[i + 1];
          if (clock <= startTime) {
            break;
          }
          const t = clampUnit((clock - startTime) / (endTime - startTime));
          if (t < 1 && startX != endX) {
            isWalking = true;
          }
          x = lerp(startX, endX, t);
          walked += Math.abs(endX - startX) * t;
        }
        const duck = smoothStepPose(clock, 7.6, 9.2) * (1 - smoothStepPose(clock, 14.4, 16));
        const jolt = clock > 4.1 ? Math.exp(-(clock - 4.1) * 2.2) : 0;
        const gaitPhase = walked / (duck > 0.5 ? 0.8 : walkCycleLength);
        const walking = isWalking ? 1 : 0;
        placeMan(gardener, x, 0, 90).pose({
          ...makeWalkPose(isWalking ? gaitPhase : 0.02, duck > 0.3 ? 0.35 : 0.85),
          ...(duck > 0
            ? {
                leftLeg: [lerp(26 * Math.sin(gaitPhase * 6.28), 46 + 10 * Math.sin(gaitPhase * 6.28), duck), 8],
                rightLeg: [lerp(-26 * Math.sin(gaitPhase * 6.28), 46 - 10 * Math.sin(gaitPhase * 6.28), duck), 8],
                leftKnee: lerp(16, 92 + 8 * Math.sin(gaitPhase * 6.28), duck),
                rightKnee: lerp(16, 92 - 8 * Math.sin(gaitPhase * 6.28), duck),
              }
            : {}),
          torso: [lerp(-8, -58, duck) - 6 * jolt, 0, 0],
          tilt: -6 * duck,
          head: [lerp(0, 34, duck), duck > 0.4 ? 0 : clock > 5 && clock < 7.4 ? -30 * Math.sin(clock * 2) : 0, 0],
          leftArm: [82, 6, 0],
          rightArm: [82, 6, 0],
          leftElbow: 30,
          rightElbow: 30,
          ...(duck < 1
            ? {
                rightGrip: {
                  ...trayGrip.rightGrip,
                  w: 1 - duck,
                },
                leftGrip: {
                  ...trayGrip.leftGrip,
                  w: 1 - duck,
                },
              }
            : {}),
        });
        const leftHand = gardener.hand('L');
        const rightHand = gardener.hand('R');
        const handsX = (leftHand.x + rightHand.x) / 2;
        const handsY = (leftHand.y + rightHand.y) / 2;
        let crateX = handsX + lerp(0.12, -0.02, duck);
        let crateY = handsY + lerp(-0.02, 0.06, duck);
        const stackAngle = lerp(-3, -81, duck);
        for (let i = 0; i < crateCount; i++) {
          const heightShare = i / crateCount;
          const leanAngle =
            stackAngle +
            (1 - duck) *
              (heightShare * (walking * 3.2 * Math.sin(clock * 4.2 - i * 0.5) + 1.2 * Math.sin(clock * 1.7 - i * 0.4)) -
                26 * jolt * heightShare * Math.cos((clock - 4.1) * 7 - i * 0.35) * (clock > 4.1 ? 1 : 0));
          const leanRadians = (leanAngle * Math.PI) / 180;
          crates[i].set({
            x: crateX,
            y: crateY,
            z: 0,
            roll: -leanAngle,
          });
          crateX += Math.sin(leanRadians) * crateStep;
          crateY += Math.cos(leanRadians) * crateStep;
        }
        const head = gardener.head();
        placeBone(
          panamaBone,
          head.x,
          head.y,
          head.z,
          90,
          gardener.currentPose.torso[0] + gardener.currentPose.head[0] + gardener.currentPose.tilt,
        );
        fallingLeaves.forEach((leaf, i) =>
          throwBone(
            leaf,
            [-0.4, 2.6 + 0.2 * (i % 4), 0.3 * Math.sin(i * 3)],
            [-1.5 + 0.35 * (i % 5), 1.2 + 0.5 * (i % 3), 0.9 * Math.sin(i * 2)],
            clock - 4.12,
            1.3,
            2.6,
          ),
        );
        stationAttendant.pose(
          clock > 16.2 && clock < 20.4
            ? {
                ...relaxPose,
                rightGrip: {
                  ...handPoses.giveHand,
                  handPoint: [-0.1 + 0.03 * Math.sin(clock * 5), 1.16, 0.46],
                },
                leftGrip: mirrorGrip(handPoses.handOnHip),
              }
            : {
                ...relaxPose,
                ...carryHands,
                head: [duck > 0.3 ? 14 : -10, 0, 0],
              },
        );
        stationAttendant.at(
          2.7 + 0.55 * (smoothStepPose(clock, 19.6, 20.4) - smoothStepPose(clock, 24, 25)),
          0.55 + 0.75 * (smoothStepPose(clock, 19.6, 20.4) - smoothStepPose(clock, 24, 25)),
          -70,
        );
        const applause = getShowWindow(clock, 14.4, 18);
        for (const [passenger, i] of [
          [passengerMan, 0],
          [passengerWoman, 1],
        ] as [PosedPerson, number][]) {
          passenger.pose(
            applause > 0.2
              ? {
                  ...relaxPose,
                  ...makeClapPose(Math.sin(clock * 9 + i)),
                }
              : {
                  ...relaxPose,
                  head: [duck > 0.3 ? 10 : -12, 0, 0],
                  ...(i
                    ? {
                        leftGrip: mirrorGrip(handPoses.handOnHip),
                      }
                    : carryHands),
                },
          );
        }
        carefulTomatoesBubble.show(-3.4, 2, 0.6, getShowWindow(clock, 1, 3.6));
        tooTallBubble.show(-1.7, 2, 0.7, getShowWindow(clock, 5, 7.5));
        oopsBubble.show(1.9, 2.25, 0.7, getShowWindow(clock, 15, 16.8));
        ticketPerBushBubble.show(3.1, 1.95, 1, getShowWindow(clock, 16.8, 20.2));
      },
    };
  },
};

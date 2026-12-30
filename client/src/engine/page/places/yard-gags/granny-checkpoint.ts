// @ts-nocheck
import { addSphereShape, addTubePath, createThoughtSign, ellipseRing, linearColor } from '../scene-kit.ts';
import {
  addGroundSlab,
  attachToHand,
  bothHands,
  createCueTrigger,
  createPropBone,
  darkGrey,
  getShowWindow,
  hideBone,
  hideMan,
  inkBlack,
  lerpGrip,
  makeHoldTrayPose,
  metalGrey,
  mirrorGrip,
  placeBone,
  placeMan,
  relaxPose,
  shrugHands,
  walkRoute,
  warpLoopTime,
  withNearbyAudio,
  woodBrown,
} from '../gag-kit.ts';
import { createCat } from '../scene-props.ts';
import { handPoses } from '../../people/hand-poses.ts';
import { blendPoses, namedPoses } from '../../people/pose-library.ts';
import { smoothStepPose } from '../../people/pose-math.ts';
import { clampUnit, lerp } from '../../../shared/math/scalar.ts';
import type { Scene } from '../scene-engine.ts';

/** сценка «Бабушки: рамка досмотра»: без шапки не пройти */
export const grannyCheckpointGag: Scene = {
  id: 'babki',
  title: 'Бабушки: рамка досмотра',
  words: 'бабушки лавочка подъезд парадная рамка контроль шапка',
  x: 587,
  y: -8844,
  yaw: 89,
  pad: [12.5, 3.4, 0, 0.1],
  clear: 9,
  near: 26,
  r: 28,
  cameraView: [0.3, 6.6, 0.7, -0.3, 4],
  note: 'Проносить можно: рассаду и котов. Без шапки не пройдёт никто',
  build(stage) {
    const frameGrey = linearColor('#dfe5ea', 0.1);
    const darkPanel = linearColor('#23262b', 0.05);
    addGroundSlab(stage, 12.5, 3.4, '#a3a29c', 0, 0.1);
    stage.mesh(
      {
        a: 52,
      },
      (painter) => {
        for (const z of [-0.72, 0.72]) {
          painter.box(0, 0.03, z, 0.28, 2.25, 0.18, frameGrey);
        }
        painter.box(0, 2.28, 0, 0.5, 0.7, 1.64, darkPanel);
        for (const z of [0.82]) {
          for (let i = 0; i < 5; i++) {
            painter.box(0, 0.35 + i * 0.38, z, 0.18, 0.05, 0.01, darkPanel);
          }
        }
      },
    );
    stage.mesh({}, (painter) => {
      painter.box(3, 0.42, -1.55, 3.2, 0.08, 0.5, woodBrown);
      painter.box(3, 0.62, -1.8, 3.2, 0.4, 0.06, woodBrown);
      for (const side of [-1, 1]) {
        painter.box(3 + side * 1.4, 0, -1.6, 0.09, 0.44, 0.42, darkGrey);
      }
      painter.box(-1.6, 0, -1.35, 1.5, 0.75, 0.6, darkPanel);
      painter.box(-1.6, 0.75, -1.35, 1.6, 0.05, 0.7, metalGrey);
    });
    stage.solid(0.57, -0.44, 0.3);
    stage.solid(-0.57, 0.44, 0.3);
    stage.solid(-1.6, -1.35, 0.7);
    for (const x of [1.4, 2.6, 3.8]) {
      stage.solid(x, -1.6, 0.5);
    }
    stage.panel(
      {
        x: -1.6,
        y: 0.12,
        z: -1.04,
      },
      1.4,
      0.55,
      stage.paintTexture(260, 102, (ctx, canvasWidth: number, canvasHeight) => {
        ctx.fillStyle = '#f2be2c';
        ctx.fillRect(0, 0, canvasWidth, canvasHeight);
        ctx.fillStyle = '#17181b';
        ctx.textAlign = 'center';
        ctx.font = '800 36px Arial,sans-serif';
        ctx.fillText('КОНТРОЛЬ', canvasWidth / 2, 44);
        ctx.fillText('ПАРАДНОЙ № 2', canvasWidth / 2, 86, canvasWidth - 16);
      }),
    );
    const frameLamps = ['#ff2a1a', '#2aff5a'].map((hexColor, i) =>
      createPropBone(stage, (painter) => {
        const glowColor = [...(i ? [0.05, 0.9, 0.15] : [1, 0.06, 0.03]), 0.95];
        painter.cylinder(
          0,
          2.98,
          0,
          [
            [0.2, 0],
            [0.2, 0.2],
            [0.12, 0.32],
            [0, 0.34],
          ],
          glowColor,
          12,
        );
        for (const z of [-0.72, 0.72]) {
          for (const side of [-1, 1]) {
            painter.box(side * 0.15, 0.12, z, 0.03, 2.1, 0.07, glowColor);
          }
        }
      }),
    );
    frameLamps.forEach((lamp) => placeBone(lamp, 0, 0, 0, -52));
    stage.panel(
      {
        a: -38,
        x: 0.27 * Math.cos((52 * Math.PI) / 180),
        z: 0.27 * Math.sin((52 * Math.PI) / 180),
        y: 2.3,
      },
      1.62,
      0.66,
      stage.paintTexture(420, 171, (ctx, canvasWidth: number, canvasHeight) => {
        ctx.fillStyle = '#d8261c';
        ctx.fillRect(0, 0, canvasWidth, canvasHeight);
        ctx.fillStyle = '#fff';
        ctx.textAlign = 'center';
        ctx.font = '900 62px Arial,sans-serif';
        ctx.fillText('БЕЗ ШАПКИ', canvasWidth / 2, 72, canvasWidth - 24);
        ctx.fillText('НЕЛЬЗЯ', canvasWidth / 2, 142, canvasWidth - 24);
      }),
    );
    const benchGrannies = ([
      ['#a06ad0', '#fff0d8', 1.55],
      ['#3fb06a', '#ff4a38', 1.5],
      ['#e0703f', '#6ac0f0', 1.58],
    ] as [string, string, number][]).map(([topColor, scarfColor, manHeight], i) =>
      stage.man({
        x: 2 + i * 1,
        z: -1.5,
        isFemale: 1,
        height: manHeight,
        top: topColor,
        coat: 2,
        hat: 'hood',
        hatc: scarfColor,
        fat: 0.45,
        shoes: '#3a2a20',
        legs: '#8a6a4a',
        skirt: 2,
        skirtc: topColor,
        solid: false,
      }),
    );
    const guardGranny = stage.man({
      rightHandPose: 1,
      isFemale: 1,
      height: 1.56,
      top: '#3a80c8',
      coat: 2,
      hat: 'hood',
      hatc: '#ffd23a',
      fat: 0.5,
      shoes: '#3a2a20',
      vest: '#d8e000',
      stripe: '#dddddd',
      solid: false,
    });
    const detectorWand = createPropBone(stage, (painter) => {
      painter.cylinder(
        0,
        -0.08,
        0,
        [
          [0.022, 0],
          [0.022, 0.2],
        ],
        inkBlack,
        6,
      );
      painter.box(0, 0.12, 0, 0.09, 0.34, 0.03, linearColor('#2b2d33', 0.1));
      painter.box(0, 0.4, 0.02, 0.05, 0.03, 0.02, [1, 0.1, 0.05, 0.95]);
    });
    const hatlessLad = stage.man({
      top: '#e0508a',
      pants: '#2b3a55',
      hair: '#5a3a22',
      height: 1.82,
      shoes: '#f0f0ee',
      solid: false,
    });
    const courier = stage.man({
      top: '#f2be2c',
      pants: '#23262e',
      hat: 'cap',
      hatc: '#f2be2c',
      height: 1.78,
      solid: false,
    });
    const courierBag = createPropBone(stage, (painter) => {
      painter.box(0, -0.1, 0, 0.5, 0.5, 0.4, linearColor('#f2be2c'));
      painter.box(0, 0.1, 0.205, 0.4, 0.12, 0.01, inkBlack);
    });
    const pizzaBox = createPropBone(stage, (painter) => {
      painter.box(0, 0, 0, 0.46, 0.06, 0.46, linearColor('#e8d8b8'));
      painter.box(0, 0.061, 0, 0.34, 0.004, 0.34, linearColor('#c4392a'));
    });
    const knitHat = createPropBone(stage, (painter) => {
      const woolGreen = linearColor('#2f8f6a');
      const woolWhite = linearColor('#f4f2ea');
      painter.loft(
        [
          ellipseRing(0, 0, 0, 0.115, 0.13),
          ellipseRing(0.07, 0, 0, 0.118, 0.134),
          ellipseRing(0.17, 0, -0.01, 0.085, 0.1),
          ellipseRing(0.22, 0, -0.01, 0.02, 0.03),
        ],
        woolGreen,
        1,
      );
      painter.loft([ellipseRing(0, 0, 0, 0.12, 0.136), ellipseRing(0.05, 0, 0, 0.122, 0.138)], woolWhite);
      addSphereShape(painter, 0, 0.26, -0.01, 0.065, woolWhite, 8);
      for (const side of [-1, 1]) {
        addTubePath(
          painter,
          [
            [side * 0.115, 0.02, 0],
            [side * 0.115, -0.12, 0.03],
          ],
          0.025,
          woolGreen,
        );
      }
    });
    const cat = createCat(
      stage,
      {
        x: -60,
        z: 0,
      },
      '#e8e4da',
      {
        stand: 1,
      },
    );
    const beepBubble = createThoughtSign(stage, 'ПИ-И-ИП!', 1.9);
    const whyNoHatBubble = createThoughtSign(
      stage,
      `\u041F\u043E\u0447\u0435\u043C\u0443
\u0431\u0435\u0437 \u0448\u0430\u043F\u043A\u0438?!`,
      2.3,
    );
    const pizzaAnalysisBubble = createThoughtSign(
      stage,
      `\u041F\u0438\u0446\u0446\u0430?
\u042D\u0442\u043E \u043D\u0430 \u0430\u043D\u0430\u043B\u0438\u0437`,
      2.4,
    );
    const comeThroughBubble = createThoughtSign(
      stage,
      `\u041F\u0440\u043E\u0445\u043E\u0434\u0438,
\u0441\u043E\u043A\u043E\u043B\u0438\u043A`,
      2.1,
    );
    const oneOfUsBubble = createThoughtSign(stage, 'Свой', 1.4);
    const fireCue = createCueTrigger();
    const trayGrip = makeHoldTrayPose(1.1, 0.4);
    const nibbleGrip = {
      ...handPoses.handAtMouth,
      handPoint: [-0.03, 1.575, 0.16],
    };
    const lapGrip = {
      handPoint: [-0.1, 1, 0.3],
      fingerDirection: [0.35, -0.1, 1],
      palmNormal: [0.2, -1, 0.1],
      elbowDirection: [-1, -0.5, -0.4],
    };
    return {
      tick(time: number) {
        const clock = warpLoopTime(time, 2.2, 1.3, 8.6, 35);
        const isAlarm = (clock > 3.4 && clock < 8.6) || (clock > 14.4 && clock < 18.6);
        const isLampLit = isAlarm && (clock * 4) % 1 < 0.6;
        fireCue(clock, 'p', 3.4, () => withNearbyAudio(stage, (sound) => sound.sub1('chime')));
        if (isLampLit) {
          placeBone(frameLamps[0], 0, 0, 0, -52);
        } else {
          hideBone(frameLamps[0]);
        }
        if (isAlarm) {
          hideBone(frameLamps[1]);
        } else {
          placeBone(frameLamps[1], 0, 0, 0, -52);
        }
        if (clock < 12.8) {
          walkRoute(
            hatlessLad,
            clock,
            [
              [0, -7.4, 0],
              [3.3, -0.05, 0],
              [3.5, -0.05, 0, 90],
              [9, -0.05, 0, 90],
              [12.8, 7.6, 0.1],
            ],
            clock < 8
              ? {
                  ...relaxPose,
                  leftArm: [clock > 4 && clock < 8 ? 168 : 4, 30, 0],
                  rightArm: [clock > 4 && clock < 8 ? 168 : 4, 30, 0],
                  head: [0, clock > 4 && clock < 8 ? -30 : 0, 0],
                }
              : relaxPose,
          );
        } else {
          hideMan(hatlessLad);
        }
        if (clock < 13.2 && hatlessLad.y > -1 && clock > 8) {
          const head = hatlessLad.head();
          placeBone(knitHat, head.x, head.y + 0.03, head.z, hatlessLad.a, hatlessLad.currentPose.torso[0] + hatlessLad.currentPose.head[0]);
        }
        if (clock > 10.8 && clock < 24) {
          walkRoute(
            courier,
            clock,
            [
              [10.8, -7.6, 0],
              [14.3, -0.05, 0],
              [18.9, -0.05, 0, 90],
              [22.6, 7.8, 0.1],
            ],
            clock < 16.4
              ? {
                  ...relaxPose,
                  ...trayGrip,
                }
              : {
                  ...relaxPose,
                  ...shrugHands,
                  head: [0, -30, 0],
                },
            {
              carry:
                clock < 16.4
                  ? {
                      ...relaxPose,
                      ...trayGrip,
                    }
                  : 0,
            },
          );
        } else {
          hideMan(courier);
        }
        if (courier.y > -1) {
          const headingRad = (courier.a * Math.PI) / 180;
          placeBone(courierBag, courier.x - Math.sin(headingRad) * 0.32, 1.28, courier.z - Math.cos(headingRad) * 0.32, courier.a);
        } else {
          hideBone(courierBag);
        }
        const leftHand = courier.hand('L');
        const rightHand = courier.hand('R');
        if (clock > 10.8 && clock < 16.4) {
          placeBone(pizzaBox, (leftHand.x + rightHand.x) / 2 + 0.16, (leftHand.y + rightHand.y) / 2 + 0.04, (leftHand.z + rightHand.z) / 2);
        }
        const inspecting = getShowWindow(clock, 4.4, 9.2) + getShowWindow(clock, 15, 18.8);
        const guardX = lerp(1.5, 1, clampUnit(inspecting));
        placeMan(guardGranny, guardX, lerp(-0.4, -0.05, clampUnit(inspecting)), lerp(-30, -82, clampUnit(inspecting)));
        const hatFitting = getShowWindow(clock, 7.2, 8.6);
        const pizzaCheck = getShowWindow(clock, 16, 17.6);
        guardGranny.pose(
          hatFitting > 0.05
            ? blendPoses(
                relaxPose,
                {
                  ...relaxPose,
                  leftArm: [150, 4, 0],
                  rightArm: [150, 4, 0],
                  leftElbow: 24,
                  rightElbow: 24,
                  head: [-20, 0, 0],
                },
                hatFitting,
              )
            : pizzaCheck > 0.05
              ? blendPoses(
                  relaxPose,
                  {
                    ...relaxPose,
                    ...makeHoldTrayPose(1.12, 0.42),
                  },
                  pizzaCheck,
                )
              : {
                  ...relaxPose,
                  rightArm: [lerp(20, 80 + 34 * Math.sin(clock * 3.4), clampUnit(inspecting)), 6, 0],
                  rightElbow: 20,
                  leftGrip: mirrorGrip(handPoses.handOnHip),
                  head: [-10 * clampUnit(inspecting), 0, 0],
                },
        );
        const rightHand2 = guardGranny.hand('R');
        const leftHand2 = guardGranny.hand('L');
        if (hatFitting > 0.05 || pizzaCheck > 0.05) {
          placeBone(detectorWand, guardGranny.x + 0.25, 0.95, guardGranny.z - 0.18, 0, 0, 170);
        } else {
          attachToHand(detectorWand, guardGranny, 0, 135);
        }
        if (clock > 6.6 && clock <= 8) {
          const t = smoothStepPose(clock, 7.5, 8);
          const head = hatlessLad.head();
          placeBone(
            knitHat,
            lerp((rightHand2.x + leftHand2.x) / 2, head.x, t),
            lerp((rightHand2.y + leftHand2.y) / 2 + 0.02, head.y + 0.03, t) + 0.35 * t * (1 - t),
            lerp((rightHand2.z + leftHand2.z) / 2, head.z, t),
            90,
          );
        } else if (clock <= 6.6 || clock > 13.2) {
          hideBone(knitHat);
        }
        if (clock >= 16.4 && clock < 17.6) {
          placeBone(pizzaBox, (rightHand2.x + leftHand2.x) / 2, (rightHand2.y + leftHand2.y) / 2 + 0.05, (rightHand2.z + leftHand2.z) / 2);
        } else if (clock >= 17.6 && clock < 32.5) {
          const t = smoothStepPose(clock, 17.6, 18.3);
          placeBone(pizzaBox, lerp(0.9, 2.65, t), lerp(1.1, 0.62, t) + 0.5 * 4 * t * (1 - t), lerp(-0.1, -1.16, t));
        } else if (clock >= 32.5) {
          hideBone(pizzaBox);
        }
        if (clock > 21.5 && clock < 32.8) {
          const catTime = clock - 21.5;
          cat.set(
            {
              x: -7.6 + catTime * 1.38,
              z: 0,
              y: 0.03 + 0.02 * Math.abs(Math.sin(clock * 15)),
              a: 90,
              scale: 1.15,
            },
            0,
            14 * Math.sin(clock * 5),
          );
        } else {
          cat.set({
            x: -60,
            z: 0,
          });
        }
        const watchedX = clock < 11.2 ? hatlessLad.x : clock < 21.6 ? (courier.y > -1 ? courier.x : -5) : -7.6 + (clock - 21.5) * 1.38;
        benchGrannies.forEach((granny, i) => {
          const x = 2 + i * 1;
          const lookAngle = Math.max(-78, Math.min(78, (Math.atan2(watchedX - x, 1.6) / Math.PI) * 180));
          const isNibbling = clock > 18.6 && clock < 31.5;
          const isScolding = getShowWindow(clock, 4.6, 8) + getShowWindow(clock, 15, 17);
          granny.at(x, -1.5, 0, 0).pose({
            ...(isNibbling
              ? {
                  ...namedPoses.sit,
                  rightGrip: lerpGrip(lapGrip, nibbleGrip, smoothStepPose(Math.sin(clock * 2.4 + i * 1.7), -0.5, 0.5)),
                  leftGrip: mirrorGrip(lapGrip),
                }
              : {
                  ...namedPoses.sit,
                  ...(isScolding > 0.3
                    ? {
                        leftGrip: mirrorGrip(lapGrip),
                        rightGrip:
                          i == 1
                            ? {
                                ...handPoses.raisedFist,
                                handPoint: [-0.34, 1.7, 0.2 + 0.05 * Math.sin(clock * 9)],
                              }
                            : {
                                ...handPoses.showHand,
                                handPoint: [-0.26, 1.34 + 0.03 * Math.sin(clock * 9 + i), 0.48],
                              },
                      }
                    : bothHands(lapGrip)),
                }),
            head: [clock > 27 && clock < 29.6 ? 16 : 0, lookAngle * 0.82, 0],
            torso: [6, lookAngle * 0.18, 0],
          });
        });
        beepBubble.show(1.75, 2.35, 0.5, getShowWindow(clock, 3.4, 5));
        whyNoHatBubble.show(2, 2, 0.9, getShowWindow(clock, 5, 7.9));
        comeThroughBubble.show(2, 2, 0.9, getShowWindow(clock, 9, 11.4));
        pizzaAnalysisBubble.show(2, 2, 0.9, getShowWindow(clock, 15, 18));
        oneOfUsBubble.show(2.6, 1.75, -1.2, getShowWindow(clock, 26.4, 29.4));
      },
    };
  },
};

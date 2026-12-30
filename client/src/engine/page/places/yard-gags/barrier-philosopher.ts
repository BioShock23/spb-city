// @ts-nocheck
import { HIDDEN_PLACE, addSphereShape, addTubePath, createThoughtSign, linearColor, rampUpDown } from '../scene-kit.ts';
import {
  addGroundSlab,
  createPropBone,
  darkGrey,
  getShowWindow,
  hideBone,
  hideMan,
  inkBlack,
  makeTrailingHandleGrip,
  metalGrey,
  mirrorGrip,
  paperWhite,
  placeBone,
  placeMan,
  placeTrailingProp,
  relaxPose,
  shrugHands,
  walkRoute,
} from '../gag-kit.ts';
import { createCat } from '../scene-props.ts';
import { smoothStepPose } from '../../people/pose-math.ts';
import { blendPoses, namedPoses } from '../../people/pose-library.ts';
import { handPoses } from '../../people/hand-poses.ts';
import { clampUnit, lerp } from '../../../shared/math/scalar.ts';
import type { Scene } from '../scene-engine.ts';

/** сценка «Шлагбаум-философ»: впускает кота, бабушку, а жильца пытает */
export const barrierPhilosopherGag: Scene = {
  id: 'shlag',
  title: 'Шлагбаум-философ',
  words: 'шлагбаум двор кот хозяин машина въезд мяу',
  x: 3340,
  y: -14525,
  yaw: 179,
  pad: [5.4, 24, -0.7, -4.6],
  clear: 12,
  near: 45,
  r: 30,
  cameraView: [-0.3, 8.6, 0.1, 0, 2],
  note: 'Своих узнаёт сразу: кота, бабушку и доставку. Жильцов пускает после собеседования',
  build(stage) {
    const red = linearColor('#d8301f', 0.1);
    const yellow = linearColor('#f2be2c', 0.12);
    addGroundSlab(stage, 5.4, 24, '#4a4b4f', -0.7, -4.6);
    stage.mesh({}, (painter) => {
      for (const side of [-1, 1]) {
        for (let i = 0; i < 5; i++) {
          const postX = side < 0 ? -3.9 - i * 1.1 : 2.9 + i * 1.1;
          painter.box(postX, 0, 0, 0.09, 1.15, 0.09, darkGrey);
          if (i) {
            for (const railY of [0.35, 0.95]) {
              painter.box(postX - side * 0.55, railY, 0, 1.1, 0.06, 0.05, darkGrey);
            }
          }
        }
      }
      painter.box(-3.35, 0, 0, 0.16, 0.95, 0.16, yellow);
      painter.box(2, 0, 0, 0.62, 1.65, 0.5, yellow);
      painter.box(2, 1.65, 0, 0.7, 0.08, 0.58, darkGrey);
      painter.box(2, 0.12, 0.255, 0.5, 0.36, 0.02, darkGrey);
      for (let i = 0; i < 4; i++) {
        painter.box(2, 0.17 + i * 0.08, 0.27, 0.4, 0.025, 0.01, metalGrey);
      }
      painter.box(2, 0.98, 0.255, 0.52, 0.5, 0.02, inkBlack);
    });
    stage.solid(2, 0, 0.4);
    stage.solid(-3.4, 0, 0.3);
    for (const x of [-4.6, -5.7, -6.8, -7.9, 3.4, 4.5, 5.6, 6.7]) {
      stage.solid(x, 0, 0.55);
    }
    const barrierArm = createPropBone(stage, (painter) => {
      painter.box(0.12, -0.2, 0, 0.5, 0.4, 0.12, inkBlack);
      for (let i = 0; i < 10; i++) {
        painter.box(-0.27 - i * 0.52, -0.06, 0, 0.52, 0.14, 0.07, i % 2 ? red : paperWhite);
      }
      painter.box(-5.35, -0.75, 0, 0.06, 0.72, 0.05, metalGrey);
    });
    const eyes = [-1, 1].map((side) =>
      createPropBone(stage, (painter) => {
        painter.cylinder(
          0,
          0,
          0,
          [
            [0.001, 0],
            [0.001, 0.001],
          ],
          inkBlack,
          4,
        );
        ((radius, z, color) =>
          painter.loft(
            [0, 1].map((ring) =>
              Array.from(
                {
                  length: 12,
                },
                (unused, i) => [Math.cos(i * 0.5236) * radius * (ring ? 0 : 1), Math.sin(i * 0.5236) * radius * (ring ? 0 : 1), z],
              ),
            ),
            color,
          ))(0.095, 0, [1, 0.98, 0.9, 0.95]);
      }),
    );
    const pupils = [-1, 1].map(() => createPropBone(stage, (painter) => painter.box(0, -0.035, 0, 0.07, 0.07, 0.01, inkBlack)));
    const eyebrows = [-1, 1].map(() => createPropBone(stage, (painter) => painter.box(0, 0, 0, 0.17, 0.03, 0.012, [1, 0.35, 0.1, 0.95])));
    const carBone = stage.bone(HIDDEN_PLACE);
    stage.put('cars', {
      variant: 2,
      bone: carBone,
      tint: '#2f7fae',
    });
    const headlights = createPropBone(stage, (painter) => {
      for (const side of [-1, 1]) {
        painter.box(side * 0.62, 0.65, 1.89, 0.22, 0.08, 0.05, [1, 0.96, 0.85, 0.95]);
      }
    });
    const resident = stage.man({
      top: '#8c3a2a',
      pants: '#2b3040',
      hair: '#5a3a22',
      beard: 1,
      height: 1.8,
      solid: false,
    });
    const granny = stage.man({
      isFemale: 1,
      height: 1.54,
      top: '#6a4a7a',
      coat: 2,
      hat: 'hood',
      hatc: '#e6d8c0',
      solid: false,
    });
    const shoppingTrolley = createPropBone(stage, (painter) => {
      const trolleyRed = linearColor('#c4392a');
      painter.box(0, 0.14, 0, 0.36, 0.6, 0.28, trolleyRed);
      addTubePath(
        painter,
        [
          [0, 0.6, -0.12],
          [0, 1, -0.4],
        ],
        0.02,
        metalGrey,
      );
      for (const side of [-1, 1]) {
        addSphereShape(painter, side * 0.2, 0.1, -0.05, 0.1, inkBlack, 8, 1, 0.4);
      }
    });
    const cat = createCat(
      stage,
      {
        x: 0,
        z: 0,
      },
      '#e0913a',
      {
        stand: 1,
      },
    );
    const catEarsBand = createPropBone(stage, (painter) => {
      for (const side of [-1, 1]) {
        painter.cylinder(
          side * 0.065,
          0.1,
          0,
          [
            [0.055, 0],
            [0, 0.13],
          ],
          linearColor('#e0913a'),
          4,
        );
      }
      addTubePath(
        painter,
        [
          [-0.09, 0.02, 0],
          [-0.07, 0.11, 0],
          [0.07, 0.11, 0],
          [0.09, 0.02, 0],
        ],
        0.012,
        inkBlack,
      );
    });
    const whoAreYouBubble = createThoughtSign(stage, 'Кто ты?', 2.1);
    const liveHereBubble = createThoughtSign(
      stage,
      `\u042F \u0442\u0443\u0442
\u0436\u0438\u0432\u0443!`,
      2.1,
    );
    const whoLivesNowBubble = createThoughtSign(
      stage,
      `\u0410 \u043A\u0442\u043E \u0441\u0435\u0439\u0447\u0430\u0441
\u0436\u0438\u0432\u0451\u0442?`,
      3,
    );
    const welcomeBubble = createThoughtSign(stage, 'Прошу', 2);
    const meowBubble = createThoughtSign(stage, 'Мяу…', 2);
    const aboutTimeBubble = createThoughtSign(stage, 'Так бы сразу', 2.3);
    let carZ = -13;
    let carX = -0.7;
    stage.solid(() => [carX, carZ, 1.2]);
    const trolleyGrip = makeTrailingHandleGrip(granny, 0, 1, 0.4);
    return {
      tick(time: number) {
        const clock = time < 0 ? 0 : time % 34;
        const armLift = Math.max(
          rampUpDown(clock, 8.6, 9.3, 12.6, 13),
          rampUpDown(clock, 15, 15.7, 18.6, 19.2),
          rampUpDown(clock, 24, 24.9, 30.4, 31.2),
        );
        const armBounce = clock > 13 && clock < 13.7 ? 3 * Math.exp(-(clock - 13) * 5) * Math.sin((clock - 13) * 40) : 0;
        placeBone(barrierArm, 1.72, 1.12, 0, 0, 0, -84 * armLift + armBounce);
        const gaze =
          clock < 8.6
            ? -0.6
            : clock < 13
              ? lerp(1, -1, smoothStepPose(clock, 8.6, 13))
              : clock < 19
                ? lerp(1, -1, smoothStepPose(clock, 15, 19))
                : -0.4;
        const blink = clock % 3.1 < 0.12 ? 0.1 : 1;
        eyes.forEach((eye, i) =>
          eye.set({
            x: 2 + (i ? 0.13 : -0.13),
            y: 1.28,
            z: 0.275,
            scale: [1, blink, 1],
          }),
        );
        pupils.forEach((pupil, i) =>
          pupil.set({
            x: 2 + (i ? 0.13 : -0.13) + 0.035 * gaze,
            y: 1.26,
            z: 0.29,
            scale: [1, blink, 1],
          }),
        );
        const browTilt = armLift > 0.3 ? -14 : 16;
        eyebrows.forEach((brow, i) =>
          placeBone(brow, 2 + (i ? 0.13 : -0.13), 1.4 + (armLift > 0.3 ? 0.03 : 0), 0.285, 0, 0, (i ? 1 : -1) * browTilt),
        );
        if (clock < 25.4) {
          carZ = lerp(-15, -3.1, 1 - Math.pow(1 - clampUnit(clock / 2.8), 2));
          carX = -0.7;
          placeBone(carBone, carX, 0.03, carZ);
        } else {
          const sinceDrive = clock - 25.4;
          const driven = 2.2 * sinceDrive * sinceDrive * 0.5 + 0.4 * sinceDrive;
          const turnRadius = 4.2;
          const straightLength = 5.2;
          const turnAngle = (clampUnit((driven - straightLength) / ((turnRadius * Math.PI) / 2), 0, 1) * Math.PI) / 2;
          if (driven < straightLength) {
            carZ = -3.1 + driven;
            carX = -0.7;
            placeBone(carBone, carX, 0.03, carZ);
          } else {
            const beyondTurn = Math.max(0, driven - straightLength - (turnRadius * Math.PI) / 2);
            carX = -0.7 + turnRadius * (1 - Math.cos(turnAngle)) + beyondTurn;
            carZ = 2.1 + turnRadius * Math.sin(turnAngle);
            carZ = Math.min(carZ, 6.3);
            placeBone(carBone, carX, 0.03, carZ, (turnAngle * 180) / Math.PI);
          }
        }
        if (((clock > 2.8 && (clock * 2.4) % 1 < 0.5 && clock < 4) || clock > 25) && clock < 33) {
          headlights.set({
            x: carX,
            y: 0.03,
            z: carZ,
            a: clock > 25.4 ? -0 : 0,
            scale: clock > 27.5 ? 0.0001 : 1,
          });
        } else {
          hideBone(headlights);
        }
        const crawlPose = {
          ...namedPoses.kneel,
          tilt: 0,
          torso: [72, 0, 0],
          head: [-58, 0, 0],
          leftArm: [80, 4, 0],
          rightArm: [80, 4, 0],
          leftElbow: 4,
          rightElbow: 4,
          leftLeg: [24, 6],
          rightLeg: [24, 6],
          leftKnee: 110,
          rightKnee: 110,
        };
        if (clock < 3.4 || clock > 25) {
          hideMan(resident);
        } else if (clock < 13.1) {
          walkRoute(
            resident,
            clock,
            [
              [3.4, -1.9, -2.7],
              [4.6, 0.75, -0.95, 65],
            ],
            clock < 8.4
              ? {
                  ...relaxPose,
                  rightGrip: {
                    ...handPoses.handOnHeart,
                    handPoint: [0.01, 1.32, 0.155 + 0.05 * Math.abs(Math.sin(clock * 5))],
                  },
                  leftGrip: mirrorGrip(handPoses.shrugHand),
                }
              : {
                  ...relaxPose,
                  ...shrugHands,
                  head: [clock > 9.2 && clock < 12.6 ? 26 : 0, lerp(60, -40, smoothStepPose(clock, 9.4, 12.4)), 0],
                },
          );
        } else if (clock < 20) {
          placeMan(resident, 0.75, -0.95, lerp(65, -20, smoothStepPose(clock, 15.2, 18))).pose({
            ...relaxPose,
            rightGrip: {
              ...handPoses.handOnHead,
              handPoint: [-0.085, 1.775, -0.01 + 0.02 * Math.sin(clock * 6)],
            },
            head: [8, 12 * Math.sin(clock * 1.5), 0],
          });
        } else if (clock < 24.2) {
          const kneelDown = smoothStepPose(clock, 20.2, 21.2);
          placeMan(resident, lerp(0.75, 0.5, kneelDown), -0.95 + 0 * kneelDown, lerp(0, 20, kneelDown)).pose(
            blendPoses(
              relaxPose,
              clock > 21.8 && clock < 23.8
                ? {
                    ...crawlPose,
                    rightArm: [118 + 14 * Math.sin(clock * 9), 4, 0],
                    rightElbow: 50,
                  }
                : crawlPose,
              kneelDown,
            ),
          );
        } else {
          walkRoute(
            resident,
            clock,
            [
              [24.2, 0.5, -0.95],
              [25, -1.9, -2.7],
            ],
            relaxPose,
            {
              strideAmount: 1.2,
            },
          );
        }
        const head = resident.head();
        if (clock > 20.9 && clock < 25) {
          placeBone(catEarsBand, head.x, head.y + 0.02, head.z, resident.a, resident.currentPose.torso[0] + resident.currentPose.head[0]);
        } else {
          hideBone(catEarsBand);
        }
        if (clock > 7.4 && clock < 14.4) {
          const catProgress = (clock - 7.4) / 6.2;
          cat.set(
            {
              x: -2.4,
              z: lerp(-6.5, 3.6, Math.min(1, catProgress)),
              y: 0.02 * Math.abs(Math.sin(clock * 16)),
              a: clock > 13.4 ? lerp(0, -80, smoothStepPose(clock, 13.4, 14)) : 0,
            },
            clock > 10.4 && clock < 12 ? 40 : 0,
            18 * Math.sin(clock * 5),
          );
        } else {
          cat.set({
            x: -2.4,
            z: -60,
            y: 0,
            a: 0,
          });
        }
        if (clock > 13.8 && clock < 22.5) {
          walkRoute(
            granny,
            clock,
            [
              [13.8, -2.2, -7],
              [18.6, -2.2, 2],
              [22.4, -9.6, 4.4],
            ],
            {
              ...relaxPose,
              rightGrip: trolleyGrip,
            },
            {
              carry: {
                ...relaxPose,
                rightGrip: trolleyGrip,
              },
            },
          );
          placeTrailingProp(shoppingTrolley, granny, 0);
        } else {
          hideMan(granny);
          hideBone(shoppingTrolley);
        }
        whoAreYouBubble.show(1.9, 1.95, 0.4, getShowWindow(clock, 4.4, 6));
        liveHereBubble.show(0.6, 1.98, -0.6, getShowWindow(clock, 5.6, 7.2));
        whoLivesNowBubble.show(1.9, 1.95, 0.4, getShowWindow(clock, 7, 8.9));
        welcomeBubble.show(1.9, 1.95, 0.4, Math.max(getShowWindow(clock, 9.2, 11.4), getShowWindow(clock, 15.6, 17.8)));
        meowBubble.show(0.4, 1.35, -0.3, getShowWindow(clock, 21.8, 24));
        aboutTimeBubble.show(1.9, 1.95, 0.4, getShowWindow(clock, 24.4, 27.4));
      },
    };
  },
};

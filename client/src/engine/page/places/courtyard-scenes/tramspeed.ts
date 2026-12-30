// @ts-nocheck
import {
  DEGREE,
  HIDDEN_PLACE,
  addSphereShape,
  addTubePath,
  createThoughtSign,
  ellipseRing,
  linearColor,
  loopTime,
  rampUpDown,
} from '../scene-kit.ts';
import { addWheel, clampNonNegative, rejectFromAxis } from '../roadside-gags/kit.ts';
import { pointOnPolyline, polylineLength } from './kit.ts';
import { smoothStepPose } from '../../people/pose-math.ts';
import { makeWalkPose } from '../../people/pose-library.ts';
import { handPoses } from '../../people/hand-poses.ts';
import { clampUnit } from '../../../shared/math/scalar.ts';
import type { Scene } from '../scene-engine.ts';

export const tramspeedScene: Scene = {
  id: 'tramspeed',
  title: 'Обогнал трамвай пешком. Дважды',
  words: ['трамвай', 'светофор', 'пешком', 'обогнал', 'сенная', 'бабушка'],
  x: 226,
  y: -1319,
  yaw: 141,
  cameraView: [0.4, 11.4, 0.2, 0, 4],
  size: 28,
  clear: 12,
  near: 55,
  r: 32,
  note: 'Трамвай приедет вовремя. Просто время у него своё, трамвайное.',
  build(stage) {
    const tramRed = linearColor('#c4202a', 0.1);
    const tramCream = linearColor('#f4ecd8', 0.1);
    const glass = [0.02, 0.03, 0.04, 0.3];
    const darkMetal = linearColor('#22252a');
    const tramBone = stage.bone();
    stage.mesh({}, (painter) => {
      painter.box(0, 0, -1.2, 20, 0.025, 2.6, linearColor('#55565a'));
      for (const railZ of [-1.96, -0.44]) {
        painter.box(0, 0.02, railZ, 20, 0.03, 0.08, linearColor('#aeb4ba', 0.1));
      }
      painter.cylinder(
        5.9,
        0,
        0.75,
        [
          [0.07, 0],
          [0.06, 3.3],
        ],
        darkMetal,
        8,
      );
      painter.box(5.9, 2.7, 0.8, 0.42, 1.25, 0.3, darkMetal);
      addTubePath(
        painter,
        [
          [-10, 5.3, -1.2],
          [10, 5.3, -1.2],
        ],
        0.02,
        darkMetal,
        4,
      );
      for (const poleX of [-9.6, 9.6]) {
        addTubePath(
          painter,
          [
            [poleX, 0, -3.1],
            [poleX, 5.6, -3.1],
            [poleX, 5.45, -1.1],
          ],
          0.07,
          linearColor('#4a5a55'),
          7,
        );
      }
    });
    stage.mesh(
      {
        bone: tramBone,
      },
      (painter) => {
        painter.box(0, 0.3, 0, 9.6, 0.85, 2.3, tramRed, 0.985, 1);
        painter.box(0, 1.15, 0, 9.5, 0.16, 2.34, tramCream);
        painter.box(0, 1.31, 0, 9.35, 1.2, 2.22, glass, 0.985, 0.96);
        painter.box(0, 2.5, 0, 9.4, 0.36, 2.28, tramCream, 0.97, 0.9);
        painter.box(-1, 2.86, 0, 3.4, 0.2, 1.2, linearColor('#9aa0a6', 0.1));
        for (const pillarX of [-4.55, -3.1, -1.6, 0, 1.6, 3, 4.55]) {
          for (const side of [-1, 1]) {
            painter.box(pillarX, 1.28, side * 1.1, 0.12, 1.25, 0.05, tramCream);
          }
        }
        for (const doorX of [-2.35, 2.3]) {
          painter.box(doorX, 0.35, 1.165, 1.1, 2.1, 0.03, linearColor('#a01820'));
          for (const leafOffset of [-0.26, 0.26]) {
            painter.box(doorX + leafOffset, 0.75, 1.19, 0.44, 1.6, 0.01, glass);
          }
        }
        for (const bogieX of [-2.8, 2.8]) {
          for (const axleOffset of [-0.6, 0.6]) {
            for (const side of [-1, 1]) {
              addWheel(painter, bogieX + axleOffset, 0.32, side * 0.76, 0.32, 0.16);
            }
          }
        }
        for (const side of [-1, 1]) {
          painter.box(4.82, 0.7, side * 0.75, 0.03, 0.24, 0.3, [1, 0.95, 0.8, 0.8]);
        }
        addTubePath(
          painter,
          [
            [-1.6, 3.05, 0],
            [-0.7, 4.1, 0],
            [-1.6, 5.2, 0],
          ],
          0.035,
          darkMetal,
          5,
        );
        addTubePath(
          painter,
          [
            [-1.6, 5.24, -0.7],
            [-1.6, 5.24, 0.7],
          ],
          0.035,
          darkMetal,
          5,
        );
      },
    );
    stage.panel(
      {
        bone: tramBone,
        x: -0.15,
        y: 2.52,
        z: 1.13,
        glow: 0.9,
      },
      2.4,
      0.32,
      stage.paintTexture(420, 56, (ctx, canvasWidth: number, canvasHeight: number) => {
        ctx.fillStyle = '#101114';
        ctx.fillRect(0, 0, canvasWidth, canvasHeight);
        ctx.fillStyle = '#ffb52e';
        ctx.font = '800 42px Arial';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText('СКОРОСТНОЙ', canvasWidth / 2, canvasHeight / 2 + 2);
      }),
    );
    const driverBone = stage.bone();
    stage.mesh(
      {
        bone: driverBone,
      },
      (painter) => {
        addSphereShape(painter, 0, 0.2, 0, 0.17, linearColor('#e0b498'), 9, 1.15);
        addSphereShape(painter, 0, 0.3, -0.03, 0.18, linearColor('#2a3a6a'), 9, 0.7);
        painter.loft([ellipseRing(-0.4, 0, 0, 0.3, 0.18), ellipseRing(0, 0, 0, 0.12, 0.1)], linearColor('#2a4a8a'), 1);
      },
    );
    const redLight = stage.bone();
    const greenLight = stage.bone(HIDDEN_PLACE);
    stage.mesh(
      {
        bone: redLight,
      },
      (painter) => {
        addSphereShape(painter, 5.9, 3.62, 0.95, 0.16, [1, 0.06, 0.03, 0.95], 10);
      },
    );
    stage.mesh(
      {
        bone: greenLight,
      },
      (painter) => addSphereShape(painter, 5.9, 2.98, 0.95, 0.16, [0.1, 1, 0.25, 0.95], 10),
    );
    stage.mesh({}, (painter) => {
      addSphereShape(painter, 5.9, 3.62, 0.9, 0.15, [0.1, 0.02, 0.02, 0], 8);
      addSphereShape(painter, 5.9, 2.98, 0.9, 0.15, [0.02, 0.08, 0.03, 0], 8);
    });
    const walker = stage.man({
      x: 0,
      z: 0,
      a: 90,
      top: '#e8a81e',
      pants: '#33415c',
      hat: 'none',
      hair: '#3a2414',
      solid: false,
    });
    const granny = stage.man({
      x: 0,
      z: 0,
      a: 90,
      isFemale: 1,
      height: 1.56,
      top: '#4a7a5a',
      coat: 1,
      skirt: 1,
      hat: 'beanie',
      hatc: '#e0467a',
      hair: '#dddddd',
      fat: 0.7,
      rightHandPose: 1,
      leftHandPose: 1,
      solid: false,
    });
    const walkingFrame = stage.bone();
    stage.mesh(
      {
        man: walker,
        hold: 'back',
      },
      (painter) => painter.box(0, -0.2, -0.05, 0.32, 0.46, 0.2, linearColor('#22252b')),
    );
    stage.mesh(
      {
        bone: walkingFrame,
      },
      (painter) => {
        const chrome = linearColor('#c9ced3', 0.1);
        for (const side of [-1, 1]) {
          addTubePath(
            painter,
            [
              [side * 0.26, 0, 0.22],
              [side * 0.26, 0.86, 0.1],
              [side * 0.26, 0.86, -0.1],
              [side * 0.26, 0, -0.22],
            ],
            0.022,
            chrome,
            6,
          );
        }
        addTubePath(
          painter,
          [
            [-0.26, 0.6, 0.14],
            [0.26, 0.6, 0.14],
          ],
          0.02,
          chrome,
          5,
        );
      },
    );
    stage.mesh(
      {
        bone: {
          boneIndex: walker.firstBone + 1,
        },
        x: 0,
        y: 1.225,
        z: 0.345,
        pitch: -34,
      },
      (painter) => {
        painter.box(0, 0, 0, 0.32, 0.02, 0.22, linearColor('#2f5bb7'));
        for (const side of [-1, 1]) {
          painter.box(side * 0.077, 0.02, 0, 0.148, 0.015, 0.2, linearColor('#f4f4f0'));
        }
        for (let i = 0; i < 6; i++) {
          for (const side of [-1, 1]) {
            painter.box(side * 0.077, 0.0355, -0.075 + i * 0.03, 0.11, 0.001, 0.008, linearColor('#8a8a86'));
          }
        }
      },
    );
    const bookGrip = {
      handPoint: [-0.135, 1.195, 0.345],
      fingerDirection: [0.45, 0.45, 0.75],
      palmNormal: [0.28, 0.78, -0.55],
      elbowDirection: [-0.6, -1, -0.3],
    };
    const walkLoop = [
      [-7, 1.75],
      [6.6, 1.75],
      [8, 0],
      [8, -2.6],
      [6.6, -4.2],
      [-7, -4.2],
      [-8.4, -2.6],
      [-8.4, 0],
      [-7, 1.75],
    ];
    const loopLength = polylineLength(walkLoop);
    const rideBubble = createThoughtSign(stage, 'Подвезти?', 2);
    const noHurryBubble = createThoughtSign(stage, 'Не, спешу', 2);
    const keepUpBubble = createThoughtSign(
      stage,
      `\u041D\u0435 \u043E\u0442\u0441\u0442\u0430\u0432\u0430\u0439,
\u0441\u044B\u043D\u043E\u043A`,
      2.4,
    );
    const secondLapBubble = createThoughtSign(stage, 'Второй круг!', 2.3);
    const bellBubble = createThoughtSign(stage, 'ДЗЫНЬ!', 1.7);
    stage
      .solid(() => [-3, -1.2, 1.3])
      .solid(() => [-1, -1.2, 1.3])
      .solid(() => [1, -1.2, 1.3])
      .solid(() => [3, -1.2, 1.3]);
    return {
      tick(time: number) {
        time = loopTime(time, 30);
        const clock = clampNonNegative(time);
        const isGreen = clock > 23 && clock < 25.2;
        const tramShift = 0.7 * smoothStepPose(clock, 23.8, 25) * (1 - smoothStepPose(clock, 26.4, 29));
        const tramJerk =
          rampUpDown(clock, 23.8, 24.2, 24.4, 24.8) * -0.7 +
          (clock > 25 && clock < 27 ? Math.exp(-(clock - 25) * 2.4) * 1.1 * Math.sin((clock - 25) * 9) : 0);
        tramBone.set({
          x: -0.6 + tramShift,
          z: -1.2,
          roll: tramJerk,
        });
        driverBone.set({
          x: 3.7 + tramShift,
          y: 1.62,
          z: -0.35,
          a: (clock > 3 && clock < 8) || (clock > 13 && clock < 17) ? -25 : -80,
        });
        redLight.set(isGreen ? HIDDEN_PLACE : {});
        greenLight.set(isGreen ? {} : HIDDEN_PLACE);
        const walkerDistance = ((2 * loopLength * clock) / 30 + loopLength - 1.5) % loopLength;
        const walkerPoint = pointOnPolyline(walkLoop, walkerDistance);
        const grannyDistance = ((loopLength * clock) / 30 + 0.2) % loopLength;
        const grannyPoint = pointOnPolyline(walkLoop, grannyDistance);
        walker.at(walkerPoint[0], walkerPoint[1], walkerPoint[2]).pose({
          ...makeWalkPose((clock * 2 * loopLength) / 30 / 1.5, 1, {
            rightGrip: bookGrip,
            leftGrip: handPoses.toLeftHand(bookGrip),
            torso: [4, 0, 0],
          }),
          head: [
            24 * (1 - rampUpDown(clock, 3.6, 4, 8, 8.4)),
            walkerPoint[1] > 0 ? -30 * rampUpDown(clock, 3.6, 4, 7, 7.6) - 40 * rampUpDown(clock, 18.4, 18.8, 21, 21.6) : 0,
            0,
          ],
        });
        const stepCount = Math.floor(clock * 1.35);
        const stepPhase = clock * 1.35 - stepCount;
        const radians = grannyPoint[2] * DEGREE;
        const unusedDistance = grannyDistance;
        granny.at(grannyPoint[0], grannyPoint[1], grannyPoint[2]);
        {
          const reach = (0.42 + 0.1 * stepPhase) / granny.heightScale;
          const handHeight = (0.875 + 0.06 * Math.sin(clampUnit(stepPhase * 2) * Math.PI)) / granny.heightScale;
          const makeFrameGrip = (side: number) =>
            handPoses.grip(
              side,
              [(side ? 0.26 : -0.26) / granny.heightScale, handHeight, reach - 0.02],
              [0, 0.1, 1],
              rejectFromAxis([side ? -0.45 : 0.45, -0.9, 0], [0, 0.1, 0.995]),
              [side ? 0.8 : -0.8, -0.4, -0.8],
              {
                root: 1,
              },
            );
          granny.pose({
            ...makeWalkPose((clock * loopLength) / 30 / 0.9, 0.55, {
              rightGrip: makeFrameGrip(0),
              leftGrip: makeFrameGrip(1),
              torso: [20, 0, 0],
            }),
            head: [-10, grannyPoint[1] > 0 ? -30 * rampUpDown(clock, 8, 8.6, 13, 13.6) : 0, 0],
          });
        }
        walkingFrame.set({
          x: grannyPoint[0] + Math.sin(radians) * (0.42 + 0.1 * stepPhase),
          y: 0.06 * Math.sin(clampUnit(stepPhase * 2) * Math.PI),
          z: grannyPoint[1] + Math.cos(radians) * (0.42 + 0.1 * stepPhase),
          a: -grannyPoint[2],
          pitch: -6 * Math.sin(clampUnit(stepPhase * 2) * Math.PI),
        });
        rideBubble.show(3.4, 3.3, 0.3, 1.3 * rampUpDown(clock, 1.6, 1.9, 4, 4.3));
        noHurryBubble.show(Math.min(4.7, walkerPoint[0] - 0.2), 2.1, 1.8, 1.25 * rampUpDown(clock, 4.1, 4.4, 6.6, 6.9));
        keepUpBubble.show(grannyPoint[0], 1.95, Math.max(2.1, grannyPoint[1] + 0.4), 1.25 * rampUpDown(clock, 7.8, 8.1, 11, 11.4));
        secondLapBubble.show(walkerPoint[0], 2.1, Math.max(1.4, walkerPoint[1] + 0.1), 1.25 * rampUpDown(clock, 16.6, 16.9, 20, 20.4));
        bellBubble.show(3.6 + tramShift, 3.3, 0.3, 1.35 * rampUpDown(clock, 23.4, 23.5, 25, 25.4));
      },
    };
  },
};

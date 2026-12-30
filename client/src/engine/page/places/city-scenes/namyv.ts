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
import { IRON_BLACK, addDuck, addOpenUmbrella, addPropSet, addSceneProp, cityScenesState, hashNoise, rightGripAt } from './kit.ts';
import { smoothStepPose } from '../../people/pose-math.ts';
import { blendPoses, namedPoses } from '../../people/pose-library.ts';
import { handPoses } from '../../people/hand-poses.ts';
import { fract, lerp } from '../../../shared/math/scalar.ts';
import type { Scene } from '../scene-engine.ts';
import type { PropShape } from '../../../shared/geometry/prop-shape.ts';

export const namyvScene: Scene = {
  id: 'namyv',
  title: 'Чай на намыве',
  words: ['намыв', 'ветер', 'чай', 'васильевский', 'залив', 'самовар'],
  x: -6160,
  y: 640,
  yaw: 92,
  cameraView: [0.7, 7, 0.7, -1, 2],
  clear: 7,
  note: 'Намыв, западный берег Васильевского. Прогноз погоды здесь звучит так: «Держитесь».',
  build(scene) {
    scene.mesh({}, (painter) => {
      painter.box(0, 0.72, 0, 1.9, 0.06, 0.9, linearColor('#8a5a30'));
      for (const x of [-0.85, 0.85]) {
        for (const z of [-0.36, 0.36]) {
          painter.box(x, 0, z, 0.07, 0.72, 0.07, linearColor('#6a4220'));
        }
      }
      painter.box(0, 0.781, 0, 1.9, 0.01, 0.92, linearColor('#f4f4f2'));
      painter.cylinder(
        -0.35,
        0.79,
        -0.1,
        [
          [0.13, 0],
          [0.1, 0.05],
          [0.09, 0.1],
          [0.17, 0.2],
          [0.19, 0.34],
          [0.15, 0.5],
          [0.08, 0.55],
          [0.07, 0.62],
          [0.1, 0.66],
        ],
        linearColor('#d8a13a', 0.1),
        14,
      );
      addTubePath(
        painter,
        [
          [-0.35, 0.95, 0.05],
          [-0.35, 0.93, 0.14],
        ],
        0.02,
        linearColor('#d8a13a', 0.1),
        6,
      );
      for (const side of [-1, 1]) {
        addTubePath(
          painter,
          [
            [-0.35 + side * 0.17, 1.05, -0.1],
            [-0.35 + side * 0.26, 1.12, -0.1],
            [-0.35 + side * 0.18, 1.2, -0.1],
          ],
          0.015,
          linearColor('#6a4220'),
          5,
        );
      }
      painter.cylinder(
        0.35,
        0.79,
        0.15,
        [
          [0.17, 0],
          [0.2, 0.03],
          [0, 0.03],
        ],
        linearColor('#f4f4f2', 0.1),
        12,
      );
      for (let i = 0; i < 5; i++) {
        addSphereShape(
          painter,
          0.35 + Math.cos(i * 1.26) * 0.09,
          0.86,
          0.15 + Math.sin(i * 1.26) * 0.09,
          0.06,
          linearColor('#c98a3a'),
          7,
          0.8,
          1.5,
        );
      }
    });
    const clothStripes = addPropSet(scene, 8, (painter, i: number) =>
      painter.box(0, -0.005, 0, 0.2, 0.012, 0.92, linearColor(i % 2 ? '#d8362a' : '#f4f4f2')),
    );
    const hostess = scene.man({
      x: -1.45,
      z: 0.1,
      a: 90,
      top: '#6a4a8a',
      isFemale: 1,
      coat: 1,
      skirt: 1,
      hat: 'hood',
      hatc: '#e8c21e',
      fat: 0.7,
      height: 1.62,
    });
    const guests = [
      scene.man({
        x: 3.2,
        z: 0.28,
        a: -90,
        top: '#2f8fd8',
        pants: '#22304a',
        solid: false,
      }),
      scene.man({
        x: 3.2,
        z: -0.3,
        a: -90,
        top: '#e0503a',
        pants: '#3a352c',
        isFemale: 1,
        long: 1,
        hair: '#d8a83a',
        solid: false,
      }),
    ];
    const cups = guests.map(() =>
      addSceneProp(scene, (painter) => {
        painter.cylinder(
          0,
          0,
          0,
          [
            [0.03, 0],
            [0.05, 0.02],
            [0.055, 0.1],
            [0.045, 0.1],
            [0.04, 0.03],
          ],
          linearColor('#f4f4f2', 0.1),
          10,
        );
      }),
    );
    const teapot = addSceneProp(scene, (painter) => {
      painter.cylinder(
        0,
        -0.1,
        0,
        [
          [0.08, 0],
          [0.1, 0.04],
          [0.1, 0.16],
          [0.05, 0.2],
        ],
        linearColor('#2f8fd8', 0.1),
        12,
      );
      addTubePath(
        painter,
        [
          [0.09, -0.02, 0],
          [0.17, 0.08, 0],
        ],
        [0.025, 0.015],
        linearColor('#2f8fd8', 0.1),
        6,
      );
      addTubePath(
        painter,
        [
          [-0.08, 0.07, 0],
          [-0.15, 0.06, 0],
          [-0.15, -0.07, 0],
          [-0.09, -0.08, 0],
        ],
        0.014,
        IRON_BLACK,
        6,
      );
    });
    const teaStream = addPropSet(scene, 12, (painter) => addSphereShape(painter, 0, 0, 0, 0.035, linearColor('#a8501a', 0.1), 5));
    const flyingThings = [
      addSceneProp(scene, (painter) => addOpenUmbrella(painter, '#c8281e', '#f4f4f2')),
      addSceneProp(scene, (painter) => buildChair(painter)),
      addSceneProp(scene, (painter) => {
        painter.box(0, 0, 0, 0.5, 0.7, 0.01, linearColor('#e8e4d8'));
        for (let i = 0; i < 6; i++) {
          painter.box(0, 0.1 + i * 0.09, 0.007, 0.4, 0.03, 0.004, linearColor('#77766f'));
        }
      }),
      addSceneProp(scene, (painter) => {
        painter.cylinder(
          0,
          0,
          0,
          [
            [0.3, 0],
            [0.3, 0.02],
            [0.17, 0.03],
            [0.16, 0.2],
            [0, 0.24],
          ],
          linearColor('#c9a24a'),
          14,
        );
      }),
      addSceneProp(scene, (painter) => {
        const tentGreen = linearColor('#3fae5a');
        const tentDarkGreen = linearColor('#2f8a46');
        painter.loft(
          [
            [
              [-1.1, 0, -0.8],
              [1.1, 0, -0.8],
              [1.1, 0, 0.8],
              [-1.1, 0, 0.8],
            ],
            [
              [-1.1, 1.2, 0],
              [1.1, 1.2, 0],
              [1.1, 1.2, 0],
              [-1.1, 1.2, 0],
            ],
          ],
          tentGreen,
          1,
        );
        painter.box(1.11, 0.05, 0, 0.01, 0.8, 0.5, tentDarkGreen);
      }),
      addSceneProp(scene, (painter) => addDuck(painter)),
    ];
    function buildChair(painter: PropShape) {
      painter.box(0, 0.42, 0, 0.45, 0.05, 0.45, linearColor('#f4f4f2', 0.1));
      for (const side of [-1, 1]) {
        for (const side2 of [-1, 1]) {
          painter.box(side * 0.19, 0, side2 * 0.19, 0.04, 0.42, 0.04, linearColor('#f4f4f2', 0.1));
        }
      }
      painter.box(0, 0.5, -0.2, 0.42, 0.45, 0.04, linearColor('#f4f4f2', 0.1));
    }
    scene.mesh(
      {
        x: -3.3,
        z: -1.6,
      },
      (painter) =>
        painter.cylinder(
          0,
          0,
          0,
          [
            [0.06, 0],
            [0.04, 4],
          ],
          linearColor('#d8dcdf', 0.1),
          8,
        ),
    );
    const windsockRings = addPropSet(scene, 5, (painter, i: number) => {
      painter.loft(
        [ellipseRing(0, 0, 0, 1, 1, 10), ellipseRing(0.52, 0, 0, 0.82, 0.82, 10)].map((ring) =>
          ring.map(([x, y, z]) => [y, x * (0.36 - i * 0.045), z * (0.36 - i * 0.045)]),
        ),
        linearColor(i % 2 ? '#f4f4f2' : '#e8501a'),
      );
    });
    const windStreaks = addPropSet(scene, 26, (painter) => painter.box(0, 0, 0, 0.9, 0.012, 0.012, [0.95, 0.97, 1, 2]));
    const calmBubble = createThoughtSign(scene, 'Сегодня почти не дует', 3);
    const strongerBubble = createThoughtSign(scene, 'Вам покрепче?', 2.4);
    const stuffyBubble = createThoughtSign(scene, 'Душно стало', 2.2);
    const falseAlarmBubble = createThoughtSign(scene, 'А, нет. Показалось', 2.8);
    return {
      tick(sceneTime: number, dt: number) {
        cityScenesState.sceneFrameDt = dt || 0.016;
        sceneTime = loopTime(sceneTime, 24);
        const time = Math.max(0, sceneTime);
        const windStrength = 1 - smoothStepPose(time, 12.4, 13) * (1 - smoothStepPose(time, 18, 18.7));
        const flutter = Math.sin(time * 13);
        const flutterAlt = Math.sin(time * 17 + 1);
        guests.forEach((guest, i) => {
          const guestZ = i ? -0.32 : 0.3;
          const calm = 1 - windStrength;
          const flapPhase = time * 15 + i * 2;
          if (windStrength > 0.02) {
            guest.at(lerp(1.35, 3.02, windStrength) + 0.02 * flutter, guestZ, -90);
            guest.y = lerp(0.05, 0.86 + 0.05 * Math.sin(flapPhase * 0.7), smoothStepPose(windStrength, 0, 1));
            guest.pose(
              blendPoses(
                {
                  ...namedPoses.sit,
                  free: 1,
                  dy: -0.75,
                },
                {
                  tilt: 87 + 4 * Math.sin(flapPhase * 0.5),
                  free: 1,
                  leftGrip: handPoses.to(guest, [1.14, 0.79, i ? 0 : 0.42], [0, -0.2, 1], [0, -1, -0.2]),
                  rightGrip: i ? handPoses.to(guest, [1.14, 0.79, -0.36], [0, -0.2, 1], [0, -1, -0.2]) : rightGripAt(-0.06, 1.72, 0.34),
                  head: [-58, 0, 0],
                  leftLeg: [-6 + 12 * Math.sin(flapPhase), 3],
                  rightLeg: [-6 - 12 * Math.sin(flapPhase), 3],
                  leftKnee: 8 + 8 * Math.sin(flapPhase),
                  rightKnee: 8 - 8 * Math.sin(flapPhase),
                  torso: [-6 + 3 * Math.sin(flapPhase), 0, 0],
                },
                windStrength,
              ),
            );
          } else {
            guest.at(1.5, guestZ * 1.6, -70 + i * 20);
            guest.y = 0;
            guest.pose({
              ...namedPoses.sit,
              dy: -0.8,
              leftLeg: [80, 8],
              rightLeg: [80, 8],
              leftKnee: 10,
              rightKnee: 10,
              leftArm: [-24, 24, 0],
              rightArm: [-24, 24, 0],
              leftElbow: 10,
              rightElbow: 10,
              head: [-10, 0, 10 * Math.sin(time * 2 + i)],
            });
          }
          const hand = guest.hand('R');
          cups[i].set(
            i
              ? {
                  x: 0.72,
                  y: 0.79,
                  z: -0.2,
                }
              : windStrength > 0.5
                ? {
                    x: hand.x - 0.02,
                    y: hand.y - 0.02,
                    z: hand.z,
                    roll: 0,
                  }
                : {
                    x: 0.72,
                    y: 0.79,
                    z: 0.22,
                  },
          );
        });
        const pour = time > 5.4 && time < 10.6 ? smoothStepPose(time, 5.4, 6) * (1 - smoothStepPose(time, 10, 10.6)) : 0;
        hostess.at(-1.35, 0.1, 90).pose({
          ...namedPoses.relax,
          torso: [8 - 14 * windStrength, 0, 0],
          rightLeg: [-20 * windStrength, 6],
          leftLeg: [14 * windStrength, 6],
          leftKnee: 18 * windStrength,
          rightGrip: handPoses.grip(
            0,
            [-0.2, 1.12 + 0.2 * pour, 0.32 + 0.12 * pour],
            [0, Math.cos(38 * pour * DEGREE), Math.sin(38 * pour * DEGREE)],
            [1, 0, 0],
          ),
          leftGrip:
            windStrength > 0.5
              ? handPoses.shiftGrip(handPoses.toLeftHand(handPoses.handOnHead), 0, 0.01 * flutter, 0)
              : handPoses.toLeftHand(handPoses.handOnBelly),
          head: [0, 0, 0],
        });
        const hand = hostess.hand('R');
        {
          const cos = Math.cos(38 * pour * DEGREE);
          const sin = Math.sin(38 * pour * DEGREE);
          teapot.set({
            x: hand.x + 0.15 * cos,
            y: hand.y - 0.15 * sin,
            z: hand.z,
            roll: -38 * pour,
          });
        }
        teaStream.forEach((drop, i) => {
          const progress = fract(time * 1.9 + i / 12);
          drop.set(
            pour > 0.7
              ? {
                  x: hand.x + 0.27 + progress * 3.4 * windStrength + progress * 0.1,
                  y: hand.y + 0.06 - progress * progress * 0.55 + (1 - windStrength) * -0.2,
                  z: hand.z + 0.04 * Math.sin(i),
                  scale: [1.5, 1, 1],
                }
              : HIDDEN_PLACE,
          );
        });
        clothStripes.forEach((stripe, i) => {
          const freeness = i / 7;
          stripe.set({
            x: 0.98 + 0.19 * i * lerp(0.05, 1, windStrength),
            y: 0.775 - (1 - windStrength) * i * 0.085 + 0.1 * windStrength * Math.sin(time * 14 - i * 0.9) * freeness,
            z: 0,
            roll: windStrength * 28 * Math.cos(time * 14 - i * 0.9) * freeness - (1 - windStrength) * 80,
            scale: 1,
          });
        });
        flyingThings.forEach((thing, i) => {
          const period = 6 + i * 1.3;
          const phase = fract((time + i * 3.1) / period);
          const age = phase * period;
          const x = -15 + age * 8.2;
          thing.set(
            windStrength > 0.6 && x < 17 && (time < 12.4 || time > 18.7)
              ? {
                  x,
                  y: 1.5 + (i % 3) * 0.75 + 0.5 * Math.sin(age * 3 + i),
                  z: -1.7 - (i % 4) * 0.9,
                  a: age * 160 + i * 40,
                  pitch: age * 230,
                  roll: age * (120 + i * 20),
                  scale: 1,
                }
              : HIDDEN_PLACE,
          );
        });
        windsockRings.forEach((segment, i) => {
          const unusedAngle = i * 0.5 * DEGREE;
          segment.set({
            x: -3.3 + (0.02 + i * 0.5) * lerp(0.12, 1, windStrength),
            y: 3.75 - (1 - windStrength) * (0.1 + i * 0.42) + 0.06 * windStrength * Math.sin(time * 11 - i),
            z: -1.6,
            roll: lerp(-86, 3 * Math.sin(time * 11 - i), windStrength),
          });
        });
        windStreaks.forEach((streak, i) => {
          const progress = fract(time * (0.9 + hashNoise(i) * 0.5) + hashNoise(i, 2));
          streak.set(
            windStrength > 0.5
              ? {
                  x: -9 + progress * 18,
                  y: 0.25 + hashNoise(i, 3) * 3,
                  z: -2.4 + hashNoise(i, 4) * 4.4,
                }
              : HIDDEN_PLACE,
          );
        });
        calmBubble.show(-1.2, 2.15, 0.3, rampUpDown(time, 1.4, 1.7, 4.8, 5.1));
        strongerBubble.show(-1.2, 2.15, 0.3, rampUpDown(time, 6, 6.3, 9.6, 9.9));
        stuffyBubble.show(1.4, 1.6, 0.6, rampUpDown(time, 14, 14.3, 17.4, 17.7));
        falseAlarmBubble.show(-1.2, 2.15, 0.3, rampUpDown(time, 18.9, 19.2, 22.4, 22.7));
      },
    };
  },
};

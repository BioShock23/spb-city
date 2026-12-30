// @ts-nocheck
import {
  IRON_BLACK,
  PAINT_WHITE,
  addPropSet,
  addPuddle,
  addSceneProp,
  cheekClutchPose,
  cityScenesState,
  hashNoise,
  rightGripAt,
  walkRoute,
} from './kit.ts';
import {
  HIDDEN_PLACE,
  addSignPanel,
  addSphereShape,
  createThoughtSign,
  ellipseRing,
  linearColor,
  loopTime,
  rampUpDown,
} from '../scene-kit.ts';
import { composePose, handPoses } from '../../people/hand-poses.ts';
import { smoothStepPose } from '../../people/pose-math.ts';
import { namedPoses } from '../../people/pose-library.ts';
import { fract } from '../../../shared/math/scalar.ts';
import type { Scene } from '../scene-engine.ts';

export const luzhaScene: Scene = {
  id: 'luzha',
  title: 'Физики измеряют лужу',
  words: ['университет', 'студенты', 'лужа', 'глубина', 'двенадцать коллегий', 'физики'],
  x: -885.5,
  y: 283,
  yaw: 62,
  cameraView: [0.6, 7.6, 0, -1, 4],
  clear: 7,
  note: 'Лужа у Двенадцати коллегий. Замеры начались ещё при Менделееве, дна пока нет.',
  build(scene) {
    scene.mesh({}, (painter) => {
      addPuddle(painter, 2.5, 1.45);
    });
    const ripples = addPropSet(scene, 4, (painter) =>
      painter.loft(
        [ellipseRing(0.03, 0, 0, 0.97, 0.97, 26), ellipseRing(0.045, 0, 0, 1, 1, 26), ellipseRing(0.03, 0, 0, 1.03, 1.03, 26)],
        linearColor('#9cc0ce', 0.1),
      ),
    );
    const measuringPole = addSceneProp(scene, (painter) => {
      for (let i = 0; i < 14; i++) {
        painter.cylinder(
          0,
          i * 0.25,
          0,
          [
            [0.05, 0],
            [0.05, 0.25],
          ],
          i % 2 ? linearColor('#d8241c') : PAINT_WHITE,
          8,
        );
      }
    });
    const wader = scene.man({
      x: 4.4,
      z: 0,
      rightHandPose: 1,
      top: '#f2b51e',
      pants: '#2f5a3a',
      shoes: '#2f5a3a',
      hat: 'hood',
      hatc: '#f2b51e',
      height: 1.8,
    });
    const recorder = scene.man({
      x: -3.4,
      z: 0.7,
      a: 70,
      isFemale: 1,
      top: '#f4f4f2',
      coat: 1,
      pants: '#33415c',
      long: 1,
      hair: '#5a2f1a',
      height: 1.68,
    });
    const professor = scene.man({
      x: -2.9,
      z: -1.7,
      a: 40,
      top: '#f4f4f2',
      coat: 1,
      pants: '#2a2a30',
      hair: '#8a8680',
      beard: 1,
      height: 1.76,
    });
    for (const person of [wader, recorder]) {
      scene.mesh(
        {
          man: person,
          hold: 'head',
        },
        (painter) => {
          for (const side of [-1, 1]) {
            painter.cylinder(
              side * 0.036,
              -0.012,
              0.1,
              [
                [0.034, 0],
                [0.034, 0.008],
              ],
              IRON_BLACK,
              8,
            );
          }
        },
      );
    }
    handPoses.attachToHand(scene, recorder, 1, {}, (painter) => {
      painter.box(-0.022, -0.3, 0.02, 0.02, 0.4, 0.3, linearColor('#7a5232'));
      painter.box(-0.034, -0.27, 0.02, 0.004, 0.33, 0.25, PAINT_WHITE);
    });
    scene.mesh(
      {
        x: 0,
        z: -2.9,
      },
      (painter) => {
        for (const side of [-1, 1]) {
          painter.box(side * 1.35, 0, 0, 0.08, 3.1, 0.08, IRON_BLACK);
        }
        painter.box(0, 1.7, 0, 3, 1.5, 0.1, IRON_BLACK);
      },
    );
    addSignPanel(
      scene,
      {
        x: 0,
        y: 2.72,
        z: -2.83,
      },
      2.8,
      0.42,
      'ГЛУБИНА ЛУЖИ',
      {
        background: '#17181a',
        textColor: '#ffd84a',
      },
    );
    const depthSigns = ['0,3 м', '1,6 м', '14 м', '70 м'].map((label, i) => {
      const bone = scene.bone(HIDDEN_PLACE);
      addSignPanel(
        scene,
        {
          bone,
        },
        2.7,
        0.95,
        label,
        {
          background: i > 1 ? '#c8241c' : '#f4f2ea',
          textColor: i > 1 ? '#ffffff' : '#17181a',
        },
      );
      return bone;
    });
    const floatingHat = addSceneProp(scene, (painter) => {
      painter.cylinder(
        0,
        0,
        0,
        [
          [0.18, 0],
          [0.17, 0.05],
          [0.1, 0.16],
          [0, 0.18],
        ],
        linearColor('#f2b51e'),
        12,
      );
    });
    const airBubbles = addPropSet(scene, 9, (painter) => addSphereShape(painter, 0, 0, 0, 0.1, linearColor('#e6f4fa', 0.1), 7));
    const splashDrops = addPropSet(scene, 20, (painter) => addSphereShape(painter, 0, 0, 0, 0.05, linearColor('#9cc6d8', 0.1), 5));
    const periscope = addSceneProp(scene, (painter) => {
      painter.cylinder(
        0,
        -1.4,
        0,
        [
          [0.09, 0],
          [0.09, 2.1],
          [0.11, 2.15],
          [0.11, 2.4],
          [0, 2.42],
        ],
        linearColor('#7d858a', 0.1),
        10,
      );
      painter.box(0, 0.78, 0.12, 0.17, 0.17, 0.2, linearColor('#7d858a', 0.1));
      painter.box(0, 0.8, 0.225, 0.13, 0.13, 0.01, linearColor('#1a4a6a', 0.95));
    });
    const metroSign = scene.bone(HIDDEN_PLACE);
    scene.mesh(
      {
        bone: metroSign,
      },
      (painter) =>
        painter.cylinder(
          0,
          0.52,
          0,
          [
            [0.52, -0.05],
            [0.52, 0.05],
          ],
          PAINT_WHITE,
          4,
        ),
    );
    addSignPanel(
      scene,
      {
        bone: metroSign,
        y: 0,
        z: 0,
      },
      0.95,
      0.95,
      'М',
      {
        background: '#ffffff',
        textColor: '#d8241c',
        font: '900',
      },
    );
    const shallowBubble = createThoughtSign(scene, 'Мелкая, пройду', 2.6);
    const deeperBubble = createThoughtSign(scene, 'Ещё глубже…', 2.1);
    const losingBubble = createThoughtSign(scene, 'Мы его теряем!', 2.5);
    const metroBubble = createThoughtSign(scene, 'Там метро!', 2.2);
    const dryBubble = createThoughtSign(scene, 'Пишем: сухо', 2.1);
    return {
      tick(sceneTime: number, dt: number) {
        cityScenesState.sceneFrameDt = dt || 0.016;
        sceneTime = loopTime(sceneTime, 27);
        const time = Math.max(0, sceneTime);
        const wadeInRoute = [
          [0, 4.4, 0.1, -90],
          [2, 4.4, 0.1, -90],
          [3, 2.6, 0.1],
          [7.6, 0.2, 0.1],
        ];
        const wadeOutRoute = [
          [19.8, 0.2, 0.1],
          [22.4, 2.7, 0.9],
          [24.4, 4.4, 0.1, -90],
          [27, 4.4, 0.1, -90],
        ];
        const sinkDepth =
          time < 3
            ? 0
            : time < 9.6
              ? -(
                  0.25 * smoothStepPose(time, 3.1, 3.8) +
                  0.45 * smoothStepPose(time, 4.3, 5) +
                  0.55 * smoothStepPose(time, 5.7, 6.3) +
                  1 * smoothStepPose(time, 7, 9.4)
                )
              : time < 19
                ? -2.6
                : -2.3 * (1 - smoothStepPose(time, 19, 20.4)) * 1 - 0.35 * (1 - smoothStepPose(time, 20.6, 22.2));
        wader.groundY = sinkDepth;
        const isWalking = walkRoute(
          wader,
          time,
          time < 12 ? wadeInRoute : wadeOutRoute,
          {
            ...namedPoses.relax,
            rightGrip: rightGripAt(-0.3, 1.2, 0.36),
            leftArm: time > 7 && time < 12 ? [165, 14, 0] : time > 19 ? [158 + 10 * Math.sin(time * 7), 18, 0] : [8, 8, 0],
            leftElbow: time > 7 ? 10 : 40,
            head: [time < 3 ? 14 : time < 12 ? -24 : 0, 0, 0],
          },
          {
            carry: {
              ...namedPoses.relax,
              rightGrip: rightGripAt(-0.3, 1.2, 0.36),
              leftArm: [30, 40, 0],
              leftElbow: 30,
            },
            strideAmount: time < 12 ? 0.7 : 0.9,
          },
        );
        const poleHand = wader.hand('R');
        measuringPole.set({
          x: poleHand.x,
          y: Math.min(poleHand.y - 1.15, poleHand.y - 1.15 + sinkDepth * 0.2),
          z: poleHand.z,
          roll: time > 12 ? 4 * Math.sin(time * 3) : 0,
        });
        const isAtWader = (time > 2.7 && time < 9.4) || (time > 19 && time < 22.4);
        ripples.forEach((ripple, i) => {
          const spread = fract(time * 0.6 + i / 4);
          const rippleCenter = isAtWader ? [wader.x, wader.z] : [0, 0];
          const hasRipples = isAtWader || (time > 9.4 && time < 19);
          ripple.set(
            hasRipples
              ? {
                  x: rippleCenter[0],
                  z: rippleCenter[1],
                  scale: [0.2 + spread * 1.1, 1, 0.15 + spread * 0.7],
                }
              : HIDDEN_PLACE,
          );
        });
        floatingHat.set(
          time > 9 && time < 19.4
            ? {
                x: 0.2 + 0.3 * Math.sin(time * 0.7),
                y: 0.03 + 0.03 * Math.sin(time * 3),
                z: 0.1 + 0.15 * Math.cos(time * 0.9),
                a: time * 30,
                roll: 8 * Math.sin(time * 2),
              }
            : HIDDEN_PLACE,
        );
        airBubbles.forEach((airBubble, i) => {
          const progress = fract(time * 0.7 + i / 9);
          airBubble.set(
            time > 9.2 && time < 13.4
              ? {
                  x: 0.2 + (hashNoise(i) - 0.5) * 0.9,
                  y: 0.02 + progress * 0.18,
                  z: 0.1 + (hashNoise(i, 2) - 0.5) * 0.6,
                  scale: (0.4 + hashNoise(i, 3)) * (progress < 0.8 ? progress + 0.3 : 0.01),
                }
              : HIDDEN_PLACE,
          );
        });
        splashDrops.forEach((drop, i) => {
          const splashStart = i < 10 ? 8.9 : 19.3;
          const age = time - splashStart - hashNoise(i, 4) * 0.3;
          const speed = 2.4 + hashNoise(i) * 2.4;
          const height = speed * age - 4.9 * age * age;
          const angle = hashNoise(i, 2) * 6.28;
          drop.set(
            age > 0 && height > 0
              ? {
                  x: 0.2 + Math.cos(angle) * age * 1.4,
                  y: height,
                  z: 0.1 + Math.sin(angle) * age * 1.1,
                }
              : HIDDEN_PLACE,
          );
        });
        const periscopeRise = rampUpDown(time, 13.4, 14.6, 18.2, 19);
        periscope.set(
          periscopeRise > 0.01
            ? {
                x: -0.9,
                y: -1.05 + 1.05 * periscopeRise,
                z: 0.2,
                a: -(50 * Math.sin((time - 14.4) * 1.9)) - 10,
              }
            : HIDDEN_PLACE,
        );
        const metroRise = rampUpDown(time, 20.2, 20.8, 25.4, 26);
        metroSign.set(
          metroRise > 0.02
            ? {
                x: wader.x - 0.75,
                y: 1.75,
                z: wader.z + 0.1,
                scale: metroRise * 0.8,
                roll: 6 * Math.sin(time * 4),
              }
            : HIDDEN_PLACE,
        );
        const signIndex = time < 4.6 ? 0 : time < 7.2 ? 1 : time < 10.6 ? 2 : 3;
        depthSigns.forEach((sign, i) =>
          sign.set(
            i == signIndex
              ? {
                  x: 0,
                  y: 1.74,
                  z: -2.82,
                }
              : HIDDEN_PLACE,
          ),
        );
        const isDiving = time > 9.2 && time < 13.6;
        recorder.pose(
          isDiving
            ? {
                ...cheekClutchPose,
                leftGrip: {
                  handPoint: [0.12, 1.02, 0.24],
                  fingerDirection: [-0.6, 0.1, 0.8],
                  palmNormal: [-0.2, 0.9, -0.4],
                  elbowDirection: [0.6, -1, -0.3],
                },
                torso: [14, 0, 0],
              }
            : {
                leftGrip: {
                  handPoint: [0.13, 1.08, 0.28],
                  fingerDirection: [-0.55, 0.22, 0.8],
                  palmNormal: [-0.1, 0.8, -0.6],
                  elbowDirection: [0.6, -1, -0.3],
                },
                rightGrip: {
                  handPoint: [-0.02 + 0.02 * Math.sin(time * 14), 1.17, 0.32],
                  fingerDirection: [0.55, -0.2, 0.75],
                  palmNormal: [0.1, -0.8, 0.6],
                  elbowDirection: [-0.7, -1, -0.2],
                },
                head: [time % 3 < 1.5 ? 22 : 0, -12, 0],
                torso: [6, 0, 0],
              },
        );
        professor.pose(
          isDiving
            ? composePose('squat', handPoses.giveHand, 0, {
                head: [-6, 0, 0],
              })
            : time > 13.6 && time < 19
              ? composePose('crossed', handPoses.handOnChin, 0, {
                  head: [8, 8 * Math.sin(time), 0],
                })
              : {
                  ...namedPoses.crossed,
                  head: [8 * Math.sin(time * 1.4), -8, 0],
                },
        );
        shallowBubble.show(wader.x - 0.2, 2.25, 0.3, rampUpDown(time, 0.6, 0.9, 2.9, 3.2));
        deeperBubble.show(-2.9, 2.1, -1.5, rampUpDown(time, 5.2, 5.5, 7.4, 7.7));
        losingBubble.show(-3.3, 2.05, 0.8, rampUpDown(time, 9.8, 10.1, 12.8, 13.1));
        metroBubble.show(wader.x - 0.3, 3.2, wader.z, rampUpDown(time, 20.5, 20.8, 24, 24.4));
        dryBubble.show(-3.2, 2.05, 0.8, rampUpDown(time, 24, 24.3, 26.4, 26.7));
      },
    };
  },
};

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
import {
  IRON_BLACK,
  addPropSet,
  addSceneProp,
  addStretchRod,
  cityScenesState,
  headingFromDelta,
  manLocalToWorld,
  rightGripAt,
} from './kit.ts';
import { smoothStepPose } from '../../people/pose-math.ts';
import { makeWalkPose, namedPoses } from '../../people/pose-library.ts';
import { composePose, handPoses } from '../../people/hand-poses.ts';
import { clampUnit, lerp, lerpDegrees } from '../../../shared/math/scalar.ts';
import type { Scene } from '../scene-engine.ts';
import type { Bone } from '../scene-engine/stage.ts';
import type { Flag } from '../../../shared/math/scalar.ts';

/** корги из стаи, помнит прошлое место */
interface PackCorgi {
  b: Bone;
  headBone: Bone;
  legPairs: Bone[];
  positionX?: number;
  positionZ?: number;
  heading?: number;
}

interface CorgiStance {
  y?: number;
  sit?: Flag;
  headYaw?: number;
  headPitch?: number;
  headRoll?: number;
}

export const korgiScene: Scene = {
  id: 'korgi',
  title: 'Двенадцать корги и один ноутбук',
  words: ['корги', 'собаки', 'новая голландия', 'ноутбук', 'удалёнка', 'выгул'],
  x: -1472,
  y: -1027,
  yaw: 8,
  cameraView: [0, 7.6, 0, -1, -2],
  clear: 8,
  note: 'Новая Голландия. Приходишь поработать на траве, уходишь с собаками и номером телефона.',
  build(scene) {
    const orange = linearColor('#d8843a');
    const cream = linearColor('#f6f0e4');
    const coats = [linearColor('#d8843a'), linearColor('#b5642a'), linearColor('#e29a4a')];
    const corgis = Array.from(
      {
        length: 12,
      },
      (unused, i): PackCorgi => {
        const coat = coats[i % 3];
        const body = addSceneProp(scene, (painter) => {
          painter.loft(
            [
              [-0.3, 0.3, 0.1],
              [-0.24, 0.3, 0.14],
              [-0.05, 0.29, 0.135],
              [0.14, 0.31, 0.14],
              [0.24, 0.33, 0.1],
            ].map(([z, y, radius]) => {
              const ring = [];
              for (let i = 0; i < 9; i++) {
                const angle = (i / 9) * 2 * Math.PI;
                ring.push([Math.cos(angle) * radius, y + Math.sin(angle) * radius * 0.95, z]);
              }
              return ring;
            }),
            coat,
            1,
          );
          addSphereShape(painter, 0, 0.27, 0.17, 0.12, cream, 8);
          for (const side of [-1, 1]) {
            addSphereShape(painter, side * 0.055, 0.33, -0.3, 0.085, cream, 7);
          }
          painter.loft(
            [ellipseRing(0.36, 0, 0.2, 0.1, 0.09), ellipseRing(0.4, 0, 0.22, 0.095, 0.085)],
            linearColor(['#e0304a', '#2f8fd8', '#f2c21a', '#3fae5a'][i % 4]),
          );
        });
        const corgiHead = addSceneProp(scene, (painter) => {
          addSphereShape(painter, 0, 0.05, 0, 0.115, coat, 9, 0.9, 1.05);
          addTubePath(
            painter,
            [
              [0, 0.03, 0.06],
              [0, 0, 0.2],
            ],
            [0.075, 0.035],
            cream,
            8,
          );
          addSphereShape(painter, 0, 0.015, 0.215, 0.026, IRON_BLACK, 6);
          for (const side of [-1, 1]) {
            addSphereShape(painter, side * 0.055, 0.08, 0.09, 0.017, IRON_BLACK, 5);
            painter.cylinder(
              side * 0.075,
              0.11,
              -0.01,
              [
                [0.055, 0],
                [0.05, 0.07],
                [0, 0.17],
              ],
              coat,
              5,
              1,
              0.45,
            );
          }
          painter.box(0, -0.055, 0.13, 0.045, 0.012, 0.09, linearColor('#e8607a'));
        });
        const legPairs = [
          addSceneProp(scene, (painter) => {
            for (const side of [-1, 1]) {
              painter.cylinder(
                side * 0.07,
                -0.2,
                0,
                [
                  [0.035, 0],
                  [0.035, 0.03],
                  [0.04, 0.2],
                ],
                cream,
                6,
              );
            }
          }),
          addSceneProp(scene, (painter) => {
            for (const side of [-1, 1]) {
              painter.cylinder(
                side * 0.07,
                -0.2,
                0,
                [
                  [0.035, 0],
                  [0.035, 0.03],
                  [0.045, 0.2],
                ],
                cream,
                6,
              );
            }
          }),
        ];
        return {
          b: body,
          headBone: corgiHead,
          legPairs,
        };
      },
    );
    const placeCorgi = (corgi: PackCorgi, x: number, z: number, heading: number, gait: number | null, options: CorgiStance = {}) => {
      const yaw = heading * DEGREE;
      const scale = 1.15;
      const localPoint = (px: number, py: number, pz: number) => ({
        x: x + (px * Math.cos(yaw) + pz * Math.sin(yaw)) * scale,
        y: py * scale + (options.y || 0),
        z: z + (pz * Math.cos(yaw) - px * Math.sin(yaw)) * scale,
        a: -heading,
        scale,
      });
      const bob = gait === null ? 0 : Math.abs(Math.sin(gait)) * 0.07;
      corgi.b.set({
        ...localPoint(0, bob, 0),
        pitch: gait === null ? (options.sit ? -22 : 0) : 7 * Math.cos(gait),
      });
      corgi.headBone.set({
        ...localPoint(0, (options.sit ? 0.5 : 0.43) + bob, options.sit ? 0.2 : 0.26),
        a: -heading - (options.headYaw || 0),
        pitch: options.headPitch || 0,
        roll: options.headRoll || 0,
      });
      corgi.legPairs.forEach((legPair, i) =>
        legPair.set({
          ...localPoint(0, 0.21 + bob * (i ? 1.1 : 0.9) + (options.sit && !i ? -0.09 : 0), i ? 0.15 : -0.2),
          pitch: gait === null ? (options.sit && !i ? -60 : 0) : 42 * Math.sin(gait + (i ? 0 : 2.4)),
        }),
      );
    };
    const remoteWorker = scene.man({
      x: 0,
      z: 0,
      a: 0,
      top: '#e8e2d2',
      pants: '#4a5a3a',
      shoes: '#d8a13a',
      beard: 1,
      hair: '#5a2f1a',
      hat: 'beanie',
      hatc: '#c8502a',
      height: 1.8,
    });
    const laptop = addSceneProp(scene, (painter) => {
      painter.box(0, 0, 0, 0.36, 0.02, 0.25, linearColor('#c4c8cc', 0.1));
      painter.box(0, 0.02, -0.125, 0.36, 0.25, 0.015, linearColor('#c4c8cc', 0.1), 1, 1);
    });
    const anya = scene.man({
      x: -7,
      z: -1,
      isFemale: 1,
      long: 1,
      hair: '#2a1a14',
      top: '#e0307a',
      pants: '#1c1d22',
      shoes: '#ffffff',
      height: 1.68,
    });
    scene.mesh(
      {
        man: remoteWorker,
        hold: 'head',
      },
      (painter) => {
        for (const side of [-1, 1]) {
          painter.box(side * 0.036, -0.02, 0.103, 0.056, 0.04, 0.01, IRON_BLACK);
        }
      },
    );
    const leashes = corgis.map((unused, i) =>
      addStretchRod(scene, linearColor(['#e0304a', '#2f8fd8', '#f2c21a', '#3fae5a'][i % 4]), 0.011, 4),
    );
    const leashCoils = addPropSet(scene, 11, (painter, i: number) => {
      const points = [];
      for (let i2 = 0; i2 <= 20; i2++) {
        const angle = (i2 / 20) * 2 * Math.PI;
        points.push([Math.cos(angle), 0.05 * Math.sin(angle * 1 + i), Math.sin(angle)]);
      }
      addTubePath(painter, points, 0.05, linearColor(['#e0304a', '#2f8fd8', '#f2c21a', '#3fae5a'][i % 4]), 5);
    });
    const hearts = addPropSet(scene, 5, (painter) => {
      for (const side of [-1, 1]) {
        addSphereShape(painter, side * 0.07, 0.06, 0, 0.09, linearColor('#e0204a'), 8);
      }
      painter.cylinder(
        0,
        -0.14,
        0,
        [
          [0, 0],
          [0.14, 0.18],
        ],
        linearColor('#e0204a'),
        8,
        1,
        0.6,
      );
    });
    const greetBubble = createThoughtSign(
      scene,
      `\u041E\u043D\u0438 \u043F\u0440\u043E\u0441\u0442\u043E \u0445\u043E\u0442\u044F\u0442
\u043F\u043E\u0437\u0434\u043E\u0440\u043E\u0432\u0430\u0442\u044C\u0441\u044F!`,
      2.8,
    );
    const callBubble = createThoughtSign(
      scene,
      `\u041C\u043D\u0435 \u0431\u044B \u0441\u043E\u0437\u0432\u043E\u043D
\u0434\u043E\u0433\u043E\u0432\u043E\u0440\u0438\u0442\u044C`,
      2.4,
    );
    const barkBubble = createThoughtSign(scene, 'Гав ×12', 1.6);
    const anyaBubble = createThoughtSign(scene, 'Я Аня', 1.6);
    const hearBubble = createThoughtSign(scene, 'Мы вас слышим', 2.5);
    const packDistanceAt = (t: number) => (t < 2 ? 0 : t < 10 ? (t - 2) * 2.05 : 16.4);
    return {
      tick(sceneTime: number, dt: number) {
        cityScenesState.sceneFrameDt = dt || 0.016;
        sceneTime = loopTime(sceneTime, 27);
        const time = Math.max(0, sceneTime);
        const leaving = smoothStepPose(time, 19.4, 20.6);
        const unusedDistance = packDistanceAt(time);
        const unusedRunning = (time > 0.6 && time < 10.2) || time > 20;
        corgis.forEach((corgi, i) => {
          const radius = 2.25 + (i % 3) * 0.42 - 0.09 * Math.min(8, Math.max(0, time - 2));
          const delay = (i >> 2) * 0.3 + (i % 4) * 0.13;
          const startAngle = -Math.PI;
          let x;
          let z;
          let heading;
          let gait: number | null = time * 17 + i * 1.7;
          if (time < 2 + delay * 0.6) {
            const approach = (time - (2 + delay * 0.6)) * 4.4;
            x = -radius + approach * 0.75;
            z = -0.2 + approach * -0.35 + ((i % 3) - 1) * 0.3;
            heading = headingFromDelta(0.75, -0.35);
          } else if (time < 10 + delay * 0.1) {
            const angle = startAngle + (time - 2 - delay * 0.6) * 2.05;
            x = Math.cos(angle) * radius;
            z = Math.sin(angle) * radius * 0.9;
            heading = headingFromDelta(-Math.sin(angle), Math.cos(angle));
          } else {
            const sitAngle = (i / 12) * 2 * Math.PI + 0.26;
            const gather = smoothStepPose(time, 10, 11.2);
            const lastAngle = startAngle + (8 + delay * 0.1 - delay * 0.6) * 2.05;
            const angle = lerpDegrees(lastAngle / DEGREE, sitAngle / DEGREE, gather) * DEGREE;
            x = Math.cos(angle) * lerp(radius, 1.75, gather);
            z = Math.sin(angle) * lerp(radius, 1.55, gather);
            heading = lerpDegrees(
              headingFromDelta(-Math.sin(angle), Math.cos(angle)),
              headingFromDelta(-x, -z),
              smoothStepPose(time, 10.6, 11.4),
            );
            gait = gather < 0.98 ? gait : null;
            if (time > 20) {
              const leaveTime = time - 20 - (i % 4) * 0.08;
              if (leaveTime > 0) {
                heading = lerpDegrees(heading, 90, smoothStepPose(leaveTime, 0, 0.4));
                x += 2.6 * leaveTime * leaveTime;
                z += 0;
                gait = time * 17 + i;
              }
            }
          }
          const isSitting = gait === null;
          if (!(x < 13)) {
            corgi.b.set(HIDDEN_PLACE);
            corgi.headBone.set(HIDDEN_PLACE);
            corgi.legPairs.forEach((legPair) => legPair.set(HIDDEN_PLACE));
            leashes[i].set(null);
            return;
          }
          placeCorgi(corgi, x, z, heading, gait, {
            sit: isSitting,
            headPitch: isSitting ? -26 : 0,
            headRoll: isSitting ? 16 * Math.sin(time * 1.7 + i * 2) : 0,
          });
          corgi.positionX = x;
          corgi.positionZ = z;
          corgi.heading = heading;
        });
        let anyaX;
        let anyaZ;
        let anyaHeading;
        let anyaPace;
        if (time < 2.4) {
          anyaX = -9.4 + time * 2;
          anyaZ = 0.9;
          anyaHeading = 100;
          anyaPace = 1;
        } else if (time < 10) {
          const angle = -Math.PI + (time - 3.3) * 2.05;
          anyaX = Math.cos(angle) * 3.7;
          anyaZ = Math.sin(angle) * 2.7;
          anyaHeading = headingFromDelta(-Math.sin(angle), Math.cos(angle));
          anyaPace = 1;
        } else if (time < 20.3) {
          const angle = -Math.PI + 13.735;
          const approach = smoothStepPose(time, 10, 11.6);
          anyaX = lerp(Math.cos(angle) * 3.7, 1.35, approach);
          anyaZ = lerp(Math.sin(angle) * 2.7, 0.75, approach);
          anyaHeading = lerpDegrees(headingFromDelta(-Math.sin(angle), Math.cos(angle)), -60, approach);
          anyaPace = approach < 0.95 ? 0.5 : 0;
        } else {
          const leaveTime = time - 20.3;
          anyaX = 1.35 + 2.4 * leaveTime * leaveTime;
          anyaZ = 0.75 + 0.3 * leaveTime;
          anyaHeading = 80;
          anyaPace = 1;
        }
        if (anyaX > 12 || time > 24.6) {
          anyaX = anyaX > 12 ? 40 : anyaX;
        }
        anya.at(anyaX, anyaZ, anyaHeading);
        anya.y = 0;
        anya.pose(
          anyaPace == 1
            ? {
                ...makeWalkPose(time * 2.6, 1.35),
                torso: [-14, 0, 0],
                tilt: -16,
                rightGrip: rightGripAt(-0.04, 1.24, 0.56),
                leftGrip: handPoses.toLeftHand(rightGripAt(-0.04, 1.24, 0.48)),
                head: [10, 0, 0],
              }
            : anyaPace
              ? makeWalkPose(time * 1.4, 0.7)
              : time < 14
                ? composePose('relax', rightGripAt(-0.2, 1.1, 0.34), handPoses.toLeftHand(handPoses.shrugHand), {
                    head: [0, 0, 10],
                  })
                : composePose('relax', handPoses.giveHand, 0, {
                    head: [4, 0, 10],
                  }),
        );
        const hand = anya.hand('R');
        corgis.forEach((corgi, i) => {
          if (corgi.positionX! < 13 && anyaX < 13 && time < 24.6 && !(time > 10.4 && time < 20)) {
            leashes[i].set(
              [hand.x, hand.y, hand.z],
              [corgi.positionX! + Math.sin(corgi.heading! * DEGREE) * 0.24, 0.46, corgi.positionZ! + Math.cos(corgi.heading! * DEGREE) * 0.24],
            );
          } else {
            leashes[i].set(null);
          }
        });
        const wrapAmount = smoothStepPose(time, 3, 9.6) * (1 - leaving);
        leashCoils.forEach((coil, i) => {
          const coilAmount = clampUnit(wrapAmount * 11 - i);
          coil.set(
            coilAmount > 0.02
              ? {
                  x: 0.02 * Math.sin(i * 2),
                  y: 0.12 + i * 0.115,
                  z: 0,
                  a: time < 10 ? time * 117 + i * 40 : i * 40,
                  roll: 6 * Math.sin(i * 3),
                  pitch: 5 * Math.cos(i * 2),
                  scale: [lerp(0.8, i < 6 ? 0.25 : 0.3, coilAmount), 1, lerp(0.8, i < 6 ? 0.2 : 0.22, coilAmount)],
                }
              : HIDDEN_PLACE,
          );
        });
        const isWrapped = wrapAmount > 0.5;
        const isFlirting = time > 14 && time < 19.4;
        remoteWorker
          .at(0.03 * Math.sin(time * 20) * (time > 4 && time < 10 ? 1 : 0), 0, time < 3 ? 0 : time > 15 && time < 20 ? 40 : 0)
          .pose(
            isWrapped
              ? {
                  ...namedPoses.stand,
                  leftArm: [10, 2, 0],
                  rightArm: [34, -10, 0],
                  leftElbow: 60,
                  rightElbow: 100,
                  roll: 3 * Math.sin(time * 5) * (time < 11 ? 1 : 0.2),
                  head: [time > 14 ? 0 : -8, isFlirting ? 14 : 20 * Math.sin(time * 2), isFlirting ? 8 : 0],
                }
              : {
                  ...namedPoses.relax,
                  leftGrip: {
                    handPoint: [0.07, 1.09, 0.36],
                    fingerDirection: [-0.45, 0.05, 0.9],
                    palmNormal: [0, 1, 0],
                    elbowDirection: [0.6, -1, -0.3],
                  },
                  rightGrip: {
                    handPoint: [-0.07, 1.165 + 0.012 * Math.sin(time * 14), 0.34],
                    fingerDirection: [0.25, -0.35, 1],
                    palmNormal: [0, -1, -0.35],
                    elbowDirection: [-0.7, -1, -0.4],
                  },
                  head: [18, time > 1.4 && time < 3 ? -40 : 0, 0],
                },
          );
        if (isWrapped) {
          const headPos = remoteWorker.head();
          laptop.set({
            x: headPos.x,
            y: headPos.y + 0.16,
            z: headPos.z + 0.02,
            pitch: 6 * Math.sin(time * 3),
            a: 8 * Math.sin(time),
          });
        } else {
          const hand = remoteWorker.hand('L');
          laptop.set({
            ...manLocalToWorld(remoteWorker, 0, 1.12, 0.38),
            y: hand.y + 0.025,
            a: 180 - remoteWorker.a,
          });
        }
        hearts.forEach((heart, i) => {
          const age = time - 15.4 - i * 0.45;
          heart.set(
            age > 0 && age < 2.4
              ? {
                  x: 0.65 + 0.35 * Math.sin(i * 2.2 + age * 2),
                  y: 1.9 + age * 0.6,
                  z: 0.3,
                  scale: 0.7 + 0.5 * Math.sin((age / 2.4) * Math.PI),
                }
              : HIDDEN_PLACE,
          );
        });
        greetBubble.show(clampUnit(anyaX, -3.2, 3.2), 2.15, anyaZ + 0.1, rampUpDown(time, 2.6, 2.9, 6.6, 6.9));
        callBubble.show(0, 2.45, 0.2, rampUpDown(time, 7.2, 7.5, 10.4, 10.7));
        barkBubble.show(-1.6, 1.15, 1.5, rampUpDown(time, 11.4, 11.6, 13.2, 13.5));
        anyaBubble.show(1.45, 2.1, 0.8, rampUpDown(time, 14, 14.3, 16.4, 16.7));
        hearBubble.show(-0.2, 2.5, 0.2, rampUpDown(time, 16.8, 17.1, 19.4, 19.7));
      },
    };
  },
};

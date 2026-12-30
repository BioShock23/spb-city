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
import { addOpenUmbrella, addPropSet, addSceneProp, cityScenesState, coverEarsPose, hashNoise, shrugPose } from './kit.ts';
import { smoothStepPose } from '../../people/pose-math.ts';
import { composePose, handPoses } from '../../people/hand-poses.ts';
import { blendPoses, makeWalkPose, namedPoses } from '../../people/pose-library.ts';
import { clampUnit, lerp } from '../../../shared/math/scalar.ts';
import type { Scene } from '../scene-engine.ts';
import type { Placement } from '../scene-engine/mesh-buffers.ts';

export const sfinksScene: Scene = {
  id: 'sfinks',
  title: 'Сфинкс простудился',
  words: ['сфинкс', 'академия художеств', 'университетская набережная', 'фивы', 'шарф', 'египет', 'чихает'],
  x: -1384.6,
  y: -222.8,
  yaw: 241,
  cameraView: [-0.2, 10.4, 0.3, 0, 13],
  clear: 7,
  size: 30,
  note: 'Сфинксам три с половиной тысячи лет. Из Фив их привезли в 1832-м и про климат не предупредили.',
  build(scene) {
    const scarfRed = linearColor('#d8362a');
    const scarfWhite = linearColor('#f4efe2');
    const scarfY = 4.62;
    const scarfZ = -0.35;
    scene.mesh({}, (painter) => {
      for (let i = 0; i < 3; i++) {
        const points = [];
        for (let i2 = 0; i2 <= 22; i2++) {
          const angle = (i2 / 22) * 2 * Math.PI;
          points.push([
            Math.cos(angle) * (0.86 + 0.03 * i),
            scarfY + i * 0.17 + 0.05 * Math.sin(angle * 2 + i),
            scarfZ + Math.sin(angle) * (0.8 + 0.03 * i),
          ]);
        }
        addTubePath(painter, points, 0.14, i % 2 ? scarfWhite : scarfRed, 7);
      }
    });
    const scarfTails = [-1, 1].map((side) =>
      Array.from(
        {
          length: 9,
        },
        (unused, i) =>
          addSceneProp(scene, (painter) => {
            painter.box(0, -0.36, 0, 0.44, 0.37, 0.07, i % 2 ? scarfWhite : scarfRed);
            if (i == 8) {
              for (let i = 0; i < 5; i++) {
                painter.box(-0.18 + i * 0.09, -0.55, 0, 0.03, 0.2, 0.03, scarfRed);
              }
            }
          }),
      ),
    );
    const ladderBone = scene.bone({
      x: -1.55,
      z: 2.35,
    });
    scene.mesh(
      {
        bone: ladderBone,
      },
      (painter) => {
        for (const side of [-1, 1]) {
          addTubePath(
            painter,
            [
              [side * 0.24, 0, 0],
              [side * 0.2, 4.5, -1.15],
            ],
            0.035,
            linearColor('#a8713c'),
            6,
          );
        }
        for (let i = 0; i < 13; i++) {
          painter.box(0, 0.3 + i * 0.32, -0.077 - i * 0.082, 0.46, 0.035, 0.05, linearColor('#c08a4c'));
        }
      },
    );
    const ladderWorker = scene.man({
      x: -1.55,
      z: 2.2,
      a: 180,
      top: '#f2701a',
      pants: '#2a3a5a',
      hat: 'cap',
      hatc: '#2a3a5a',
      vest: '#c8d400',
      solid: false,
    });
    const woman = scene.man({
      x: 1.9,
      z: 3.4,
      a: 200,
      isFemale: 1,
      long: 1,
      top: '#8a3fb0',
      coat: 1,
      hair: '#d8a83a',
      hat: 'beanie',
      hatc: '#f4f4f2',
    });
    const umbrella = addSceneProp(scene, (painter) => addOpenUmbrella(painter, '#2f8fd8', '#f4f4f2'));
    const oldMan = scene.man({
      x: -3.4,
      z: 3.2,
      a: 150,
      top: '#3a5a4a',
      coat: 1,
      beard: 1,
      hair: '#8a8680',
      hat: 'cap',
      hatc: '#2a2c30',
      fat: 0.4,
    });
    const teaBucket = addSceneProp(scene, (painter) => {
      painter.cylinder(
        0,
        0,
        0,
        [
          [0.3, 0],
          [0.38, 0.75],
          [0.33, 0.75],
          [0.3, 0.4],
        ],
        linearColor('#e8c21e', 0.1),
        16,
      );
      addTubePath(
        painter,
        [
          [0.35, 0.18, 0],
          [0.58, 0.25, 0],
          [0.6, 0.5, 0],
          [0.38, 0.58, 0],
        ],
        0.05,
        linearColor('#e8c21e', 0.1),
        7,
      );
      painter.cylinder(
        0,
        0.66,
        0,
        [
          [0, 0],
          [0.33, 0],
        ],
        linearColor('#a8501a', 0.1),
        14,
      );
    });
    addSignPanel(
      scene,
      {
        bone: teaBucket,
        y: 0.2,
        z: 0.37,
      },
      0.44,
      0.36,
      `\u0427\u0410\u0419
\u0421 \u041C\u0410\u041B\u0418\u041D\u041E\u0419`,
      {
        background: '#ffffff',
        textColor: '#d8362a',
      },
    );
    const sneezeSpray = addPropSet(scene, 40, (painter) => addSphereShape(painter, 0, 0, 0, 0.06, linearColor('#c4e0ea', 0.1), 5));
    const sneezeCloud = addPropSet(scene, 14, (painter) => addSphereShape(painter, 0, 0, 0, 0.3, linearColor('#eef2f4'), 8));
    const pigeons = addPropSet(scene, 5, (painter) => {
      painter.loft(
        [
          [-0.2, 0.02],
          [-0.1, 0.08],
          [0.05, 0.1],
          [0.14, 0.05],
        ].map(([z, radius]) => {
          const ring = [];
          for (let i = 0; i < 7; i++) {
            const angle = (i / 7) * 2 * Math.PI;
            ring.push([Math.cos(angle) * radius, Math.sin(angle) * radius, z]);
          }
          return ring;
        }),
        linearColor('#6a707a'),
        1,
      );
      addSphereShape(painter, 0, 0.1, 0.16, 0.055, linearColor('#4a5a5a'), 6);
    });
    const pigeonWings = pigeons.map(() => [
      addSceneProp(scene, (painter) => painter.box(0.17, 0, 0, 0.34, 0.015, 0.17, linearColor('#8a909a'))),
      addSceneProp(scene, (painter) => painter.box(-0.17, 0, 0, 0.34, 0.015, 0.17, linearColor('#8a909a'))),
    ]);
    const thebesBubble = createThoughtSign(
      scene,
      `\u0410 \u0432 \u0424\u0438\u0432\u0430\u0445
\u0441\u0435\u0439\u0447\u0430\u0441 +40\u2026`,
      2.2,
    );
    const summerBubble = createThoughtSign(
      scene,
      `\u0422\u0435\u0440\u043F\u0438. \u041B\u0435\u0442\u043E
\u0431\u044B\u043B\u043E \u0432 \u0441\u0440\u0435\u0434\u0443`,
      2.4,
    );
    const inhaleBubble = createThoughtSign(scene, 'А… а…', 1.4);
    const sneezeBubble = createThoughtSign(scene, 'АПЧХИ!!!', 2);
    const gettingUsedBubble = createThoughtSign(
      scene,
      `\u0414\u0432\u0435\u0441\u0442\u0438 \u043B\u0435\u0442
\u043F\u0440\u0438\u0432\u044B\u043A\u0430\u044E`,
      2.2,
    );
    const sneezeTime = 10.4;
    return {
      tick(sceneTime: number, dt: number) {
        cityScenesState.sceneFrameDt = dt || 0.016;
        sceneTime = loopTime(sceneTime, 25);
        const time = Math.max(0, sceneTime);
        const sinceSneeze = time - sneezeTime;
        const blast = sinceSneeze > 0 ? Math.exp(-sinceSneeze * 1.1) : 0;
        const inhale = smoothStepPose(time, 8, sneezeTime) * (sinceSneeze > 0 ? 0 : 1);
        scarfTails.forEach((scarfTail, i) => {
          const x = i ? 0.55 : -0.5;
          let y = scarfY + 0.12;
          let z = 0.62;
          scarfTail.forEach((segment, i2) => {
            const t = i2 / 8;
            const liftAngle =
              4 + 18 * blast * 3 + (6 + 10 * blast) * Math.sin(time * (2.2 + blast * 14) - i2 * 0.7 + i * 2) * t + inhale * -12 * t;
            const liftRadians = clampUnit(liftAngle, -14, 86) * DEGREE;
            segment.set({
              x,
              y,
              z,
              pitch: -liftAngle > 86 ? -86 : -clampUnit(liftAngle, -14, 86),
              roll: (i ? 1 : -1) * 4 * t,
            });
            y -= Math.cos(liftRadians) * 0.36;
            z += Math.sin(liftRadians) * 0.36;
          });
        });
        const ladderGripPose = (handOffset: number) => {
          const railGrip = (side: number, height: number) =>
            handPoses.to(ladderWorker, [-1.55 + side, height, 2.35 - 0.2556 * height], [0, 0.75, 0.65], [-side * 4, 0, 0.4]);
          return {
            rightGrip: railGrip(0.22, ladderWorker.y + 1.5 + handOffset),
            leftGrip: railGrip(-0.22, ladderWorker.y + 1.5 - handOffset),
          };
        };
        if (sinceSneeze < 0) {
          const unusedEnter = smoothStepPose(time, 0.2, 1);
          ladderWorker.at(-1.55, 1.62, 180);
          ladderWorker.y = 2.35;
          ladderWorker.pose({
            ...namedPoses.stand,
            leftArm: [150 + 14 * Math.sin(time * 4), 20, 0],
            rightArm: [150 - 14 * Math.sin(time * 4), 20, 0],
            leftElbow: 30,
            rightElbow: 30,
            leftKnee: 30,
            leftLeg: [30, 4],
            head: [-20, 0, 0],
            free: 1,
          });
          ladderBone.set({
            x: -1.55,
            z: 2.35,
          });
        } else if (sinceSneeze < 1.25) {
          const fall = sinceSneeze / 1.25;
          ladderWorker.at(-1.55 - 1.4 * fall, 1.62 + 5.2 * fall, 180 + 300 * fall);
          ladderWorker.y = 2.35 * (1 - fall) + 4 * 1.4 * fall * (1 - fall) + 0.1 * fall;
          ladderWorker.pose({
            tilt: -88 * fall,
            leftArm: [120 + 50 * Math.sin(sinceSneeze * 20), 50, 0],
            rightArm: [120 - 50 * Math.sin(sinceSneeze * 20), 50, 0],
            leftLeg: [30 * Math.sin(sinceSneeze * 16), 14],
            rightLeg: [-30 * Math.sin(sinceSneeze * 16), 14],
            leftKnee: 20,
            rightKnee: 20,
            free: 1,
            head: [10, 0, 0],
          });
          ladderBone.set({
            x: -1.55,
            z: 2.35,
            pitch: 50 * fall * fall,
          });
        } else if (time < 17) {
          ladderWorker.at(-2.95, 6.82, 120);
          ladderWorker.y = 0.1;
          ladderWorker.pose({
            tilt: -88,
            leftArm: [10, 60, 0],
            rightArm: [10, 60, 0],
            leftLeg: [6, 16],
            rightLeg: [4, 16],
            free: 1,
            head: [10 + 12 * Math.sin(time * 2), 0, 0],
          });
          ladderBone.set({
            x: -1.55,
            z: 2.35,
            pitch: 86 - 6 * Math.exp(-(sinceSneeze - 1.25) * 4) * Math.abs(Math.cos((sinceSneeze - 1.25) * 12)),
            y: 0.06,
          });
        } else {
          const getUp = smoothStepPose(time, 17, 18.2);
          const walkBack = smoothStepPose(time, 18.4, 22);
          ladderBone.set({
            x: -1.55,
            z: 2.35,
            pitch: 86 * (1 - smoothStepPose(time, 19.4, 21.4)),
            y: 0,
          });
          ladderWorker.y = time > 22 ? lerp(0, 2.35, smoothStepPose(time, 22, 24.4)) : 0;
          if (time > 22) {
            ladderWorker.at(-1.55, lerp(2.7, 1.62, smoothStepPose(time, 22, 24.4)), 180).pose({
              ...makeWalkPose(time * 1.6, 0.9),
              ...ladderGripPose(0.16 * Math.sin(time * 10)),
              free: 1,
            });
          } else {
            ladderWorker.at(lerp(-2.95, -1.55, walkBack), lerp(6.6, 2.9, walkBack), lerp(120, 180, smoothStepPose(time, 18.2, 19)));
            ladderWorker.pose(
              getUp < 1
                ? blendPoses(namedPoses.squat, namedPoses.relax, getUp)
                : walkBack < 1
                  ? makeWalkPose(walkBack * 2.4, 0.9)
                  : namedPoses.relax,
            );
          }
        }
        const womanPush = sinceSneeze > 0 ? 3.1 * (1 - Math.exp(-sinceSneeze * 1.5)) * (1 - smoothStepPose(time, 19, 23)) : 0;
        woman.at(1.9 + womanPush * 0.55, 3 + womanPush, time > 19 && time < 23 ? 200 : 180).pose(
          time > 19.2 && time < 22.8
            ? makeWalkPose(time * 1.1, 0.8, time > 21.4 ? composePose('relax', handPoses.umbrellaGrip) : undefined)
            : sinceSneeze > 0 && sinceSneeze < 4
              ? {
                  ...composePose(
                    'relax',
                    sinceSneeze < 0.5 ? handPoses.shiftGrip(handPoses.umbrellaGrip, 0, 0.1, 0.2) : handPoses.showHand,
                    handPoses.toLeftHand(handPoses.handOnHead),
                  ),
                  tilt: -22 * blast,
                  leftLeg: [30, 8],
                  rightLeg: [12, 8],
                  leftKnee: 10,
                  head: [-6, 0, 0],
                }
              : sinceSneeze > 0 && time < 21.4
                ? shrugPose
                : composePose('relax', handPoses.umbrellaGrip, handPoses.toLeftHand(handPoses.jacketPocketGrip), {
                    head: [-30, 0, 0],
                  }),
        );
        {
          const hand = woman.hand('R');
          const gustAge = sinceSneeze - 0.5;
          if (sinceSneeze < 0.5 || time > 21.4) {
            umbrella.set({
              x: hand.x,
              y: hand.y,
              z: hand.z,
              pitch: sinceSneeze > 0 ? 60 * blast : 0,
            });
          } else if (gustAge < 4) {
            umbrella.set({
              x: hand.x + gustAge * 1.2,
              y: hand.y + gustAge * 2.6,
              z: hand.z + gustAge * 3.2,
              pitch: 60 + gustAge * 220,
              roll: gustAge * 90,
            });
          } else {
            umbrella.set(HIDDEN_PLACE);
          }
        }
        const earGrip = {
          handPoint: [-0.19, 1.9, 0.07],
          fingerDirection: [-0.5, 0.1, -0.85],
          palmNormal: [0.1, 1, 0],
          elbowDirection: [-1, -0.3, 0.35],
        };
        const carry = time > 13.4 ? smoothStepPose(time, 13.4, 15) * (1 - smoothStepPose(time, 20.5, 22)) : 0;
        oldMan
          .at(
            lerp(-4.6, -0.1, carry),
            lerp(3.4, 2.5, carry),
            carry > 0 && carry < 1 ? (time < 16 ? 100 : -80) : time > 15 && time < 21 ? 180 : 150,
          )
          .pose(
            carry > 0 && carry < 1
              ? makeWalkPose(time * 1.2, 0.8, composePose('relax', earGrip, handPoses.toLeftHand(earGrip)))
              : sinceSneeze > -0.4 && sinceSneeze < 2.4
                ? {
                    ...coverEarsPose,
                  }
                : carry >= 1
                  ? composePose('relax', earGrip, handPoses.toLeftHand(earGrip), {
                      head: [-24, 0, 0],
                    })
                  : {
                      ...namedPoses.relax,
                      head: [-24, 10 * Math.sin(time), 0],
                    },
          );
        {
          const leftHand = oldMan.hand('L');
          const rightHand = oldMan.hand('R');
          teaBucket.set(
            carry > 0
              ? {
                  x: (leftHand.x + rightHand.x) / 2,
                  y: (leftHand.y + rightHand.y) / 2 + 0.05,
                  z: (leftHand.z + rightHand.z) / 2,
                }
              : HIDDEN_PLACE,
          );
        }
        sneezeSpray.forEach((drop, i) => {
          const age = sinceSneeze - hashNoise(i, 5) * 0.18;
          const speed = 8 + hashNoise(i) * 8;
          const x = (hashNoise(i, 2) - 0.5) * 5 * age;
          const y = 5.45 + (hashNoise(i, 3) - 0.6) * 2.4 * age - 4.9 * age * age;
          drop.set(
            age > 0 && y > 0.03
              ? {
                  x,
                  y,
                  z: 0.75 + speed * age * 0.8,
                  scale: [1, 1, 2.4],
                }
              : HIDDEN_PLACE,
          );
        });
        sneezeCloud.forEach((puff, i) => {
          const age = sinceSneeze - i * 0.02;
          const spread = 1 - Math.exp(-age * 2);
          puff.set(
            age > 0 && age < 2.4
              ? {
                  x: (hashNoise(i) - 0.5) * 4 * spread,
                  y: 5.45 + (hashNoise(i, 2) - 0.6) * 2.4 * spread,
                  z: 0.7 + (3 + hashNoise(i, 3) * 4) * spread,
                  scale: (0.3 + spread * 1.6) * (1 - smoothStepPose(age, 0.6, 2.4)) + 0.001,
                }
              : HIDDEN_PLACE,
          );
        });
        pigeons.forEach((pigeon, i) => {
          const flight = sinceSneeze - 0.05 - i * 0.06;
          let placement: Placement;
          if (flight <= 0 || time > 21) {
            const landing = time > 21 ? 1 - smoothStepPose(time, 21, 23) : 0;
            placement = {
              x: -0.9 + i * 0.45 + landing * 6,
              y: 2.13 + landing * 4,
              z: 1.05,
              a: i % 2 ? 30 : -40,
              scale: 1.25,
            };
          } else {
            placement = {
              x: -0.9 + i * 0.45 + (i - 2) * flight * 1.6,
              y: 2.2 + flight * 3 + 0.4 * Math.sin(flight * 5),
              z: 1.05 + flight * 5.5,
              a: 0,
              scale: 1.25,
            };
          }
          if (flight > 4 && time < 21) {
            placement = HIDDEN_PLACE;
          }
          pigeon.set(placement);
          pigeonWings[i].forEach((wing, i2) =>
            wing.set(
              placement.x === undefined
                ? HIDDEN_PLACE
                : {
                    ...placement,
                    y: placement.y! + 0.06,
                    roll: (i2 ? -1 : 1) * (flight > 0 || (time > 21 && time < 23) ? 50 * Math.sin(time * 24 + i) : -78),
                  },
            ),
          );
        });
        thebesBubble.show(0, 7.35, 0, 1.75 * rampUpDown(time, 1, 1.4, 4.2, 4.5));
        summerBubble.show(-1.75, 4.55, 1.9, 1.2 * rampUpDown(time, 4.6, 4.9, 7.6, 7.9));
        inhaleBubble.show(0, 7.35, 0, 1.75 * rampUpDown(time, 8.2, 8.5, sneezeTime - 0.1, sneezeTime));
        sneezeBubble.show(0, 7.35, 0, 1.75 * rampUpDown(time, sneezeTime, sneezeTime + 0.12, 12.6, 12.9));
        gettingUsedBubble.show(0, 7.35, 0, 1.75 * rampUpDown(time, 16, 16.4, 20, 20.4));
      },
    };
  },
};

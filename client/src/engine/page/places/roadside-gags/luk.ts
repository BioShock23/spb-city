// @ts-nocheck
import { HIDDEN_PLACE, addSphereShape, addTubePath, createThoughtSign, linearColor, loopTime, rampUpDown } from '../scene-kit.ts';
import { addHardHat, addTrafficCone, clampNonNegative } from './kit.ts';
import { vectorLength } from '../../../shared/math/vector-length.ts';
import { composePose, handPoses } from '../../people/hand-poses.ts';
import { smoothStepPose } from '../../people/pose-math.ts';
import { blendPoses, namedPoses } from '../../people/pose-library.ts';
import { lerp } from '../../../shared/math/scalar.ts';
import type { Scene } from '../scene-engine.ts';

export const lukScene: Scene = {
  id: 'luk',
  title: 'Люк: «Какой сейчас год?»',
  words: ['люк', 'пар', 'год', 'метро', 'кольцевая', 'метростроевец', 'сенная'],
  x: 31,
  y: -1369,
  yaw: 140,
  cameraView: [0.3, 7.6, 0.2, 0, 2],
  size: 18,
  clear: 7,
  note: 'Большую кольцевую в Петербурге рисуют на схемах десятилетиями. Кто-то уже ушёл её копать.',
  build(stage) {
    const steel = linearColor('#5c6066', 0.1);
    stage.mesh({}, (painter) => {
      painter.cylinder(
        0,
        0.005,
        0,
        [
          [0.62, 0],
          [0.62, 0.045],
          [0.5, 0.05],
        ],
        steel,
        20,
      );
      painter.cylinder(
        0,
        0.048,
        0,
        [
          [0.5, 0],
          [0, 0.004],
        ],
        linearColor('#070707'),
        20,
      );
    });
    for (const [x, z] of [
      [-1.5, 0.9],
      [1.5, 0.9],
      [-1.3, -1.2],
      [1.4, -1.2],
    ]) {
      addTrafficCone(stage, x, z);
    }
    const lidBone = stage.bone();
    stage.mesh(
      {
        bone: lidBone,
      },
      (painter) => {
        painter.cylinder(
          0,
          -0.03,
          0,
          [
            [0, 0],
            [0.5, 0],
            [0.5, 0.06],
            [0, 0.061],
          ],
          linearColor('#6a5f55', 0.1),
          20,
        );
        for (let i = 0; i < 9; i++) {
          for (let j = 0; j < 9; j++) {
            const x = -0.36 + i * 0.09;
            const z = -0.36 + j * 0.09;
            if (vectorLength(x, z) < 0.42) {
              painter.box(x, 0.03, z, 0.05, 0.012, 0.05, linearColor('#8a7c6e', 0.1));
            }
          }
        }
      },
    );
    const steamPuffs = [...Array(16)].map((unused, i) => {
      const bone = stage.bone(HIDDEN_PLACE);
      stage.mesh(
        {
          bone,
        },
        (painter) => {
          const steamColor = [0.78, 0.8, 0.82, 0];
          addSphereShape(painter, 0, 0, 0, 0.3, steamColor, 8);
          addSphereShape(painter, 0.2, 0.08, 0.05, 0.2, steamColor, 7);
          addSphereShape(painter, -0.17, 0.1, -0.06, 0.18, steamColor, 7);
        },
      );
      return bone;
    });
    const metroBuilder = stage.man({
      x: 0,
      z: 0,
      a: 0,
      y: -3,
      level: 0,
      top: '#5a5346',
      vest: '#8a7a4a',
      pants: '#3a352c',
      beard: 1,
      hair: '#d8d2c6',
      glove: '#6a5a3a',
      rightHandPose: 1,
      solid: false,
    });
    addHardHat(stage, metroBuilder, '#c9a227');
    stage.mesh(
      {
        man: metroBuilder,
        hold: 'head',
      },
      (painter) => {
        painter.cylinder(
          0,
          0.05,
          0.13,
          [
            [0.04, 0],
            [0.04, 0.06],
          ],
          linearColor('#2a2a2a'),
          8,
        );
        addSphereShape(painter, 0, 0.08, 0.175, 0.042, [1, 0.95, 0.75, 0.95], 8);
      },
    );
    handPoses.attachToHand(stage, metroBuilder, 0, {}, (painter) => {
      addTubePath(
        painter,
        [
          [0, 0, -0.24],
          [0, 0, 0.7],
        ],
        0.02,
        linearColor('#8a6a42'),
        6,
      );
      addTubePath(
        painter,
        [
          [0, -0.36, 0.54],
          [0, -0.16, 0.64],
          [0, 0, 0.67],
          [0, 0.16, 0.64],
          [0, 0.36, 0.54],
        ],
        [0.012, 0.03, 0.035, 0.03, 0.012],
        steel,
        6,
      );
    });
    const onlooker = stage.man({
      x: -1.75,
      z: -0.2,
      a: 80,
      top: '#2f5bb7',
      pants: '#2b2e36',
      hat: 'beanie',
      hatc: '#17181a',
      height: 1.8,
      phone: 1,
    });
    const onlookerWoman = stage.man({
      x: 1.9,
      z: -0.3,
      a: -80,
      isFemale: 1,
      top: '#c8302a',
      coat: 1,
      pants: '#22252b',
      long: 1,
      hair: '#c8a050',
    });
    const whatYearBubble = createThoughtSign(stage, 'Какой год?', 2.1);
    const twentySixthBubble = createThoughtSign(stage, 'Двадцать шестой', 2.7);
    const ringLineBubble = createThoughtSign(
      stage,
      `\u041A\u043E\u043B\u044C\u0446\u0435\u0432\u0443\u044E
\u0434\u043E\u0441\u0442\u0440\u043E\u0438\u043B\u0438?`,
      2.5,
    );
    const noBubble = createThoughtSign(stage, 'Нет', 1.3);
    const keepDiggingBubble = createThoughtSign(stage, 'Понял. Копаем', 2.5);
    return {
      tick(time: number) {
        time = loopTime(time, 26);
        const clock = clampNonNegative(time);
        const sincePop = clock - 1.1;
        const flightTime = 1.35;
        const landZ = 1.05;
        const lidReturn = smoothStepPose(clock, 20.6, 22.2);
        const isClosed = clock > 22.2;
        let lidTransform;
        if (sincePop < 0) {
          lidTransform = {
            y: 0.075 + (clock > 0.2 ? 0.03 * Math.abs(Math.sin(clock * 38)) : 0),
          };
        } else if (sincePop < flightTime) {
          const t = sincePop / flightTime;
          lidTransform = {
            x: 1.05 * t,
            z: landZ * t * 0.3,
            y: 0.08 + 6.6 * sincePop - 4.9 * sincePop * sincePop,
            pitch: t * 720,
            roll: 18 * Math.sin(t * 9),
          };
        } else {
          const sinceLanding = sincePop - flightTime;
          const rattle = Math.exp(-sinceLanding * 1.9) * 22;
          lidTransform = {
            x: 1.05,
            z: 0.31,
            y: 0.04 + rattle * 0.006,
            pitch: rattle * Math.cos(sinceLanding * (9 + sinceLanding * 9)),
            roll: rattle * Math.sin(sinceLanding * (9 + sinceLanding * 9)),
          };
        }
        if (lidReturn > 0) {
          lidTransform = {
            x: lerp(1.05, 0, lidReturn),
            z: lerp(0.31, 0, lidReturn),
            y: 0.04 + 0.22 * Math.sin(lidReturn * Math.PI) + 0.035 * lidReturn,
            roll: -14 * Math.sin(lidReturn * Math.PI),
          };
        }
        if (clock > 22.2) {
          lidTransform = {
            y: 0.075 + 0.05 * rampUpDown(clock, 22.2, 22.25, 22.3, 22.5),
          };
        }
        lidBone.set(lidTransform);
        const steamAmount = sincePop < 0 ? 0.12 : sincePop < 2.4 ? 1 : isClosed ? 0 : 0.55;
        steamPuffs.forEach((puff, i) => {
          const t = (clock * 0.55 + i / 16) % 1;
          const angle = i * 2.4;
          puff.set(
            steamAmount > 0.05 && (sincePop > 0 || i % 5 == 0)
              ? {
                  x: Math.cos(angle) * (0.12 + 0.55 * t) + 0.5 * t * t,
                  y: 0.1 + t * (sincePop < 2.4 && sincePop > 0 ? 5.2 : 3) * (sincePop < 0 ? 0.25 : 1),
                  z: -0.25 + Math.sin(angle) * (0.1 + 0.3 * t) - 0.35 * t,
                  scale: steamAmount * (0.35 + 1.25 * t) * (1 - smoothStepPose(t, 0.6, 1)),
                  a: i * 50 + clock * 30,
                }
              : HIDDEN_PLACE,
          );
        });
        const climbUp = smoothStepPose(clock, 3.2, 4.8);
        const climbDown = smoothStepPose(clock, 18, 20.2);
        const builderY = lerp(-2.6, -0.66, climbUp - climbDown) + (clock > 3.2 && clock < 4.8 ? 0.05 * Math.sin(clock * 14) : 0);
        const lookSide = clock < 8 ? -62 : clock < 13.6 ? 62 : 0;
        const turn = lerp(0, lookSide, smoothStepPose(clock, 5, 5.5)) * (1 - smoothStepPose(clock, 15.6, 16.4));
        const holdPose = {
          torso: [4, turn * 0.3, 0],
          head: [-10, turn * 0.5, 0],
          rightGrip: handPoses.grip(0, [-0.17, 1.24, 0.19], [-0.12, 0.84, -0.52], [1, 0.14, 0], [-0.7, -1, -0.2]),
        };
        metroBuilder
          .at(0, 0, turn * 0.5, builderY)
          .pose(
            blendPoses(
              blendPoses(
                holdPose,
                composePose(holdPose, 0, handPoses.toLeftHand(handPoses.shrugHand)),
                rampUpDown(clock, 5, 5.4, 7, 7.6) + rampUpDown(clock, 9.6, 10, 12, 12.6),
              ),
              composePose(holdPose, 0, handPoses.toLeftHand(handPoses.raisedFist)),
              rampUpDown(clock, 15.9, 16.3, 17.8, 18.2),
            ),
          );
        metroBuilder.y = builderY;
        const startle = sincePop > 0 && sincePop < 3 ? rampUpDown(clock, 1.2, 1.4, 2.4, 3) : 0;
        onlooker.at(lerp(-1.75, -2.2, startle), -0.2, 80).pose(
          blendPoses(
            {
              ...namedPoses.phone,
              head: [clock > 4 ? 10 : 24, 0, 0],
            },
            {
              ...namedPoses.phone,
              torso: [-16, 0, 0],
              leftLeg: [20, 4],
              head: [-6, 0, 0],
              leftGrip: handPoses.toLeftHand(handPoses.stopHand),
            },
            startle,
          ),
        );
        onlookerWoman.at(lerp(1.9, 2.4, startle), -0.3, -80).pose(
          startle > 0.02
            ? blendPoses(
                namedPoses.crossed,
                composePose(
                  {
                    torso: [-16, 0, 0],
                  },
                  handPoses.handOnCheek,
                  handPoses.toLeftHand(handPoses.handOnCheek),
                ),
                startle,
              )
            : clock > 11.8 && clock < 15.6
              ? {
                  ...namedPoses.relax,
                  head: [8, 24 * Math.sin(clock * 8) * rampUpDown(clock, 12, 12.3, 14, 14.6), 0],
                }
              : {
                  ...namedPoses.crossed,
                  head: [12, 0, 0],
                },
        );
        whatYearBubble.show(0.1, 1.38, 0.3, rampUpDown(clock, 5, 5.3, 7.2, 7.5));
        twentySixthBubble.show(-1.7, 2.05, 0, rampUpDown(clock, 7.4, 7.7, 9.8, 10.1));
        ringLineBubble.show(0.1, 1.38, 0.3, rampUpDown(clock, 9.6, 9.9, 12.2, 12.5));
        noBubble.show(1.9, 1.95, 0, rampUpDown(clock, 12.3, 12.5, 14.6, 15));
        keepDiggingBubble.show(0.1, 1.38, 0.3, rampUpDown(clock, 15.6, 15.9, 18, 18.3));
      },
    };
  },
};

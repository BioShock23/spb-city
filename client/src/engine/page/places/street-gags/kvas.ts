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
import {
  IRON_BLACK,
  PAINT_WHITE,
  STEEL_GREY,
  addPropSet,
  addPuddle,
  addSceneProp,
  cityScenesState,
  hashNoise,
  headingFromDelta,
  rightGripAt,
} from '../city-scenes/kit.ts';
import { createCat } from '../scene-props.ts';
import { smoothStepPose } from '../../people/pose-math.ts';
import { makeWalkPose, namedPoses } from '../../people/pose-library.ts';
import { clampUnit, fract, lerp } from '../../../shared/math/scalar.ts';
import type { Scene } from '../scene-engine.ts';
import type { Bone } from '../scene-engine/stage.ts';
import type { Flag } from '../../../shared/math/scalar.ts';

export const kvasScene: Scene = {
  id: 'kvas',
  title: 'Сбежала бочка кваса',
  words: ['квас', 'бочка', 'погоня', 'лето', 'очередь', 'кот', 'бидон'],
  x: -5575,
  y: 4165,
  yaw: 225,
  cameraView: [0, 10.4, 0, -1, 4],
  clear: 10,
  near: 66,
  size: 40,
  note: 'Бочка кваса ушла в отрыв. Очередь не расходится: никто не хочет занимать заново.',
  build(stage) {
    const barrelYellow = linearColor('#f2c21a', 0.1);
    const barrelBone = stage.bone();
    stage.mesh(
      {
        bone: barrelBone,
      },
      (barrel) => {
        const tankRings = [];
        for (const [ringX, radius] of [
          [-1.75, 0.6],
          [-1.62, 0.86],
          [1.62, 0.86],
          [1.75, 0.6],
        ]) {
          const ring = [];
          for (let i = 0; i < 20; i++) {
            const angle = (i / 20) * 2 * Math.PI;
            ring.push([ringX, 1.42 + Math.sin(angle) * radius, Math.cos(angle) * radius]);
          }
          tankRings.push(ring);
        }
        barrel.loft(tankRings, barrelYellow, 1);
        barrel.cylinder(
          0,
          2.2,
          0,
          [
            [0.3, 0],
            [0.3, 0.16],
            [0.1, 0.2],
          ],
          linearColor('#c89a14', 0.1),
          12,
        );
        barrel.box(0, 0.5, 0, 3.6, 0.1, 0.9, linearColor('#2f5aa8'));
        addTubePath(
          barrel,
          [
            [1.8, 0.55, 0],
            [2.9, 0.5, 0],
          ],
          0.05,
          linearColor('#2f5aa8'),
          6,
        );
        addTubePath(
          barrel,
          [
            [2.75, 0.5, 0],
            [2.75, 0.05, 0],
          ],
          0.04,
          IRON_BLACK,
          6,
        );
        addTubePath(
          barrel,
          [
            [-1.3, 0.78, 0.8],
            [-1.3, 0.78, 1.02],
            [-1.3, 0.66, 1.04],
          ],
          0.05,
          STEEL_GREY,
          7,
        );
        for (const sideZ of [-0.72, 0.72]) {
          barrel.box(0, 0.92, sideZ * 1.18, 1.5, 0.08, 0.36, linearColor('#2f5aa8'));
        }
      },
    );
    addSignPanel(
      stage,
      {
        bone: barrelBone,
        x: 0,
        y: 1.12,
        z: 0.872,
      },
      2,
      0.66,
      'КВАС',
      {
        background: '#f2c21a',
        textColor: '#a8241c',
      },
    );
    const wheels = [-0.86, 0.86].map((sideZ): [number, Bone] => [
      sideZ,
      addSceneProp(stage, (wheel) => {
        const tyreRings = [-0.11, 0.11].map((ringZ) => {
          const ring = [];
          for (let i = 0; i < 14; i++) {
            const angle = (i / 14) * 2 * Math.PI;
            ring.push([Math.cos(angle) * 0.45, Math.sin(angle) * 0.45, ringZ]);
          }
          return ring;
        });
        wheel.loft(tyreRings, IRON_BLACK, 1);
        for (let boltIndex = 0; boltIndex < 4; boltIndex++) {
          const boltAngle = (boltIndex * Math.PI) / 2;
          addSphereShape(wheel, Math.cos(boltAngle) * 0.22, Math.sin(boltAngle) * 0.22, sideZ < 0 ? -0.11 : 0.11, 0.07, PAINT_WHITE, 6);
        }
      }),
    ]);
    const wheelChock = addSceneProp(stage, (chock) => chock.box(0, 0, 0, 0.34, 0.24, 0.4, linearColor('#a8502a')));
    const queueLooks: [string, number, number, number][] = [
      ['#f4f4f2', 1, 0.8, 1.6],
      ['#2f8fd8', 0, 0, 1.8],
      ['#e0507a', 1, 0, 1.66],
      ['#3fae5a', 0, 0.6, 1.74],
      ['#8a5ad0', 0, 0, 1.3],
      ['#e0703a', 1, 0, 1.7],
    ];
    const queue = queueLooks.map(([topColor, isFemale, fatness, bodyHeight], i) =>
      stage.man({
        x: 0,
        z: 0,
        isFemale,
        long: isFemale && i > 0,
        fat: fatness,
        height: bodyHeight,
        top: topColor,
        coat: i == 0 ? 1 : 0,
        skirt: i == 0 ? 1 : 0,
        sleeve: 0,
        pants: ['#ffffff', '#33405a', '#2a4a8a', '#5a4a34', '#c8302a', '#22262c'][i],
        hat: i == 0 || i == 3 ? 'cap' : undefined,
        hatc: i ? '#c8302a' : '#ffffff',
        hair: ['#8a4a2a', '#3a2414', '#d8a83a', '#8a8680', '#c8602a', '#1c1412'][i],
        solid: false,
      }),
    );
    const vessels = queue.map((queuer, i) =>
      addSceneProp(
        stage,
        i
          ? (milkCan) => {
              milkCan.cylinder(
                0,
                -0.42,
                0,
                [
                  [0.13, 0],
                  [0.15, 0.04],
                  [0.15, 0.26],
                  [0.08, 0.34],
                  [0.09, 0.38],
                ],
                linearColor(['', '#d8e4ea', '#f2f2f2', '#c8ced2', '#e0503a', '#d8e4ea'][i], 0.1),
                12,
              );
              addTubePath(
                milkCan,
                [
                  [-0.12, -0.12, 0],
                  [0, 0.02, 0],
                  [0.12, -0.12, 0],
                ],
                0.012,
                IRON_BLACK,
                5,
              );
            }
          : (mug) => {
              mug.cylinder(
                0,
                -0.1,
                0,
                [
                  [0.055, 0],
                  [0.075, 0.2],
                  [0.065, 0.2],
                ],
                linearColor('#e8f2f6', 0.1),
                10,
              );
              addTubePath(
                mug,
                [
                  [0.07, -0.04, 0],
                  [0.13, 0, 0],
                  [0.07, 0.06, 0],
                ],
                0.013,
                linearColor('#e8f2f6', 0.1),
                5,
              );
            },
      ),
    );
    const cat = createCat(
      stage,
      {
        x: 0,
        z: 0,
        scale: 1.25,
      },
      '#2a2a2e',
    );
    const kvasDrops = addPropSet(stage, 70, (drop, i: number) =>
      addSphereShape(drop, 0, 0, 0, 0.09, linearColor(i % 5 ? '#b5682a' : '#f6ead0', 0.1), 6),
    );
    const dustPuffs = addPropSet(stage, 12, (puff) => addSphereShape(puff, 0, 0, 0, 0.24, linearColor('#cfc8ba'), 7));
    const kvasPuddle = addSceneProp(stage, (puddle) => addPuddle(puddle, 1.8, 1.1, linearColor('#a8642a', 0.1)));
    const getHoldPose = (hasCan: number) =>
      hasCan
        ? {
            rightGrip: {
              handPoint: [-0.27, 0.86, 0.05],
              fingerDirection: [0, -1, 0.1],
              palmNormal: [1, 0, 0],
              elbowDirection: [-0.4, -0.3, -1],
            },
          }
        : {
            rightGrip: rightGripAt(-0.17, 1.17, 0.32),
          };
    const lastInLineBubble = createThoughtSign(stage, 'Кто последний?', 2.5);
    const holdItBubble = createThoughtSign(stage, 'Держи-и-и!', 2.2);
    const backBubble = createThoughtSign(stage, 'НАЗАД!!!', 1.9);
    const pourBubble = createThoughtSign(stage, 'Наливай!', 1.9);
    const meowBubble = createThoughtSign(stage, 'Мяу', 1.1);
    return {
      tick(clock: number, dt: number) {
        cityScenesState.sceneFrameDt = dt || 0.016;
        clock = loopTime(clock, 28);
        const time = Math.max(0, clock);
        let barrelX = 0;
        let isBarrelShown = 1;
        if (time < 5) {
          barrelX = 0;
        } else if (time < 9.2) {
          const rollTime = time - 5;
          barrelX = 0.5 * 2.4 * rollTime * rollTime;
        } else if (time < 11) {
          isBarrelShown = 0;
        } else if (time < 14.4) {
          barrelX = 20 - 8.6 * (time - 11);
        } else if (time < 17.2) {
          isBarrelShown = 0;
        } else if (time < 19) {
          const t = (time - 17.2) / 1.8;
          barrelX = lerp(-18, 0, t * (2 - t));
        } else {
          barrelX = 0;
        }
        const isRolling = time > 5 && time < 19 && isBarrelShown ? 1 : 0;
        const bounce = 0.08 * Math.abs(Math.sin(barrelX * 1.7)) * isRolling;
        barrelBone.set(
          isBarrelShown
            ? {
                x: barrelX,
                y: bounce,
                z: 0,
                roll:
                  isRolling * 2.4 * Math.sin(barrelX * 2.1) +
                  (time >= 19 && time < 20.2 ? 3 * Math.exp(-(time - 19) * 4) * Math.sin((time - 19) * 26) : 0),
              }
            : HIDDEN_PLACE,
        );
        wheels.forEach(([sideZ, wheel]) =>
          wheel.set(
            isBarrelShown
              ? {
                  x: barrelX,
                  y: 0.45 + bounce,
                  z: sideZ,
                  roll: -barrelX / 0.45 / DEGREE,
                }
              : HIDDEN_PLACE,
          ),
        );
        const chockOut = smoothStepPose(time, 3.9, 4.4);
        wheelChock.set({
          x: 0.62 + 1.1 * chockOut,
          y: 0.45 * 4 * chockOut * (1 - chockOut),
          z: 0.86 + 0.7 * chockOut,
          a: 140 * chockOut,
        });
        cat.set(
          time < 5.2
            ? {
                x: 1.35,
                z: 1.35,
                a: lerp(20, 120, smoothStepPose(time, 3, 3.6)),
              }
            : {
                x: lerp(1.35, 1.9, smoothStepPose(time, 5.2, 6)),
                z: lerp(1.35, 2.1, smoothStepPose(time, 5.2, 6)),
                a: time > 9 && time < 16 ? lerp(20, 20, 0) : 20,
              },
          18 * Math.sin(time * 1.3),
          24 * Math.sin(time * 3),
          0,
        );
        const chaseLanes = [0.2, 1.5, 0.5, 1.9, 1.1, 2.2].map((laneZ, i) => laneZ - 0);
        const isCheering = time > 19.4 && time < 25.4;
        queue.forEach((queuer, i) => {
          const homeX = i ? -1.7 - i * 0.92 : -1.35;
          const homeZ = i ? 1.5 : 1.35;
          const homeHeading = i ? 90 : -20;
          let x = homeX;
          let z = homeZ;
          let heading = homeHeading;
          let gait: Flag = 0;
          if (!(time < 5.5 + i * 0.1)) {
            if (time < 10) {
              const runTime = time - 5.5 - i * 0.1;
              x = homeX + 3.9 * runTime * smoothStepPose(runTime, 0, 0.8) * 1.15;
              z = lerp(homeZ, chaseLanes[i], smoothStepPose(runTime, 0, 1));
              heading = 90;
              gait = 1;
            } else if (time < 14.6) {
              const fleeTime = time - 11.3 + i * 0;
              x = (i ? 10 : 14) - i * 1.1 + 0 - 7.6 * Math.max(0, fleeTime) + 3;
              if (time < 11.3) {
                x = 40;
              }
              z = chaseLanes[i];
              heading = -90;
              gait = 1;
            } else if (time < 18.4) {
              x = 40;
            } else if (time < 20.4) {
              const arrival = smoothStepPose(time, 18.4, 20.2 - i * 0.05);
              x = lerp(-15 - i, [-1.9, -2.9, 2.6, 1.6, -0.6, 0.6][i], arrival);
              z = lerp(chaseLanes[i], [1.7, 1.2, 1.3, 2, 2.3, 2.4][i], arrival);
              heading = 90;
              gait = arrival < 1;
            } else if (time < 25.6) {
              x = [-1.9, -2.9, 2.6, 1.6, -0.6, 0.6][i];
              z = [1.7, 1.2, 1.3, 2, 2.3, 2.4][i];
              heading = headingFromDelta(-x, -0.4 - z);
            } else {
              const settle = smoothStepPose(time, 25.6, 27.6);
              x = lerp([-1.9, -2.9, 2.6, 1.6, -0.6, 0.6][i], homeX, settle);
              z = lerp([1.7, 1.2, 1.3, 2, 2.3, 2.4][i], homeZ, settle) + 0.8 * Math.sin(settle * Math.PI);
              heading = settle < 1 ? headingFromDelta(homeX - x, homeZ - z + 0.01) : homeHeading;
              gait = settle < 1 ? 0.5 : 0;
            }
          }
          if (x > 24 || x < -19) {
            queuer.at(0, -60, 0);
            queuer.y = -9;
            queuer.pose('stand');
            vessels[i].set(HIDDEN_PLACE);
            return;
          }
          queuer.y = gait == 1 ? 0.05 * Math.abs(Math.sin(time * 11 + i)) : 0;
          queuer.at(x, z, heading);
          const isFleeing = time > 10 && time < 14.6;
          queuer.pose(
            gait
              ? makeWalkPose(
                  time * (gait == 1 ? 2.5 : 1.3) + i * 0.37,
                  gait == 1 ? 1.75 : 0.8,
                  gait == 1
                    ? {
                        ...namedPoses.relax,
                        torso: [16, 0, 0],
                        ...(isFleeing
                          ? {
                              leftArm: [160 + 20 * Math.sin(time * 14 + i), 20, 0],
                            }
                          : {
                              leftArm: [34 * Math.sin((time * 2.5 + i * 0.37) * 6.28), 8, 0],
                              leftElbow: 70,
                            }),
                        ...getHoldPose(i),
                        head: [-8, 0, 0],
                      }
                    : {
                        ...namedPoses.relax,
                        leftArm: [-20 * Math.sin((time * 1.3 + i * 0.37) * 6.28), 6, 0],
                        ...getHoldPose(i),
                      },
                )
              : isCheering
                ? {
                    ...namedPoses.relax,
                    rightGrip: i
                      ? {
                          handPoint: [-0.2, 1.88, 0.1],
                          fingerDirection: [-0.4, 0.1, -0.9],
                          palmNormal: [0.1, 1, 0],
                          elbowDirection: [-1, -0.3, 0.35],
                        }
                      : rightGripAt(-0.26, 1.86, 0.14, [-1, -0.3, 0.1]),
                    leftArm: [150 + 20 * Math.sin(time * 8 + i), 24, 0],
                    leftLeg: [8 * Math.sin(time * 8 + i), 4],
                    rightLeg: [-8 * Math.sin(time * 8 + i), 4],
                    head: [-26, 0, 0],
                  }
                : {
                    ...namedPoses.relax,
                    ...getHoldPose(i),
                    head: [0, 10 * Math.sin(time + i), 0],
                  },
          );
          if (isCheering) {
            queuer.y = 0.14 * Math.max(0, Math.sin(time * 8 + i));
          }
          const hand = queuer.hand('R');
          vessels[i].set({
            x: hand.x,
            y: hand.y + (isCheering && i ? 0.43 : 0),
            z: hand.z,
            a: -heading,
          });
        });
        kvasDrops.forEach((drop, i) => {
          const age = fract(time * 0.62 + hashNoise(i)) * 1.62;
          const upSpeed = 7.2 + hashNoise(i, 2) * 2;
          const angle = hashNoise(i, 3) * 6.28;
          const spread = 0.4 + hashNoise(i, 4) * 1.5;
          const height = 2.4 + upSpeed * age - 4.9 * age * age;
          drop.set(
            isCheering && height > 0.05 && time - 19.4 > age
              ? {
                  x: Math.cos(angle) * spread * age,
                  y: height,
                  z: 0.2 + Math.sin(angle) * spread * age,
                  scale: 1.3,
                }
              : HIDDEN_PLACE,
          );
        });
        const puddleAmount = smoothStepPose(time, 20, 23) * (1 - smoothStepPose(time, 25.4, 27));
        kvasPuddle.set(
          puddleAmount > 0.02
            ? {
                x: 0.3,
                y: 0,
                z: 1.5,
                scale: puddleAmount,
              }
            : HIDDEN_PLACE,
        );
        dustPuffs.forEach((puff, i) => {
          const age = fract(time * 1.5 + i / 12);
          const isDusting = (time > 7 && time < 9.2) || (time > 11 && time < 14.4) || (time > 17.2 && time < 19);
          const trailSide = time > 11 && time < 14.4 ? 1 : -1;
          puff.set(
            isDusting && isBarrelShown
              ? {
                  x: barrelX + trailSide * (1.8 + age * 2.4),
                  y: 0.2 + age * 0.6,
                  z: (i % 2 ? 0.8 : -0.8) + (hashNoise(i) - 0.5),
                  scale: (1 - age) * (0.6 + age),
                }
              : HIDDEN_PLACE,
          );
        });
        lastInLineBubble.show(-4.2, 2.35, 1.7, 1.15 * rampUpDown(time, 0.6, 0.9, 3.2, 3.5));
        holdItBubble.show(clampUnit(-1 + (time - 5.6) * 3.6, -3, 6), 2.7, 1, 1.4 * rampUpDown(time, 5.8, 6.1, 8.6, 8.9));
        backBubble.show(clampUnit(13 - (time - 11.3) * 7.4, -6, 8), 2.8, 1.6, 1.5 * rampUpDown(time, 11.4, 11.6, 14, 14.2));
        meowBubble.show(1.9, 0.95, 2.2, 1.4 * rampUpDown(time, 15.2, 15.4, 17, 17.2));
        pourBubble.show(-1.9, 2.7, 1.8, 1.3 * rampUpDown(time, 20.4, 20.7, 24, 24.3));
      },
    };
  },
};

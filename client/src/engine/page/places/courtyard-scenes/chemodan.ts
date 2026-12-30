// @ts-nocheck
import { addHouseFacade, createWindowNeighbor } from './kit.ts';
import { DEGREE, HIDDEN_PLACE, addTubePath, createThoughtSign, linearColor, loopTime, rampUpDown } from '../scene-kit.ts';
import { addWheel, clampNonNegative } from '../roadside-gags/kit.ts';
import { bouncingFallHeight } from '../roadside-gags.ts';
import { smoothStepPose } from '../../people/pose-math.ts';
import { composePose, handPoses } from '../../people/hand-poses.ts';
import { makeWalkPose, namedPoses } from '../../people/pose-library.ts';
import { clampUnit, lerp } from '../../../shared/math/scalar.ts';
import type { Scene } from '../scene-engine.ts';
import type { Bone } from '../scene-engine/stage.ts';

export const chemodanScene: Scene = {
  id: 'chemodan',
  title: 'Чемодан на колёсиках в пять утра',
  words: ['чемодан', 'колёсики', 'брусчатка', 'двор-колодец', 'пять утра', 'соседи', 'посуточно'],
  x: 1589.5,
  y: -1406,
  yaw: -138.7,
  cameraView: [-0.3, 8.6, -0.1, -3, 6],
  size: 20,
  clear: 7,
  note: 'Квартира посуточно, заезд в пять утра. Двор-колодец усиливает каждый булыжник.',
  build(stage) {
    const windowColumns = [-4, -2, 0, 2, 4];
    const floorHeights = [1.25, 4, 6.7];
    const windows = [];
    for (const floorY of floorHeights) {
      for (const columnX of windowColumns) {
        windows.push([columnX, floorY, 0.95, 1.45]);
      }
    }
    addHouseFacade(stage, -4.42, 10.6, 9.2, '#d9b060', windows);
    const windowPanes = windows.map(([windowX, windowY]) => {
      const bone = stage.bone(HIDDEN_PLACE);
      stage.mesh(
        {
          bone,
        },
        (painter) => {
          painter.box(windowX, windowY + 0.1, -4.42 + 0.12, 0.95, 1.45, 0.02, [0.95, 0.43, 0.05, 0.95]);
          painter.box(windowX, windowY + 0.1, -4.42 + 0.14, 0.05, 1.45, 0.02, linearColor('#efe7d6'));
          painter.box(windowX, windowY + 1, -4.42 + 0.14, 0.95, 0.05, 0.02, linearColor('#efe7d6'));
        },
      );
      return bone;
    });
    const neighborWindows = [1, 3, 5, 7, 9, 11, 13];
    const neighbors = neighborWindows.map((windowIndex, i) => createWindowNeighbor(stage, i));
    const tourist = stage.man({
      x: -5,
      z: 0.4,
      a: 90,
      top: '#ffd84a',
      pants: '#f0ead8',
      hat: 'cap',
      hatc: '#ff6a3a',
      hair: '#3a2414',
      height: 1.8,
    });
    const suitcaseBone = stage.bone();
    stage.mesh(
      {
        man: tourist,
        hold: 'back',
      },
      (painter) => {
        painter.box(0, -0.25, -0.05, 0.36, 0.52, 0.22, [0.85, 0.36, 0.06, 0.95]);
        painter.box(0, -0.08, -0.165, 0.3, 0.05, 0.01, [1, 0.95, 0.7, 0.95]);
      },
    );
    stage.mesh({}, (painter) => {
      for (const lampX of [-4.9, 4.9]) {
        addTubePath(
          painter,
          [
            [lampX, 3.5, -4.42 + 0.1],
            [lampX, 3.7, -4.42 + 0.6],
          ],
          0.03,
          linearColor('#22252a'),
          5,
        );
        painter.cylinder(
          lampX,
          3.4,
          -4.42 + 0.62,
          [
            [0, 0],
            [0.2, 0.02],
            [0.1, 0.26],
            [0, 0.28],
          ],
          [1, 0.86, 0.55, 0.95],
          10,
        );
      }
      for (let i = 0; i < 5; i++) {
        painter.cylinder(
          0,
          0.012 + i * 0.002,
          -0.5,
          [
            [5.2 - i * 0.75, 0],
            [0, 0.001],
          ],
          [0.1 + 0.035 * i, 0.085 + 0.03 * i, 0.055 + 0.017 * i, 0.95],
          28,
          1,
          0.42,
        );
      }
    });
    stage.mesh(
      {
        bone: suitcaseBone,
      },
      (painter) => {
        const suitcaseRed = [0.72, 0.1, 0.16, 0.95];
        painter.box(0, 0.1, 0, 0.5, 0.8, 0.3, suitcaseRed);
        for (const stripeX of [-0.14, 0, 0.14]) {
          painter.box(stripeX, 0.12, 0.155, 0.03, 0.74, 0.02, linearColor('#b01f38'));
        }
        for (const wheelX of [-0.2, 0.2]) {
          addWheel(painter, wheelX, 0.05, 0.1, 0.055, 0.05);
          addWheel(painter, wheelX, 0.05, -0.1, 0.055, 0.05);
          painter.box(wheelX * 0.7, 0.9, -0.1, 0.02, 0.42, 0.02, linearColor('#9aa0a6', 0.1));
        }
        painter.box(0, 1.3, -0.1, 0.32, 0.04, 0.04, linearColor('#17181a'));
      },
    );
    const noiseArcs = [0, 1, 2].map(() => {
      const bone = stage.bone(HIDDEN_PLACE);
      stage.mesh(
        {
          bone,
        },
        (painter) => {
          for (const side of [-1, 1]) {
            const points = [];
            for (let i = 0; i <= 6; i++) {
              const angle = (-40 + i * 13.3) * DEGREE;
              points.push([side * Math.cos(angle) * 0.7, 0.4 + Math.sin(angle) * 0.7, 0]);
            }
            addTubePath(painter, points, 0.022, linearColor('#e8231a', 2), 4);
          }
        },
      );
      return bone;
    });
    const slipperBone = stage.bone(HIDDEN_PLACE);
    stage.mesh(
      {
        bone: slipperBone,
      },
      (painter) => {
        painter.box(0, -0.03, 0, 0.12, 0.04, 0.32, linearColor('#5a3a22'));
        painter.cylinder(
          0,
          0,
          0.08,
          [
            [0.075, 0],
            [0.06, 0.06],
            [0, 0.08],
          ],
          linearColor('#c8302a'),
          8,
          1,
          1.3,
        );
      },
    );
    const rattleBubble = createThoughtSign(stage, 'ДР-ДР-ДР-ДР', 2.6);
    const fiveAmBubble = createThoughtSign(stage, 'Пять утра!', 2);
    const youngManBubble = createThoughtSign(stage, 'Молодой человек!', 2.7);
    const sorryBubble = createThoughtSign(stage, 'Извините!', 1.9);
    const bangBubble = createThoughtSign(stage, 'ДР!!!', 1.5);
    return {
      tick(time: number) {
        time = loopTime(time, 27);
        const clock = clampNonNegative(time);
        const touristX =
          clock < 8
            ? lerp(-4.6, 0.4, clampUnit((clock - 0.6) / 7.2))
            : clock < 11.4
              ? 0.4
              : clock < 15.6
                ? lerp(0.4, 2.7, (clock - 11.4) / 4.2)
                : clock < 18
                  ? 2.7
                  : lerp(2.7, -4.6, clampUnit((clock - 18) / 6));
        const isRolling = (clock > 0.6 && clock < 7.9) || (clock > 18 && clock < 24);
        const carry = smoothStepPose(clock, 10.4, 11.4) * (1 - smoothStepPose(clock, 15.6, 15.95));
        const isLeaving = clock > 18;
        const isDropped = clock > 15.6 && clock < 18;
        const bounce = isRolling ? Math.abs(Math.sin(clock * 41)) * 0.06 : 0;
        const isWalking = isRolling || (clock > 11.4 && clock < 15.6);
        const carryGrip = {
          root: 1,
          w: carry,
          handPoint: [-0.262, lerp(0.8, 1.1, carry), 0.37],
          fingerDirection: [0.06, -0.3, 1],
          palmNormal: [1, 0, 0],
          elbowDirection: [-1, -0.6, -0.4],
        };
        tourist.at(touristX + (isLeaving ? -0 : 0), 0.4, isLeaving ? -90 : clock > 8 && clock < 10.4 ? 150 : 90).pose(
          carry > 0.05
            ? composePose(
                {
                  ...(isWalking ? makeWalkPose(touristX * 1.7, 0.5) : namedPoses.relax),
                  torso: [-8, 0, 0],
                  head: [12 * Math.sin(clock * 3), 0, 0],
                },
                carryGrip,
                handPoses.toLeftHand(carryGrip),
              )
            : isWalking
              ? {
                  ...makeWalkPose(touristX / (isLeaving ? 2.1 : 1.5), isLeaving ? 1.2 : 0.9),
                  rightArm: [-52, 14, 0],
                  rightElbow: 6,
                  torso: [isLeaving ? 18 : 6, 0, 0],
                  head: [isLeaving ? -6 : 0, 0, 0],
                }
              : clock > 15.6
                ? composePose(
                    {
                      ...namedPoses.relax,
                      head: [-30, 0, 0],
                      torso: [-6, 0, 0],
                    },
                    handPoses.handOnHead,
                    handPoses.toLeftHand(handPoses.handOnHead),
                  )
                : composePose(
                    {
                      ...namedPoses.relax,
                      rightArm: [-40, 14, 0],
                      head: [clock > 8 ? -34 : 0, 0, 0],
                      torso: [-6, 0, 0],
                    },
                    0,
                    clock > 8.6 ? handPoses.toLeftHand(handPoses.handOnHeart) : 0,
                  ),
        );
        const side = isLeaving ? 1 : -1;
        let suitcasePlace = {
          x: touristX + side * 0.72,
          y: bounce,
          z: 0.4,
          a: 0,
          roll: side * -22 + (isRolling ? 5 * Math.sin(clock * 37) : 0),
        };
        if (carry > 0.05) {
          suitcasePlace = {
            x: touristX + 0.38,
            y: lerp(bounce, 0.62, carry),
            z: 0.42,
            roll: 0,
            a: 90,
          };
        }
        if (isDropped) {
          const fallY = bouncingFallHeight(clock - 15.75, 0.62);
          suitcasePlace = {
            x: touristX + 0.55,
            y: fallY,
            z: 0.5,
            a: 40,
            roll: 6 * Math.exp(-(clock - 15.7) * 3) * Math.sin(clock * 30),
          };
        }
        suitcaseBone.set(suitcasePlace);
        noiseArcs.forEach((arc, i) => {
          const phase = (clock * 2.2 + i / 3) % 1;
          const loudness = isRolling ? 1 : isDropped ? Math.exp(-(clock - 16.1) * 1.6) * (clock > 16.1 ? 1 : 0) : 0;
          arc.set(
            loudness > 0.08
              ? {
                  x: suitcasePlace.x,
                  y: 0.05 - 0.25 * phase,
                  z: 0.62,
                  scale: (0.5 + 1.7 * phase) * (isDropped ? 1.6 : 1) * (1 - smoothStepPose(phase, 0.75, 1)),
                }
              : HIDDEN_PLACE,
          );
        });
        const isWindowLit = (windowIndex: number) => {
          const windowX = windows[windowIndex][0];
          const windowY = windows[windowIndex][1];
          const jitter = ((windowIndex * 7) % 5) * 0.25;
          const wakeTime = 0.9 + ((windowX + 4.6) / 5) * 3.6 + jitter + windowY * 0.12;
          const sleepTime = 11.6 + ((windowIndex * 5) % 7) * 0.32;
          return (
            (clock > wakeTime && clock < sleepTime) || (clock > 16.15 + jitter * 0.35 && clock < 24.6 + ((windowIndex * 3) % 6) * 0.35)
          );
        };
        windowPanes.forEach((pane, i) => pane.set(isWindowLit(i) ? {} : HIDDEN_PLACE));
        neighbors.forEach((neighbor, i) => {
          const windowIndex = neighborWindows[i];
          const isAwake = isWindowLit(windowIndex) && isWindowLit(neighborWindows[i]) ? 1 : 0;
          const [windowX, windowY] = windows[windowIndex];
          const leanTime = 1.5 + ((windowX + 4.6) / 5) * 3.6 + ((windowIndex * 7) % 5) * 0.25 + windowY * 0.12;
          const leanOut =
            isAwake * clampUnit(rampUpDown(clock, leanTime, leanTime + 0.35, 11, 11.5) + rampUpDown(clock, 16.5, 16.8, 24, 24.5));
          neighbor.set(
            leanOut > 0.02
              ? {
                  x: windowX + 0.18 * (i % 2 ? 1 : -1),
                  y: windowY + 0.45 + 0.03 * Math.sin(clock * 7 + i),
                  z: -4.42 + lerp(-0.2, 0.32, leanOut),
                  a: (-Math.atan2(touristX - windowX, 4) / DEGREE) * 0.8,
                  pitch: 14,
                  roll: 5 * Math.sin(clock * 6 + i * 2) * (clock > 16 ? 1 : 0.5),
                  scale: 1.12,
                }
              : HIDDEN_PLACE,
          );
        });
        rattleBubble.show(
          suitcasePlace.x,
          1.55,
          0.7,
          1.1 * (rampUpDown(clock, 1, 1.2, 7.4, 7.8) + rampUpDown(clock, 18.4, 18.6, 23, 23.6)),
        );
        fiveAmBubble.show(-2, 5.7, -4.42 + 0.7, 1.15 * rampUpDown(clock, 6.2, 6.5, 8.6, 9));
        youngManBubble.show(2, 5.7, -4.42 + 0.7, 1.15 * rampUpDown(clock, 8.4, 8.7, 11, 11.4));
        sorryBubble.show(touristX - 0.2, 2.15, 0.5, rampUpDown(clock, 9, 9.3, 11.2, 11.5));
        bangBubble.show(2.6, 1.7, 0.9, 1.5 * rampUpDown(clock, 16.05, 16.15, 17.6, 18));
        throwSlipper(slipperBone, [2, 5.2, -4.42 + 0.5], [lerp(2.7, -4.6, 0.42) - 0.1, 1.6, 0.4], clampUnit((clock - 19) / 1.55), clock);
      },
    };
  },
};

const throwSlipper = (bone: Bone, from: number[], to: number[], t: number, time: number) =>
  t <= 0 || (t >= 1 && time > 21.5)
    ? bone.set(HIDDEN_PLACE)
    : bone.set(
        t < 1
          ? {
              x: lerp(from[0], to[0], t),
              y: lerp(from[1], to[1], t) + 2.6 * t * (1 - t),
              z: lerp(from[2], to[2], t),
              pitch: t * 720,
            }
          : {
              x: to[0] - 0.3,
              y: Math.max(0.05, to[1] - 4.9 * (time - 20.55) ** 2),
              z: to[2] + 0.3,
              a: 40,
            },
      );

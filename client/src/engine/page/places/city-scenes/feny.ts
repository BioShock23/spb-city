import { DEGREE, HIDDEN_PLACE, addSphereShape, addTubePath, createThoughtSign, linearColor, loopTime, rampUpDown } from '../scene-kit.ts';
import {
  IRON_BLACK,
  PAINT_WHITE,
  addDuck,
  addPropSet,
  addPuddle,
  addSceneProp,
  cityScenesState,
  hashNoise,
  headClutchPose,
  headingFromDelta,
  manLocalToWorld,
} from './kit.ts';
import { smoothStepPose } from '../../people/pose-math.ts';
import { composePose, handPoses } from '../../people/hand-poses.ts';
import { namedPoses } from '../../people/pose-library.ts';
import { fract, lerp } from '../../../shared/math/scalar.ts';
import type { Scene } from '../scene-engine.ts';
import type { Bone } from '../scene-engine/stage.ts';
import type { PosedPerson } from '../../people/figure.ts';
import type { Vector3 } from 'three';

interface DryerWorker {
  x: number;
  z: number;
  man: PosedPerson;
  dryer: Bone;
  a: number;
  swayedHeading?: number;
  handPoint?: Vector3;
}

export const fenyScene: Scene = {
  id: 'feny',
  title: 'Сушат поле фенами',
  words: ['стадион', 'крестовский', 'газпром арена', 'поле', 'фен', 'футбол', 'выкатное поле'],
  x: -5334,
  y: 3487,
  z: 0.38,
  yaw: 150,
  cameraView: [0, 9.4, 0, -1, 3],
  clear: 10,
  note: 'Поле выезжает на улицу, чтобы траве досталось солнце. Осталось договориться с солнцем.',
  build(scene) {
    scene.mesh({}, (painter) => {
      const grassColors = [linearColor('#3f7a24'), linearColor('#336a1c')];
      for (let i = 0; i < 6; i++) {
        painter.box(-5 + i * 2, -0.14, -0.6, 2, 0.15, 7.4, grassColors[i % 2]);
      }
      painter.box(0, -0.5, -0.6, 12.3, 0.38, 7.8, linearColor('#c4c8cb'));
      for (let i = 0; i < 7; i++) {
        painter.box(-5.4 + i * 1.8, -0.42, 3.32, 0.5, 0.2, 0.05, IRON_BLACK);
      }
      for (const z of [-4.1, 2.9]) {
        painter.box(0, -0.13, z, 11.6, 0.15, 0.12, PAINT_WHITE);
      }
      for (const x of [-5.8, 5.8]) {
        painter.box(x, -0.13, -0.6, 0.12, 0.15, 7.1, PAINT_WHITE);
      }
    });
    const puddle = addSceneProp(scene, (painter) => addPuddle(painter, 3.4, 1.9, linearColor('#4a7f9a', 0.1)), {});
    const ducks = [
      addSceneProp(scene, (painter) => addDuck(painter)),
      addSceneProp(scene, (painter) => addDuck(painter, '#8a6a48', '#7a5a3a')),
      ...[0, 1, 2].map(() => addSceneProp(scene, (painter) => addDuck(painter, '#e8c23a', '#e8c23a', 0.6))),
    ];
    const addHairDryer = (color: string) =>
      addSceneProp(scene, (painter) => {
        const bodyColor = linearColor(color, 0.1);
        addTubePath(
          painter,
          [
            [0, 0, -0.35],
            [0, 0, -0.2],
            [0, 0, 0.15],
            [0, 0, 0.5],
            [0, 0, 0.75],
          ],
          [0.16, 0.25, 0.24, 0.15, 0.15],
          bodyColor,
          12,
        );
        addTubePath(
          painter,
          [
            [0, 0, 0.75],
            [0, 0, 0.82],
          ],
          [0.15, 0.17],
          IRON_BLACK,
          12,
        );
        painter.cylinder(0, 0, 0, [[0, 0]], bodyColor, 3);
        addTubePath(
          painter,
          [
            [0, -0.18, -0.05],
            [0, -0.62, -0.12],
          ],
          [0.075, 0.065],
          bodyColor,
          8,
        );
        painter.box(0, -0.4, 0, 0.05, 0.12, 0.05, PAINT_WHITE);
        addTubePath(
          painter,
          [
            [0, 0, 0.8],
            [0, 0, 0.83],
          ],
          0.13,
          [1, 0.35, 0.05, 0.95],
          12,
        );
      });
    const dryerWorkers = ([
      [-4.3, -0.6, '#f2701a', '#e0307a'],
      [-2.6, 1.9, '#1f8a4a', '#2f8fd8'],
      [2.6, 1.9, '#f2701a', '#e8c21e'],
      [4.3, -0.6, '#1f8a4a', '#e0307a'],
    ] as [number, number, string, string][]).map(([x, z, shirtColor, dryerColor], i): DryerWorker => ({
      x,
      z,
      man: scene.man({
        x,
        z,
        rightHandPose: 1,
        a: headingFromDelta(-x, -z),
        top: shirtColor,
        pants: '#22304a',
        isFemale: i == 2,
        long: 1,
        hat: 'cap',
        hatc: '#f4f4f2',
      }),
      dryer: addHairDryer(dryerColor),
      a: headingFromDelta(-x, -z),
    }));
    const coach = scene.man({
      x: 0,
      z: -3.1,
      a: 0,
      top: '#22242c',
      coat: 1,
      fat: 0.7,
      hair: '#8a8680',
      height: 1.8,
    });
    const ball = addSceneProp(scene, (painter) => {
      addSphereShape(painter, 0, 0, 0, 0.19, PAINT_WHITE, 10);
      for (let i = 0; i < 6; i++) {
        const angle = i * 2.4;
        const y = -0.12 + i * 0.05;
        addSphereShape(painter, Math.cos(angle) * 0.13, y, Math.sin(angle) * 0.13, 0.065, IRON_BLACK, 5);
      }
    });
    const rainCloud = addSceneProp(scene, (painter) => {
      const cloudLight = linearColor('#5a626c');
      const cloudShade = linearColor('#48505a');
      for (const [x, y, z, radius, color] of [
        [-1.5, 0, 0, 0.65, cloudShade],
        [-0.7, 0.35, 0.1, 0.85, cloudLight],
        [0.3, 0.45, 0, 0.95, cloudLight],
        [1.2, 0.2, 0.1, 0.75, cloudLight],
        [1.9, -0.05, 0, 0.5, cloudShade],
        [-0.2, -0.1, 0.3, 0.75, cloudShade],
        [0.8, -0.1, -0.2, 0.7, cloudShade],
      ] as [number, number, number, number, number[]][]) {
        addSphereShape(painter, x, y, z, radius, color, 12, 0.8);
      }
    });
    const rainDrops = addPropSet(scene, 54, (painter) =>
      painter.cylinder(
        0,
        0,
        0,
        [
          [0.018, 0],
          [0.012, 0.34],
        ],
        linearColor('#a8cfe0', 0.1),
        4,
      ),
    );
    const hotAir = addPropSet(scene, 24, (painter) => addSphereShape(painter, 0, 0, 0, 0.1, linearColor('#ffd9a0', 2), 6));
    const dryingBubble = createThoughtSign(scene, 'Сушим, сушим!', 2.5);
    const dryBubble = createThoughtSign(scene, 'Сухо!!!', 1.7);
    const quackBubble = createThoughtSign(scene, 'Кря.', 1.2);
    const silenceBubble = createThoughtSign(scene, '…', 1);
    const restartBubble = createThoughtSign(scene, 'Включай обратно', 2.7);
    return {
      tick(sceneTime: number, dt: number) {
        cityScenesState.sceneFrameDt = dt || 0.016;
        sceneTime = loopTime(sceneTime, 27);
        const time = Math.max(0, sceneTime);
        const puddleSize = time < 1 ? 1 : time < 9.6 ? 1 - smoothStepPose(time, 1, 9.6) : smoothStepPose(time, 16.6, 20.6);
        const isDrying = time < 9.4 || time > 23;
        puddle.set(
          puddleSize > 0.02
            ? {
                scale: [puddleSize, 1, puddleSize],
              }
            : HIDDEN_PLACE,
        );
        const isCelebrating = time > 9.8 && time < 13.6;
        const isSkyWatching = time > 14.4 && time < 23;
        dryerWorkers.forEach((worker, i) => {
          const sway = isDrying ? 16 * Math.sin(time * 2.2 + i * 1.7) : 0;
          worker.man.at(worker.x, worker.z, worker.a + sway).pose(
            isCelebrating
              ? {
                  ...composePose(
                    'relax',
                    {
                      ...handPoses.grip(0, [-0.27, 1.8, 0.12], [0, 0.5, -0.87], [1, 0, 0], [-1, -0.4, 0.2]),
                      root: 1,
                    },
                    handPoses.toLeftHand(handPoses.raisedHand),
                  ),
                  leftLeg: [10 * Math.sin(time * 10 + i), 4],
                  rightLeg: [-10 * Math.sin(time * 10 + i), 4],
                }
              : isSkyWatching
                ? {
                    ...namedPoses.relax,
                    head: [-34, 0, 0],
                    torso: [-8, 0, 0],
                    rightGrip: {
                      ...handPoses.grip(0, [-0.29, 0.88, 0.08], [0, 0.574, 0.82], [1, 0, 0], [-0.4, -0.3, -1]),
                      root: 1,
                    },
                  }
                : {
                    ...namedPoses.relax,
                    rightGrip: {
                      ...handPoses.grip(0, [-0.045, 1.17, 0.44], [0, 0.9, 0.44], [1, 0, 0]),
                      root: 1,
                    },
                    leftGrip: {
                      ...handPoses.grip(1, [0.045, 1.01, 0.36], [0, 0.9, 0.44], [-1, 0, 0]),
                      root: 1,
                    },
                    torso: [-4 + 1.2 * Math.sin(time * 24 + i), 0, 0],
                    leftLeg: [18, 5],
                    rightLeg: [-16, 5],
                    leftKnee: 12,
                  },
          );
          if (isCelebrating) {
            worker.man.y = 0.22 * Math.max(0, Math.sin(time * 8 + i * 1.3));
          } else {
            worker.man.y = 0;
          }
          if (isCelebrating) {
            worker.man.pose(worker.man.currentPose);
          }
          const hand = worker.man.hand('R');
          const heading = worker.a + sway;
          worker.dryer.set(
            isCelebrating
              ? {
                  ...manLocalToWorld(worker.man, -0.24, 2.07, -0.19),
                  a: -heading,
                  pitch: -60,
                }
              : isSkyWatching
                ? {
                    ...manLocalToWorld(worker.man, -0.26, 1.04, 0.45),
                    a: -heading,
                    pitch: 55,
                  }
                : {
                    ...manLocalToWorld(worker.man, 0, 1.46, 0.6),
                    a: -heading,
                    pitch: 16,
                  },
          );
          worker.swayedHeading = heading;
          worker.handPoint = hand;
        });
        hotAir.forEach((puff, i) => {
          const source = dryerWorkers[i % 4];
          const puffAge = fract(time * 1.6 + hashNoise(i));
          puff.set(
            isDrying && time > 0.3
              ? {
                  x: source.handPoint!.x + Math.sin(source.swayedHeading! * DEGREE) * (0.9 + puffAge * 2.2),
                  y: source.handPoint!.y + 0.3 - puffAge * 0.95,
                  z: source.handPoint!.z + Math.cos(source.swayedHeading! * DEGREE) * (0.9 + puffAge * 2.2),
                  scale: 0.4 + puffAge * 1.3 * (1 - puffAge) * 2,
                }
              : HIDDEN_PLACE,
          );
        });
        ducks.forEach((duck, i) => {
          const angle = time * 0.45 + i * 0.42;
          const orbitScale = (i ? 1 : 1.15) * Math.max(0.28, puddleSize);
          const x = Math.cos(angle) * 2 * orbitScale;
          const z = Math.sin(angle) * 1 * orbitScale;
          const isSwimming = puddleSize > 0.25;
          duck.set({
            x,
            y: isSwimming ? -0.02 + 0.015 * Math.sin(time * 4 + i) : 0.02,
            z,
            a: -headingFromDelta(-Math.sin(angle) * 2, Math.cos(angle) * 1),
            roll: 0,
            pitch: !isSwimming && i == 0 ? -10 : 0,
            scale: 1.5,
          });
        });
        const cloudX =
          time < 13 ? 9 : time < 22.6 ? lerp(9, 0.2, smoothStepPose(time, 13, 16.2)) : lerp(0.2, -10, smoothStepPose(time, 22.6, 26));
        const hasCloud = time > 12.6 && time < 26;
        rainCloud.set(
          hasCloud
            ? {
                x: cloudX,
                y: 4.1 + 0.08 * Math.sin(time * 2),
                z: -0.2,
                scale: 1 + 0.04 * Math.sin(time * 3),
              }
            : HIDDEN_PLACE,
        );
        const isRaining = time > 16.2 && time < 22.8;
        rainDrops.forEach((drop, i) => {
          const fall = fract(time * 1.5 + hashNoise(i));
          drop.set(
            isRaining
              ? {
                  x: cloudX + (hashNoise(i, 2) - 0.5) * 2 * 2.1,
                  y: 3.6 * (1 - fall),
                  z: -0.2 + (hashNoise(i, 3) - 0.5) * 2.4,
                  scale: [1, 1, 1],
                }
              : HIDDEN_PLACE,
          );
        });
        coach.at(0, -3.1, 0).pose(
          isCelebrating
            ? {
                ...namedPoses.hands,
                leftArm: [166 + 10 * Math.sin(time * 9), 24, 0],
              }
            : isSkyWatching
              ? time > 19
                ? {
                    ...headClutchPose,
                  }
                : {
                    ...namedPoses.relax,
                    head: [-36, 0, 0],
                    torso: [-10, 0, 0],
                  }
              : composePose(
                  'relax',
                  handPoses.shiftGrip(handPoses.showHand, 0, 0.08 * Math.sin(time * 5), 0),
                  handPoses.toLeftHand(handPoses.handOnHip),
                ),
        );
        ball.set({
          x: 1.4,
          y: 0.19 + (isCelebrating ? Math.abs(Math.sin(time * 5)) * 0.8 : 0),
          z: -2.9,
          pitch: time * (isCelebrating ? 200 : 0),
        });
        dryingBubble.show(0, 2.15, -2.9, rampUpDown(time, 1, 1.3, 4.6, 4.9));
        dryBubble.show(0, 2.15, -2.9, rampUpDown(time, 9.8, 10, 12.6, 12.9));
        silenceBubble.show(0, 2.15, -2.9, rampUpDown(time, 15.6, 15.9, 18, 18.3));
        quackBubble.show((ducks as { x?: number }).x || 0, 0.95, 0.9, rampUpDown(time, 18.6, 18.8, 21, 21.3));
        restartBubble.show(0, 2.15, -2.9, rampUpDown(time, 21.6, 21.9, 24.6, 24.9));
      },
    };
  },
};

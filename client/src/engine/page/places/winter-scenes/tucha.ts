// @ts-nocheck
import { HIDDEN_PLACE, addSphereShape, createShaft, linearColor, poseWithHands, rampUpDown } from '../scene-kit.ts';
import { addBulb, addWinterProp } from './kit.ts';
import { smoothStepPose } from '../../people/pose-math.ts';
import { blendPoses, makeWalkPose, namedPoses, walkCycleLength } from '../../people/pose-library.ts';
import { clampUnit, lerp } from '../../../shared/math/scalar.ts';
import type { Scene } from '../scene-engine.ts';
import type { Bone } from '../scene-engine/stage.ts';

export const tuchaScene: Scene = {
  id: 'tucha',
  title: 'Дворник против снегопада',
  words: ['дворник', 'снегопад', 'туча', 'лопата', 'снег'],
  win: 1,
  x: 1541,
  y: 5066,
  yaw: 180,
  see: 220,
  near: 45,
  r: 26,
  size: 13,
  clear: 7,
  dist: 8.6,
  pitch: 9,
  note: 'Двор убран. Туча закреплена за дворником персонально, график совпадает',
  build(scene) {
    const snow = linearColor('#eef4f9');
    const stripSegmentX = (segment: number) => -4.05 + segment * 0.9;
    const stripZ = 0.6;
    scene.mesh(
      {
        z: stripZ,
      },
      (painter) => painter.box(0, -0.05, 0, 8.4, 0.075, 1.7, linearColor('#2c2e33')),
    );
    const snowStrips: Bone[] = [];
    for (let i = 0; i < 10; i++) {
      snowStrips.push(
        addWinterProp(scene, (painter) => {
          painter.box(0, 0, 0, 0.92, 0.3, 1.78, snow, 0.9, 0.96);
          addSphereShape(painter, 0.1 * Math.sin(i * 3), 0.28, 0.2 * Math.cos(i * 5), 0.34, snow, 8, 0.4);
        }),
      );
    }
    const cloudBone = scene.bone();
    scene.mesh(
      {
        bone: cloudBone,
      },
      (painter) => {
        const cloudLight = linearColor('#8f9aa8');
        const cloudShade = linearColor('#6f7b8a');
        for (const [x, y, z, radius] of [
          [-1.15, 0, 0, 0.55],
          [-0.5, 0.28, 0.1, 0.78],
          [0.35, 0.35, -0.1, 0.86],
          [1.1, 0.05, 0.05, 0.6],
          [0, -0.05, 0.35, 0.66],
          [-0.6, -0.08, -0.3, 0.55],
        ]) {
          addSphereShape(painter, x, y, z, radius, y < 0 ? cloudShade : cloudLight, 12, 0.78);
        }
        for (const side of [-1, 1]) {
          painter.box(0.18 + side * 0.24, 0.12, 0.98, 0.13, 0.17, 0.05, linearColor('#17181b'));
          painter.box(0.18 + side * 0.25, 0.36, 0.99, 0.26, 0.055, 0.05, linearColor('#17181b'));
        }
        painter.box(0.18, -0.12, 0.98, 0.3, 0.06, 0.05, linearColor('#17181b'));
      },
    );
    const flakes: Bone[] = [];
    for (let i = 0; i < 26; i++) {
      flakes.push(addWinterProp(scene, (painter) => addBulb(painter, 0, 0, 0, 0.075, snow, 4)));
    }
    const janitor = scene.man({
      height: 2.05,
      top: '#e8641c',
      vest: '#d9e021',
      stripe: '#f4f4f2',
      pants: '#33415c',
      hat: 'beanie',
      hatc: '#2f5bb7',
      beard: 1,
      glove: '#17181b',
      solid: false,
      rightHandPose: 1,
      leftHandPose: 1,
    });
    const shovel = addWinterProp(scene, (painter) => {
      painter.cylinder(
        0,
        0,
        0,
        [
          [0.025, 0],
          [0.025, 1.5],
        ],
        linearColor('#a8763f'),
        6,
      );
      painter.box(0, -0.42, 0.03, 0.85, 0.5, 0.05, linearColor('#2f6fd0'));
    });
    const snowHeap = addWinterProp(scene, (painter) => {
      painter.cylinder(
        0,
        0,
        0,
        [
          [1.15, 0],
          [1, 0.5],
          [0.62, 1.15],
          [0.25, 1.55],
          [0, 1.62],
        ],
        snow,
        14,
      );
    });
    const pushShovel = createShaft([0, 0.39, 1], [-0.05, 1.1, -0.85], [0, 1, 0.5]);
    const restShovel = createShaft([0.34, 0.47, 0.26], [0, 1, 0]);
    return {
      loop: 1,
      tick(sceneTime: number) {
        const cycle = Math.max(0, sceneTime) % 16;
        const clearProgress = clampUnit((cycle - 0.6) / 7.4);
        const janitorX = lerp(-4, 3.2, clearProgress);
        const isShoveling = cycle > 0.6 && cycle < 8;
        const fistShake = smoothStepPose(cycle, 8.2, 8.8) * (1 - smoothStepPose(cycle, 10.2, 10.4));
        const dumpProgress = clampUnit((cycle - 10) / 0.35);
        const digOut = smoothStepPose(cycle, 13.2, 14.4);
        const isBuried = dumpProgress >= 1 && cycle < 15.4;
        const cloudX = lerp(janitorX - 1.7, janitorX, smoothStepPose(cycle, 8, 9.6));
        const cloudY = 4.35 - 0.12 * Math.sin(cycle * 2);
        cloudBone.set({
          x: cloudX,
          y: cloudY,
          z: stripZ,
          scale: 1.15 + 0.25 * rampUpDown(cycle, 9.3, 9.9, 10, 10.3),
        });
        snowStrips.forEach((strip, i) => {
          const passedDistance = janitorX - stripSegmentX(i);
          const snowHeight = cycle < 0.6 || passedDistance < -0.5 ? 1 : clampUnit((passedDistance - 0.7) / 2.2);
          strip.set(
            snowHeight < 0.03
              ? HIDDEN_PLACE
              : {
                  x: stripSegmentX(i),
                  y: 0,
                  z: stripZ,
                  scale: [1, snowHeight, 1],
                },
          );
        });
        flakes.forEach((flake, i) => {
          const fall = (cycle * 0.8 + i * 0.137) % 1;
          flake.set({
            x: cloudX + 1.25 * Math.sin(i * 2.4),
            y: lerp(cloudY - 0.3, 0.15, fall),
            z: stripZ + 0.6 * Math.cos(i * 3.7),
            a: cycle * 90 + i * 40,
          });
        });
        const unusedCover = 0.6 * (1 - digOut);
        janitor
          .at(janitorX, stripZ, isShoveling ? -90 : lerp(-90, -10, smoothStepPose(cycle, 8.1, 8.6)), ((isBuried && cycle < 13.2) as boolean, 0))
          .pose(
            isShoveling
              ? makeWalkPose(
                  (janitorX + 4) / walkCycleLength / 1.1,
                  0.8,
                  poseWithHands(
                    {
                      torso: [26, 0, 0],
                      head: [-14, 0, 0],
                    },
                    pushShovel.gripRight(1.1),
                    pushShovel.gripLeft(0.75),
                  ),
                )
              : isBuried && cycle < 13.2
                ? namedPoses.relax
                : blendPoses(
                    poseWithHands('relax', null, restShovel.gripLeft(0.86)),
                    poseWithHands(
                      {
                        ...namedPoses.relax,
                        rightArm: [150 + 14 * Math.sin(cycle * 14), 16, 0],
                        rightElbow: 46,
                        head: [-30, 0, 0],
                        torso: [-8, 0, 0],
                      },
                      null,
                      restShovel.gripLeft(0.86),
                    ),
                    fistShake,
                  ),
          );
        if (isBuried && cycle < 13.2) {
          shovel.set({
            x: janitorX + 1.15,
            y: 0.75,
            z: stripZ + 0.3,
            roll: -14,
          });
        } else {
          (isShoveling ? pushShovel : restShovel).set(shovel, janitor);
        }
        snowHeap.set(
          cycle > 10 && cycle < 15.4
            ? {
                x: janitorX,
                y: dumpProgress < 1 ? lerp(cloudY - 1.6, 0, dumpProgress * dumpProgress) : 0,
                z: stripZ,
                scale: [1, cycle < 13.2 ? 1.12 + 0.02 * Math.sin(cycle * 9) : 1.12 * (1 - smoothStepPose(cycle, 13.2, 15.3)), 1],
              }
            : HIDDEN_PLACE,
        );
      },
    };
  },
};

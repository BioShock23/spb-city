// @ts-nocheck
import { vectorLength } from '../../../shared/math/vector-length.ts';
import { DEGREE, HIDDEN_PLACE, addSphereShape, addTubePath, linearColor, poseWithHands, rampUpDown, setBoneToHand } from '../scene-kit.ts';
import { makeHandPose } from '../scene-kit/kit.ts';
import { addBulb, addWinterProp, headingFromOffset } from './kit.ts';
import { smoothStepPose } from '../../people/pose-math.ts';
import { blendPoses, makeWalkPose, namedPoses, walkCycleLength } from '../../people/pose-library.ts';
import { lerp } from '../../../shared/math/scalar.ts';
import type { Scene } from '../scene-engine.ts';

/** положение на пути по времени, узлы t x z */
const samplePathAtTime = (time: number, waypoints) => {
  let travelled = 0;
  for (let i = 0; i < waypoints.length - 1; i++) {
    const [startTime, startX, startZ] = waypoints[i];
    const [endTime, endX, endZ] = waypoints[i + 1];
    const segmentLength = vectorLength(endX - startX, endZ - startZ);
    if (time < endTime) {
      if (time <= startTime || segmentLength < 0.01) {
        return {
          x: startX,
          z: startZ,
          travelled,
          on: false,
          legIndex: i,
        };
      }
      const t = (time - startTime) / (endTime - startTime);
      return {
        x: lerp(startX, endX, t),
        z: lerp(startZ, endZ, t),
        a: headingFromOffset(endX - startX, endZ - startZ),
        travelled: travelled + segmentLength * t,
        on: true,
        legIndex: i,
      };
    }
    travelled += segmentLength;
  }
  const lastPoint = waypoints[waypoints.length - 1];
  return {
    x: lastPoint[1],
    z: lastPoint[2],
    travelled,
    on: false,
    legIndex: waypoints.length - 1,
  };
};

export const postovoyScene: Scene = {
  id: 'postovoy',
  title: 'Снеговик-постовой',
  words: ['снеговик', 'регулировщик', 'морковка', 'перекрёсток'],
  win: 1,
  x: 1488.6,
  y: 5114.4,
  yaw: 60,
  see: 240,
  near: 45,
  r: 26,
  size: 12,
  clear: 6,
  dist: 7.4,
  pitch: 6,
  note: 'Лесная. Стоит с декабря, взяток не берёт. Морковку берёт',
  build(scene) {
    const snow = linearColor('#eef4f9');
    const capBlue = linearColor('#1f3a66');
    const black = linearColor('#17181b');
    const carrotOrange = linearColor('#ee7a1c');
    const snowmanX = -1.2;
    const snowmanZ = -0.3;
    scene.mesh(
      {
        x: snowmanX,
        z: snowmanZ,
      },
      (painter) => {
        addSphereShape(painter, 0, 0.72, 0, 0.95, snow, 16, 0.88);
        addSphereShape(painter, 0, 1.95, 0, 0.7, snow, 14, 0.92);
        for (let i = 0; i < 3; i++) {
          addSphereShape(painter, 0, 1.72 + i * 0.26, 0.66 - 0.05 * Math.abs(i - 1), 0.055, black, 6);
        }
        addTubePath(
          painter,
          [
            [0.72, 1.72, 0],
            [0.5, 2, 0.4],
            [0, 2.12, 0.66],
            [-0.5, 1.9, 0.44],
            [-0.72, 1.6, 0],
          ],
          0.05,
          linearColor('#ffd21c'),
          5,
        );
        addTubePath(
          painter,
          [
            [-0.62, 2.05, 0],
            [-1.05, 1.75, 0.15],
            [-0.8, 1.5, 0.5],
          ],
          [0.05, 0.04, 0.03],
          linearColor('#5a3a22'),
          5,
        );
      },
    );
    scene.solid(snowmanX, snowmanZ, 1);
    const headBone = scene.bone();
    scene.mesh(
      {
        bone: headBone,
      },
      (painter) => {
        addSphereShape(painter, 0, 0.45, 0, 0.52, snow, 14, 0.95);
        for (const side of [-1, 1]) {
          addSphereShape(painter, side * 0.18, 0.56, 0.45, 0.065, black, 6);
        }
        for (let i = 0; i < 6; i++) {
          const mouthX = (i - 2.5) * 0.09;
          addSphereShape(painter, mouthX, 0.24 + mouthX * mouthX * 0.9, 0.47, 0.033, black, 5);
        }
        painter.cylinder(
          0,
          0.76,
          0,
          [
            [0.42, 0],
            [0.42, 0.14],
          ],
          linearColor('#c4121a'),
          14,
        );
        painter.cylinder(
          0,
          0.88,
          0.02,
          [
            [0.42, 0],
            [0.66, 0.16],
            [0.6, 0.26],
            [0, 0.3],
          ],
          capBlue,
          14,
        );
        painter.box(0, 0.74, 0.46, 0.5, 0.04, 0.26, black, 0.7, 0.8);
        addBulb(painter, 0, 0.98, 0.6, 0.09, linearColor('#e8b62c', 0.1), 6);
      },
    );
    const carrotNose = addWinterProp(scene, (painter) =>
      painter.loft(
        [
          [0, 0.075],
          [0.35, 0.05],
          [0.75, 0.006],
        ].map(([z, radius]) => [0, 1, 2, 3, 4, 5].map((j) => [Math.cos(j * 1.0472) * radius, Math.sin(j * 1.0472) * radius, z])),
        carrotOrange,
        1,
      ),
    );
    const handCarrot = addWinterProp(scene, (painter) => {
      painter.loft(
        [
          [0, 0.075],
          [0.35, 0.05],
          [0.75, 0.006],
        ].map(([z, radius]) => [0, 1, 2, 3, 4, 5].map((j) => [Math.cos(j * 1.0472) * radius, Math.sin(j * 1.0472) * radius, z])),
        carrotOrange,
        1,
      );
      for (let i = 0; i < 3; i++) {
        painter.box(-0.04 + i * 0.04, 0, -0.12, 0.02, 0.03, 0.16, linearColor('#3f8a3a'));
      }
    });
    const baton = addWinterProp(scene, (painter) => {
      addTubePath(
        painter,
        [
          [0, 0, 0],
          [0, 0.75, 0],
        ],
        [0.05, 0.04],
        linearColor('#5a3a22'),
        5,
      );
      for (let i = 0; i < 7; i++) {
        painter.cylinder(
          0,
          0.62 + i * 0.17,
          0,
          [
            [0.055, 0],
            [0.055, 0.17],
          ],
          i % 2 ? black : linearColor('#ffffff'),
          7,
        );
      }
    });
    scene.put('cars', {
      x: 3.1,
      z: -3.4,
      a: 75,
      variant: 1,
      tint: '#c4a01c',
    });
    scene.solid(3.1, -3.4, 1.4);
    const driver = scene.man({
      x: 2.2,
      z: -1,
      height: 1.86,
      top: '#33415c',
      pants: '#23262e',
      hat: 'beanie',
      hatc: '#c4121a',
      coat: 1,
      solid: false,
      rightHandPose: 1,
    });
    const offerPose = poseWithHands('relax', makeHandPose('R', [-0.19, 1.1, 0.33], [0.25, 0.35, 1], [0.9, 0, -0.15]));
    return {
      loop: 1,
      tick(sceneTime: number) {
        const cycle = Math.max(0, sceneTime) % 14;
        const walk = samplePathAtTime(cycle, [
          [0, 2.6, -1.2],
          [0.8, 2.6, -1.2],
          [2.8, 0.45, 0.25],
          [8.2, 0.45, 0.25],
          [10.4, 2.6, -1.2],
          [14, 2.6, -1.2],
        ]);
        const giveBlend = smoothStepPose(cycle, 3, 3.7);
        const hasNose = cycle > 4.1 && cycle < 13.4;
        const batonWaving = smoothStepPose(cycle, 4.8, 5.4) * (1 - smoothStepPose(cycle, 12.8, 13.4));
        const bow = rampUpDown(cycle, 6.6, 7.1, 7.6, 8);
        const headTurn = smoothStepPose(cycle, 2.4, 3) * (1 - smoothStepPose(cycle, 8.4, 9));
        headBone.set({
          x: snowmanX,
          y: 2.42,
          z: snowmanZ,
          a: lerp(0, -44, headTurn),
          roll: 6 * Math.sin(cycle * 2) * (1 - headTurn),
        });
        const headAngle = lerp(0, -44, headTurn) * DEGREE;
        carrotNose.set({
          x: snowmanX - Math.sin(headAngle) * 0.48,
          y: 2.86,
          z: snowmanZ + Math.cos(headAngle) * 0.48,
          a: headAngle / DEGREE,
          scale: hasNose ? [1.7, 1.7, 1.45] : [0.6, 0.6, 0.22],
        });
        baton.set({
          x: snowmanX + 0.62,
          y: 2.05,
          z: snowmanZ,
          roll: batonWaving > 0.02 ? lerp(-28, -100 + 26 * Math.sin(cycle * 6), batonWaving) : -28 + 12 * Math.sin(cycle * 3),
          pitch: 0,
        });
        driver
          .at(walk.x, walk.z, walk.on ? walk.a : cycle < 1 || cycle > 10 ? 60 : headingFromOffset(snowmanX - 0.45, snowmanZ - 0.25))
          .pose(
            walk.on
              ? makeWalkPose(walk.travelled / walkCycleLength, 1, cycle < 4 ? offerPose : null)
              : cycle < 8.3 && cycle > 2.7
                ? blendPoses(
                    offerPose,
                    {
                      ...namedPoses.relax,
                      rightArm: [lerp(128, 20, smoothStepPose(cycle, 4.1, 4.8)), 6, 0],
                      rightElbow: 8,
                      torso: [bow * 42, 0, 0],
                      head: [-10 + bow * 20, 0, 0],
                    },
                    giveBlend,
                  )
                : namedPoses.relax,
          );
        if (hasNose || cycle > 13.4) {
          handCarrot.set(HIDDEN_PLACE);
        } else {
          setBoneToHand(handCarrot, driver, 'R', {
            pitch: -90,
            y: -0.12,
            scale: 1.35,
          });
        }
      },
    };
  },
};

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
import { IRON_BLACK, addPropSet, addSceneProp, cameraPose, cityScenesState, hashNoise, headingFromDelta, shrugPose } from './kit.ts';
import { createCat } from '../scene-props.ts';
import { smoothStepPose } from '../../people/pose-math.ts';
import { composePose, handPoses } from '../../people/hand-poses.ts';
import { clampUnit, fract, lerp, lerpDegrees } from '../../../shared/math/scalar.ts';
import type { Scene } from '../scene-engine.ts';
import type { PropShape } from '../../../shared/geometry/prop-shape.ts';
import type { BeastPlace } from '../scene-props.ts';
import type { Bone } from '../scene-engine/stage.ts';

export const cvetokScene: Scene = {
  id: 'cvetok',
  title: 'Цветёт раз в год',
  words: ['ботанический сад', 'цветок', 'очередь', 'кот', 'оранжерея', 'аптекарский остров'],
  x: 303,
  y: 3496.5,
  yaw: 214,
  cameraView: [0, 9, 0, -1, 5],
  clear: 7,
  note: 'Ботанический сад. Ради «Царицы ночи» здесь правда стоят в очереди: она цветёт одну ночь.',
  build(scene) {
    const leafGreen = linearColor('#3f8a3a');
    const petalPink = linearColor('#e0407a');
    const petalLight = linearColor('#ffb0cc');
    scene.mesh(
      {
        z: -1.6,
      },
      (painter) => {
        painter.cylinder(
          0,
          0,
          0,
          [
            [1.05, 0],
            [1.15, 0.55],
            [1.2, 0.6],
            [1.05, 0.6],
            [1, 0.5],
            [0, 0.5],
          ],
          linearColor('#a8583a'),
          18,
        );
        painter.cylinder(
          0,
          0.5,
          0,
          [
            [0, 0.02],
            [1, 0],
          ],
          linearColor('#3a2a1c'),
          14,
        );
        addTubePath(
          painter,
          [
            [0, 0.5, 0],
            [0.1, 1.3, 0],
            [-0.05, 2.1, 0.05],
            [0, 2.7, 0.1],
          ],
          [0.16, 0.13, 0.11, 0.15],
          leafGreen,
          9,
        );
        for (let i = 0; i < 5; i++) {
          const angle = i * 1.257 + 0.4;
          addTubePath(
            painter,
            [
              [0, 0.7 + i * 0.16, 0],
              [Math.cos(angle) * 0.7, 1.3 + i * 0.12, Math.sin(angle) * 0.5],
              [Math.cos(angle) * 1.5, 1 + i * 0.1, Math.sin(angle) * 0.8],
            ],
            [0.05, 0.24, 0.02],
            leafGreen,
            6,
          );
        }
      },
    );
    const petalBuilder = (color: number[], petalLength: number, petalWidth: number) => (painter: PropShape) => {
      const rows = [];
      for (let i = 0; i <= 6; i++) {
        const t = i / 6;
        const halfWidth = petalWidth * Math.sin(Math.min(1, t * 1.12) * Math.PI * 0.86 + 0.18);
        const y = petalLength * t;
        const curl = 0.42 * Math.sin(t * Math.PI * 0.62) * petalLength * 0.42;
        rows.push([
          [-halfWidth, y, curl + halfWidth * 0.32],
          [-halfWidth * 0.5, y, curl + halfWidth * 0.06],
          [0, y, curl],
          [halfWidth * 0.5, y, curl + halfWidth * 0.06],
          [halfWidth, y, curl + halfWidth * 0.32],
          [halfWidth * 0.5, y, curl - 0.03],
          [0, y, curl - 0.05],
          [-halfWidth * 0.5, y, curl - 0.03],
        ]);
      }
      painter.loft(rows, color, 1);
    };
    const petals: [Bone, number, number][] = [
      ...Array.from(
        {
          length: 9,
        },
        (unused, i): [Bone, number, number] => [addSceneProp(scene, petalBuilder(petalPink, 1.65, 0.42)), (i / 9) * 360, 1],
      ),
      ...Array.from(
        {
          length: 7,
        },
        (unused2, i): [Bone, number, number] => [addSceneProp(scene, petalBuilder(petalLight, 1.25, 0.32)), (i / 7) * 360 + 20, 0.72],
      ),
    ];
    const flowerHeart = addSceneProp(scene, (painter) => {
      addSphereShape(painter, 0, 0.18, 0, 0.26, linearColor('#f2c21a'), 12, 1.3);
      for (let i = 0; i < 14; i++) {
        const angle = i * 2.4;
        addTubePath(
          painter,
          [
            [Math.cos(angle) * 0.12, 0.3, Math.sin(angle) * 0.12],
            [Math.cos(angle) * 0.34, 0.85, Math.sin(angle) * 0.34],
          ],
          [0.015, 0.045],
          [1, 0.8, 0.15, 0.9],
          5,
        );
      }
    });
    const pollen = addPropSet(scene, 30, (painter) => addSphereShape(painter, 0, 0, 0, 0.06, [1, 0.86, 0.3, 0.95], 5));
    addSignPanel(
      scene,
      {
        x: 2.7,
        y: 1.5,
        z: -1.5,
        a: 14,
      },
      2.1,
      0.95,
      `\u0426\u0412\u0415\u0422\u0401\u0422
\u0420\u0410\u0417 \u0412 \u0413\u041E\u0414`,
      {
        background: '#f4f2ea',
        textColor: '#1f5a2a',
        edge: '#1f5a2a',
      },
    );
    scene.mesh(
      {
        x: 2.7,
        z: -1.54,
        a: 14,
      },
      (painter) => {
        for (const side of [-1, 1]) {
          painter.box(side * 0.8, 0, 0, 0.07, 2.45, 0.05, IRON_BLACK);
        }
      },
    );
    scene.mesh(
      {
        z: 0.35,
      },
      (painter) => {
        for (let i = 0; i < 5; i++) {
          const x = -2.6 + i * 1.3;
          painter.cylinder(
            x,
            0,
            0,
            [
              [0.16, 0],
              [0.16, 0.03],
              [0.03, 0.06],
              [0.03, 0.95],
              [0.06, 1],
            ],
            linearColor('#d8a13a', 0.1),
            8,
          );
          if (i < 4) {
            addTubePath(
              painter,
              [
                [x, 0.92, 0],
                [x + 0.65, 0.68, 0],
                [x + 1.3, 0.92, 0],
              ],
              0.035,
              linearColor('#8a1c2a'),
              6,
            );
          }
        }
      },
    );
    const shirtColors = ['#2f6fd0', '#f2c21a', '#3fae5a', '#8a5ad0', '#e0703a', '#5a6a7a', '#e8e2d2'];
    const queue = shirtColors.map((color, i) =>
      scene.man({
        phone: 1,
        x: -2.7 + i * 0.92,
        z: 1.25 + (i % 2) * 0.55,
        a: 180,
        isFemale: i % 2,
        long: i % 3 == 1,
        top: color,
        coat: i % 4 == 3 ? 1 : 0,
        pants: '#22304a',
        hair: ['#3a2414', '#d8a83a', '#1c1412', '#8a5a2a'][i % 4],
        hat: i == 5 ? 'cap' : undefined,
        hatc: '#33363c',
        height: 1.62 + hashNoise(i) * 0.24,
        fat: i == 4 ? 0.6 : 0,
      }),
    );
    const gardener = scene.man({
      x: -2.7,
      z: -1.5,
      a: 20,
      isFemale: 1,
      height: 1.6,
      top: '#3f7a5a',
      coat: 1,
      skirt: 1,
      hair: '#d8d4cc',
      fat: 0.5,
      hat: 'none',
    });
    const cat = createCat(
      scene,
      {
        x: -9,
        z: 3.2,
        a: 90,
        scale: 1.15,
        stand: 1,
      } as BeastPlace,
      '#d07a2c',
      {
        stand: 1,
      },
    );
    const catLegs = [0, 1].map(() =>
      addSceneProp(scene, (painter) => {
        for (const side of [-0.075, 0.075]) {
          painter.cylinder(
            side,
            -0.2,
            0,
            [
              [0.036, 0],
              [0.033, 0.2],
            ],
            linearColor('#d07a2c'),
            6,
          );
        }
      }),
    );
    const countdownBubble = createThoughtSign(scene, 'Три… два… один…', 2.7);
    const kittyBubble = createThoughtSign(scene, 'Ой, котик!', 2);
    const kittyShoutBubble = createThoughtSign(scene, 'КОТИК!!!', 2.1);
    const whenBubble = createThoughtSign(scene, 'Ну когда уже?', 2.4);
    const nextYearBubble = createThoughtSign(scene, 'Через год', 2);
    return {
      tick(sceneTime: number, dt: number) {
        cityScenesState.sceneFrameDt = dt || 0.016;
        sceneTime = loopTime(sceneTime, 26);
        const time = Math.max(0, sceneTime);
        const bloom = smoothStepPose(time, 7.4, 9.4) * (1 - smoothStepPose(time, 14.6, 17));
        const wilt = smoothStepPose(time, 15, 17) * (1 - smoothStepPose(time, 22, 25));
        const flowerX = 0;
        const flowerY = 2.72;
        const flowerZ = -1.5;
        const pulse = 1 + 0.04 * Math.sin(time * 5) * (1 - bloom) + 0.05 * bloom * Math.sin(time * 3);
        petals.forEach(([petal, angle, row], i) => {
          const openAngle = lerp(-13 + wilt * 4, row == 1 ? 74 : 44, bloom) + 2 * Math.sin(time * 2 + i) * bloom;
          petal.set({
            x: flowerX + Math.sin(angle * DEGREE) * 0.1,
            y: flowerY - 0.12 * wilt,
            z: flowerZ + Math.cos(angle * DEGREE) * 0.1,
            a: -angle,
            pitch: openAngle,
            scale: [pulse * lerp(0.8, 1.12, bloom), pulse * (1 - 0.24 * wilt), pulse],
          });
        });
        flowerHeart.set({
          x: flowerX,
          y: flowerY,
          z: flowerZ,
          scale: 0.35 + 0.75 * bloom,
        });
        pollen.forEach((mote, i) => {
          const progress = fract(time * 0.3 + hashNoise(i));
          const angle = hashNoise(i, 2) * 6.28;
          mote.set(
            bloom > 0.5
              ? {
                  x: Math.cos(angle) * (0.4 + progress * 2.6),
                  y: 3.2 + progress * 1.9 + 0.2 * Math.sin(time * 3 + i),
                  z: -1.5 + Math.sin(angle) * (0.4 + progress * 2.2),
                  scale: bloom * (1 - progress) * 1.5 + 0.01,
                }
              : HIDDEN_PLACE,
          );
        });
        const catX =
          time < 4.6
            ? -7
            : time < 8.6
              ? lerp(-7, -0.2, (time - 4.6) / 4)
              : time < 13.6
                ? -0.2
                : lerp(-0.2, 8, clampUnit((time - 13.6) / 4.2));
        const isCatRunning = (time > 4.6 && time < 8.6) || (time > 13.6 && time < 17.8);
        const catZ = 3;
        cat.set(
          time < 4.6 || time > 17.8
            ? {
                x: -60,
              }
            : {
                x: catX,
                z: catZ,
                a: isCatRunning ? 90 : 30 + 20 * Math.sin(time),
              },
          isCatRunning ? 0 : -20 * Math.sin(time * 1.4),
          20 * Math.sin(time * 3),
          0,
        );
        catLegs.forEach((legPair, i) =>
          legPair.set(
            time < 4.6 || time > 17.8
              ? HIDDEN_PLACE
              : {
                  x: catX + (isCatRunning ? 1 : 0.5) * (i ? 0.2 : -0.22),
                  y: 0.24,
                  z: catZ + (isCatRunning ? 0 : 0.4 * (i ? 0.4 : -0.4)),
                  a: -90,
                  pitch: isCatRunning ? 26 * Math.sin(time * 12 + i * 3.1) : 0,
                  scale: 1.15,
                },
          ),
        );
        const isCatAround = time > 5.6 && time < 16.6;
        queue.forEach((visitor, i) => {
          const distraction =
            smoothStepPose(time, 5.4 + hashNoise(i) * 1.6, 6.2 + hashNoise(i) * 1.6) *
            (1 - smoothStepPose(time, 16 + hashNoise(i, 2) * 0.6, 17 + hashNoise(i, 2) * 0.6));
          const headingToCat = headingFromDelta(catX - visitor.x, catZ - visitor.z);
          visitor.at(-2.7 + i * 0.92, 1.25 + (i % 2) * 0.55, lerpDegrees(180, lerpDegrees(0, headingToCat, 0.8), distraction)).pose(
            distraction > 0.5
              ? {
                  ...cameraPose(-0.16),
                  torso: [16, 0, 0],
                  head: [16, 0, 0],
                  leftKnee: 12,
                  rightKnee: 12,
                }
              : time > 19 && time < 25
                ? composePose('phone', 0, handPoses.toLeftHand(handPoses.shrugHand), {
                    head: [0, 0, 10],
                  })
                : {
                    ...(i % 3 == 1
                      ? composePose(
                          'relax',
                          handPoses.shiftGrip(handPoses.cameraGripRight, -0.06, 0.06, 0.02),
                          handPoses.toLeftHand(handPoses.pocketGrip),
                        )
                      : cameraPose(0.05)),
                    head: [-14, 0, 0],
                  },
          );
        });
        gardener.at(-2.7, -1.4, time > 18 && time < 24 ? 25 : 60).pose(
          time < 5.4
            ? composePose('relax', handPoses.showHand)
            : time < 18
              ? {
                  ...composePose(
                    'relax',
                    handPoses.shiftGrip(handPoses.waveHand, 0.06 * Math.sin(time * 8), 0.05, 0),
                    handPoses.toLeftHand(handPoses.handOnHeart),
                  ),
                  head: [0, -20, 0],
                }
              : shrugPose,
        );
        countdownBubble.show(-2.6, 2, -1.2, rampUpDown(time, 1.4, 1.7, 5, 5.3));
        kittyBubble.show(-1.6, 2.3, 1.9, rampUpDown(time, 6, 6.3, 8.2, 8.5));
        kittyShoutBubble.show(1.6, 2.35, 1.9, rampUpDown(time, 8.8, 9.1, 13.6, 13.9));
        whenBubble.show(1, 2.4, 1.6, rampUpDown(time, 18, 18.3, 20.8, 21.1));
        nextYearBubble.show(-2.6, 2, -1.2, rampUpDown(time, 20.6, 20.9, 23.8, 24.1));
      },
    };
  },
};

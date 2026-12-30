// @ts-nocheck
import { IRON_BLACK, addSceneProp, cityScenesState, holdBetweenHands, newspaperGrip, walkRoute } from './kit.ts';
import { addSignPanel, addSphereShape, createThoughtSign, linearColor, loopTime, rampUpDown } from '../scene-kit.ts';
import { handPoses } from '../../people/hand-poses.ts';
import { namedPoses } from '../../people/pose-library.ts';
import { clampUnit } from '../../../shared/math/scalar.ts';
import type { Scene } from '../scene-engine.ts';

export const liniiScene: Scene = {
  id: 'linii',
  title: 'Он на шестой, она на седьмой',
  words: ['васильевский', 'линия', '6-я линия', '7-я линия', 'свидание', 'телефон'],
  x: -2016.5,
  y: 359,
  yaw: 330,
  cameraView: [0, 8.2, 0, -1, 5],
  clear: 7,
  near: 30,
  note: 'На Васильевском каждая сторона улицы — отдельная линия. Встретиться «на шестой» удаётся не всем.',
  build(scene) {
    scene.mesh(
      {
        z: -1.7,
      },
      (painter) => {
        painter.cylinder(
          0,
          0,
          0,
          [
            [0.08, 0],
            [0.06, 4.35],
          ],
          IRON_BLACK,
          8,
        );
        addSphereShape(painter, 0, 4.4, 0, 0.1, linearColor('#d8a13a', 0.1), 8);
      },
    );
    for (const side of [-1, 1]) {
      scene.mesh(
        {
          x: side * 1.35,
          y: 3.3,
          z: -1.66,
        },
        (painter) => {
          painter.loft(
            [
              [
                [-1.1 * side, 0, -0.03],
                [0.9 * side, 0, -0.03],
                [1.25 * side, 0.36, -0.03],
                [0.9 * side, 0.72, -0.03],
                [-1.1 * side, 0.72, -0.03],
              ],
              [
                [-1.1 * side, 0, 0.03],
                [0.9 * side, 0, 0.03],
                [1.25 * side, 0.36, 0.03],
                [0.9 * side, 0.72, 0.03],
                [-1.1 * side, 0.72, 0.03],
              ],
            ],
            linearColor('#0f4f9f'),
            1,
          );
        },
      );
      addSignPanel(
        scene,
        {
          x: side * 1.27,
          y: 3.35,
          z: -1.62,
        },
        1.95,
        0.62,
        side < 0 ? '6-я ЛИНИЯ' : '7-я ЛИНИЯ',
        {
          background: '#0f4f9f',
          textColor: '#ffffff',
        },
      );
    }
    scene.mesh({}, (painter) => {
      for (let i = 0; i < 9; i++) {
        painter.box(0, 0.02, -3.2 + i * 1.05, 0.16, 0.02, 0.7, linearColor('#f2c21a'));
      }
    });
    const boyfriend = scene.man({
      x: -3.3,
      z: 0.4,
      phone: 1,
      leftHandPose: 1,
      top: '#c8302a',
      pants: '#22304a',
      hair: '#3a2414',
      height: 1.84,
    });
    const girlfriend = scene.man({
      x: 3.3,
      z: 0.4,
      phone: 1,
      isFemale: 1,
      long: 1,
      hair: '#d8a83a',
      top: '#f0b81e',
      coat: 1,
      pants: '#2a2a30',
      shoes: '#7a2a2a',
      height: 1.7,
    });
    const oldMan = scene.man({
      x: 0,
      z: -1.05,
      a: 0,
      pose: 'sit',
      top: '#4a5a48',
      pants: '#3a352c',
      hat: 'cap',
      hatc: '#33362a',
      beard: 1,
      hair: '#d8d4cc',
      fat: 0.4,
    });
    scene.mesh(
      {
        z: -1.1,
      },
      (painter) => {
        painter.box(0, 0.38, 0, 1.5, 0.07, 0.42, linearColor('#8a5a30'));
        for (const benchLegX of [-0.6, 0.6]) {
          painter.box(benchLegX, 0, 0, 0.08, 0.4, 0.36, IRON_BLACK);
        }
      },
    );
    handPoses.attachToHand(
      scene,
      boyfriend,
      1,
      {
        pitch: 90,
      },
      (painter) => {
        painter.cylinder(
          0,
          -0.05,
          0,
          [
            [0.02, -0.2],
            [0.05, 0.1],
            [0.14, 0.3],
          ],
          linearColor('#f4ecd8'),
          8,
        );
        for (let i = 0; i < 9; i++) {
          addSphereShape(
            painter,
            0.11 * Math.cos(i * 2.4),
            0.3 + 0.03 * (i % 3),
            0.11 * Math.sin(i * 2.4),
            0.07,
            linearColor(['#e0304a', '#ff7a9a', '#ffffff'][i % 3]),
            7,
          );
        }
      },
    );
    const newspaper = addSceneProp(scene, (painter) => {
      for (const side of [-1, 1]) {
        painter.box(side * 0.2, 0, 0, 0.4, 0.5, 0.012, linearColor('#e8e4d8'));
      }
      for (let textLine = 0; textLine < 5; textLine++) {
        for (const side of [-1, 1]) {
          painter.box(side * 0.2, 0.06 + textLine * 0.08, 0.008, 0.32, 0.03, 0.004, linearColor('#6a6a68'));
        }
      }
    });
    const bubbles = [
      createThoughtSign(scene, 'Я на шестой!', 2.3),
      createThoughtSign(scene, 'А я на седьмой!', 2.6),
      createThoughtSign(scene, 'Стой там, иду!', 2.5),
      createThoughtSign(scene, 'Я на седьмой!', 2.4),
      createThoughtSign(scene, 'А я на шестой!', 2.5),
      createThoughtSign(scene, 'Третий год ходят', 2.7),
    ];
    const phoneToEar = {
      rightGrip: handPoses.phoneAtEar,
      leftArm: [24, 6, 0],
      leftElbow: 60,
    };
    const bouquetArm = {
      leftGrip: handPoses.grip(1, [0.25, 1.12, 0.27], [0.1, 1, 0.22], [-1, 0, 0.1]),
    };
    return {
      tick(sceneTime: number, dt: number) {
        cityScenesState.sceneFrameDt = dt || 0.016;
        sceneTime = loopTime(sceneTime, 26);
        const time = Math.max(0, sceneTime);
        const sidewalkX = 2.7;
        const cycle = time % 13;
        const direction = time < 13 ? 1 : -1;
        const routeFor = (side: number) => [
          [0, side * sidewalkX * direction, 0.4, side * 50 * direction],
          [5.4, side * sidewalkX * direction, 0.4, side * 50 * direction],
          [6.9, side * direction * 1.2, side > 0 ? 1.5 : 0.15],
          [8, -side * direction * 1.2, side > 0 ? 1.5 : 0.15],
          [9.6, -side * sidewalkX * direction, 0.4, -side * 50 * direction],
          [13, -side * sidewalkX * direction, 0.4, -side * 50 * direction],
        ];
        const talkPose = {
          ...namedPoses.relax,
          ...phoneToEar,
        };
        const gestureGrip = (lift: number) => handPoses.shiftGrip(handPoses.toLeftHand(handPoses.shrugHand), 0.02, 0.07 * lift, 0);
        walkRoute(
          boyfriend,
          cycle,
          routeFor(-1),
          {
            ...talkPose,
            ...bouquetArm,
            head: [0, 24 * Math.sin(time * 1.1), 0],
          },
          {
            carry: {
              ...phoneToEar,
              ...bouquetArm,
            },
            strideAmount: 1.15,
          },
        );
        walkRoute(
          girlfriend,
          cycle,
          routeFor(1),
          {
            ...talkPose,
            leftGrip: gestureGrip(Math.sin(time * 6)),
            head: [0, -24 * Math.sin(time * 1.3), 0],
          },
          {
            carry: phoneToEar,
            strideAmount: 1.1,
          },
        );
        const boyX = boyfriend.x;
        const girlX = girlfriend.x;
        const watchedX = cycle > 5.4 && cycle < 9.6 ? boyX : Math.sin(time * 0.7) * 2;
        const oldManPose = {
          ...namedPoses.sit,
          rightGrip: newspaperGrip,
          leftGrip: handPoses.toLeftHand(newspaperGrip),
          head: [cycle > 10.4 ? -4 : 6, clampUnit(watchedX / 2, -1, 1) * 42, 0],
        };
        oldMan.at(0, -1.05, 0).pose(oldManPose);
        holdBetweenHands(oldMan, newspaper);
        const boyBubble = rampUpDown(cycle, 0.5, 0.8, 3, 3.3);
        const girlBubble = rampUpDown(cycle, 2, 2.3, 4.6, 4.9);
        bubbles[time < 13 ? 0 : 3].show(boyX, 2.25, 0.5, boyBubble);
        bubbles[time < 13 ? 3 : 0].show(0, 0, 0, 0);
        bubbles[time < 13 ? 1 : 4].show(girlX, 2.1, 0.5, girlBubble);
        bubbles[time < 13 ? 4 : 1].show(0, 0, 0, 0);
        bubbles[2].show(boyX, 2.25, 0.5, rampUpDown(cycle, 4.8, 5, 6.4, 6.7));
        bubbles[5].show(0, 1.62, -0.7, rampUpDown(cycle, 10, 10.3, 12.5, 12.8));
      },
    };
  },
};

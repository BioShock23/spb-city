// @ts-nocheck
import {
  DEGREE,
  HIDDEN_PLACE,
  addSignPanel,
  addSphereShape,
  addTubePath,
  createThoughtSign,
  linearColor,
  loopTime,
  mirrorHandPose,
  rampUpDown,
  shiftHandPose,
} from '../scene-kit.ts';
import { handPoses } from '../scene-kit/hand-poses.ts';
import { legendNoise } from './kit.ts';
import { smoothStepPose } from '../../people/pose-math.ts';
import { blendPoses, namedPoses } from '../../people/pose-library.ts';
import { lerp } from '../../../shared/math/scalar.ts';
import type { Scene } from '../scene-engine.ts';
import type { Bone } from '../scene-engine/stage.ts';
import type { PropShape } from '../../../shared/geometry/prop-shape.ts';

export const kuraScene: Scene = {
  id: 'kura',
  title: 'Курица с гречкой',
  words: ['кура', 'греча', 'курица', 'гречка', 'апраксин двор', 'садовая', 'ларёк'],
  x: 497.1,
  y: -1032.2,
  yaw: 139.6,
  cameraView: [-0.2, 5.9, 0.1, -1, 3],
  clear: 8,
  note: 'Словарь для приезжих: курица — кура, гречка — греча, батон — булка, терпение — в наличии.',
  build(stage) {
    const red = linearColor('#c8281e');
    const cream = linearColor('#c4beb0');
    stage.mesh(
      {
        x: 0.9,
        z: -1.4,
      },
      (kiosk) => {
        kiosk.box(0, 0, 0, 4.6, 1.02, 1.5, linearColor('#a89f8a'));
        kiosk.box(0, 0.1, 0.76, 4.4, 0.8, 0.02, red);
        kiosk.box(0, 1.02, 0.2, 4.8, 0.07, 1.3, linearColor('#b8bcc0', 0.1));
        kiosk.box(-2.24, 1, -0.6, 0.12, 1.9, 0.3, cream);
        kiosk.box(2.24, 1, -0.6, 0.12, 1.9, 0.3, cream);
        kiosk.box(0, 0, -0.75, 4.6, 2.9, 0.08, linearColor('#9c8f76'));
        kiosk.box(0, 2.85, 0.1, 5.1, 0.12, 2.1, red);
        for (let i = 0; i < 10; i++) {
          kiosk.box(-2.3 + i * 0.51, 2.62, 1.16, 0.49, 0.3, 0.04, i % 2 ? red : cream);
        }
        kiosk.box(1.45, 1.1, -0.6, 1.5, 1.35, 0.24, [0.05, 0.03, 0.02, 0]);
        kiosk.box(1.45, 1.1, -0.02, 1.56, 0.06, 0.05, linearColor('#8d9094', 0.1));
        kiosk.box(1.45, 2.42, -0.02, 1.56, 0.06, 0.05, linearColor('#8d9094', 0.1));
        kiosk.box(1.45, 2.36, -0.42, 1.4, 0.05, 0.1, [1, 0.5, 0.15, 0.95]);
      },
    );
    addSignPanel(
      stage,
      {
        x: 0.9,
        y: 2.98,
        z: -0.22,
      },
      4.2,
      0.95,
      'КУРА • ГРЕЧА • БУЛКА',
      {
        background: '#c8281e',
        textColor: '#fff6dc',
        edge: '#fff6dc',
      },
    );
    const buildChicken = (mesh: PropShape) => {
      const roastSkin = linearColor('#b8641c', 0.1);
      addSphereShape(mesh, 0, 0, 0, 0.15, roastSkin, 10, 0.85, 1.25, 1);
      for (const side of [-1, 1]) {
        addTubePath(
          mesh,
          [
            [0.1, -0.02, side * 0.08],
            [0.22, 0.06, side * 0.1],
            [0.28, 0.04, side * 0.1],
          ],
          [0.06, 0.035, 0.02],
          roastSkin,
          7,
        );
        addSphereShape(mesh, -0.02, 0.03, side * 0.13, 0.05, roastSkin, 6);
      }
    };
    const skewers: Bone[] = [];
    for (let i = 0; i < 3; i++) {
      const skewerBone = stage.bone();
      stage.mesh(
        {
          bone: skewerBone,
        },
        (rod) => {
          rod.box(0, -0.015, -0.015, 1.4, 0.03, 0.03, linearColor('#8d9094', 0.1));
        },
      );
      for (let i = 0; i < 3; i++) {
        stage.mesh(
          {
            bone: skewerBone,
            x: -0.46 + i * 0.46,
          },
          buildChicken,
        );
      }
      skewers.push(skewerBone);
    }
    const seller = stage.man({
      x: 0.75,
      z: -1.7,
      a: 0,
      isFemale: 1,
      height: 1.66,
      top: '#ffffff',
      fat: 0.9,
      hair: '#8a3a1a',
      hat: 'none',
      skin: '#e0b090',
      y: 0.34,
    });
    stage.mesh(
      {
        man: seller,
        hold: 'head',
      },
      (cap) => {
        cap.cylinder(
          0,
          0.06,
          -0.01,
          [
            [0.1, 0],
            [0.11, 0.1],
            [0.13, 0.16],
            [0.09, 0.22],
            [0, 0.23],
          ],
          cream,
          14,
        );
      },
    );
    stage.mesh(
      {
        man: seller,
        hold: 'back',
      },
      (apron) => {
        const apronAngles = [-60, -40, -20, 0, 20, 40, 60].map((degrees) => degrees * DEGREE);
        apron.loft(
          [
            [-0.44, 0.27, 0.27],
            [-0.2, 0.31, 0.335],
            [0, 0.29, 0.31],
            [0.17, 0.17, 0.215],
          ].map(([y, radiusX, radiusZ]) => [
            ...apronAngles.map((angle) => [Math.sin(angle) * radiusX, y, Math.cos(angle) * radiusZ]),
            ...apronAngles
              .slice()
              .reverse()
              .map((angle) => [Math.sin(angle) * (radiusX - 0.03), y, Math.cos(angle) * (radiusZ - 0.03)]),
          ]),
          red,
          1,
        );
      },
    );
    const customer = stage.man({
      x: -0.5,
      z: 0.6,
      a: 180,
      top: '#3f8fd8',
      pants: '#2b3350',
      height: 1.8,
      hair: '#5a3a1e',
    });
    stage.mesh(
      {
        man: customer,
        hold: 'back',
      },
      (backpack) => backpack.box(0, -0.25, -0.11, 0.34, 0.48, 0.22, linearColor('#e8b020')),
    );
    const queue = [
      stage.man({
        x: -1.7,
        z: 0.9,
        a: 140,
        isFemale: 1,
        height: 1.56,
        top: '#6a4a7a',
        coat: 2,
        skirt: 2,
        hat: 'beanie',
        hatc: '#c8b0a0',
        hair: '#dcdcdc',
      }),
      stage.man({
        x: -2.6,
        z: 1.05,
        a: 130,
        top: '#33363b',
        coat: 1,
        hat: 'cap',
        hatc: '#17181a',
      }),
      stage.man({
        x: -3.5,
        z: 1.1,
        a: 120,
        isFemale: 1,
        top: '#a8442a',
        coat: 1,
        long: 1,
      }),
    ];
    const questionMarks: Bone[] = [];
    for (let i = 0; i < 7; i++) {
      const bone = stage.bone(HIDDEN_PLACE);
      addSignPanel(
        stage,
        {
          bone,
          glow: 2,
          two: 1,
        },
        0.55,
        0.75,
        '?',
        {
          background: null,
          textColor: ['#ff3b2a', '#ffb020', '#2a8aff'][i % 3],
          font: '900',
        },
      );
      questionMarks.push(bone);
    }
    const steamPuffs: Bone[] = [];
    for (let i = 0; i < 14; i++) {
      const bone = stage.bone(HIDDEN_PLACE);
      stage.mesh(
        {
          bone,
        },
        (puff) => addSphereShape(puff, 0, 0, 0, 0.15, [0.95, 0.95, 0.95, 0], 7),
      );
      steamPuffs.push(bone);
    }
    const plateBone = stage.bone(HIDDEN_PLACE);
    stage.mesh(
      {
        bone: plateBone,
      },
      (plate) => {
        plate.cylinder(
          0,
          0,
          0,
          [
            [0.12, 0],
            [0.32, 0.05],
            [0.33, 0.07],
            [0, 0.06],
          ],
          linearColor('#ffffff', 0.1),
          18,
        );
        for (let i = 0; i < 46; i++) {
          const angle = i * 2.4;
          const radius = 0.2 * Math.sqrt(legendNoise(i));
          addSphereShape(
            plate,
            -0.1 + Math.cos(angle) * radius,
            0.09 + 0.09 * (1 - radius / 0.2) + 0.03 * legendNoise(i + 5),
            Math.sin(angle) * radius,
            0.03,
            linearColor(i % 3 ? '#6a3a1c' : '#8a5428'),
            5,
          );
        }
      },
    );
    stage.mesh(
      {
        bone: plateBone,
        x: 0.12,
        y: 0.2,
        z: 0.05,
      },
      buildChicken,
    );
    const orderBubble = createThoughtSign(
      stage,
      `\u041A\u0443\u0440\u0438\u0446\u0443
\u0441 \u0433\u0440\u0435\u0447\u043A\u043E\u0439`,
      2.1,
    );
    const whatBubble = createThoughtSign(stage, 'Чего?', 1.4);
    const spellOutBubble = createThoughtSign(
      stage,
      `\u041A\u0423-\u0420\u0418-\u0426\u0423!
\u0421 \u0413\u0420\u0415\u0427-\u041A\u041E\u0419!`,
      2.7,
    );
    const translateBubble = createThoughtSign(
      stage,
      `\u041A\u0443\u0440\u0443 \u0435\u043C\u0443
\u0441 \u0433\u0440\u0435\u0447\u0435\u0439!`,
      2.2,
    );
    const rejoiceBubble = createThoughtSign(
      stage,
      `\u0410-\u0430-\u0430!
\u0422\u0430\u043A \u0438 \u0433\u043E\u0432\u043E\u0440\u0438!`,
      2.7,
    );
    return {
      tick(clock: number) {
        clock = loopTime(clock, 25);
        const time = Math.max(0, clock);
        const confusion = rampUpDown(time, 3.4, 4, 14.2, 14.6);
        const boiling = smoothStepPose(time, 8.2, 12) * (1 - smoothStepPose(time, 14.4, 14.9));
        const unusedServed = smoothStepPose(time, 14.6, 15);
        skewers.forEach((skewer, i) =>
          skewer.set({
            x: 2.35,
            y: 1.36 + i * 0.4,
            z: -1.62,
            pitch: time * 70 + i * 40,
          }),
        );
        seller.at(0.75 + 0.05 * boiling * Math.sin(time * 40), -1.7, 0, 0.34);
        seller.pose(
          blendPoses(
            blendPoses(
              {
                ...namedPoses.belt,
              },
              {
                rightGrip: handPoses.handOnChin,
                leftGrip: mirrorHandPose(handPoses.handOnHip),
                head: [6, 0, 16 * Math.sin(time * 1.6)],
                torso: [2, 0, 0],
              },
              confusion,
            ),
            {
              rightGrip: handPoses.shrugHand,
              leftGrip: mirrorHandPose(handPoses.shrugHand),
              head: [-6, 0, 0],
            },
            rampUpDown(time, 14.6, 15, 20, 20.6),
          ),
        );
        const ordering = rampUpDown(time, 1, 1.3, 2.8, 3.1);
        const spelling = rampUpDown(time, 7.8, 8.1, 11.4, 11.8);
        const receiving = rampUpDown(time, 17.2, 17.6, 21.4, 22);
        const getPlateGrip = (side: number) => ({
          root: 1,
          handPoint: [-0.25 * side, 1.32, 0.56],
          fingerDirection: [0.35 * side, 0.1, 1],
          palmNormal: [0.25 * side, 1, -0.1],
          elbowDirection: [-0.5 * side, -1, -0.2],
        });
        customer.at(-0.5, 0.6, 180 - 75 * receiving, 0.12 * spelling * Math.abs(Math.sin(time * 9))).pose(
          blendPoses(
            blendPoses(
              blendPoses(
                namedPoses.relax,
                {
                  rightGrip: handPoses.showHand,
                },
                ordering,
              ),
              {
                rightGrip: shiftHandPose(handPoses.shrugHand, 0, 0.12 + 0.12 * Math.sin(time * 12), 0.05),
                leftGrip: mirrorHandPose(shiftHandPose(handPoses.shrugHand, 0, 0.12 - 0.12 * Math.sin(time * 12), 0.05)),
                torso: [16, 0, 0],
                head: [-10, 0, 0],
              },
              spelling,
            ),
            {
              rightGrip: getPlateGrip(1),
              leftGrip: getPlateGrip(-1),
              head: [10, 0, 0],
            },
            receiving,
          ),
        );
        questionMarks.forEach((questionMark, i) => {
          const angle = time * 1.5 + i * 0.9;
          questionMark.set(
            confusion > 0.02
              ? {
                  x: 0.75 + Math.cos(angle) * 0.75,
                  y: 1.95 + 0.15 * Math.sin(angle * 2 + i),
                  z: -0.4 + Math.sin(angle) * 0.2,
                  a: 0,
                  scale: confusion * (0.7 + 0.4 * boiling) * (1 + 0.1 * Math.sin(time * 8 + i)),
                }
              : HIDDEN_PLACE,
          );
        });
        steamPuffs.forEach((puff, i) => {
          const t = (time * 1.5 + i / 14) % 1;
          const side = i % 2 ? 1 : -1;
          puff.set(
            boiling > 0.1
              ? {
                  x: 0.75 + side * (0.12 + t * 0.9),
                  y: 1.85 + t * 0.35,
                  z: -1.55,
                  scale: boiling * (0.4 + t) * (1 - t * t),
                }
              : HIDDEN_PLACE,
          );
        });
        queue.forEach((person, i) =>
          person.pose(
            i
              ? {
                  ...namedPoses.crossed,
                  head: [0, 20 * Math.sin(time * 1.2 + i), 0],
                  leftLeg: [4, 4],
                  leftKnee: 8 + 14 * Math.max(0, Math.sin(time * 7 + i)),
                }
              : blendPoses(
                  {
                    ...namedPoses.relax,
                    head: [-10, 0, 14 * Math.sin(time * 2) * confusion],
                  },
                  {
                    rightGrip: handPoses.handAtMouth,
                    leftGrip: mirrorHandPose(handPoses.handOnHip),
                    torso: [8, 0, 0],
                    head: [-10, 0, 0],
                  },
                  rampUpDown(time, 12.6, 12.9, 15, 15.4),
                ),
          ),
        );
        const handover = smoothStepPose(time, 16.2, 17);
        plateBone.set(
          time > 15.6 && time < 22.6
            ? {
                x: lerp(0.6, 0.04, handover),
                y: lerp(1.12, 1.31, handover) + 0.7 * handover * (1 - handover) * 2,
                z: lerp(-1.05, 0.72, handover),
                a: handover * 360,
                scale: 1.25 + 0.12 * Math.sin(time * 6) * (1 - handover),
              }
            : HIDDEN_PLACE,
        );
        orderBubble.show(-0.7, 2.05, 0.7, rampUpDown(time, 1, 1.3, 4, 4.3));
        whatBubble.show(1.3, 2.15, 0.2, rampUpDown(time, 4.6, 4.8, 7.2, 7.5));
        spellOutBubble.show(-0.8, 2.15, 0.8, spelling * 1.1);
        translateBubble.show(-2, 1.85, 1.2, rampUpDown(time, 12.7, 12.9, 15.2, 15.5) * 1.1);
        rejoiceBubble.show(1.5, 2.1, 0.25, rampUpDown(time, 15.3, 15.6, 19.6, 20));
      },
    };
  },
};

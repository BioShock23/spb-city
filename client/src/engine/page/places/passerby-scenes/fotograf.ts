// @ts-nocheck
import {
  DEGREE,
  addSphereShape,
  addTubePath,
  ellipseRing,
  handAtWorldPoint,
  isWinterScene,
  linearColor,
  mirrorHandPose,
  poseWithHands,
  rampUpDown,
  setBoneToHand,
} from '../scene-kit.ts';
import { handPoses } from '../scene-kit/hand-poses.ts';
import { makeHandPose } from '../scene-kit/kit.ts';
import { makeWalkPose, namedPoses } from '../../people/pose-library.ts';
import { smoothStepPose } from '../../people/pose-math.ts';
import { lerp } from '../../../shared/math/scalar.ts';
import type { Scene } from '../scene-engine.ts';

export const fotografScene: Scene = {
  id: 'fotograf',
  title: 'Петербургский фотограф',
  words: ['памятник', 'фотограф', 'бульдог', 'фотоаппарат', 'малая садовая', 'зонт', 'скульптура'],
  x: 1203.75,
  y: -498.9,
  yaw: 102,
  cameraView: [-0.15, 4.6, -0.12, 0, 2],
  clear: 3.6,
  near: 40,
  r: 20,
  see: 150,
  note: 'Малая Садовая. Бронзовый фотограф стоит здесь с 2001 года: зонт, камера и бульдог. Обнимать можно.',
  build(scene) {
    const bronzeHex = '#43372b';
    const bronze = linearColor(bronzeHex, 0.12);
    const darkBronze = linearColor('#2f2820', 0.12);
    const brass = linearColor('#b5823c', 0.12);
    const plinthHeight = 0.24;
    const isCold = isWinterScene(scene);
    scene.mesh({}, (painter) => {
      painter.box(0.13, 0, -0.05, 1.46, 0.1, 1.3, linearColor('#5a5552'));
      painter.cylinder(
        0.13,
        0.1,
        -0.05,
        [
          [0.6, 0],
          [0.62, 0.02],
          [0.62, 0.11],
          [0.6, 0.14],
          [0, 0.14],
        ],
        bronze,
        36,
        1.06,
        0.96,
      );
    });
    for (const solidX of [-0.35, 0.15, 0.6]) {
      scene.solid(solidX, -0.1, 0.42);
    }
    const photographer = scene.man({
      x: -0.12,
      y: plinthHeight,
      z: -0.12,
      a: -4,
      height: 1.84,
      cast: 1,
      coat: 2,
      top: bronzeHex,
      pants: '#382e25',
      shoes: '#2f2820',
      hair: '#33291f',
      skin: '#5a4732',
      hat: 'none',
      must: 1,
      style: 'short',
      solid: false,
      leftHandPose: 1,
      pose: poseWithHands(
        {
          ...namedPoses.stand,
          head: [2, 8, 0],
          leftLeg: [2, 4],
          rightLeg: [4, 5],
        },
        {
          handPoint: [-0.27, 1.06, 0.27],
          fingerDirection: [0.25, -0.35, 1],
          palmNormal: [0.35, 0.6, 0.1],
          elbowDirection: [-0.7, -1, -0.4],
        },
        mirrorHandPose(makeHandPose('R', [-0.3, 1.33, 0.33], [0, 1, 0], [0.6, 0, -0.8], [-1, -0.5, 0])),
      ),
    });
    scene.mesh(
      {
        man: photographer,
        hold: 'head',
      },
      (painter) =>
        painter.cylinder(
          0,
          0.045,
          -0.004,
          [
            [0.112, -0.03],
            [0.165, -0.012],
            [0.172, 0.006],
            [0.16, 0.006],
            [0.116, -0.002],
            [0.114, 0.05],
            [0.1, 0.095],
            [0.06, 0.122],
            [0, 0.13],
          ],
          darkBronze,
          20,
          0.93,
          1.1,
        ),
    );
    const hand = photographer.hand('L');
    const handX = hand.x;
    const handZ = hand.z;
    scene.mesh(
      {
        x: handX,
        z: handZ,
      },
      (painter) => {
        painter.cylinder(
          0,
          1.35,
          0,
          [
            [0.014, 0],
            [0.014, 1.42],
          ],
          bronze,
          8,
        );
        addTubePath(
          painter,
          [
            [0, 1.36, 0],
            [0.02, 1.31, 0],
            [0.065, 1.3, 0],
            [0.085, 1.34, 0],
          ],
          0.013,
          bronze,
          6,
        );
        const canopySides = 32;
        const canopyRing = (radius: number, ringY: number, scallop: number) => {
          const ring = [];
          for (let i = 0; i < canopySides; i++) {
            const angle = (i / canopySides) * 2 * Math.PI;
            const fold = Math.abs(Math.sin(angle * 4));
            ring.push([
              Math.cos(angle) * radius * (1 - 0.03 * fold * scallop),
              ringY + 0.05 * fold * scallop,
              Math.sin(angle) * radius * (1 - 0.03 * fold * scallop),
            ]);
          }
          return ring;
        };
        for (const [lift, color] of [
          [0, bronze],
          [-0.018, darkBronze],
        ] as [number, number[]][]) {
          painter.loft(
            [
              canopyRing(0.74, 2.2 + lift, 1),
              canopyRing(0.68, 2.38 + lift, 0.7),
              canopyRing(0.5, 2.55 + lift, 0.4),
              canopyRing(0.26, 2.66 + lift, 0.15),
              canopyRing(0.02, 2.71 + lift, 0),
            ],
            color,
          );
        }
        for (let i = 0; i < 8; i++) {
          const angle = ((i + 0.5) * Math.PI) / 4 + Math.PI / 8;
          addTubePath(
            painter,
            [
              [Math.cos(angle) * 0.735, 2.2, Math.sin(angle) * 0.735],
              [Math.cos(angle) * 0.66, 2.37, Math.sin(angle) * 0.66],
              [Math.cos(angle) * 0.49, 2.525, Math.sin(angle) * 0.49],
              [0, 2.68, 0],
            ],
            0.009,
            darkBronze,
            4,
          );
        }
        painter.cylinder(
          0,
          2.7,
          0,
          [
            [0.02, 0],
            [0.014, 0.1],
            [0, 0.12],
          ],
          bronze,
          8,
        );
      },
    );
    const cameraX = handX + 0.03;
    const cameraZ = handZ + 0.1;
    scene.mesh(
      {
        x: cameraX,
        z: cameraZ,
        y: plinthHeight,
      },
      (painter) => {
        for (const [legX, legZ] of [
          [-0.27, 0.2],
          [0.27, 0.2],
          [0, -0.3],
        ]) {
          addTubePath(
            painter,
            [
              [legX * 0.18, 0.92, legZ * 0.18],
              [legX, 0, legZ],
            ],
            [0.02, 0.015],
            bronze,
            6,
          );
          addTubePath(
            painter,
            [
              [legX * 0.24 - 0.018, 0.8, legZ * 0.24],
              [legX * 0.62 - 0.018, 0.36, legZ * 0.62],
            ],
            0.008,
            brass,
            4,
          );
        }
        painter.box(0, 0.92, 0, 0.2, 0.03, 0.2, darkBronze);
        painter.box(0, 0.95, 0.02, 0.25, 0.27, 0.2, bronze);
        painter.box(0, 0.945, 0.13, 0.28, 0.29, 0.025, darkBronze);
        painter.box(0, 0.95, -0.12, 0.27, 0.28, 0.03, darkBronze);
        addTubePath(
          painter,
          [
            [0, 1.09, 0.14],
            [0, 1.09, 0.21],
          ],
          0.045,
          brass,
          14,
        );
        addTubePath(
          painter,
          [
            [0, 1.09, 0.205],
            [0, 1.09, 0.215],
          ],
          0.034,
          [0.02, 0.02, 0.025, 0.1],
          12,
        );
        for (const side of [-1, 1]) {
          painter.box(side * 0.1, 1.225, 0, 0.02, 0.03, 0.16, brass);
        }
        painter.loft(
          [-0.14, -0.05, 0.03, 0.1].map((strapX, strapIndex) => [
            [strapX + 0.02, 1.235 + 0.012 * (strapIndex % 2), -0.13],
            [strapX + 0.02, 1.24 + 0.012 * (strapIndex % 2), -0.16],
            [strapX * 1.1 + 0.03, 0.98, -0.2 - 0.015 * (strapIndex % 2)],
            [strapX * 1.15 + 0.03, 0.7, -0.18 - 0.02 * (strapIndex % 2)],
            [strapX * 1.15 + 0.03, 0.7, -0.165 - 0.02 * (strapIndex % 2)],
            [strapX * 1.1 + 0.03, 0.98, -0.185 - 0.015 * (strapIndex % 2)],
          ]),
          bronze,
          1,
        );
      },
    );
    scene.mesh(
      {
        x: cameraX + 0,
        z: cameraZ - 0.02,
        y: plinthHeight,
        a: 14,
      },
      (painter) => {
        const dogRing = (ringZ: number, ringY: number, halfWidth: number, halfHeight: number) => {
          const ring = [];
          for (let i = 0; i < 12; i++) {
            const angle = (i / 12) * 2 * Math.PI;
            ring.push([Math.cos(angle) * halfWidth, ringY + Math.sin(angle) * halfHeight, ringZ]);
          }
          return ring;
        };
        painter.loft(
          [
            dogRing(-0.27, 0.24, 0.05, 0.05),
            dogRing(-0.24, 0.24, 0.1, 0.09),
            dogRing(-0.1, 0.235, 0.105, 0.095),
            dogRing(0.06, 0.25, 0.135, 0.125),
            dogRing(0.14, 0.26, 0.12, 0.11),
            dogRing(0.18, 0.28, 0.07, 0.07),
          ],
          bronze,
          1,
        );
        addSphereShape(painter, 0, 0.345, 0.22, 0.105, bronze, 12, 0.9, 1.1, 0.95);
        addSphereShape(painter, 0, 0.31, 0.295, 0.062, bronze, 10, 0.8, 1.3, 0.8);
        for (const side of [-1, 1]) {
          addSphereShape(painter, side * 0.05, 0.285, 0.305, 0.036, bronze, 8, 1.2);
          addSphereShape(painter, side * 0.05, 0.37, 0.3, 0.013, darkBronze, 6);
          painter.loft(
            [
              ellipseRing(0.42, side * 0.075, 0.2, 0.028, 0.014, 7),
              ellipseRing(0.45, side * 0.092, 0.2, 0.022, 0.012, 7),
              ellipseRing(0.435, side * 0.115, 0.215, 0.006, 0.006, 7),
            ],
            bronze,
          );
          addTubePath(
            painter,
            [
              [side * 0.095, 0.24, 0.1],
              [side * 0.115, 0.12, 0.1],
              [side * 0.1, 0.02, 0.115],
            ],
            [0.055, 0.036, 0.034],
            bronze,
            8,
          );
          addTubePath(
            painter,
            [
              [side * 0.075, 0.22, -0.2],
              [side * 0.09, 0.12, -0.17],
              [side * 0.085, 0.08, -0.215],
              [side * 0.085, 0.02, -0.2],
            ],
            [0.06, 0.042, 0.028, 0.03],
            bronze,
            8,
          );
          addSphereShape(painter, side * 0.1, 0.018, 0.135, 0.036, bronze, 7, 0.6, 1, 1.3);
          addSphereShape(painter, side * 0.085, 0.018, -0.18, 0.034, bronze, 7, 0.6, 1, 1.3);
        }
        addSphereShape(painter, 0, 0.33, 0.345, 0.018, darkBronze, 6);
        painter.loft([ellipseRing(0.27, 0, 0.15, 0.115, 0.1, 12), ellipseRing(0.3, 0, 0.16, 0.11, 0.1, 12)], brass);
      },
    );
    const woman = scene.man({
      x: -0.78,
      z: 0.3,
      a: 70,
      isFemale: 1,
      height: 1.64,
      top: '#4a2f22',
      wear: 'zip',
      pants: '#3f5f8c',
      shoes: '#2c1c14',
      shoe: 'high',
      long: 1,
      style: 'long',
      hair: '#2c1a12',
      rightHandPose: 1,
      solid: false,
    });
    scene.mesh(
      {
        man: woman,
        hold: 'back',
      },
      (painter) => {
        const scarfPoints = [];
        for (let i = 0; i <= 12; i++) {
          const angle = (-150 + i * 25) * DEGREE;
          scarfPoints.push([Math.sin(angle) * 0.115, 0.21 - 0.035 * Math.cos(angle), 0.125 + Math.cos(angle) * 0.105]);
        }
        addTubePath(
          painter,
          scarfPoints,
          scarfPoints.map((point, pointIndex) => 0.036 + 0.006 * (pointIndex % 2)),
          linearColor('#5a3a26'),
          7,
        );
      },
    );
    scene.mesh(
      {
        man: woman,
        hold: 'hip',
      },
      (painter) =>
        painter.loft(
          [ellipseRing(-0.09, 0, 0.002, 0.182, 0.138, 16), ellipseRing(0.03, 0, 0.002, 0.176, 0.136, 16)],
          linearColor('#f2f0ea'),
        ),
    );
    const roseBone = scene.bone();
    scene.mesh(
      {
        bone: roseBone,
      },
      (painter) => {
        painter.cylinder(
          0,
          -0.13,
          0,
          [
            [0.005, 0],
            [0.005, 0.3],
          ],
          linearColor('#2f6a34'),
          5,
        );
        addSphereShape(painter, 0, 0.19, 0, 0.032, linearColor('#c8102a'), 9, 1.15);
        for (let i = 0; i < 5; i++) {
          const angle = (i * 2 * Math.PI) / 5;
          addSphereShape(
            painter,
            Math.cos(angle) * 0.02,
            0.182,
            Math.sin(angle) * 0.02,
            0.023,
            linearColor(i % 2 ? '#d81a34' : '#a80c22'),
            7,
            1.25,
          );
        }
        for (const side of [-1, 1]) {
          painter.loft(
            [
              ellipseRing(0.05, side * 0.012, 0, 0.004, 0.003, 5),
              ellipseRing(0.075, side * 0.035, 0, 0.014, 0.004, 5),
              ellipseRing(0.095, side * 0.06, 0, 0.002, 0.002, 5),
            ],
            linearColor('#2f6a34'),
          );
        }
      },
    );
    return {
      tick(time: number) {
        const cycleTime = time < 0 ? 0 : time % 22;
        const approach = smoothStepPose(cycleTime, 8.6, 9.8) * (1 - smoothStepPose(cycleTime, 18, 19.4));
        const isWalking = (cycleTime > 8.6 && cycleTime < 9.8) || (cycleTime > 18 && cycleTime < 19.4);
        const reach = rampUpDown(cycleTime, 10.2, 10.8, 12, 12.6);
        const isWaving = cycleTime > 13 && cycleTime < 17.4;
        woman.at(
          lerp(-0.64, -1.25, approach),
          lerp(0.2, 0.72, approach),
          lerp(66, cycleTime > 12.6 && cycleTime < 17.6 ? 14 : 62, smoothStepPose(approach, 0.3, 1)),
        );
        const embracePose = () =>
          poseWithHands(
            {
              ...namedPoses.relax,
              torso: [5, 4, -5 - 1.2 * Math.sin(cycleTime * 1.1)],
              roll: -5,
              head: [0, -26, -17],
              leftLeg: [0, 2],
              rightLeg: [-5, 3],
            },
            handAtWorldPoint(woman, [-0.27, 1.3, 0.21], [0.5, 0.5, 0.6], [0.55, -0.1, -0.8], [-0.7, -1, 0.1]),
            handAtWorldPoint(woman, [-0.3, 1.36, -0.34], [-0.5, 0.2, 0.8], [-0.8, 0, -0.5], [0.8, -0.6, 0.2]),
          );
        const roseArm = makeHandPose(
          'R',
          [lerp(-0.06, -0.04, reach), lerp(1.22, 1.44, reach), lerp(0.32, 0.22, reach)],
          [0.05, 1, 0.2],
          [0.8, 0, -0.5],
          [-0.6, -1, -0.2],
        );
        woman.pose(
          isWalking
            ? poseWithHands(makeWalkPose(cycleTime * 1.1, 0.6), roseArm)
            : approach > 0.5
              ? poseWithHands(
                  {
                    ...namedPoses.relax,
                    head: [reach * 14 - 4, 0, isWaving ? -8 : 0],
                  },
                  roseArm,
                  isWaving
                    ? mirrorHandPose({
                        ...handPoses.waveHand,
                        handPoint: [-0.36 + 0.05 * Math.sin(cycleTime * 9), 1.68, 0.2],
                      })
                    : null,
                )
              : embracePose(),
        );
        setBoneToHand(roseBone, woman, 'R', {
          y: 0.02,
        });
      },
    };
  },
};

import {
  DEGREE,
  addSignPanel,
  addSphereShape,
  addTubePath,
  attachMeshToHand,
  createThoughtSign,
  linearColor,
  mirrorHandPose,
  poseWithHands,
  setBoneOnActor,
} from '../scene-kit.ts';
import { handPoses } from '../scene-kit/hand-poses.ts';
import { makeHandPose } from '../scene-kit/kit.ts';
import { GARLAND_COLORS, addBulb, addBystander, addWinterProp } from './kit.ts';
import { smoothStepPose } from '../../people/pose-math.ts';
import { namedPoses } from '../../people/pose-library.ts';
import type { Scene } from '../scene-engine.ts';
import type { PosedPerson } from '../../people/figure.ts';
import type { Stage } from '../scene-engine/stage.ts';

interface MarketStage extends Stage {
  mittenShopper?: PosedPerson;
}

const marketStalls: [number, number, number, string, string][] = [
  [-5, 6.2, -90, 'ГЛИНТВЕЙН', '#c4121a'],
  [-5, 1.9, -90, 'ПРЯНИКИ', '#1f6b45'],
  [-5, -2.4, -90, 'МЁД И ШАПКИ', '#c4121a'],
  [
    5,
    6.2,
    90,
    `\u0412\u0410\u0420\u0415\u0416\u041A\u0418
\u0442\u043E\u043B\u044C\u043A\u043E \u043B\u0435\u0432\u044B\u0435`,
    '#1f6b45',
  ],
  [5, 1.9, 90, 'БЛИНЫ', '#c4121a'],
  [5, -2.4, 90, 'ЁЛКИ Б/У', '#1f6b45'],
  [0, -7.6, 0, 'СБИТЕНЬ', '#c4121a'],
];

export const yarmarkaScene: Scene = {
  id: 'yarmarka',
  title: 'Ярмарка на Манежной',
  words: ['ярмарка', 'глинтвейн', 'блины', 'новый год', 'манежная'],
  win: 1,
  loop: 1,
  x: 1394,
  y: -355,
  yaw: 268,
  see: 330,
  near: 80,
  r: 24,
  size: 17,
  clear: 13,
  dist: 12.2,
  pitch: 5,
  note: 'Варежки только левые, зато по цене одной. Правые обещали завезти к лету',
  build(scene) {
    const wood = linearColor('#8a5a30');
    const woodDark = linearColor('#6b4423');
    const snowWhite = linearColor('#e6eef5');
    const lampGlow = [1, 0.52, 0.16, 0.8];
    marketStalls.forEach(([stallX, stallZ, heading, signText, awningColor], stallIndex) => {
      scene.mesh(
        {
          x: stallX,
          z: stallZ,
          a: heading,
        },
        (painter) => {
          painter.box(0, 0, -0.95, 3.3, 2.35, 0.1, woodDark);
          for (const side of [-1, 1]) {
            painter.box(side * 1.6, 0, 0, 0.1, 2.35, 1.95, wood);
          }
          painter.box(0, 0, 0.92, 3.3, 0.95, 0.1, wood);
          painter.box(0, 0.95, 0.98, 3.4, 0.07, 0.5, woodDark);
          painter.box(0, 0.96, -0.88, 3.05, 1.35, 0.03, lampGlow);
          painter.box(0, 2.24, 1.5, 3.7, 0.74, 0.08, linearColor(awningColor));
          const roofProfile = [
            [2.35, 1.28],
            [3.35, 0],
          ];
          const addRoofSlab = (lift: number, thickness: number, overhang: number) =>
            painter.loft(
              [-1.9, 1.9].map((x) => [
                [x, 2.32 + lift, 1.3 + overhang],
                [x, 3.3 + lift, 0],
                [x, 2.32 + lift, -1.2 - overhang],
                [x, 2.32 + lift + thickness, -1.2 - overhang],
                [x, 3.3 + lift + thickness, 0],
                [x, 2.32 + lift + thickness, 1.3 + overhang],
              ]),
              thickness > 0.12 ? snowWhite : woodDark,
            );
          addRoofSlab(0, 0.1, 0);
          addRoofSlab(0.1, 0.2, 0.06);
          for (let i = 0; i < 8; i++) {
            const goodsX = -1.35 + i * 0.385;
            const goodsColors = [
              ['#8a1c28', '#e9e7e0'],
              ['#b5712c', '#e0a45a'],
              ['#e8a01a', '#7a4a24'],
              ['#c4121a', '#2f5bb7'],
              ['#e8b45a', '#f2d089'],
              ['#7a6a3a', '#8a7a4a'],
              ['#b5712c', '#c9ced3'],
            ][stallIndex];
            if (stallIndex == 5) {
              painter.cylinder(
                goodsX,
                1.02,
                0.95,
                [
                  [0.02, 0],
                  [0.012, 0.75],
                ],
                linearColor('#6b4a2a'),
                3,
              );
            } else if (stallIndex == 4) {
              painter.cylinder(
                goodsX,
                1.02,
                0.95,
                [
                  [0.16, 0],
                  [0.17, 0.02 + 0.03 * (i % 4)],
                  [0, 0.03 + 0.03 * (i % 4)],
                ],
                linearColor(goodsColors[i % 2]),
                7,
              );
            } else {
              painter.box(goodsX, 1.02, 0.95, 0.2, 0.16 + 0.1 * ((i % 3 == 1) as unknown as number), 0.2, linearColor(goodsColors[i % 2]));
            }
          }
        },
      );
      const headingRad = -heading * DEGREE;
      const signOffset = 1.55;
      addSignPanel(
        scene,
        {
          x: stallX + Math.sin(headingRad) * signOffset,
          y: 2.27,
          z: stallZ + Math.cos(headingRad) * signOffset,
          a: heading,
          glow: 0.7,
        },
        3.5,
        0.68,
        signText,
        {
          background: null,
          textColor: '#fff4d8',
          pixelsPerMeter: 110,
        },
      );
      for (const along of [-1.1, 0, 1.1]) {
        scene.solid(stallX + Math.cos(headingRad) * along, stallZ - Math.sin(headingRad) * along, 1);
      }
    });
    scene.mesh({}, (painter) => {
      for (const z of [6.2, 1.9, -2.4]) {
        for (const side of [1]) {
          const wirePoints = [];
          for (let i = 0; i <= 12; i++) {
            const span = (i / 12) * 2 - 1;
            wirePoints.push([span * 3.8, 3.6 - 0.75 * (1 - span * span), z + span * 1.2 * side]);
          }
          addTubePath(painter, wirePoints, 0.018, linearColor('#1f2a22'), 3);
          wirePoints.forEach(
            (wirePoint, i) =>
              i && i < 12 && addBulb(painter, wirePoint[0], wirePoint[1] - 0.1, wirePoint[2], 0.1, GARLAND_COLORS[(i * 3) % 4], 4),
          );
        }
      }
    });
    const brass = linearColor('#e0a83a', 0.12);
    scene.mesh(
      {
        x: 0,
        z: -1.6,
        scale: 1.5,
      },
      (painter) => {
        painter.box(0, 0, 0, 1.5, 0.3, 1.5, woodDark);
        painter.cylinder(
          0,
          0.3,
          0,
          [
            [0.5, 0],
            [0.42, 0.15],
            [0.28, 0.3],
            [0.4, 0.5],
            [0.72, 0.9],
            [0.8, 1.5],
            [0.68, 1.95],
            [0.5, 2.1],
            [0.52, 2.2],
            [0.24, 2.35],
            [0.24, 2.7],
            [0.36, 2.75],
            [0.3, 2.8],
          ],
          brass,
          14,
        );
        for (const side of [-1, 1]) {
          addTubePath(
            painter,
            [
              [side * 0.72, 1.35, 0],
              [side * 1.1, 1.5, 0],
              [side * 1.05, 1.85, 0],
              [side * 0.68, 1.95, 0],
            ],
            0.05,
            woodDark,
            5,
          );
        }
        addTubePath(
          painter,
          [
            [0, 0.95, 0.65],
            [0, 0.95, 1.05],
            [0, 0.8, 1.1],
          ],
          [0.06, 0.06, 0.05],
          brass,
          5,
        );
        painter.box(0, 1, 0.95, 0.26, 0.06, 0.06, woodDark);
        addSphereShape(painter, 0, 3.25, 0, 0.27, linearColor('#c4121a', 0.1), 8, 0.9);
        addTubePath(
          painter,
          [
            [0.2, 3.25, 0],
            [0.55, 3.4, 0],
          ],
          [0.07, 0.04],
          linearColor('#c4121a', 0.1),
          5,
        );
      },
    );
    scene.solid(0, -1.6, 1.4);
    const sbitenStream = addWinterProp(scene, (painter) =>
      painter.cylinder(
        0,
        0,
        0,
        [
          [0.03, 0],
          [0.03, 0.5],
        ],
        linearColor('#a8481f'),
        4,
      ),
    );
    const steamPuffs = [0, 1, 2].map(() =>
      addWinterProp(scene, (painter) => addSphereShape(painter, 0, 0, 0, 0.25, linearColor('#e8edf2'), 6)),
    );
    const customers = [
      addBystander(scene, {
        x: 0.05,
        z: 0.35,
        top: '#2f6fd0',
        hat: 'hood',
        hatc: '#8a6a45',
        fat: 0.7,
      }),
      addBystander(scene, {
        x: 0.2,
        z: 1.7,
        isFemale: 1,
        top: '#c8433a',
        coat: 2,
        hatc: '#e9e7e0',
      }),
      addBystander(scene, {
        x: -0.1,
        z: 2.9,
        top: '#4f8a5a',
        hatc: '#f2be2c',
        leftHandPose: 1,
      }),
    ];
    const sellers = [
      addBystander(scene, {
        x: -5.2,
        z: 6.2,
        a: -90,
        top: '#e9e7e0',
        hatc: '#c4121a',
        beard: 1,
      }),
      addBystander(scene, {
        x: 5.2,
        z: 6.2,
        a: 90,
        isFemale: 1,
        top: '#8b3fb0',
        hatc: '#f2be2c',
        leftHandPose: 1,
      }),
    ];
    const mittenShopper = addBystander(scene, {
      isFemale: 1,
      top: '#f08a5a',
      hatc: '#2f5bb7',
      height: 1.7,
    });
    const mug = addWinterProp(scene, (painter) => {
      painter.cylinder(
        0,
        0,
        0,
        [
          [0.14, 0],
          [0.18, 0.32],
          [0.165, 0.32],
          [0.13, 0.06],
          [0, 0.06],
        ],
        linearColor('#3f7fb5'),
        10,
      );
      painter.cylinder(
        0,
        0.2,
        0,
        [
          [0, 0],
          [0.15, 0],
        ],
        linearColor('#7a2a18', 0.1),
        10,
      );
    });
    const mugGrip = {
      root: 1,
      handPoint: [-0.195, 0.6, 0.53],
      fingerDirection: [0.1, -0.3, 1],
      palmNormal: [1, 0, 0],
      elbowDirection: [-1, -0.2, -0.3],
    };
    attachMeshToHand(scene, customers[2], 'L', (painter) =>
      painter.cylinder(
        0,
        -0.06,
        0,
        [
          [0.036, 0],
          [0.046, 0.15],
          [0.04, 0.15],
          [0, 0.13],
        ],
        linearColor('#e9e7e0'),
        8,
      ),
    );
    attachMeshToHand(scene, sellers[1], 'L', (painter) => {
      const mittenRed = linearColor('#c4121a');
      painter.box(0, 0.02, 0, 0.05, 0.2, 0.11, mittenRed, 0.8, 0.7);
      painter.box(0, 0.06, -0.07, 0.045, 0.1, 0.05, mittenRed);
      painter.box(0, -0.03, 0, 0.055, 0.05, 0.12, linearColor('#e9e7e0'));
    });
    const askBubble = createThoughtSign(scene, 'А правая где?');
    const answerBubble = createThoughtSign(scene, 'Правые летом');
    const bubbleFade = (t: number, start: number, end: number) => smoothStepPose(t, start, start + 0.3) * (1 - smoothStepPose(t, end, end + 0.3));
    let time = 0;
    return {
      tick(sceneTime, dt) {
        time += Math.min(0.1, dt || 0);
        {
          const talkCycle = time % 11;
          askBubble.show(1.9, 1.85, 7.5, bubbleFade(talkCycle, 0.4, 3.8));
          answerBubble.show(2.2, 1.85, 7.7, bubbleFade(talkCycle, 4.4, 8));
        }
        sbitenStream.set({
          x: 0,
          y: 0.72,
          z: 0.05,
          scale: [1.4, 1 + 0.1 * Math.sin(time * 20), 1.4],
        });
        steamPuffs.forEach((puff, i) => {
          const rise = (time * 0.3 + i / 3) % 1;
          puff.set({
            x: 0.15 * Math.sin(time + i * 2),
            y: 5.5 + rise * 2,
            z: -1.6,
            scale: (0.4 + rise * 1.1) * Math.min(1, (1 - rise) * 4),
          });
        });
        customers[0].at(0, 0.56, 180).pose(
          poseWithHands(
            {
              torso: [38, 0, 0],
              head: [-14, 0, 0],
              leftLeg: [42, 9],
              rightLeg: [42, 9],
              leftKnee: 74,
              rightKnee: 74,
            },
            mugGrip,
            mirrorHandPose(mugGrip),
          ),
        );
        setBoneOnActor(mug, customers[0], {
          y: 0.4,
          z: 0.53,
        });
        customers[1].at(-1.35, 1.3, -125 + 10 * Math.sin(time * 0.6)).pose({
          ...namedPoses.crossed,
          leftLeg: [6 * Math.sin(time * 5), 4],
          rightLeg: [-6 * Math.sin(time * 5), 4],
        });
        customers[2].at(-2.3, 2.3, -130).pose(
          poseWithHands(
            {
              ...namedPoses.relax,
              head: [-4, 18 * Math.sin(time * 0.8), 0],
            },
            null,
            mirrorHandPose(handPoses.holdCup),
          ),
        );
        sellers[0].at(-5.3, 6.2, -90).pose({
          ...namedPoses.wave,
          rightArm: [150, 24 + 12 * Math.sin(time * 5), 0],
        });
        sellers[1].at(5.3, 6.2, 90).pose(
          poseWithHands(
            {
              ...namedPoses.relax,
              head: [0, 0, 8 * Math.sin(time * 2)],
            },
            null,
            makeHandPose('L', [0.24, 1.42 + 0.03 * Math.sin(time * 3), 0.36], [0, 1, 0.1]),
          ),
        );
        (scene as MarketStage).mittenShopper = mittenShopper;
        mittenShopper.at(3.1, 6.1, -90).pose(
          poseWithHands(
            {
              ...namedPoses.relax,
              head: [12 + 4 * Math.sin(time * 2), 16 + 16 * Math.sin(time * 1.5), 0],
            },
            handPoses.shrugHand,
            {
              handPoint: [0.17, 1.34, 0.36],
              fingerDirection: [-0.1, 1, 0.05],
              palmNormal: [-0.25, 0.1, -1],
              elbowDirection: [0.7, -1, -0.2],
            },
          ),
        );
      },
    };
  },
};

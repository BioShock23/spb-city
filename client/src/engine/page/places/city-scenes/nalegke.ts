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
  STEEL_GREY,
  addPropSet,
  addSceneProp,
  addStretchRod,
  cityScenesState,
  hashNoise,
  headClutchPose,
  holdBetweenHands,
  newspaperGrip,
  rightGripAt,
} from './kit.ts';
import { createCat } from '../scene-props.ts';
import { smoothStepPose } from '../../people/pose-math.ts';
import { blendPoses, makeWalkPose, namedPoses } from '../../people/pose-library.ts';
import { composePose, handPoses } from '../../people/hand-poses.ts';
import { clampUnit, fract, lerp } from '../../../shared/math/scalar.ts';
import type { Scene } from '../scene-engine.ts';
import type { Bone } from '../scene-engine/stage.ts';

export const nalegkeScene: Scene = {
  id: 'nalegke',
  title: 'Налегке на дачу',
  words: ['финляндский вокзал', 'дача', 'бабушка', 'тележка', 'рассада', 'электричка', 'выборгская сторона'],
  x: 2202,
  y: 1793,
  yaw: 194,
  cameraView: [0.3, 9, 0.3, -1, 8],
  clear: 8,
  near: 40,
  size: 30,
  note: 'Финляндский вокзал, пятница. Берём только самое нужное: рассаду, кота, деда.',
  build(scene) {
    const cartBone = scene.bone();
    const sofaBone = scene.bone();
    const wood = linearColor('#8a5a30');
    const woodLight = linearColor('#a8713c');
    const leafGreen = linearColor('#4f9a3a');
    const tomatoRed = linearColor('#d8362a');
    const wheels = [-1.05, 1.05].map((x): [number, Bone] => [
      x,
      addSceneProp(scene, (painter) => {
        for (const z of [-0.62, 0.62]) {
          const tyreRings = [-0.05, 0.05].map((offset) => {
            const ring = [];
            for (let i = 0; i < 14; i++) {
              const angle = (i / 14) * 2 * Math.PI;
              ring.push([Math.cos(angle) * 0.28, Math.sin(angle) * 0.28, z + offset]);
            }
            return ring;
          });
          painter.loft(tyreRings, IRON_BLACK, 1);
          for (let i = 0; i < 3; i++) {
            const angle = (i * Math.PI) / 3;
            addTubePath(
              painter,
              [
                [Math.cos(angle) * 0.24, Math.sin(angle) * 0.24, z * 1.09],
                [-Math.cos(angle) * 0.24, -Math.sin(angle) * 0.24, z * 1.09],
              ],
              0.02,
              STEEL_GREY,
              4,
            );
          }
        }
      }),
    ]);
    scene.mesh(
      {
        bone: cartBone,
      },
      (painter) => {
        painter.box(0, 0.4, 0, 3, 0.09, 1.2, wood);
        painter.box(-0.95, 0.49, 0, 0.95, 1.5, 1, linearColor('#7a4a2a'));
        painter.box(-0.95, 0.55, 0.505, 0.42, 1.36, 0.02, linearColor('#8f5a34'));
        painter.box(-1.18 + 0, 0.55, 0.51, 0.02, 1.36, 0.02, IRON_BLACK);
        for (const side of [-1, 1]) {
          addSphereShape(painter, -0.95 + side * 0.06, 1.2, 0.53, 0.03, linearColor('#d8a13a', 0.1), 6);
        }
        for (const [x, y, z, radius, color] of [
          [-0.1, 0.78, 0.25, 0.34, '#c8b48a'],
          [0.45, 0.76, 0.2, 0.32, '#b8a478'],
          [0.15, 1.2, 0.1, 0.3, '#d8c49a'],
          [-0.1, 0.76, -0.35, 0.32, '#c8b48a'],
          [0.45, 0.76, -0.35, 0.32, '#b8a478'],
        ] as [number, number, number, number, string][]) {
          addSphereShape(painter, x, y, z, radius, linearColor(color), 9, 0.92);
        }
        painter.box(1.1, 0.49, 0, 0.72, 0.5, 1.05, linearColor('#2f6fa8'));
        for (let i = 0; i < 6; i++) {
          const x = 0.85 + (i % 3) * 0.25;
          const z = -0.3 + (i > 1.5 + 1 ? 1 : 0) * 0.55;
          addTubePath(
            painter,
            [
              [x, 0.95, z],
              [x + 0.05 * Math.sin(i), 1.5, z],
              [x + 0.12 * Math.sin(i * 2), 2 + 0.2 * hashNoise(i), z + 0.05],
            ],
            [0.025, 0.03, 0.02],
            leafGreen,
            5,
          );
          for (let i = 0; i < 4; i++) {
            addSphereShape(painter, x + 0.13 * Math.cos(i * 2.2), 1.35 + i * 0.18, z + 0.13 * Math.sin(i * 2.2), 0.12, leafGreen, 6, 0.6);
          }
          if (i % 2) {
            addSphereShape(painter, x + 0.1, 1.6, z + 0.12, 0.075, tomatoRed, 7);
          }
        }
      },
    );
    scene.mesh(
      {
        bone: sofaBone,
      },
      (painter) => {
        painter.box(-0.1, 0, 0, 2.1, 0.3, 0.95, linearColor('#a83a4a'));
        painter.box(-0.1, 0.3, -0.38, 2.1, 0.55, 0.2, linearColor('#8f2f3e'));
        for (const side of [-1, 1]) {
          painter.box(-0.1 + side * 1, 0, 0, 0.2, 0.6, 0.95, linearColor('#8f2f3e'));
        }
        addTubePath(
          painter,
          [
            [-1.8, -0.4, 0.6],
            [1.5, 1.6, 0.45],
          ],
          0.025,
          woodLight,
          5,
        );
        addTubePath(
          painter,
          [
            [-1.8, -0.4, 0.48],
            [1.5, 1.6, 0.33],
          ],
          0.025,
          woodLight,
          5,
        );
        for (let i = 0; i < 8; i++) {
          const t = (i + 0.6) / 8.4;
          painter.box(-1.8 + 3.3 * t, -0.4 + 2 * t - 0.02, 0.535 - 0.15 * t, 0.035, 0.035, 0.14, woodLight);
        }
        addTubePath(
          painter,
          [
            [0.95, 0.55, -0.5],
            [1.05, 2.6, -0.6],
          ],
          0.02,
          linearColor('#e8c21e'),
          5,
        );
        addTubePath(
          painter,
          [
            [0.8, 0.55, -0.5],
            [0.85, 2.6, -0.6],
          ],
          0.02,
          linearColor('#e8c21e'),
          5,
        );
        const hoop = [];
        for (let i = 0; i <= 18; i++) {
          const angle = (i / 18) * 2 * Math.PI;
          hoop.push([-1.35 + Math.cos(angle) * 0.42, 0.85 + Math.sin(angle) * 0.42, 0.45]);
        }
        addTubePath(painter, hoop, 0.035, IRON_BLACK, 6);
        for (let i = 0; i < 6; i++) {
          const angle = (i * Math.PI) / 6;
          addTubePath(
            painter,
            [
              [-1.35 + Math.cos(angle) * 0.4, 0.85 + Math.sin(angle) * 0.4, 0.45],
              [-1.35 - Math.cos(angle) * 0.4, 0.85 - Math.sin(angle) * 0.4, 0.45],
            ],
            0.007,
            STEEL_GREY,
            3,
          );
        }
      },
    );
    addSignPanel(
      scene,
      {
        bone: cartBone,
        x: 0.1,
        y: 0.56,
        z: 0.64,
      },
      2.7,
      0.56,
      'НАЛЕГКЕ',
      {
        background: '#fff6df',
        textColor: '#c8281e',
        edge: '#c8281e',
      },
    );
    const grandpa = scene.man({
      x: 0,
      z: 0,
      pose: 'sit',
      top: '#e8e2d2',
      pants: '#2a4a7a',
      beard: 1,
      hair: '#e4e0d8',
      hat: 'cap',
      hatc: '#f4f4f2',
      solid: false,
      height: 1.74,
    });
    const newspaper = addSceneProp(scene, (painter) => {
      for (const side of [-1, 1]) {
        painter.box(side * 0.2, 0, 0, 0.4, 0.5, 0.012, linearColor('#e8e4d8'));
      }
      for (let i = 0; i < 5; i++) {
        for (const side of [-1, 1]) {
          painter.box(side * 0.2, 0.06 + i * 0.08, 0.008, 0.32, 0.03, 0.004, linearColor('#6a6a68'));
        }
      }
    });
    const cat = createCat(
      scene,
      {
        x: 0,
        z: 0,
        scale: 0.95,
        a: 20,
      },
      '#3a3a3e',
    );
    const lampshade = addSceneProp(scene, (painter) => {
      painter.cylinder(
        0,
        0,
        0,
        [
          [0.03, -0.1],
          [0.03, 0],
          [0.24, 0.02],
          [0.13, 0.3],
          [0, 0.3],
        ],
        linearColor('#f2c21a'),
        12,
      );
    });
    const samovar = addSceneProp(scene, (painter) => {
      painter.cylinder(
        0,
        -0.25,
        0,
        [
          [0.12, 0],
          [0.09, 0.05],
          [0.17, 0.16],
          [0.18, 0.32],
          [0.13, 0.46],
          [0.07, 0.5],
          [0, 0.56],
        ],
        linearColor('#d8a13a', 0.1),
        12,
      );
    });
    const granny = scene.man({
      x: -3,
      z: 0.3,
      a: -90,
      isFemale: 1,
      height: 1.52,
      top: '#7a5aa8',
      coat: 1,
      skirt: 2,
      skirtc: '#4a3a5a',
      hat: 'hood',
      hatc: '#e0503a',
      fat: 0.5,
      legs: '#8a7a6a',
    });
    const strongGuy = scene.man({
      x: -4,
      z: 1,
      a: 90,
      rightHandPose: 1,
      leftHandPose: 1,
      height: 1.92,
      top: '#17181c',
      sleeve: 0,
      pants: '#2f5a8a',
      hair: '#2a1a12',
      fat: 0.35,
    });
    const towRope = addStretchRod(scene, linearColor('#c8281e'), 0.02);
    const sweatDrops = addPropSet(scene, 8, (painter) => addSphereShape(painter, 0, 0, 0, 0.05, linearColor('#9cc6d8', 0.1), 5));
    const helpBubble = createThoughtSign(scene, 'Бабуль, помогу!', 2.5);
    const strainBubble = createThoughtSign(scene, 'Ннн-ы-ы-ы!', 2.2);
    const mindBackBubble = createThoughtSign(scene, 'Ты спину-то береги', 2.9);
    const arrivedBubble = createThoughtSign(scene, 'Приехали?', 2);
    const readBubble = createThoughtSign(scene, 'Нет. Читай', 2);
    return {
      tick(sceneTime: number, dt: number) {
        cityScenesState.sceneFrameDt = dt || 0.016;
        sceneTime = loopTime(sceneTime, 24);
        const time = Math.max(0, sceneTime);
        const storyTime = time < 10 ? time : time + 3;
        const arrival = smoothStepPose(storyTime, 0, 2.6);
        const departTime = storyTime > 17.4 ? storyTime - 17.4 : 0;
        let cartX = lerp(8.5, 1.4, arrival);
        if (departTime) {
          cartX = 1.4 - (departTime < 1 ? 0.5 * departTime * departTime : departTime - 0.5) * 1.25;
        }
        const tremble = storyTime > 7 && storyTime < 13.2 ? Math.sin(storyTime * 31) * 0.012 : 0;
        const isRolling = storyTime < 2.6 || departTime;
        if (storyTime > 25.4) {
          cartX = lerp(14, 8.5, smoothStepPose(storyTime, 25.4, 27) * 0 + clampUnit((storyTime - 25.4) / 1.6));
        }
        const wheelAngle = -(cartX - 1.4) / 0.28 / DEGREE;
        const sway =
          (isRolling ? 2.6 * Math.sin(storyTime * 5) : 0) +
          (tremble ? 0.6 * Math.sin(storyTime * 31) : 0) +
          3 * rampUpDown(storyTime, 2.5, 2.7, 2.8, 3.8) * Math.sin(storyTime * 9);
        cartBone.set({
          x: cartX + tremble,
          y: isRolling ? 0.012 * Math.sin(storyTime * 17) : 0,
          z: 0,
          roll: sway * 0.25,
        });
        for (const [wheelOffset, wheel] of wheels) {
          wheel.set({
            x: cartX + wheelOffset,
            y: 0.28,
            z: 0,
            roll: wheelAngle,
          });
        }
        const sofaY = 1.98;
        const sofaPlacement = {
          x: cartX + tremble,
          y: sofaY,
          z: 0,
          roll: sway,
        };
        sofaBone.set(sofaPlacement);
        const tilt = sway * DEGREE;
        const pointOnSofa = (dx: number, dy: number) => [
          cartX + tremble + dx * Math.cos(tilt) - dy * Math.sin(tilt),
          sofaY + dx * Math.sin(tilt) + dy * Math.cos(tilt),
        ];
        let point = pointOnSofa(-0.1, -0.15);
        grandpa.at(point[0], 0.05, 0);
        grandpa.y = point[1];
        const isGrandpaLooking = storyTime > 13 && storyTime < 16;
        grandpa.pose({
          ...namedPoses.sit,
          dy: -0.38,
          roll: -sway * 0.6,
          rightGrip: newspaperGrip,
          leftGrip: handPoses.toLeftHand(newspaperGrip),
          head: [isRolling || tremble ? 6 : isGrandpaLooking ? -6 : 14, departTime ? 0 : 8 * Math.sin(storyTime * 0.6), 0],
        });
        holdBetweenHands(grandpa, newspaper, sway * 0.6);
        point = pointOnSofa(0.72, 0.3);
        cat.set(
          {
            x: point[0],
            y: point[1],
            z: 0.1,
          },
          20 * Math.sin(storyTime * 0.9),
          22 * Math.sin(storyTime * 2),
          tremble ? 8 : 0,
        );
        point = pointOnSofa(-0.78, 1.05);
        lampshade.set({
          x: point[0],
          y: point[1] - 0.05,
          z: -0.28,
          roll: sway * 2,
        });
        point = pointOnSofa(0.95, 0.86);
        samovar.set({
          x: point[0] - 0,
          y: point[1],
          z: -0.3,
          roll: sway * 1.6,
        });
        const grannyX = isRolling
          ? cartX - 2.5
          : lerp(cartX - 2.5, -3, smoothStepPose(storyTime, 4.4, 5.6) * (1 - smoothStepPose(storyTime, 14, 15.6)));
        const grannyZ = lerp(0.15, 1.5, smoothStepPose(storyTime, 4.2, 5.4) * (1 - smoothStepPose(storyTime, 14.2, 15.8)));
        const isGrannySteppingAside = (storyTime > 4.2 && storyTime < 5.6) || (storyTime > 14 && storyTime < 15.8);
        granny
          .at(
            grannyX,
            grannyZ,
            isRolling ? -90 : isGrannySteppingAside ? (storyTime < 8 ? -20 : 150) : storyTime > 5.6 && storyTime < 14 ? 70 : -90,
          )
          .pose(
            isRolling
              ? {
                  ...makeWalkPose(cartX / 1.05, 0.9, {
                    torso: [20, 0, 0],
                    rightArm: [-46, 8, 0],
                    rightElbow: 6,
                    leftArm: [20, 10, 0],
                    leftElbow: 50,
                    head: [-6, 0, 0],
                  }),
                }
              : isGrannySteppingAside
                ? makeWalkPose(storyTime * 1.4, 0.7)
                : storyTime > 5.6 && storyTime < 14
                  ? {
                      ...namedPoses.belt,
                      head: [storyTime > 10 ? -12 : 0, 0, 0],
                    }
                  : {
                      ...namedPoses.relax,
                      rightArm: [-46, 8, 0],
                    },
          );
        const unusedTime = storyTime - 3;
        const guyApproach = smoothStepPose(storyTime, 3, 5.6);
        const guyX = lerp(-6.5, -1.1, guyApproach);
        const guyZ = lerp(1.6, 0.25, guyApproach);
        if (storyTime < 5.6) {
          strongGuy.at(guyX, guyZ, 90).pose(storyTime > 3 ? makeWalkPose((guyX + 6.5) / 1.5, 1) : namedPoses.belt);
        } else if (storyTime < 13.2) {
          const heave = smoothStepPose(storyTime, 6.6, 7.2);
          strongGuy.at(-1.1 - 0.25 * heave, 0.2, lerp(90, -90, 0) + 0).pose(
            blendPoses(
              composePose('relax', rightGripAt(-0.04, 1.12, 0.42), handPoses.toLeftHand(rightGripAt(-0.04, 1.12, 0.32))),
              {
                tilt: -34 + 1.4 * Math.sin(storyTime * 31),
                rightGrip: rightGripAt(-0.03, 1.26, 0.53),
                leftGrip: handPoses.toLeftHand(rightGripAt(-0.03, 1.26, 0.41)),
                torso: [8, 0, 0],
                leftLeg: [42 + ((storyTime * 3) % 1 > 0.5 ? 6 : 0), 6],
                rightLeg: [24, 6],
                leftKnee: 24,
                rightKnee: 16,
                head: [-24, 0, 3 * Math.sin(storyTime * 31)],
                free: 0,
              },
              heave,
            ),
          );
        } else if (storyTime < 16.6) {
          const collapse = smoothStepPose(storyTime, 13.2, 13.6);
          strongGuy.at(-1.5, 0.25, 90);
          strongGuy.pose(
            blendPoses(
              {
                ...namedPoses.relax,
                tilt: -30,
              },
              {
                ...namedPoses.sit,
                dy: -0.8,
                leftLeg: [84, 12],
                rightLeg: [84, 12],
                leftKnee: 14,
                rightKnee: 14,
                leftArm: [-24, 26, 0],
                rightArm: [-24, 26, 0],
                leftElbow: 8,
                rightElbow: 8,
                head: [-14 + 6 * Math.sin(storyTime * 5), 0, 0],
              },
              collapse,
            ),
          );
        } else {
          const riseFromSit = smoothStepPose(storyTime, 16.6, 17.4);
          const walkAway = smoothStepPose(storyTime, 17.2, 19.6);
          strongGuy.at(
            lerp(-1.5, 3.7, walkAway),
            lerp(0.25, 1.75, smoothStepPose(storyTime, 16.8, 18.2)),
            storyTime < 19.5 ? 90 : lerp(90, -50, smoothStepPose(storyTime, 19.4, 19.9)),
          );
          if (storyTime < 22) {
            strongGuy.pose(
              blendPoses(
                {
                  ...namedPoses.sit,
                  dy: -0.8,
                  leftLeg: [84, 12],
                  rightLeg: [84, 12],
                  leftKnee: 14,
                  rightKnee: 14,
                },
                storyTime < 19.5
                  ? makeWalkPose(storyTime * 1.45, 0.95)
                  : {
                      ...headClutchPose,
                      torso: [0, 0, 0],
                    },
                riseFromSit,
              ),
            );
          } else {
            strongGuy.at(3.7 - (storyTime - 22) * 2.05, 1.75, -90);
            strongGuy.pose(
              makeWalkPose(storyTime * 1.35, 0.9, {
                ...namedPoses.relax,
                head: [24, 0, 0],
                torso: [14, 0, 0],
              }),
            );
          }
        }
        const grannyHand = granny.hand('R');
        const guyHand = strongGuy.hand('R');
        if (isRolling || storyTime > 15.8) {
          towRope.set([grannyHand.x, grannyHand.y, grannyHand.z], [cartX - 1.5, 0.46, 0]);
        } else if (storyTime > 6 && storyTime < 13.2) {
          towRope.set([guyHand.x, guyHand.y, guyHand.z], [cartX - 1.5, 0.46, 0]);
        } else {
          towRope.set([cartX - 1.5, 0.46, 0], [cartX - 2.1, 0.05, 0.1]);
        }
        sweatDrops.forEach((drop, i) => {
          const progress = fract(storyTime * 1.5 + i / 8);
          const headPos = strongGuy.head();
          const angle = i * 2.4;
          drop.set(
            storyTime > 7.4 && storyTime < 13.2
              ? {
                  x: headPos.x + Math.cos(angle) * (0.15 + progress * 0.5),
                  y: headPos.y + 0.1 + progress * 0.5 - progress * progress * 0.9,
                  z: headPos.z + Math.sin(angle) * (0.15 + progress * 0.4),
                  scale: 1 - progress * 0.6,
                }
              : HIDDEN_PLACE,
          );
        });
        helpBubble.show(-2.3, 2.25, 0.7, 1.15 * rampUpDown(storyTime, 5, 5.3, 6.8, 7));
        strainBubble.show(-2.5, 2, 0.6, 1.2 * rampUpDown(storyTime, 7.2, 7.5, 9.7, 9.95));
        mindBackBubble.show(
          -2.9,
          1.95,
          1.5,
          rampUpDown(storyTime, 11.6, 11.9, 14.2, 14.5) * 0 + rampUpDown(storyTime, 13.4, 13.7, 16, 16.3),
        );
        arrivedBubble.show(cartX - 1.2, 3.95, 0.2, rampUpDown(storyTime, 17.8, 18.1, 20, 20.3));
        readBubble.show(grannyX, 1.95, 0.3, rampUpDown(storyTime, 20, 20.3, 22.6, 22.9));
      },
    };
  },
};

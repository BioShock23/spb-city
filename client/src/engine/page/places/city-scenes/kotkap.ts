import { createCat } from '../scene-props.ts';
import {
  DEGREE,
  HIDDEN_PLACE,
  addSphereShape,
  addTubePath,
  createThoughtSign,
  ellipseRing,
  linearColor,
  loopTime,
  rampUpDown,
} from '../scene-kit.ts';
import {
  IRON_BLACK,
  PAINT_WHITE,
  addPropSet,
  addSceneProp,
  addStretchRod,
  cityScenesState,
  clapPose,
  coverEarsPose,
  hashNoise,
  rightGripAt,
} from './kit.ts';
import { smoothStepPose } from '../../people/pose-math.ts';
import { composePose, handPoses } from '../../people/hand-poses.ts';
import { makeWalkPose, namedPoses } from '../../people/pose-library.ts';
import { lerp } from '../../../shared/math/scalar.ts';
import type { Scene } from '../scene-engine.ts';

export const kotkapScene: Scene = {
  id: 'kotkap',
  title: 'Холостой с «Авроры»',
  words: ['аврора', 'кот', 'капитан', 'выстрел', 'пушка', 'конфетти', 'петроградская набережная'],
  x: 1177.4,
  y: 1853,
  yaw: 212,
  cameraView: [-0.4, 8.6, 0.2, -1, 3],
  clear: 7,
  note: 'Команду на «Авроре» несколько раз меняли. Кот остался и дослужился до капитана.',
  build(scene) {
    const captainCat = createCat(
      scene,
      {
        x: -2.5,
        y: 0.62,
        z: -0.2,
        scale: 2.1,
        a: 35,
      },
      '#8a8f96',
      {
        belly: '#f4f4f2',
      },
    );
    scene.mesh(
      {
        bone: captainCat.headBone,
      },
      (painter) => {
        painter.loft(
          [
            ellipseRing(0.17, 0, -0.01, 0.1, 0.1, 14),
            ellipseRing(0.2, 0, -0.01, 0.105, 0.105, 14),
            ellipseRing(0.24, 0, 0, 0.15, 0.15, 14),
            ellipseRing(0.265, 0, -0.01, 0.12, 0.12, 14),
            ellipseRing(0.275, 0, -0.01, 0.02, 0.02, 14),
          ],
          linearColor('#f4f4f2'),
          1,
        );
        painter.loft(
          [ellipseRing(0.168, 0, -0.01, 0.107, 0.107, 14), ellipseRing(0.2, 0, -0.01, 0.108, 0.108, 14)],
          linearColor('#17213f'),
        );
        painter.box(0, 0.165, 0.12, 0.13, 0.012, 0.08, linearColor('#101218', 0.1), 0.6);
        painter.box(0, 0.19, 0.1, 0.03, 0.03, 0.012, linearColor('#e8b21e', 0.1));
      },
    );
    scene.mesh(
      {
        bone: captainCat.b,
      },
      (painter) => {
        painter.loft(
          [
            ellipseRing(0.1, 0, -0.03, 0.2, 0.21, 14),
            ellipseRing(0.24, 0, -0.03, 0.195, 0.2, 14),
            ellipseRing(0.4, 0, -0.03, 0.15, 0.15, 14),
            ellipseRing(0.5, 0, -0.02, 0.105, 0.1, 14),
          ],
          linearColor('#1b2747'),
        );
        for (let i = 0; i < 3; i++) {
          addSphereShape(painter, 0, 0.17 + i * 0.09, 0.175 - i * 0.02, 0.018, linearColor('#e8b21e', 0.1), 6);
        }
      },
    );
    scene.mesh(
      {
        x: -2.5,
        z: -0.2,
      },
      (painter) => {
        painter.box(0, 0, 0, 0.95, 0.62, 0.8, linearColor('#8a5a30'));
        for (const y of [0.08, 0.36]) {
          painter.box(0, y, 0.405, 0.97, 0.1, 0.02, linearColor('#6a4220'));
        }
      },
    );
    const sabre = addSceneProp(scene, (painter) => {
      painter.box(0, 0, 0, 0.035, 0.95, 0.012, linearColor('#dfe6ea', 0.1));
      painter.box(0, -0.04, 0, 0.16, 0.04, 0.05, linearColor('#e8b21e', 0.1));
      painter.cylinder(
        0,
        -0.2,
        0,
        [
          [0.025, 0],
          [0.025, 0.17],
        ],
        IRON_BLACK,
        6,
      );
    });
    const cannonBone = scene.bone();
    scene.mesh(
      {
        bone: cannonBone,
      },
      (painter) => {
        const brass = linearColor('#59645f', 0.1);
        const wood = linearColor('#7a4e28');
        addTubePath(
          painter,
          [
            [-0.75, 0.82, 0],
            [-0.6, 0.84, 0],
            [-0.2, 0.97, 0],
            [0.6, 1.23, 0],
            [1.2, 1.43, 0],
            [1.28, 1.455, 0],
          ],
          [0.05, 0.22, 0.2, 0.16, 0.14, 0.18],
          linearColor('#3f4a48', 0.1),
          14,
        );
        addTubePath(
          painter,
          [
            [1.27, 1.452, 0],
            [1.31, 1.465, 0],
          ],
          0.12,
          IRON_BLACK,
          12,
        );
        addSphereShape(painter, -0.8, 0.82, 0, 0.08, brass, 8);
        for (const side of [-1, 1]) {
          painter.loft(
            [
              [-0.85, 0.12],
              [-0.85, 0.4],
              [-0.1, 0.98],
              [0.35, 0.98],
              [0.55, 0.3],
              [0.55, 0.12],
            ]
              .map(([x, y]) => [
                [x, y, side * 0.24 - 0.05],
                [x, y, side * 0.24 + 0.05],
              ])
              .reduce(
                (cheekSides, [leftPoint, rightPoint]) => {
                  cheekSides[0].push(leftPoint);
                  cheekSides[1].push(rightPoint);
                  return cheekSides;
                },
                [[], []] as number[][][],
              ),
            wood,
            1,
          );
          for (const wheelX of [-0.6, 0.4]) {
            const wheelRings = [-0.05, 0.05].map((z) => {
              const ring = [];
              for (let i = 0; i < 14; i++) {
                const angle = (i / 14) * 2 * Math.PI;
                ring.push([wheelX + Math.cos(angle) * 0.2, 0.2 + Math.sin(angle) * 0.2, side * 0.36 + z]);
              }
              return ring;
            });
            painter.loft(wheelRings, linearColor('#5a3a1c'), 1);
          }
        }
        painter.box(-0.1, 0.3, 0, 1.2, 0.1, 0.42, wood);
      },
    );
    const catPaw = addStretchRod(scene, linearColor('#8a8f96'), 0.085, 8);
    const gunner = scene.man({
      x: -1.1,
      z: -1,
      a: 60,
      rightHandPose: 1,
      top: '#f4f4f2',
      pants: '#1b2747',
      hat: 'beanie',
      hatc: '#17213f',
    });
    scene.mesh(
      {
        man: gunner,
        hold: 'back',
      },
      (painter) => painter.box(0, 0.02, -0.03, 0.36, 0.24, 0.03, linearColor('#1b2747')),
    );
    const linstock = addSceneProp(scene, (painter) => {
      painter.cylinder(
        0,
        -0.35,
        0,
        [
          [0.025, 0],
          [0.03, 0.7],
        ],
        linearColor('#7a5232'),
        6,
      );
      addSphereShape(painter, 0, 0.42, 0, 0.09, [1, 0.45, 0.08, 0.95], 8, 1.5);
    });
    const cleanBystander = scene.man({
      x: 3,
      z: 0.5,
      a: -110,
      top: '#3fae9a',
      pants: '#c9b48a',
      hair: '#8a5a2a',
      fat: 0.4,
    });
    const sootyBystander = scene.man({
      x: 3,
      z: 0.5,
      a: -60,
      top: '#0e0e10',
      pants: '#0e0e10',
      skin: '#141416',
      hair: '#0a0a0a',
      shoes: '#0a0a0a',
      wear: 'knit',
      fat: 0.4,
      solid: false,
    });
    const woman = scene.man({
      x: 4.3,
      z: -0.5,
      a: -80,
      isFemale: 1,
      long: 1,
      top: '#e8608a',
      skirt: 1,
      hair: '#d8a83a',
    });
    scene.mesh(
      {
        man: sootyBystander,
        hold: 'head',
      },
      (painter) => {
        for (const side of [-1, 1]) {
          addSphereShape(painter, side * 0.031, -0.005, 0.098, 0.019, PAINT_WHITE, 6);
        }
        for (let i = 0; i < 9; i++) {
          addTubePath(
            painter,
            [
              [(i - 4) * 0.018, 0.08, -0.01],
              [(i - 4) * 0.05, 0.24 + 0.03 * (i % 2), -0.04],
            ],
            [0.02, 0.004],
            IRON_BLACK,
            4,
          );
        }
      },
    );
    const confetti = addPropSet(scene, 72, (painter, i: number) =>
      painter.box(0, 0, 0, 0.13, 0.012, 0.09, [
        ...scene.color(['#e0304a', '#f2c21a', '#2f8fd8', '#3fae5a', '#ff7ac0', '#ffffff'][i % 6]),
        0.7,
      ]),
    );
    const gunSmoke = addPropSet(scene, 16, (painter) => addSphereShape(painter, 0, 0, 0, 0.34, linearColor('#e8e6e2'), 9));
    const muzzleFlash = addSceneProp(scene, (painter) => {
      for (let i = 0; i < 9; i++) {
        const angle = (i / 9) * 2 * Math.PI;
        addTubePath(
          painter,
          [
            [0, 0, 0],
            [0.35, Math.cos(angle) * 0.16, Math.sin(angle) * 0.16],
            [0.95, Math.cos(angle) * 0.5, Math.sin(angle) * 0.5],
          ],
          [0.12, 0.16, 0.01],
          [1, 0.62, 0.12, 0.95],
          5,
        );
      }
      addSphereShape(painter, 0.12, 0, 0, 0.24, [1, 0.95, 0.6, 0.95], 8);
    });
    const loadBubble = createThoughtSign(scene, 'Заряжай!', 1.9);
    const fireBubble = createThoughtSign(scene, 'ПЛИ!', 1.5);
    const blankBubble = createThoughtSign(scene, 'Холостой', 1.9);
    const meowBubble = createThoughtSign(scene, 'Мур. Отбой', 2);
    const shotTime = 7;
    return {
      tick(sceneTime: number, dt: number) {
        cityScenesState.sceneFrameDt = dt || 0.016;
        sceneTime = loopTime(sceneTime, 23);
        const time = Math.max(0, sceneTime);
        const sinceShot = time - shotTime;
        const barrelElevation = 20.6 * DEGREE;
        const recoil = sinceShot > 0 ? 1.05 * (1 - Math.exp(-sinceShot * 9)) * (1 - smoothStepPose(time, 17, 20)) : 0;
        const cannonHop = sinceShot > 0 && sinceShot < 0.4 ? 0.12 * Math.sin((sinceShot / 0.4) * Math.PI) : 0;
        cannonBone.set({
          x: -recoil,
          y: cannonHop * 0.6,
          roll: sinceShot > 0 ? 9 * Math.exp(-sinceShot * 3) * Math.cos(sinceShot * 13) : 0,
        });
        const pawRaise = time > 4.6 && time < shotTime + 0.15 ? smoothStepPose(time, 4.6, 5.2) : ((time < shotTime + 0.15) as boolean, 0);
        const pawDrop = sinceShot > 0 ? 1 - Math.min(1, sinceShot * 7) : 1;
        const sabreAngle = lerp(20, -28, pawRaise * pawDrop);
        captainCat.set(
          {
            y: 0.62 + (sinceShot > 0 && sinceShot < 0.5 ? 0.35 * Math.sin((sinceShot / 0.5) * Math.PI) : 0),
            a: sinceShot > 4 ? 10 : 35,
          },
          time < 4 ? 22 * Math.sin(time * 1.4) : 0,
          16 * Math.sin(time * 2.4),
          sinceShot > 0.3 && sinceShot < 3 ? 14 : 0,
        );
        {
          const unusedAngle = 35 * DEGREE;
          const sabreX = -1.86;
          const sabreY = lerp(1.25, 1.75, pawRaise * pawDrop);
          const sabreZ = 0.12;
          const catJump = sinceShot > 0 && sinceShot < 0.5 ? 0.35 * Math.sin((sinceShot / 0.5) * Math.PI) : 0;
          sabre.set({
            x: sabreX,
            y: sabreY + catJump,
            z: sabreZ,
            roll: pawRaise * pawDrop > 0.05 ? lerp(-50, -6, pawRaise * pawDrop) : -50,
            scale: 1.25,
          });
          catPaw.set([-2.28, 1.42 + catJump, 0], [sabreX, sabreY + catJump, sabreZ]);
        }
        const gunnerLean = smoothStepPose(time, 5.4, 6.6) * (1 - smoothStepPose(time, shotTime, shotTime + 0.3));
        gunner.at(lerp(-0.9, -1.5, sinceShot > 0 ? Math.min(1, sinceShot * 3) * (1 - smoothStepPose(time, 17, 20)) : 0), -1.05, 80).pose(
          sinceShot > 0 && sinceShot < 4
            ? coverEarsPose
            : time > 4.4 && time < shotTime
              ? {
                  ...composePose(
                    'relax',
                    rightGripAt(-0.22, 1.22 + 0.12 * (1 - gunnerLean), 0.46),
                    handPoses.toLeftHand(handPoses.handOverEar),
                  ),
                  torso: [14, 0, 0],
                  leftLeg: [18, 4],
                  rightLeg: [-14, 4],
                }
              : composePose('relax', rightGripAt(-0.3, 1.18, 0.32)),
        );
        const hand = gunner.hand('R');
        linstock.set({
          x: hand.x,
          y: hand.y + 0.1,
          z: hand.z,
          roll: -30 * gunnerLean - 10,
          pitch: 10,
        });
        const isAfterShot = sinceShot > 0.05 && time < 21.6;
        const approach = smoothStepPose(time, 2, 3.4);
        cleanBystander.at(lerp(4.3, 2.15, approach), lerp(0.9, 0.25, approach), -100).pose(
          time < 2 || time > 21.6
            ? makeWalkPose(time * 0, 1)
            : {
                ...namedPoses.relax,
                torso: [10 + 6 * Math.sin(time * 2), 0, 0],
                head: [-4, 0, 0],
                rightGrip: handPoses.handBehindBack,
                leftGrip: handPoses.toLeftHand(handPoses.handBehindBack),
              },
        );
        if (isAfterShot) {
          for (let boneIndex = 0; boneIndex < 15; boneIndex++) {
            cleanBystander.b.set(boneIndex, cleanBystander.boneMatrices[boneIndex].clone().multiplyScalar(1).setPosition(0, -40, 0));
          }
          sootyBystander.at(2.15, 0.25, -60 + 50 * smoothStepPose(time, 10, 10.8)).pose(
            sinceShot < 2
              ? {
                  ...namedPoses.stand,
                  leftArm: [4, 26, 0],
                  rightArm: [4, 26, 0],
                }
              : {
                  ...namedPoses.relax,
                  head: [0, 16 * Math.sin(time * 1.3), 0],
                },
          );
        } else {
          sootyBystander.at(2.15, 0.25, 0).pose('stand');
          for (let boneIndex = 0; boneIndex < 15; boneIndex++) {
            sootyBystander.b.set(boneIndex, sootyBystander.boneMatrices[boneIndex].clone().setPosition(0, -40, 0));
          }
        }
        woman
          .at(4.3, -0.5, -80)
          .pose(
            sinceShot > 0 && sinceShot < 2.5
              ? coverEarsPose
              : sinceShot > 2.5 && time < 18
                ? clapPose(time * 10)
                : composePose('crossed', handPoses.handOnChin),
          );
        const muzzleX = 1.32;
        const muzzleY = 1.46;
        muzzleFlash.set(
          sinceShot > 0 && sinceShot < 0.16
            ? {
                x: muzzleX - recoil,
                y: muzzleY,
                roll: 20,
                scale: 1 + sinceShot * 7,
              }
            : HIDDEN_PLACE,
        );
        gunSmoke.forEach((puff, i) => {
          const puffAge = sinceShot - i * 0.012;
          const speed = 3.2 + hashNoise(i) * 3.4;
          const travel = 1 - Math.exp(-puffAge * 2.2);
          puff.set(
            puffAge > 0 && puffAge < 3.6
              ? {
                  x: muzzleX + Math.cos(barrelElevation) * speed * travel * 0.7 + (hashNoise(i, 2) - 0.5) * travel * 1.3,
                  y: muzzleY + Math.sin(barrelElevation) * speed * travel * 0.7 + (hashNoise(i, 3) - 0.4) * travel + puffAge * 0.25,
                  z: (hashNoise(i, 4) - 0.5) * travel * 1.7,
                  scale: (0.35 + travel * 1.35) * (1 - smoothStepPose(puffAge, 1, 2.8)) + 0.001,
                }
              : HIDDEN_PLACE,
          );
        });
        confetti.forEach((piece, i) => {
          const speed = 7 + hashNoise(i) * 6;
          const angle = barrelElevation + (hashNoise(i, 2) - 0.35) * 0.9;
          const spread = (hashNoise(i, 3) - 0.5) * 1.1;
          const travel = (1 - Math.exp(-sinceShot * 1.3)) / 1.3;
          const x = muzzleX + Math.cos(angle) * speed * travel;
          const fallY =
            muzzleY + Math.sin(angle) * speed * travel * 1.25 - 1.05 * Math.max(0, sinceShot - 0.6) * (0.8 + hashNoise(i, 4) * 0.5);
          const y = Math.max(0.02, fallY);
          piece.set(
            sinceShot > 0 && time < 21.8
              ? {
                  x: x + (y > 0.03 ? 0.2 * Math.sin(sinceShot * 3 + i) : 0.2 * Math.sin(i)),
                  y,
                  z: spread * speed * travel,
                  a: i * 50 + (y > 0.03 ? sinceShot * 200 : 0),
                  pitch: y > 0.03 ? sinceShot * (200 + i * 9) : 0,
                  roll: y > 0.03 ? 30 * Math.sin(sinceShot * 5 + i) : 0,
                  scale: time > 20.6 ? 1 - smoothStepPose(time, 20.6, 21.8) + 0.001 : 1.25,
                }
              : HIDDEN_PLACE,
          );
        });
        loadBubble.show(-2.4, 2.75, 0, rampUpDown(time, 0.8, 1.1, 3.4, 3.7));
        fireBubble.show(-2.4, 2.75, 0, rampUpDown(time, 5.6, 5.8, 7.6, 7.9));
        blankBubble.show(2.1, 2.35, 0.3, rampUpDown(time, 11, 11.3, 14.4, 14.7));
        meowBubble.show(-2.4, 2.75, 0, rampUpDown(time, 15.6, 15.9, 18.6, 18.9));
      },
    };
  },
};

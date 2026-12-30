import {
  addAirBone,
  addPaintedBone,
  addTaperedTube,
  createOnceTrigger,
  createSpeechSign,
  gripOnShaft,
  hashBySeed,
  lerpColor,
  loftRings,
  playSceneSound,
  poseMatrix,
  setBoneFade,
  viewpointToward,
} from '../giant-scene-kit.ts';
import { DEGREE, HIDDEN_PLACE, addSphereShape, addTubePath, linearColor, rampUpDown, yawToPlayer } from '../scene-kit.ts';
import { smoothStepPose } from '../../people/pose-math.ts';
import { composePose, handPoses } from '../../people/hand-poses.ts';
import { blendPoses, namedPoses } from '../../people/pose-library.ts';
import { Vector3 } from 'three';
import { fract, lerp } from '../../../shared/math/scalar.ts';
import { vectorLength } from '../../../shared/math/vector-length.ts';
import type { Scene } from '../scene-engine.ts';

export const dachaScene: Scene = {
  id: 'dacha',
  title: 'Дача на воздушном шаре',
  words: 'дача воздушный шар таврический сад огурцы теплица бабушка грядки',
  x: 3410,
  y: 905,
  yaw: 215,
  z: 0,
  see: 1300,
  near: 620,
  r: 210,
  size: 75,
  lastShadowCascade: 1,
  refl: 0,
  from: viewpointToward(3342, 806, 3410, 905, 20),
  note: 'До дачи два часа в пробке. Одни продают участок, другие отвязывают',
  build(scene) {
    const once = createOnceTrigger();
    const wickerColor = linearColor('#a8763f');
    const rootColor = linearColor('#7a5028');
    const roofRed = linearColor('#c4392a');
    const grassGreen = linearColor('#3f7a34');
    const islandBone = scene.bone();
    const balloonBone = scene.bone();
    const stripeColors = ['#c4121a', '#f2c21c', '#2f5bb7', '#f4f2ea', '#2f8a5a', '#e8701a'].map((hex) => linearColor(hex).slice(0, 3));
    scene.mesh(
      {
        bone: balloonBone,
      },
      (balloonBuilder) => {
        const balloonProfile = [
          [19.5, 2.2],
          [20.5, 2.9],
          [24, 5.6],
          [28.5, 9],
          [33.5, 12],
          [38.5, 13.8],
          [43.5, 14],
          [48, 12.4],
          [51.5, 9.2],
          [53.8, 5],
          [54.6, 0.3],
        ];
        for (let goreIndex = 0; goreIndex < 24; goreIndex++) {
          const goreColumns = balloonProfile.map(([profileY, profileRadius]) =>
            [0, 1, 2].map((column) => {
              const angle = ((goreIndex + column / 2) / 24) * 2 * Math.PI;
              const puff = 1 + (column == 1 ? 0.045 : 0);
              return [Math.cos(angle) * profileRadius * puff, profileY, Math.sin(angle) * profileRadius * puff];
            }),
          );
          const goreVertices: number[][] = [];
          goreColumns.forEach((row, rowIndex) => {
            goreVertices.push(
              row.map((point, columnIndex) => {
                const vertexAngle = ((goreIndex + columnIndex / 2) / 24) * 2 * Math.PI;
                const nextProfile = balloonProfile[Math.min(balloonProfile.length - 1, rowIndex + 1)];
                const prevProfile = balloonProfile[Math.max(0, rowIndex - 1)];
                const riseY = nextProfile[0] - prevProfile[0];
                const runRadius = prevProfile[1] - nextProfile[1];
                const normalLength = vectorLength(riseY, runRadius);
                const angleTilt = (columnIndex - 1) * 0.3;
                return balloonBuilder.addVertex(
                  point,
                  [
                    (Math.cos(vertexAngle + angleTilt) * riseY) / normalLength,
                    runRadius / normalLength,
                    (Math.sin(vertexAngle + angleTilt) * riseY) / normalLength,
                  ],
                  [...stripeColors[(goreIndex + Math.floor(rowIndex / 2) * 2) % 6], 0.05],
                );
              }),
            );
          });
          for (let quadRow = 0; quadRow < balloonProfile.length - 1; quadRow++) {
            for (let quadColumn = 0; quadColumn < 2; quadColumn++) {
              balloonBuilder.indices.push(
                goreVertices[quadRow][quadColumn],
                goreVertices[quadRow][quadColumn + 1],
                goreVertices[quadRow + 1][quadColumn + 1],
                goreVertices[quadRow][quadColumn],
                goreVertices[quadRow + 1][quadColumn + 1],
                goreVertices[quadRow + 1][quadColumn],
              );
            }
          }
        }
        for (let ropeIndex = 0; ropeIndex < 8; ropeIndex++) {
          const ropeAngle = ((ropeIndex + 0.5) / 8) * 2 * Math.PI;
          const ropeCos = Math.cos(ropeAngle);
          const ropeSin = Math.sin(ropeAngle);
          addTubePath(
            balloonBuilder,
            [
              [ropeCos * 8.5, 1.2, ropeSin * 6.4],
              [ropeCos * 5.6, 11, ropeSin * 4.6],
              [ropeCos * 2.4, 20, ropeSin * 2.4],
            ],
            0.09,
            linearColor('#5a4a30'),
            4,
          );
        }
      },
    );
    scene.mesh(
      {
        bone: islandBone,
      },
      (islandBuilder) => {
        const islandRing = (ringY: number, ringScale: number) => {
          const ring = [];
          for (let i = 0; i < 20; i++) {
            const angle = (i / 20) * 2 * Math.PI;
            const jag = 1 + 0.07 * Math.sin(i * 2.7);
            ring.push([Math.cos(angle) * 11 * jag * ringScale, ringY, Math.sin(angle) * 8 * jag * ringScale]);
          }
          return ring;
        };
        loftRings(
          islandBuilder,
          [
            islandRing(0, 1),
            islandRing(-1, 1),
            islandRing(-2.6, 0.8),
            islandRing(-4.6, 0.5),
            islandRing(-6.4, 0.2),
            islandRing(-7.2, 0.02),
          ],
          (share, angle: number, point: number[]) => [
            ...lerpColor([0.16, 0.09, 0.045], [0.3, 0.2, 0.12], hashBySeed(Math.floor(point[1] * 2) + Math.floor(angle * 4), 2)),
            0,
          ],
        );
        islandBuilder.loft([islandRing(0, 1), islandRing(0.18, 0.99)], grassGreen, 1);
        for (let rootIndex = 0; rootIndex < 9; rootIndex++) {
          const rootAngle = rootIndex * 0.9;
          const rootScale = 0.75;
          addTubePath(
            islandBuilder,
            [
              [Math.cos(rootAngle) * 8 * rootScale, -2.4, Math.sin(rootAngle) * 6 * rootScale],
              [Math.cos(rootAngle) * 7 * rootScale, -5, Math.sin(rootAngle) * 5 * rootScale],
              [Math.cos(rootAngle) * 7.6 * rootScale + 0.6, -8.4 - 2 * hashBySeed(rootIndex), Math.sin(rootAngle) * 5 * rootScale],
            ],
            [0.22, 0.13, 0.02],
            rootColor,
            4,
          );
        }
        islandBuilder.box(-4.4, 0.2, -1.6, 6.6, 3.8, 5, linearColor('#5f9ec0'));
        for (let plankIndex = 0; plankIndex < 6; plankIndex++) {
          islandBuilder.box(-4.4, 0.5 + plankIndex * 0.62, 0.92, 6.66, 0.05, 0.06, linearColor('#4a86a8'));
        }
        islandBuilder.loft(
          [
            [-8.2, 0],
            [-0.6, 0],
          ].map(([roofX]) => [
            [roofX, 3.9, -4.7],
            [roofX, 3.9, 1.5],
            [roofX, 7.6, -1.6],
          ]),
          roofRed,
          1,
        );
        islandBuilder.box(-4.4, 4, 1, 2.6, 2, 0.9, linearColor('#f4f2ea'));
        islandBuilder.box(-4.4, 4.5, 1.48, 1.2, 1.1, 0.06, [1, 0.85, 0.5, 0.7]);
        for (const windowX of [-6.4, -2.6]) {
          islandBuilder.box(windowX, 1.4, 0.96, 1.4, 1.5, 0.08, linearColor('#f4f2ea'));
          islandBuilder.box(windowX, 1.55, 1, 1.1, 1.2, 0.08, [1, 0.85, 0.5, 0.7]);
          islandBuilder.box(windowX, 1.5, 1.05, 0.08, 1.3, 0.05, linearColor('#f4f2ea'));
        }
        islandBuilder.box(-4.4, 0.2, 0.98, 1.1, 2.5, 0.08, rootColor);
        islandBuilder.box(-2.2, 6, -2.6, 0.9, 2.6, 0.9, linearColor('#9a4a35'));
        for (let hoopIndex = 0; hoopIndex <= 4; hoopIndex++) {
          addTubePath(
            islandBuilder,
            [...Array(9)].map((unusedPoint, pointIndex) => [
              2 + hoopIndex * 1.25,
              0.2 + 2.3 * Math.sin((pointIndex / 8) * Math.PI),
              -4.4 + 1.6 * -Math.cos((pointIndex / 8) * Math.PI),
            ]),
            0.05,
            linearColor('#e8eef0', 0.1),
            4,
          );
        }
        for (let bedIndex = 0; bedIndex < 3; bedIndex++) {
          islandBuilder.box(4.6, 0.15, -0.6 + bedIndex * 1.75, 6.6, 0.35, 1, [0.12, 0.07, 0.035, 0]);
          for (let plantIndex = 0; plantIndex < 9; plantIndex++) {
            const plantX = 1.8 + plantIndex * 0.7;
            const plantZ = -0.6 + bedIndex * 1.75;
            if (bedIndex == 1) {
              islandBuilder.cylinder(
                plantX,
                0.5,
                plantZ,
                [
                  [0.34, 0],
                  [0.5, 0.22],
                  [0.2, 0.5],
                  [0.02, 0.55],
                ],
                linearColor(plantIndex % 2 ? '#6fae4a' : '#58993a'),
                7,
              );
            } else {
              islandBuilder.cylinder(
                plantX,
                0.4,
                plantZ,
                [
                  [0.05, 0],
                  [0.04, 1.2],
                ],
                rootColor,
                4,
              );
              addSphereShape(islandBuilder, plantX, 1, plantZ, 0.38, linearColor('#2f7a2c'), 7);
              for (const fruitSide of [-1, 1]) {
                addSphereShape(
                  islandBuilder,
                  plantX + fruitSide * 0.26,
                  1 + fruitSide * 0.25,
                  plantZ + 0.24,
                  0.16,
                  bedIndex ? linearColor('#3c8f2e') : linearColor('#d42a1c', 0.1),
                  6,
                );
              }
            }
          }
        }
        for (let picketIndex = 0; picketIndex < 34; picketIndex++) {
          const picketAngle = (picketIndex / 34) * 2 * Math.PI;
          const picketX = Math.cos(picketAngle) * 10.5;
          const picketZ = Math.sin(picketAngle) * 7.6;
          if (!(picketZ > 5 && Math.abs(picketX - 1) < 1.6)) {
            islandBuilder.box(picketX, 0.1, picketZ, 0.42, 1.5, 0.12, linearColor(picketIndex % 2 ? '#f4f2ea' : '#e2ded2'));
          }
        }
        islandBuilder.cylinder(
          0.4,
          0.2,
          -2.6,
          [
            [0.8, 0],
            [0.9, 0.9],
            [0.8, 1.9],
          ],
          linearColor('#2f5bb7'),
          12,
        );
        islandBuilder.cylinder(
          0.4,
          2.02,
          -2.6,
          [
            [0.78, 0],
            [0, 0.02],
          ],
          [0.08, 0.2, 0.26, 0.12],
          12,
        );
        islandBuilder.cylinder(
          8.2,
          0.2,
          -3.4,
          [
            [0.25, 0],
            [0.18, 2.2],
          ],
          rootColor,
          6,
        );
        addSphereShape(islandBuilder, 8.2, 3.4, -3.4, 1.7, grassGreen, 10);
        for (let appleIndex = 0; appleIndex < 8; appleIndex++) {
          addSphereShape(
            islandBuilder,
            8.2 + 1.6 * Math.cos(appleIndex * 0.8),
            3.2 + 0.8 * Math.sin(appleIndex * 2.2),
            -3.4 + 1.6 * Math.sin(appleIndex * 0.8),
            0.2,
            roofRed,
            6,
          );
        }
        for (const mountSide of [-1, 1]) {
          islandBuilder.box(mountSide * 1.6, 12.4, 0, 0.14, 4, 0.14, linearColor('#8a9096', 0.1));
        }
        islandBuilder.cylinder(
          0,
          16.2,
          0,
          [
            [0.9, 0],
            [1.1, 0.6],
            [0.7, 1],
          ],
          linearColor('#8a9096', 0.15),
          10,
        );
      },
    );
    const burnerFlame = addAirBone(scene, (flameBuilder) => {
      addTaperedTube(
        flameBuilder,
        [
          [0, 0, 0],
          [0, 1.2, 0],
          [0, 3, 0],
          [0, 5, 0],
        ],
        [0.6, 0.95, 0.6, 0.05],
        (share: number) => [1, 0.62 - 0.3 * share, 0.12, 1.85 - share * 0.6],
        10,
      );
    });
    const grandma = scene.man({
      top: '#c4487a',
      isFemale: 1,
      skirt: 2,
      skirtc: '#5a6aa0',
      fat: 0.7,
      hat: 'beanie',
      hatc: '#f2e6c8',
      height: 2.6,
      solid: false,
    });
    const grandpa = scene.man({
      top: '#f4f2ea',
      pants: '#3a4a6a',
      hat: 'cap',
      hatc: '#5a6b3a',
      beard: 1,
      hair: '#dcd8d0',
      height: 2.8,
      fat: 0.4,
      solid: false,
    });
    const hoseBone = addPaintedBone(scene, (hoseBuilder) =>
      hoseBuilder.cylinder(
        0,
        0,
        0,
        [
          [0.05, 0],
          [0.05, 1],
        ],
        linearColor('#d8c8a0'),
        4,
      ),
    );
    const wateringCan = addPaintedBone(scene, (canBuilder) => {
      addTubePath(
        canBuilder,
        [
          [0, -0.24, -0.24],
          [0, -0.04, -0.17],
          [0, 0, -0.06],
          [0, 0, 0.08],
          [0, -0.06, 0.18],
          [0, -0.24, 0.24],
        ],
        0.025,
        linearColor('#2f7a46', 0.1),
        5,
      );
      canBuilder.cylinder(
        0,
        -0.84,
        0,
        [
          [0.3, 0],
          [0.3, 0.6],
        ],
        linearColor('#3f9a5a', 0.1),
        10,
      );
      addTubePath(
        canBuilder,
        [
          [0, -0.66, 0.25],
          [0, -0.22, 0.9],
        ],
        [0.08, 0.05],
        linearColor('#3f9a5a', 0.1),
        6,
      );
      canBuilder.cylinder(
        0,
        -0.24,
        0.95,
        [
          [0.18, 0],
          [0.05, 0.02],
        ],
        linearColor('#3f9a5a', 0.1),
        8,
      );
    });
    const ropeBone = addPaintedBone(scene, (ropeBuilder) =>
      ropeBuilder.cylinder(
        0,
        -1,
        0,
        [
          [0.05, 0],
          [0.05, 1],
        ],
        linearColor('#d8c8a0'),
        4,
      ),
    );
    const bucketBone = addPaintedBone(scene, (bucketBuilder) => {
      bucketBuilder.cylinder(
        0,
        0,
        0,
        [
          [0.7, 0],
          [1, 1.5],
          [0.9, 1.5],
          [0.65, 0.1],
          [0, 0.1],
        ],
        linearColor('#aeb6bc', 0.15),
        12,
      );
      bucketBuilder.cylinder(
        0,
        1.2,
        0,
        [
          [0.86, 0],
          [0, 0.01],
        ],
        [0.1, 0.3, 0.4, 0.12],
        12,
      );
      addTubePath(
        bucketBuilder,
        [
          [-1, 1.45, 0],
          [-0.6, 2.3, 0],
          [0, 2.6, 0],
          [0.6, 2.3, 0],
          [1, 1.45, 0],
        ],
        0.06,
        linearColor('#777777'),
        4,
      );
    });
    const rainBones = [0, 1, 2].map((layerIndex) =>
      addPaintedBone(scene, (rainBuilder) => {
        for (let dropIndex = 0; dropIndex < 46; dropIndex++) {
          rainBuilder.box(
            (hashBySeed(dropIndex, layerIndex + 1) - 0.5) * 15,
            -hashBySeed(dropIndex, layerIndex + 5) * 16,
            (hashBySeed(dropIndex, layerIndex + 9) - 0.5) * 10,
            0.07,
            0.9,
            0.07,
            [0.55, 0.72, 0.82, 0.1],
          );
        }
      }),
    );
    const rainbow = addAirBone(scene, (rainbowBuilder) => {
      const rainbowColors = ['#e0301c', '#f08a1c', '#f2d21c', '#3aa84a', '#2f7be0', '#6a3ac0'].map((hex) => linearColor(hex).slice(0, 3));
      const SEGMENTS = 40;
      const bandVertices = [];
      for (let band = 0; band <= 6; band++) {
        const bandRadius = 20 - band * 0.62;
        bandVertices.push(
          [...Array(SEGMENTS + 1)].map((unusedPoint, pointIndex) => {
            const angle = (pointIndex / SEGMENTS) * Math.PI;
            const fade = Math.min(1, Math.sin(angle) * 2.2);
            return rainbowBuilder.addVertex(
              [Math.cos(angle) * bandRadius, Math.sin(angle) * bandRadius, 0],
              [0, 0, 1],
              [
                ...lerpColor(rainbowColors[Math.max(0, band - 1)], rainbowColors[Math.min(5, band)], 0.5),
                1.005 + 0.36 * fade * (band == 0 || band == 6 ? 0 : 1),
              ],
            );
          }),
        );
      }
      for (let bandIndex = 0; bandIndex < 6; bandIndex++) {
        for (let i = 0; i < SEGMENTS; i++) {
          rainbowBuilder.indices.push(
            bandVertices[bandIndex][i],
            bandVertices[bandIndex][i + 1],
            bandVertices[bandIndex + 1][i + 1],
            bandVertices[bandIndex][i],
            bandVertices[bandIndex + 1][i + 1],
            bandVertices[bandIndex + 1][i],
          );
        }
      }
    });
    const child = scene.man({
      x: 0,
      z: 15,
      top: '#e8b62c',
      pants: '#3a5a8a',
      hat: 'cap',
      hatc: '#c4121a',
      fat: 0.5,
    });
    const rainSign = createSpeechSign(scene, 'ЭТО ДОЖДЬ?', 3.4, 1.1);
    const cucumberSign = createSpeechSign(scene, 'ОГУРЦАМ НАДО!', 7, 2.2);
    const dachaSign = createSpeechSign(scene, 'А МЫ НА ДАЧЕ', 7, 2.2);
    return {
      loop: 1,
      tick(time: number) {
        const clock = time < 0 ? 0 : time;
        const cycle = clock % 34;
        const descent = smoothStepPose(cycle, 0.5, 6) * (1 - smoothStepPose(cycle, 23, 33));
        const islandY = lerp(46, 27, descent) + 0.8 * Math.sin(clock * 0.5);
        const islandX = 5 * Math.sin(clock * 0.18);
        const islandZ = -3 + 3 * Math.sin(clock * 0.13);
        const islandMatrix = poseMatrix({
          x: islandX,
          y: islandY,
          z: islandZ,
          roll: 2.2 * Math.sin(clock * 0.6),
          pitch: 1.6 * Math.sin(clock * 0.47),
          a: 14 * Math.sin(clock * 0.11),
        });
        islandBone.set(islandMatrix);
        balloonBone.set(
          islandMatrix.clone().multiply(
            poseMatrix({
              y: 0,
              roll: -1.4 * Math.sin(clock * 0.6 - 0.5),
              scale: [1 + 0.008 * Math.sin(clock * 1.3), 1, 1 + 0.008 * Math.cos(clock * 1.3)],
            }),
          ),
        );
        const burnerOn = (cycle > 22.6 && cycle < 28) || (cycle > 0 && cycle < 0.5) || Math.sin(clock * 2.1) > 0.93 ? 1 : 0;
        burnerFlame.set(
          burnerOn
            ? islandMatrix.clone().multiply(
                poseMatrix({
                  y: 17,
                  scale: [1, 1 + 0.25 * Math.sin(clock * 31), 1],
                }),
              )
            : HIDDEN_PLACE,
        );
        once(cycle, 'f', 22.7, () => playSceneSound(scene, 260, (sounds) => sounds.boom(80)));
        const onIsland = (localX: number, localY: number, localZ: number) => new Vector3(localX, localY, localZ).applyMatrix4(islandMatrix);
        const watering = rampUpDown(cycle, 11.4, 12, 21, 21.8);
        const grandmaPoint = onIsland(1.4 + 4.6 * (0.5 + 0.5 * Math.sin(cycle * 0.7)), 0.2, 3.9);
        grandma.at(grandmaPoint.x, grandmaPoint.z, 175, grandmaPoint.y).pose(
          cycle > 10.4 && cycle < 22
            ? composePose(
                'relax',
                gripOnShaft(
                  0,
                  [-0.13, 1.3 + 0.02 * Math.sin(cycle * 3), 0.4],
                  [0, -0.67 * watering, 1 - 0.26 * watering],
                  [0.2, -1, 0],
                  [-1, -0.6, -0.1],
                ),
                {
                  handPoint: [0.13, 0.98 + 0.06 * watering, 0.36 - 0.12 * watering],
                  fingerDirection: [-0.55, -0.45, 0.7],
                  palmNormal: [-0.8, 0.5, 0.35],
                  elbowDirection: [0.9, -0.7, -0.3],
                },
                {
                  torso: [12, 0, 0],
                  head: [12, 0, 0],
                },
              )
            : composePose('relax', gripOnShaft(0, [-0.42, 0.9, 0.06], [0, 0, 1], [1, 0, 0], [-1, 0.1, -0.4]), {
                ...handPoses.toLeftHand(handPoses.raisedHand),
                handPoint: [0.32 + 0.12 * Math.sin(clock * 4), 2, 0.06],
              }),
        );
        const canHand = grandma.hand('R');
        wateringCan.set({
          x: canHand.x,
          y: canHand.y,
          z: canHand.z,
          a: 175,
          pitch: watering * 42,
        });
        const grandpaPoint = onIsland(0.9, 0.2, 7.2);
        const hauling = smoothStepPose(cycle, 4.6, 7.4) * (1 - smoothStepPose(cycle, 7.9, 10.6));
        const ropeLength = lerp(2.6, islandY - 1.2, hauling);
        {
          const pull =
            cycle > 7.9 && cycle < 10.6 ? 0.1 * Math.sin(cycle * 8) : cycle > 4.6 && cycle < 7.4 ? 0.06 * Math.sin(cycle * 8) : 0;
          const hoseAxis = [0, 0.1, 1];
          grandpa.at(grandpaPoint.x, grandpaPoint.z, 0, grandpaPoint.y).pose(
            composePose(
              'relax',
              gripOnShaft(0, [-0.02, 1.12 - 0.012 + pull * 0.1, 0.3 + pull], hoseAxis, [0.8, -0.5, 0]),
              gripOnShaft(1, [0.02, 1.14 - pull * 0.1, 0.47 - pull], hoseAxis, [-0.8, -0.5, 0]),
              {
                torso: [14 * hauling + 2, 0, 0],
                head: [20 * hauling, 0, 0],
                leftLeg: [14, 5],
                rightLeg: [-12, 5],
              },
            ),
          );
          const rightHand = grandpa.hand('R');
          const leftHand = grandpa.hand('L');
          const hoseStart = rightHand.clone().lerp(leftHand, -0.6);
          const hoseTarget = [grandpaPoint.x + 0.9 * Math.sin(clock * 1.3) * hauling * 0, grandpaPoint.y + 1.7, grandpaPoint.z + 2.2];
          const dx = hoseTarget[0] - hoseStart.x;
          const dy = hoseTarget[1] - hoseStart.y;
          const dz = hoseTarget[2] - hoseStart.z;
          const hoseLength = vectorLength(vectorLength(dx, dy), dz);
          hoseBone.set({
            x: hoseStart.x,
            y: hoseStart.y,
            z: hoseStart.z,
            a: -Math.atan2(dx, dz) / DEGREE,
            pitch: Math.acos(dy / hoseLength) / DEGREE,
            scale: [0.6, hoseLength, 0.6],
          });
        }
        const unusedSway = grandpaPoint.x + 0.9 * Math.sin(clock * 1.3) * hauling * 0.6;
        const ropeZ = grandpaPoint.z + 2.2;
        ropeBone.set({
          x: grandpaPoint.x,
          y: grandpaPoint.y + 1.7,
          z: ropeZ,
          scale: [1, ropeLength, 1],
        });
        bucketBone.set({
          x: grandpaPoint.x,
          y: grandpaPoint.y + 1.7 - ropeLength - 2.5,
          z: ropeZ,
          roll: 4 * Math.sin(clock * 1.6),
        });
        rainBones.forEach((rainBone, rainIndex) => {
          const fall = fract(clock * 0.8 + rainIndex / 3);
          rainBone.set(
            watering > 0.05
              ? {
                  x: islandX + 2,
                  y: islandY - 3 - fall * Math.max(6, islandY - 16) * 0.55,
                  z: islandZ,
                  scale: [1, Math.max(0.05, (islandY - 3) / 20), 1],
                }
              : HIDDEN_PLACE,
          );
        });
        rainbow.set(
          watering > 0.02
            ? {
                x: islandX - 2,
                y: islandY - 24,
                z: islandZ - 11,
                a: scene.player ? lerp(0, yawToPlayer(scene, islandX, islandZ), 0.999) : 0,
              }
            : HIDDEN_PLACE,
        );
        setBoneFade(scene, rainbow, watering);
        const childPoints = smoothStepPose(cycle, 13, 13.6) * (1 - smoothStepPose(cycle, 21.6, 22.4));
        child.pose(
          blendPoses(namedPoses.up, composePose('up', handPoses.giveHand, handPoses.toLeftHand(handPoses.shrugHand)), childPoints),
        );
        rainSign.show(0, 2.3, 15, rampUpDown(cycle, 13.4, 13.8, 17, 17.4));
        cucumberSign.show(grandmaPoint.x, grandmaPoint.y + 3.4, grandmaPoint.z, rampUpDown(cycle, 16.8, 17.2, 21.4, 21.8));
        dachaSign.show(grandmaPoint.x, grandmaPoint.y + 3.4, grandmaPoint.z, rampUpDown(cycle, 24, 24.5, 29, 29.5));
      },
    };
  },
};

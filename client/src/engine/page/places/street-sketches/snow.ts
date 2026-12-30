import {
  DEGREE,
  HIDDEN_PLACE,
  addSignPanel,
  addSphereShape,
  addTubePath,
  createShaft,
  createThoughtSign,
  isWinterScene,
  linearColor,
  loopTime,
  mirrorHandPose,
  poseWithHands,
  rampUpDown,
  setBoneToHand,
  tiltedShaft,
} from '../scene-kit.ts';
import { handPoses } from '../scene-kit/hand-poses.ts';
import { smoothStepPose } from '../../people/pose-math.ts';
import { blendPoses, makeWalkPose, namedPoses } from '../../people/pose-library.ts';
import { clampUnit, lerp } from '../../../shared/math/scalar.ts';
import type { Scene } from '../scene-engine.ts';
import type { Bone } from '../scene-engine/stage.ts';

export const snowScene: Scene = {
  id: 'snow',
  title: 'Лопата, одна на район',
  words: ['лопата', 'снег', 'сугроб', 'дворник', 'пушкинская'],
  x: 2262,
  y: -1140,
  yaw: 105,
  cameraView: [0.6, 7.2, 0.3, -2, 6],
  clear: 8,
  note: 'Лопата одна на район. Летом у неё отпуск, а в декабре снег снова всех застанет врасплох. Четвёртый век подряд.',
  build(stage) {
    const snowColor = [0.88, 0.92, 0.97, 0];
    const janitor = stage.man({
      x: -3.4,
      z: 0.3,
      a: 60,
      top: '#4a5560',
      vest: '#ff6a13',
      stripe: '#e8e8e0',
      pants: '#2b3038',
      hat: 'beanie',
      hatc: '#c8302a',
      glove: '#7a6a4a',
      beard: 1,
      rightHandPose: 1,
      leftHandPose: 1,
    });
    const shovel = stage.bone();
    stage.mesh(
      {
        bone: shovel,
      },
      (shovelMesh) => {
        shovelMesh.cylinder(
          0,
          -0.1,
          0,
          [
            [0.022, -0.6],
            [0.022, 0.75],
          ],
          linearColor('#b08a55'),
          7,
        );
        shovelMesh.box(0, -1.12, 0, 0.48, 0.46, 0.03, linearColor('#d23a2a', 0.1));
        shovelMesh.box(0, -1.13, 0.01, 0.5, 0.05, 0.05, linearColor('#8d9094', 0.1));
        shovelMesh.box(0, 0.74, 0, 0.18, 0.04, 0.04, linearColor('#b08a55'));
      },
    );
    const carX = 1.4;
    const carZ = -1;
    const car = stage.bone({
      x: carX,
      z: carZ,
    });
    stage.mesh(
      {
        bone: car,
      },
      (carMesh) => {
        const red = linearColor('#c8281e', 0.1);
        const glassColor = [0.02, 0.03, 0.04, 0.3];
        carMesh.box(0, 0.32, 0, 4, 0.55, 1.6, red, 0.96, 0.98);
        carMesh.box(-0.15, 0.87, 0, 2.1, 0.52, 1.4, glassColor, 0.82, 0.72);
        carMesh.box(-0.15, 1.36, 0, 1.55, 0.05, 1.18, red);
        for (const x of [-1.25, 1.25]) {
          for (const z of [-0.72, 0.72]) {
            addTubePath(
              carMesh,
              [
                [x, 0.32, z - 0.1],
                [x, 0.32, z + 0.1],
              ],
              0.32,
              linearColor('#17181a'),
              12,
            );
          }
        }
        for (const z of [-0.55, 0.55]) {
          carMesh.box(-2, 0.55, z, 0.04, 0.14, 0.28, [1, 0.95, 0.8, 0.7]);
          carMesh.box(2, 0.55, z, 0.04, 0.14, 0.26, [0.8, 0.05, 0.03, 0.7]);
        }
        carMesh.box(0, 0.42, 0.8, 3.9, 0.05, 0.03, linearColor('#d8dcdf', 0.1));
      },
    );
    const flagPole = stage.bone();
    stage.mesh(
      {
        bone: flagPole,
      },
      (poleMesh) =>
        poleMesh.cylinder(
          0,
          0,
          0,
          [
            [0.03, 0],
            [0.025, 4],
          ],
          linearColor('#8a6a42'),
          6,
        ),
    );
    const flagSign = stage.bone();
    addSignPanel(
      stage,
      {
        bone: flagSign,
      },
      2.5,
      0.55,
      'ТУТ МОЯ ЛАДА',
      {
        background: '#c8281e',
        textColor: '#ffffff',
      },
    );
    const snowClumps: [Bone, number, number, number, number][] = [];
    for (let i = 0; i < 30; i++) {
      const layer = i < 13 ? 0 : i < 22 ? 1 : i < 28 ? 2 : 3;
      const layerCount = [13, 9, 6, 2][layer];
      const indexInLayer = i - [0, 13, 22, 28][layer];
      const angle = (indexInLayer / layerCount) * 2 * Math.PI + layer;
      const radiusX = [2.2, 1.5, 0.8, 0.25][layer];
      const radiusZ = [0.85, 0.6, 0.32, 0.1][layer];
      const clump = stage.bone();
      const size = [0.78, 0.8, 0.72, 0.6][layer];
      stage.mesh(
        {
          bone: clump,
        },
        (clumpMesh) => addSphereShape(clumpMesh, 0, 0, 0, size, snowColor, 9, 0.8, 1.15, 1),
      );
      snowClumps.push([clump, carX + Math.cos(angle) * radiusX, 0.35 + layer * 0.78, carZ + Math.sin(angle) * radiusZ, layer]);
    }
    const flyingSnow: Bone[] = [];
    for (let i = 0; i < 4; i++) {
      const puff = stage.bone(HIDDEN_PLACE);
      stage.mesh(
        {
          bone: puff,
        },
        (puffMesh) => {
          addSphereShape(puffMesh, 0, 0, 0, 0.17, snowColor, 7);
          addSphereShape(puffMesh, 0.15, 0.05, 0.05, 0.12, snowColor, 6);
        },
      );
      flyingSnow.push(puff);
    }
    const neighbours = ([
      ['#1f5fb5', 1],
      ['#e0a81e', 0],
      ['#6a3a7a', 1],
    ] as [string, number][]).map(([color, female], i) =>
      stage.man({
        x: 4.3 + i * 0.8,
        z: 0.4,
        a: -75 - i * 4,
        isFemale: female,
        top: color,
        fat: 0.7,
        hat: 'beanie',
        hatc: ['#f2ece0', '#22252e', '#c8302a'][i],
        glove: '#22252e',
        pants: '#22252b',
        leftHandPose: 1,
        rightHandPose: i ? 0 : 3,
        phone: i == 1,
      }),
    );
    const cups = neighbours.map(() => {
      const cup = stage.bone();
      stage.mesh(
        {
          bone: cup,
        },
        (cupMesh) =>
          cupMesh.cylinder(
            0,
            -0.06,
            0,
            [
              [0.035, 0],
              [0.045, 0.13],
              [0.05, 0.135],
              [0.05, 0.15],
              [0, 0.15],
            ],
            linearColor('#f4f0e6'),
            8,
          ),
      );
      return cup;
    });
    const beachSet = stage.bone();
    stage.mesh(
      {
        bone: beachSet,
      },
      (beachMesh) => {
        const wood = linearColor('#c98f4e');
        const white = linearColor('#ffffff');
        const blue = linearColor('#2f9fd0');
        for (const z of [-0.42, 0.42]) {
          addTubePath(
            beachMesh,
            [
              [-1.5, 0.42, z],
              [0.55, 0.42, z],
              [1.35, 1.15, z],
            ],
            0.035,
            wood,
            6,
          );
          for (const x of [-1.35, 0.45]) {
            beachMesh.box(x, 0, z, 0.06, 0.42, 0.06, wood);
          }
        }
        for (let i = 0; i < 7; i++) {
          beachMesh.box(-1.35 + i * 0.29, 0.44, 0, 0.27, 0.03, 0.8, i % 2 ? white : blue);
        }
        for (let i = 0; i < 4; i++) {
          const t = (i + 0.5) / 4;
          beachMesh.box(0.55 + 0.8 * t, 0.45 + 0.73 * t, 0, 0.2, 0.05, 0.8, i % 2 ? blue : white);
        }
        beachMesh.cylinder(
          1.55,
          0,
          -0.75,
          [
            [0.035, 0],
            [0.035, 2.75],
          ],
          wood,
          7,
        );
        for (let i = 0; i < 8; i++) {
          const angle = (i * Math.PI) / 4;
          const nextAngle = angle + Math.PI / 4;
          const umbrellaX = 1.55;
          const stripeColor = linearColor(i % 2 ? '#ffffff' : '#e8502a');
          beachMesh.loft(
            [
              [
                [umbrellaX, 2.85, -0.75],
                [umbrellaX, 2.85, -0.75],
                [umbrellaX, 2.85, -0.75],
              ],
              [
                [umbrellaX, 2.85, -0.75],
                [umbrellaX + Math.cos(angle) * 1.35, 2.35, -0.75 + Math.sin(angle) * 1.35],
                [umbrellaX + Math.cos(nextAngle) * 1.35, 2.35, -0.75 + Math.sin(nextAngle) * 1.35],
              ],
            ],
            stripeColor,
          );
        }
        beachMesh.cylinder(
          -0.55,
          0,
          1.05,
          [
            [0.05, 0],
            [0.05, 0.5],
            [0.3, 0.5],
            [0.3, 0.54],
            [0, 0.54],
          ],
          linearColor('#e6dfcf'),
          12,
        );
        beachMesh.cylinder(
          -0.55,
          0.54,
          1.05,
          [
            [0.05, 0],
            [0.02, 0.02],
            [0.02, 0.12],
            [0.11, 0.32],
            [0.1, 0.32],
            [0, 0.28],
          ],
          linearColor('#ff8a2a', 0.1),
          10,
        );
        addTubePath(
          beachMesh,
          [
            [-0.55, 0.75, 1.05],
            [-0.42, 1.05, 1.05],
          ],
          0.012,
          linearColor('#e0304a'),
          5,
        );
        addSphereShape(beachMesh, -0.66, 0.88, 1.05, 0.06, linearColor('#d8f04a'), 7);
      },
    );
    addSignPanel(
      stage,
      {
        bone: beachSet,
        x: -0.1,
        y: 3.72,
        z: -1.6,
      },
      4.6,
      1.05,
      `\u041B\u041E\u041F\u0410\u0422\u0410 \u0412 \u041E\u0422\u041F\u0423\u0421\u041A\u0415
\u0414\u041E \u041F\u0415\u0420\u0412\u041E\u0413\u041E \u0421\u041D\u0415\u0413\u0410`,
      {
        background: '#0f5c9c',
        textColor: '#ffffff',
        edge: '#ffffff',
      },
    );
    stage.mesh(
      {
        bone: beachSet,
      },
      (postsMesh) => {
        for (const x of [-2.1, 1.9]) {
          postsMesh.cylinder(
            x,
            0,
            -1.66,
            [
              [0.04, 0],
              [0.04, 4.72],
            ],
            linearColor('#6a7078', 0.1),
            7,
          );
        }
      },
    );
    const sunglasses = stage.bone(HIDDEN_PLACE);
    stage.mesh(
      {
        bone: sunglasses,
      },
      (glassesMesh) => {
        for (const side of [-1, 1]) {
          glassesMesh.box(side * 0.12, 0, 0, 0.2, 0.14, 0.03, linearColor('#0c0d10', 0.1), 0.8, 1);
        }
        glassesMesh.box(0, 0.1, 0, 0.44, 0.035, 0.03, linearColor('#0c0d10', 0.1));
      },
    );
    const palm = stage.bone(HIDDEN_PLACE);
    stage.mesh(
      {
        bone: palm,
      },
      (palmMesh) => {
        palmMesh.cylinder(
          0,
          0,
          0,
          [
            [0.02, -0.3],
            [0.02, 1],
          ],
          linearColor('#8a6a42'),
          6,
        );
        for (let i = 0; i < 9; i++) {
          const angle = (-64 + i * 16) * DEGREE;
          addTubePath(
            palmMesh,
            [
              [0, 1, 0],
              [Math.sin(angle) * 0.4, 1 + Math.cos(angle) * 0.42, 0.02],
              [Math.sin(angle) * 0.72, 1 + Math.cos(angle) * 0.7, 0.1],
            ],
            [0.03, 0.07, 0.015],
            linearColor(i % 2 ? '#2f8a3c' : '#49a84a'),
            5,
          );
        }
      },
    );
    const pushHandTarget = {
      root: 1,
      handPoint: [-0.14, 1.12, 0.58],
      fingerDirection: [0.1, -0.1, 1],
      palmNormal: [0.35, -1, 0],
      elbowDirection: [-0.7, -1, 0],
    };
    const digLeftBubble = createThoughtSign(stage, 'Левее копай', 2.1);
    const notMineBubble = createThoughtSign(stage, 'Не моя. Моя синяя', 2.7);
    const ellipsisBubble = createThoughtSign(stage, '…', 1);
    const handsOffBubble = createThoughtSign(stage, 'Руки! Она отдыхает', 2.9);
    return {
      tick(time: number) {
        const isWinter = isWinterScene(stage);
        time = loopTime(time, 24);
        const elapsed = Math.max(0, time);
        const digCycle = elapsed % 1.6;
        if (isWinter) {
          beachSet.set(HIDDEN_PLACE);
          sunglasses.set(HIDDEN_PLACE);
          palm.set(HIDDEN_PLACE);
          car.set({
            x: carX,
            z: carZ,
          });
          const liftFlag = smoothStepPose(elapsed, 8, 10) * (1 - smoothStepPose(elapsed, 18, 19));
          flagPole.set(
            liftFlag > 0.9
              ? HIDDEN_PLACE
              : {
                  x: carX - 0.6,
                  y: -3.4 * liftFlag,
                  z: carZ - 0.1,
                },
          );
          flagSign.set(
            liftFlag > 0.9
              ? HIDDEN_PLACE
              : {
                  x: carX - 0.6,
                  y: 3.5 - 3.4 * liftFlag,
                  z: carZ + 0.05,
                },
          );
          const cleared = smoothStepPose(elapsed, 1, 12);
          const refill = smoothStepPose(elapsed, 17.6, 19.2);
          snowClumps.forEach(([clump, x, y, z, layer], i) => {
            const offset = (i * 0.618) % 1;
            const removed = clampUnit((cleared * 1.35 - offset * 0.9 - (3 - layer) * 0.09) / 0.12);
            const restored = clampUnit((refill * 1.4 - offset * 0.35) / 0.6);
            if (refill > 0) {
              clump.set(
                restored <= 0
                  ? HIDDEN_PLACE
                  : {
                      x,
                      y: y + 3.5 * (1 - restored),
                      z,
                      scale: Math.min(1, 0.3 + restored),
                    },
              );
            } else {
              clump.set(
                removed > 0.98
                  ? HIDDEN_PLACE
                  : {
                      x,
                      y: y - removed * 0.5,
                      z: z + removed * 0.7,
                      scale: 1 - removed,
                    },
              );
            }
          });
          const isDigging = elapsed < 12.4;
          const scoop = rampUpDown(digCycle, 0.1, 0.5, 0.65, 1);
          const throwing = rampUpDown(digCycle, 0.8, 1.05, 1.2, 1.55);
          const janitorX = lerp(-2.6, -1.9, smoothStepPose(elapsed, 0, 6));
          const shovelAngle = isDigging ? lerp(lerp(52, 32, scoop), 78, throwing) : 4;
          const shovelAim = isDigging
            ? tiltedShaft(shovelAngle, 1.02 - 0.14 * scoop + 0.14 * throwing, 0.38 + 0.06 * Math.max(scoop, throwing))
            : tiltedShaft(shovelAngle, 1.17 / 1.02, 0.36);
          janitor.at(janitorX, 0.35, 75).pose(
            isDigging
              ? poseWithHands(
                  {
                    torso: [lerp(14, 38, scoop) - 10 * throwing, -14 * throwing, 0],
                    leftLeg: [18, 5],
                    rightLeg: [-14, 5],
                    leftKnee: lerp(12, 36, scoop),
                    rightKnee: 16,
                    head: [4, 0, 0],
                  },
                  shovelAim.gripRight(0.36),
                  shovelAim.gripLeft(-0.2),
                )
              : poseWithHands(
                  {
                    ...namedPoses.relax,
                    torso: [10, 0, 0],
                    head: [elapsed > 18.4 ? 26 : 2, elapsed > 13 && elapsed < 17.6 ? 20 : 0, 0],
                  },
                  shovelAim.gripRight(0.22),
                  shovelAim.gripLeft(0.06),
                ),
          );
          shovelAim.set(shovel, janitor);
          flyingSnow.forEach((puff, i) => {
            const flight = (digCycle - 1 - i * 0.04) / 0.75;
            puff.set(
              isDigging && elapsed > 0.9 && flight > 0 && flight < 1
                ? {
                    x: lerp(janitorX + 1, janitorX - 2.2 - i * 0.25, flight),
                    y: 0.9 + 3.2 * flight * (1 - flight) + 0.5 * (1 - flight) - 0.8 * flight,
                    z: 0.4 + 0.2 * i - 1.2 * flight,
                    scale: 1.2,
                  }
                : HIDDEN_PLACE,
            );
          });
          neighbours.forEach((neighbour, i) => {
            const sip = rampUpDown((elapsed + i * 1.7) % 5.5, 1, 1.6, 2.6, 3.2);
            const pointing = i == 0 ? rampUpDown(elapsed, 3, 3.4, 6, 6.4) + rampUpDown(elapsed, 13.6, 14, 17, 17.4) : 0;
            neighbour.at(4.3 + i * 0.8, [0.5, 0.2, 0.6][i], -75 - i * 4).pose(
              blendPoses(
                blendPoses(
                  poseWithHands('relax', null, mirrorHandPose(handPoses.holdCup)),
                  poseWithHands(
                    {
                      ...namedPoses.relax,
                      head: [-10, 0, 0],
                    },
                    null,
                    mirrorHandPose(handPoses.sipCup),
                  ),
                  sip,
                ),
                poseWithHands('point', null, mirrorHandPose(handPoses.holdCup)),
                clampUnit(pointing),
              ),
            );
            setBoneToHand(cups[i], neighbour, 'L', {
              y: -0.02,
              scale: 1.2,
            });
          });
          digLeftBubble.show(4.3, 2.1, 0.6, rampUpDown(elapsed, 3.2, 3.5, 6, 6.4));
          notMineBubble.show(4.3, 2.1, 0.6, rampUpDown(elapsed, 13.6, 13.9, 17, 17.3));
          ellipsisBubble.show(-1.9, 2.1, 0.4, rampUpDown(elapsed, 19.6, 19.9, 22.6, 23));
          handsOffBubble.show(0, 0, 0, 0);
        } else {
          beachSet.set({});
          for (const bone of [car, flagPole, flagSign, ...snowClumps.map((clumpEntry) => clumpEntry[0]), ...flyingSnow, ...cups]) {
            bone.set(HIDDEN_PLACE);
          }
          const breathe = 0.012 * Math.sin(elapsed * 1.6);
          shovel.set({
            x: 0.14,
            y: 0.8 + breathe,
            z: 0,
            roll: 110,
            scale: 1.12,
          });
          sunglasses.set({
            x: 1,
            y: 1.1 + breathe,
            z: 0.07,
            roll: -70,
            scale: 1.05,
          });
          const advance = smoothStepPose(elapsed % 12, 1.5, 4.4);
          const retreat = smoothStepPose(elapsed % 12, 6.2, 7.2);
          const approach = advance - retreat;
          const halted = rampUpDown(elapsed % 12, 4.6, 4.9, 6.6, 7.2);
          const sweep = Math.sin(elapsed * 3.2) * (1 - halted);
          const sweepAngle = (lerp(52, 70, halted) + 14 * sweep) * DEGREE;
          const broomAim = createShaft(
            [-0.05, lerp(1.08, 1.2, halted), 0.3],
            [0.05, Math.cos(sweepAngle), Math.sin(sweepAngle)],
            [1, 0, 0],
          );
          janitor.at(-2.1, -0.35, lerp(72, 80, halted)).pose(
            poseWithHands(
              {
                ...namedPoses.relax,
                torso: [4 + 4 * sweep, 0, 0],
                head: [4, 0, 0],
              },
              broomAim.gripRight(-0.18),
              broomAim.gripLeft(0.16),
            ),
          );
          broomAim.set(palm, janitor, 1.15);
          neighbours.forEach((neighbour, i) => {
            if (i == 0) {
              const x = lerp(4.6, 2.15, approach);
              const isWalking = (elapsed % 12 > 1.5 && elapsed % 12 < 4.4) || (elapsed % 12 > 6.2 && elapsed % 12 < 7.2);
              neighbour.at(x, 0.55, -90).pose(
                halted > 0.3
                  ? {
                      ...namedPoses.hands,
                      torso: [-10, 0, 0],
                    }
                  : isWalking
                    ? blendPoses(
                        {
                          ...makeWalkPose(x / 1.3, 0.6),
                          torso: [20, 0, 0],
                        },
                        poseWithHands(
                          {
                            ...makeWalkPose(x / 1.3, 0.6),
                            torso: [20, 0, 0],
                          },
                          pushHandTarget,
                        ),
                        approach,
                      )
                    : blendPoses(
                        namedPoses.relax,
                        poseWithHands(
                          {
                            ...namedPoses.relax,
                            torso: [24, 0, 0],
                          },
                          pushHandTarget,
                        ),
                        approach,
                      ),
              );
            } else {
              neighbour.at([0, 3.7, 4.5][i], -0.7, -85).pose(i == 1 ? namedPoses.phone : namedPoses.crossed);
            }
          });
          digLeftBubble.show(0, 0, 0, 0);
          notMineBubble.show(0, 0, 0, 0);
          ellipsisBubble.show(0, 0, 0, 0);
          handsOffBubble.show(-1.7, 2.2, 0.1, rampUpDown(elapsed % 12, 4.7, 5, 7.4, 7.8));
        }
      },
    };
  },
};

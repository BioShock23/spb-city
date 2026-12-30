// @ts-nocheck
import {
  DEGREE,
  HIDDEN_PLACE,
  addSignPanel,
  addSphereShape,
  addTubePath,
  createThoughtSign,
  ellipseRing,
  linearColor,
  loopTime,
  rampUpDown,
} from '../scene-kit.ts';
import {
  PAINT_WHITE,
  STEEL_GREY,
  addPropSet,
  addSceneProp,
  addStretchRod,
  cheekClutchPose,
  cityScenesState,
  clapPose,
  hashNoise,
  headClutchPose,
  shrugPose,
} from './kit.ts';
import { smoothStepPose } from '../../people/pose-math.ts';
import { blendPoses, namedPoses } from '../../people/pose-library.ts';
import { composePose, handPoses } from '../../people/hand-poses.ts';
import { clampUnit, fract, lerp } from '../../../shared/math/scalar.ts';
import type { Scene } from '../scene-engine.ts';

export const vannaScene: Scene = {
  id: 'vanna',
  title: 'Спустили на воду ледокол',
  words: ['ледокол', 'ванна', 'корабелы', 'верфь', 'спуск на воду', 'красин'],
  x: -2621,
  y: -1201,
  yaw: 180,
  cameraView: [-0.5, 11.2, 4.6, -1, -2],
  aimOffset: 1,
  clear: 9,
  size: 36,
  note: 'Рядом стоит настоящий ледокол «Красин». Этот собрали по той же мерке, но из того, что было дома.',
  build(scene) {
    const wood = linearColor('#a8713c');
    const woodDark = linearColor('#8a5a2c');
    const enamelWhite = linearColor('#f6f4ee', 0.1);
    const hullRed = linearColor('#a8241c');
    const hullBlack = linearColor('#17181c');
    scene.mesh({}, (painter) => {
      const slipHeightAt = (slipX: number) => 2.5 - (slipX + 7) * 0.115;
      for (const railZ of [-0.55, 0.55]) {
        painter.loft(
          [-7, 4.6].map((x) => [
            [x, slipHeightAt(x) - 0.16, railZ - 0.11],
            [x, slipHeightAt(x), railZ - 0.11],
            [x, slipHeightAt(x), railZ + 0.11],
            [x, slipHeightAt(x) - 0.16, railZ + 0.11],
          ]),
          wood,
          1,
        );
      }
      for (let x = -6.6; x < 4.6; x += 1.6) {
        for (const z of [-0.55, 0.55]) {
          const height = slipHeightAt(x) - 0.16;
          painter.box(x, 0, z, 0.16, height, 0.16, woodDark);
        }
      }
      for (let x = -6.6; x < 4.6; x += 1.6) {
        painter.box(x, slipHeightAt(x) - 0.3, 0, 0.12, 0.12, 1.5, woodDark);
      }
    });
    const tubBone = scene.bone();
    scene.mesh(
      {
        bone: tubBone,
      },
      (painter) => {
        const tubRing = (y: number, halfLength: number, halfWidth: number) => {
          const ring = [];
          for (let i = 0; i < 20; i++) {
            const angle = (i / 20) * 2 * Math.PI;
            const cos = Math.cos(angle);
            ring.push([Math.sign(cos) * Math.pow(Math.abs(cos), 0.7) * halfLength + ((cos > 0) as boolean, 0), y, Math.sin(angle) * halfWidth]);
          }
          return ring;
        };
        painter.loft([tubRing(0.12, 0.75, 0.32), tubRing(0.3, 1.05, 0.52)], hullRed);
        painter.loft([tubRing(0.3, 1.05, 0.52), tubRing(0.44, 1.13, 0.58)], hullRed);
        painter.loft([tubRing(0.44, 1.13, 0.58), tubRing(0.95, 1.32, 0.68)], hullBlack);
        painter.loft([tubRing(0.95, 1.32, 0.68), tubRing(1.02, 1.42, 0.76), tubRing(1.02, 1.24, 0.6), tubRing(0.5, 1, 0.46)], enamelWhite);
        painter.loft([tubRing(0.5, 1, 0.46), tubRing(0.5, 0.01, 0.01)], enamelWhite);
        for (const footX of [-0.7, 0.7]) {
          for (const footZ of [-0.36, 0.36]) {
            painter.cylinder(
              footX,
              0.02,
              footZ,
              [
                [0.09, 0],
                [0.05, 0.1],
                [0.08, 0.2],
              ],
              linearColor('#d8a13a', 0.1),
              8,
            );
            addSphereShape(painter, footX, 0.05, footZ, 0.08, linearColor('#d8a13a', 0.1), 7);
          }
        }
        addTubePath(
          painter,
          [
            [-1.2, 0.9, 0],
            [-1.2, 2.7, 0],
            [-1.1, 2.95, 0],
            [-0.75, 3, 0],
          ],
          0.035,
          STEEL_GREY,
          8,
        );
        painter.cylinder(
          -0.72,
          2.86,
          0,
          [
            [0.17, 0],
            [0.16, 0.05],
            [0.03, 0.13],
          ],
          STEEL_GREY,
          12,
        );
        painter.cylinder(
          0.62,
          0.6,
          0,
          [
            [0.19, 0],
            [0.19, 1.35],
          ],
          linearColor('#f2b51e', 0.1),
          12,
        );
        painter.cylinder(
          0.62,
          1.72,
          0,
          [
            [0.195, 0],
            [0.195, 0.16],
          ],
          hullBlack,
          12,
        );
        painter.cylinder(
          0.62,
          1.95,
          0,
          [
            [0.21, 0],
            [0.21, 0.05],
          ],
          hullBlack,
          12,
        );
        addTubePath(
          painter,
          [
            [1.36, 1, 0.2],
            [1.5, 0.8, 0.25],
            [1.48, 0.5, 0.25],
          ],
          0.015,
          STEEL_GREY,
          5,
        );
        painter.cylinder(
          1.48,
          0.4,
          0.25,
          [
            [0.09, 0],
            [0.07, 0.1],
          ],
          hullBlack,
          10,
        );
        addTubePath(
          painter,
          [
            [-1.2, 2.7, 0],
            [1.35, 1.05, 0],
          ],
          0.012,
          PAINT_WHITE,
          4,
        );
        for (let i = 0; i < 7; i++) {
          const t = (i + 0.6) / 7.4;
          const flagX = lerp(-1.2, 1.35, t);
          const flagY = lerp(2.7, 1.05, t);
          painter.loft(
            [
              [
                [flagX - 0.12, flagY + 0.07, 0],
                [flagX + 0.12, flagY - 0.07, 0],
                [flagX, flagY - 0.27, 0],
              ],
              [
                [flagX - 0.12, flagY + 0.07, 0.01],
                [flagX + 0.12, flagY - 0.07, 0.01],
                [flagX, flagY - 0.27, 0.01],
              ],
            ],
            linearColor(['#f08a5c', '#f4f4f0', '#3fb8a8'][i % 3]),
            1,
          );
        }
      },
    );
    addSignPanel(
      scene,
      {
        bone: tubBone,
        x: -0.05,
        y: 0.58,
        z: 0.66,
      },
      1.75,
      0.27,
      'НЕПОТОПЛЯЕМЫЙ',
      {
        background: '#17181c',
        textColor: '#ffffff',
      },
    );
    const captain = scene.man({
      x: -4,
      z: 0,
      a: 90,
      top: '#1b2440',
      pants: '#1b2440',
      belt: '#d8a13a',
      hat: 'police',
      hatc: '#f4f4f2',
      band: '#1b2440',
      beard: 1,
      hair: '#e4e0d8',
      solid: false,
    });
    const floatingCap = addSceneProp(scene, (painter) =>
      painter.cylinder(
        0,
        0,
        0,
        [
          [0.12, 0],
          [0.12, 0.05],
          [0.17, 0.09],
          [0.15, 0.13],
          [0, 0.14],
        ],
        linearColor('#f4f4f2'),
        12,
      ),
    );
    const patroness = scene.man({
      x: -2.2,
      z: 2,
      a: 160,
      isFemale: 1,
      top: '#d8245a',
      skirt: 1,
      coat: 1,
      hair: '#7a3a1a',
      long: 1,
    });
    const official = scene.man({
      x: -0.2,
      z: 2.1,
      a: 180,
      top: '#2a2c34',
      coat: 1,
      fat: 0.8,
      hair: '#8a8680',
    });
    const foreman = scene.man({
      x: -6.2,
      z: 1.9,
      a: 90,
      top: '#e8761a',
      pants: '#2a4a7a',
      hat: 'cap',
      hatc: '#f2c21a',
      vest: '#c8d400',
    });
    const worker = scene.man({
      x: 1.9,
      z: 2,
      a: 180,
      top: '#2a4a7a',
      pants: '#2a4a7a',
      hat: 'cap',
      hatc: '#e8e8e4',
      vest: '#c8d400',
    });
    const champagne = addSceneProp(scene, (painter) =>
      painter.cylinder(
        0,
        0,
        0,
        [
          [0.06, -0.36],
          [0.07, -0.34],
          [0.07, -0.08],
          [0.025, 0.06],
          [0.028, 0.14],
        ],
        linearColor('#1c4a2a', 0.1),
        10,
      ),
    );
    const rope = addStretchRod(scene, linearColor('#e8e0cc'), 0.012);
    scene.mesh(
      {
        x: -2.3,
        z: -1.5,
      },
      (painter) => {
        painter.cylinder(
          0,
          0,
          0,
          [
            [0.06, 0],
            [0.05, 4.4],
          ],
          woodDark,
          7,
        );
        painter.box(0.75, 4.3, 0.5, 1.7, 0.08, 0.08, woodDark, 1, 1);
        painter.box(1.45, 4.3, 0.75, 0.08, 0.08, 1.6, woodDark);
      },
    );
    const splashDrops = addPropSet(scene, 34, (painter, i: number) =>
      addSphereShape(painter, 0, 0, 0, 0.08 + 0.07 * hashNoise(i, 5), linearColor('#d6e8ee', 0.1), 6),
    );
    const waves = addPropSet(scene, 3, (painter) =>
      painter.loft(
        [ellipseRing(0, 0, 0, 0.95, 0.95, 24), ellipseRing(0.03, 0, 0, 1, 1, 24), ellipseRing(0, 0, 0, 1.05, 1.05, 24)],
        linearColor('#b4ccd4', 0.1),
      ),
    );
    const smokePuffs = addPropSet(scene, 6, (painter, i) => addSphereShape(painter, 0, 0, 0, 0.2, linearColor('#d8d8d6'), 8));
    const sinkBubbles = addPropSet(scene, 8, (painter) => addSphereShape(painter, 0, 0, 0, 0.12, linearColor('#e6f4fa', 0.1), 7));
    const goingWellBubble = createThoughtSign(scene, 'Хорошо идёт!', 2.4);
    const holdingBubble = createThoughtSign(scene, 'Держится!', 2);
    const planBubble = createThoughtSign(scene, 'По плану', 1.9);
    const againBubble = createThoughtSign(scene, 'Так, ещё раз', 2.3);
    const waterLevel = -2.35;
    return {
      tick(sceneTime: number, dt: number) {
        cityScenesState.sceneFrameDt = dt || 0.016;
        sceneTime = loopTime(sceneTime, 28);
        const time = Math.max(0, sceneTime);
        const slipHeight = (slipX: number) => 2.5 - (slipX + 7) * 0.115;
        const pivotX = -0.85;
        const pivotY = 4.3;
        const pivotZ = 1.45;
        const ropeLength = 2.45;
        const swingAngle =
          time < 3
            ? -58
            : time < 3.7
              ? lerp(-58, -9, Math.pow((time - 3) / 0.7, 2))
              : time < 4.8
                ? lerp(-9, 62, Math.sin((clampUnit((time - 3.7) / 1.1) * Math.PI) / 2))
                : 62 * Math.exp(-(time - 4.8) * 0.35) * Math.cos((time - 4.8) * 2.6);
        const bottleX = pivotX + Math.sin(swingAngle * DEGREE) * ropeLength;
        const bottleY = pivotY - Math.cos(swingAngle * DEGREE) * ropeLength;
        const bottleZ = time > 3.6 && time < 6 ? lerp(1.45, 1.9, clampUnit((time - 3.6) / 1)) : 1.45;
        champagne.set({
          x: bottleX,
          y: bottleY,
          z: bottleZ,
          roll: swingAngle,
        });
        rope.set([pivotX, pivotY, pivotZ], [bottleX, bottleY + 0.1, bottleZ]);
        let shipX = -3.9;
        let shipY = 0;
        let shipPitch = -6.6;
        const launchTime = 5.2;
        if (time < launchTime) {
          shipY = slipHeight(shipX);
        } else if (time < launchTime + 3) {
          const slideTime = time - launchTime;
          shipX = -3.9 + 0.92 * slideTime * slideTime;
          if (shipX > 4.4) {
            shipX = 4.4;
          }
          shipY = slipHeight(shipX);
        }
        const leaveSlipTime = launchTime + Math.sqrt(8.3 / 0.92);
        const airTime = time - leaveSlipTime;
        if (airTime >= 0) {
          shipX = 4.4 + 4.6 * Math.min(airTime, 0.75) + 0.9 * (1 - Math.exp(-Math.max(0, airTime - 0.75)));
          const slipEndY = slipHeight(4.4);
          shipY = airTime < 0.75 ? slipEndY - 0.5 * airTime - 3.6 * airTime * airTime : 0;
          shipPitch = airTime < 0.75 ? -6.6 - 38 * airTime : 0;
          if (airTime >= 0.75) {
            const settleTime = airTime - 0.75;
            const damping = Math.exp(-settleTime * 1.1);
            shipY = waterLevel - 0.35 + 0.75 * damping * Math.sin(settleTime * 5 - 1.2);
            shipPitch = -26 * damping * Math.cos(settleTime * 4.2);
            const sinking = smoothStepPose(time, 14, 22.6);
            shipY -= 2.6 * sinking;
            shipPitch += 10 * smoothStepPose(time, 13.6, 16) * (1 + 0.2 * Math.sin(time * 2));
          }
        }
        if (time > 23.4) {
          const recovery = smoothStepPose(time, 23.4, 27.4);
          if (recovery < 0.4) {
            const haulProgress = recovery / 0.4;
            shipX = lerp(8.7, 4.4, haulProgress);
            shipY = lerp(waterLevel - 2.9, slipHeight(4.4), haulProgress);
            shipPitch = lerp(10, 18, haulProgress) * (1 - haulProgress * 0.4);
          } else {
            shipX = lerp(4.4, -3.9, (recovery - 0.4) / 0.6);
            shipY = slipHeight(shipX);
            shipPitch = -6.6;
          }
        }
        tubBone.set({
          x: shipX,
          y: shipY,
          roll: shipPitch,
        });
        const pitchRad = shipPitch * DEGREE;
        const deckX = shipX - 0.25 * Math.cos(pitchRad) - 0.5 * Math.sin(pitchRad);
        const deckY = shipY + 0.5 * Math.cos(pitchRad) - 0.25 * Math.sin(pitchRad);
        const isAboard = time > 4.9 && time < 23.6;
        captain.at(deckX, 0, time < 4.9 ? 40 : 90);
        captain.y = deckY;
        captain.pose({
          ...namedPoses.stand,
          roll: -shipPitch * 0.8,
          free: 1,
          dy: 0,
          ...(isAboard
            ? {
                rightGrip: handPoses.saluteHand,
                head: [-4, 0, 0],
              }
            : {
                rightGrip: handPoses.handOnHeart,
              }),
          leftArm: [4, 5, 0],
        });
        const isCapAdrift = time > 19.6 && time < 23.6;
        floatingCap.set(
          isCapAdrift
            ? {
                x: shipX - 0.2 + 0.2 * Math.sin(time),
                y: waterLevel + 0.02 + 0.03 * Math.sin(time * 3),
                z: 0.1,
                roll: 6 * Math.sin(time * 2.2),
              }
            : HIDDEN_PLACE,
        );
        sinkBubbles.forEach((sinkBubble, i) => {
          const progress = fract(time * 0.8 + i / 8);
          sinkBubble.set(
            time > 15 && time < 22.5
              ? {
                  x: shipX + (hashNoise(i) - 0.5) * 1.8,
                  y: waterLevel + progress * 0.15,
                  z: (hashNoise(i, 2) - 0.5) * 1.1,
                  scale: (0.5 + hashNoise(i, 3)) * (progress < 0.8 ? progress + 0.3 : 0.01),
                }
              : HIDDEN_PLACE,
          );
        });
        const splashTime = leaveSlipTime + 0.75;
        splashDrops.forEach((drop, i) => {
          const age = time - splashTime - hashNoise(i, 6) * 0.12;
          const speed = 3.2 + hashNoise(i) * 4.2;
          const angle = hashNoise(i, 2) * 6.28;
          const height = speed * age - 4.9 * age * age;
          drop.set(
            age > 0 && height > -0.1
              ? {
                  x: 7.9 + Math.cos(angle) * age * (1.2 + hashNoise(i, 3) * 1.8),
                  y: waterLevel + height,
                  z: Math.sin(angle) * age * (1 + hashNoise(i, 4) * 1.4),
                  scale: 1.2,
                }
              : HIDDEN_PLACE,
          );
        });
        waves.forEach((wave, i) => {
          const age = time - splashTime - i * 0.6;
          wave.set(
            age > 0 && age < 4.5
              ? {
                  x: 8,
                  y: waterLevel + 0.03,
                  z: 0,
                  scale: [1 + age * 1.1, 1, 0.7 + age * 0.8],
                }
              : HIDDEN_PLACE,
          );
        });
        smokePuffs.forEach((puff, i) => {
          const progress = fract(time * 0.35 + i / 6);
          const isSmoking = time < 15.5 || time > 27;
          puff.set(
            isSmoking
              ? {
                  x: shipX + 0.62 - progress * 1.4,
                  y: shipY + 2.05 + progress * 1.7,
                  z: 0.2 * Math.sin(i * 3),
                  scale: 0.3 + progress * 1.6 * (progress < 0.85 ? 1 : (1 - progress) * 6),
                }
              : HIDDEN_PLACE,
          );
        });
        const officialFaint = rampUpDown(time, 4.5, 4.75, 11.5, 12.4);
        official.at(-0.2 + 0.9 * officialFaint, 2.1 + 0.5 * officialFaint, lerp(190, 120, officialFaint)).pose(
          officialFaint > 0.02
            ? blendPoses(
                namedPoses.relax,
                {
                  tilt: -84,
                  dy: 0.12,
                  leftArm: [20, 50, 0],
                  rightArm: [20, 50, 0],
                  leftLeg: [14 + 8 * Math.sin(time * 6) * (time < 6 ? 1 : 0), 6],
                  rightLeg: [4, 6],
                  free: 1,
                },
                officialFaint,
              )
            : time < 4.4
              ? clapPose(time * 11)
              : namedPoses.relax,
        );
        patroness.at(-2.2, 2, time < 6 ? 150 : 100).pose(
          time < 3
            ? composePose('relax', handPoses.shiftGrip(handPoses.waveHand, 0.04 * Math.sin(time * 7), 0, 0), 0, {
                head: [-8, 0, 0],
              })
            : time < 6
              ? cheekClutchPose
              : time > 19.6 && time < 23.4
                ? {
                    ...headClutchPose,
                    torso: [10, 0, 0],
                  }
                : composePose('relax', handPoses.shiftGrip(handPoses.waveHand, 0.06 * Math.sin(time * 8), 0.06, 0)),
        );
        foreman.at(-6.2, 1.9, 90).pose(
          time < 4.9
            ? {
                ...namedPoses.crossed,
              }
            : time < 6
              ? composePose('relax', handPoses.stopHand, handPoses.toLeftHand(handPoses.stopHand), {
                  torso: [14, 0, 0],
                  leftLeg: [26, 4],
                  rightLeg: [-24, 4],
                })
              : time > 23.2
                ? composePose(
                    'relax',
                    handPoses.shiftGrip(handPoses.waveHand, 0, 0.02, 0.07 * Math.sin(time * 7)),
                    handPoses.toLeftHand(handPoses.handOnHip),
                  )
                : composePose('crossed', handPoses.handOnChin, 0, {
                    head: [8, 0, 0],
                  }),
        );
        worker.at(1.9, 2, time > 6 ? 110 : 200).pose(
          time > 7 && time < 13
            ? {
                ...namedPoses.hands,
                leftArm: [168 + 10 * Math.sin(time * 9), 20, 0],
              }
            : time > 19.6 && time < 23.4
              ? shrugPose
              : {
                  ...namedPoses.belt,
                },
        );
        goingWellBubble.show(1.9, 2.1, 2.1, rampUpDown(time, 5.8, 6.1, 8, 8.3));
        holdingBubble.show(1.9, 2.1, 2.1, rampUpDown(time, 10, 10.3, 13.2, 13.5));
        planBubble.show(6.9, -0.55 - 0.5 * smoothStepPose(time, 16, 19), 0.9, rampUpDown(time, 15.4, 15.7, 18.6, 19));
        againBubble.show(-6, 2.15, 2, rampUpDown(time, 21, 21.3, 24.4, 24.8));
      },
    };
  },
};

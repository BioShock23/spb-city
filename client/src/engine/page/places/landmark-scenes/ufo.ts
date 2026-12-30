// @ts-nocheck
import {
  HIDDEN_PLACEMENT,
  addBoneMesh,
  addGradientPolygon,
  addPolygon,
  glossColor,
  headingDegrees,
  horizontalRing,
  localSpot,
  makeCueTrigger,
  placementMatrix,
  playSceneSound,
  walkRoute,
} from '../street-scene-kit.ts';
import { smoothStepPose } from '../../people/pose-math.ts';
import { handPoses } from '../scene-kit/hand-poses.ts';
import { poseWithHands, setBoneToHand } from '../scene-kit.ts';
import { blendPoses, namedPoses } from '../../people/pose-library.ts';
import { lerp } from '../../../shared/math/scalar.ts';
import type { Scene } from '../scene-engine.ts';

export const ufoScene: Scene = {
  id: 'ufo',
  title: 'НЛО «Горьковская»',
  words: 'горьковская тарелка инопланетяне шаверма',
  x: 206,
  y: 1880,
  yaw: 150,
  see: 340,
  near: 46,
  r: 36,
  size: 40,
  clear: 9,
  from: localSpot(206, 1880, 150, 4.4, 14.6, 0, 0, 13),
  note: '«Горьковская» с 2009 года похожа на тарелку. Иногда к ней прилетает родня: за шавермой',
  build(stage) {
    const cue = makeCueTrigger();
    const hullSilver = glossColor('#9aa6b4', 0.1);
    const saucerBone = stage.bone();
    const blueLight = [0.1, 0.5, 1, 0.95];
    stage.mesh(
      {
        bone: saucerBone,
      },
      (painter) => {
        painter.cylinder(
          0,
          0,
          0,
          [
            [0, -0.5],
            [1.5, -0.46],
            [2.6, -0.2],
            [4.6, 0.25],
            [4.75, 0.4],
            [4.6, 0.52],
            [2.6, 1.05],
            [1.9, 1.2],
          ],
          hullSilver,
          36,
        );
        painter.cylinder(
          0,
          1.1,
          0,
          [
            [1.9, 0],
            [1.75, 0.6],
            [1.2, 1.15],
            [0.5, 1.42],
            [0, 1.48],
          ],
          [0.02, 0.05, 0.06, 0.3],
          24,
        );
        painter.cylinder(
          0,
          -0.56,
          0,
          [
            [1.35, 0],
            [1.35, 0.1],
          ],
          [0.75, 1, 0.8, 0.95],
          24,
        );
        painter.cylinder(
          0,
          -0.54,
          0,
          [
            [0, 0],
            [1.35, 0],
          ],
          [0.75, 1, 0.8, 0.95],
          24,
        );
      },
    );
    const lightRings = [0, 1, 2].map((phase) => {
      const ringBone = stage.bone();
      stage.mesh(
        {
          bone: ringBone,
        },
        (painter) => {
          for (let i = phase; i < 24; i += 3) {
            const angle = (i / 24) * 6.2832;
            painter.box(Math.cos(angle) * 4.62, 0.24, Math.sin(angle) * 4.62, 0.3, 0.24, 0.3, phase ? blueLight : [1, 0.25, 0.6, 0.95]);
          }
        },
      );
      return ringBone;
    });
    const alienBone = addBoneMesh(stage, (painter) => {
      painter.loft(
        [
          horizontalRing(1.05, 0, 0, 0.28, 0.24),
          horizontalRing(1.5, 0, 0, 0.2, 0.18),
          horizontalRing(1.62, 0, 0, 0.3, 0.28),
          horizontalRing(1.95, 0, 0, 0.46, 0.4),
          horizontalRing(2.2, 0, 0, 0.34, 0.3),
          horizontalRing(2.3, 0, 0, 0.1, 0.1),
        ],
        glossColor('#6fd04a', 0.7),
        1,
      );
      for (const eyeSide of [-1, 0, 1]) {
        painter.box(eyeSide * 0.21, 1.86 + (eyeSide ? 0 : 0.12), 0.38, 0.13, 0.17, 0.07, [0.01, 0.01, 0.02, 0.1]);
      }
    });
    const hoverHeight = 8;
    const beamBone = stage.bone();
    stage.mesh(
      {
        bone: beamBone,
        air: 1,
      },
      (painter) => {
        for (let i = 0; i < 14; i++) {
          const angle = (i / 14) * 3.1416;
          const nextAngle = ((i + 1) / 14) * 3.1416;
          const glowAt = (angle: number) => 0.1 + 0.2 * (1 - Math.sin(angle));
          const beamColor = [0.5, 1, 0.68];
          addGradientPolygon(
            painter,
            [
              [Math.cos(angle) * 1.25, -0.5, -Math.sin(angle) * 1.25],
              [Math.cos(nextAngle) * 1.25, -0.5, -Math.sin(nextAngle) * 1.25],
              [Math.cos(nextAngle) * 2.3, -hoverHeight, -Math.sin(nextAngle) * 2.3],
              [Math.cos(angle) * 2.3, -hoverHeight, -Math.sin(angle) * 2.3],
            ],
            [
              [...beamColor, 1.16 + glowAt(angle)],
              [...beamColor, 1.16 + glowAt(nextAngle)],
              [...beamColor, 1.02 + glowAt(nextAngle) * 0.5],
              [...beamColor, 1.02 + glowAt(angle) * 0.5],
            ],
          );
        }
      },
    );
    const beamRings = [0, 1, 2, 3, 4].map(() => {
      const beamRingBone = stage.bone(HIDDEN_PLACEMENT);
      stage.mesh(
        {
          bone: beamRingBone,
          air: 1,
        },
        (painter) => {
          for (let i = 0; i < 14; i++) {
            const angle = (-i / 14) * 3.1416;
            const nextAngle = (-(i + 1) / 14) * 3.1416;
            addPolygon(
              painter,
              [
                [Math.cos(angle), 0, Math.sin(angle)],
                [Math.cos(nextAngle), 0, Math.sin(nextAngle)],
                [Math.cos(nextAngle), 0.05, Math.sin(nextAngle)],
                [Math.cos(angle), 0.05, Math.sin(angle)],
              ],
              [0.6, 1, 0.75, 1.42],
            );
          }
        },
      );
      return beamRingBone;
    });
    const beamSpotBone = stage.bone(HIDDEN_PLACEMENT);
    stage.mesh(
      {
        bone: beamSpotBone,
        air: 1,
      },
      (painter) => {
        for (let i = 0; i < 26; i++) {
          const angle = (i / 26) * 6.2832;
          const nextAngle = ((i + 1) / 26) * 6.2832;
          const spotColor = [0.5, 1, 0.66];
          addGradientPolygon(
            painter,
            [
              [0, 0.05, 0],
              [Math.cos(nextAngle) * 2.4, 0.05, -Math.sin(nextAngle) * 2.4],
              [Math.cos(angle) * 2.4, 0.05, -Math.sin(angle) * 2.4],
            ],
            [
              [...spotColor, 1.45],
              [...spotColor, 1.12],
              [...spotColor, 1.12],
            ],
          );
        }
      },
    );
    const buyer = stage.man({
      x: 0,
      z: 0,
      top: '#c4121a',
      pants: '#23262e',
      hat: 'beanie',
      hatc: '#ffd21c',
      solid: false,
    });
    const grandma = stage.man({
      x: -6,
      z: 3,
      isFemale: 1,
      top: '#6a4a63',
      coat: 2,
      hat: 'beanie',
      hatc: '#8a7a52',
      legs: '#3a2a1e',
      rightHandPose: 1,
    });
    stage.mesh(
      {
        man: grandma,
        hold: 'R',
      },
      (painter) => {
        painter.box(0, -0.62, 0.1, 0.34, 0.55, 0.24, glossColor('#2f6f6a'));
        painter.box(0, -0.1, -0.02, 0.03, 0.3, 0.03, glossColor('#888888'));
      },
    );
    const shawarmaBone = addBoneMesh(stage, (painter) => {
      painter.cylinder(
        0,
        -0.17,
        0,
        [
          [0, 0],
          [0.055, 0.02],
          [0.07, 0.2],
        ],
        glossColor('#f0ede4'),
        10,
      );
      painter.cylinder(
        0,
        0.02,
        0,
        [
          [0.068, 0],
          [0.075, 0.12],
          [0.05, 0.17],
          [0, 0.18],
        ],
        glossColor('#d9a55c'),
        10,
      );
      painter.box(0.02, 0.17, 0, 0.07, 0.04, 0.05, glossColor('#5e9a35'));
      painter.box(-0.03, 0.17, 0.01, 0.05, 0.04, 0.05, glossColor('#c4392a'));
    });
    const grandmaShoes = [-0.12, 0.14].map(() =>
      addBoneMesh(stage, (painter) =>
        painter.loft(
          [
            [
              [-0.045, 0, -0.08],
              [0.045, 0, -0.08],
              [0.05, 0, 0.17],
              [-0.05, 0, 0.17],
            ],
            [
              [-0.04, 0.1, -0.07],
              [0.04, 0.1, -0.07],
              [0.03, 0.07, 0.12],
              [-0.03, 0.07, 0.12],
            ],
          ],
          glossColor('#e9e7e0'),
          1,
        ),
      ),
    );
    return {
      tick(time: number) {
        const cycleTime = Math.max(0, time) % 41;
        const sceneTime = time < 0 ? time : cycleTime < 15 ? cycleTime : cycleTime < 20 ? 15 : cycleTime < 35 ? 35 - cycleTime : 0;
        const shownTime = Math.max(0, sceneTime);
        const beamPower = sceneTime < 0 ? 0 : smoothStepPose(shownTime, 2.4, 2.8) * (1 - smoothStepPose(shownTime, 11.6, 11.8));
        const arrive = smoothStepPose(shownTime, 0.1, 2.2);
        const leave = smoothStepPose(shownTime, 12.2, 14.6);
        const shipX = lerp(-26, 0, arrive) + leave * leave * 46;
        const shipY = lerp(26, hoverHeight, arrive) + leave * leave * 60 + 0.12 * Math.sin(shownTime * 2);
        const shipZ = lerp(-30, 0, arrive) - leave * 60;
        const shipRoll = (1 - arrive) * -14 + leave * 20;
        const shipMatrix = placementMatrix({
          x: shipX,
          y: shipY,
          z: shipZ,
          roll: shipRoll,
        });
        if (sceneTime < 0 || leave >= 1) {
          for (const shipBone of [saucerBone, ...lightRings, alienBone]) {
            shipBone.set(HIDDEN_PLACEMENT);
          }
        } else {
          saucerBone.set(shipMatrix);
          lightRings.forEach((ringBone, ringIndex) =>
            ringBone.set(
              Math.floor(shownTime * 7) % 3 == ringIndex
                ? shipMatrix.clone().multiply(
                    placementMatrix({
                      scale: [1.02, 1, 1.02],
                    }),
                  )
                : shipMatrix,
            ),
          );
          alienBone.set(
            shipMatrix.clone().multiply(
              placementMatrix({
                z: 0.5,
                a: 10 * Math.sin(shownTime * 2),
              }),
            ),
          );
        }
        const [playerX, playerZ] = stage.at(stage.player.x, stage.player.y);
        const playerHeading = headingDegrees(playerX - shipX, playerZ - shipZ);
        beamBone.set(
          beamPower > 0.02
            ? {
                x: shipX,
                y: shipY,
                z: shipZ,
                a: playerHeading,
                scale: [beamPower, 1, beamPower],
              }
            : HIDDEN_PLACEMENT,
        );
        beamSpotBone.set(
          beamPower > 0.02
            ? {
                x: 0,
                z: 0,
                scale: [beamPower, 1, beamPower],
              }
            : HIDDEN_PLACEMENT,
        );
        beamRings.forEach((beamRing, i) => {
          const riseT = (shownTime * 0.45 + i / 5) % 1;
          beamRing.set(
            beamPower > 0.5
              ? {
                  x: 0,
                  z: 0,
                  a: playerHeading,
                  y: riseT * (hoverHeight - 0.6),
                  scale: [2.29 - 1.05 * riseT, 1, 2.29 - 1.05 * riseT],
                }
              : HIDDEN_PLACEMENT,
          );
        });
        if (cycleTime < 15) {
          cue(time < 0 || cycleTime < 0.5 ? -1 : cycleTime, 'a', 2.4, () => playSceneSound(stage, (sound) => sound.sub1('chime')));
          cue(cycleTime < 0.5 ? -1 : cycleTime, 'z', 12.2, () => playSceneSound(stage, (sound) => sound.boom(60)));
        }
        const shawarmaRise = smoothStepPose(shownTime, 3.4, 6.2);
        const buyerRise = smoothStepPose(shownTime, 5.6, 11);
        const eatPose = poseWithHands(
          {
            ...namedPoses.relax,
            head: [4 + 4 * Math.sin(shownTime * 5), 0, 0],
          },
          handPoses.sipCup,
        );
        const lookUpPose = {
          ...namedPoses.relax,
          head: [-38, 0, 0],
          leftArm: [30, 30, 0],
          rightArm: [36, 30, 0],
        };
        const reachPose = {
          ...namedPoses.reach,
          torso: [-6, 0, 0],
        };
        if (shownTime > 11.4 && sceneTime >= 0) {
          buyer.at(0, 0, 0, -60).pose(namedPoses.relax);
        } else if (shownTime < 5.6) {
          buyer
            .at(0, 0, 20, 0)
            .pose(
              shownTime < 3.4
                ? blendPoses(eatPose, lookUpPose, smoothStepPose(shownTime, 2.5, 3))
                : blendPoses(lookUpPose, reachPose, smoothStepPose(shownTime, 3.8, 4.6)),
            );
        } else {
          buyer.at(0, 0, 20 + buyerRise * 200, buyerRise * (hoverHeight - 1.6)).pose({
            ...reachPose,
            free: 1,
            leftLeg: [24 * Math.sin(shownTime * 9), 6],
            rightLeg: [-24 * Math.sin(shownTime * 9), 6],
            leftKnee: 30 + 20 * Math.sin(shownTime * 8),
            rightKnee: 30 - 20 * Math.sin(shownTime * 8),
          });
        }
        if (shownTime < 3.4) {
          setBoneToHand(shawarmaBone, buyer, 'R');
        } else {
          shawarmaBone.set(
            shownTime > 10.6
              ? HIDDEN_PLACEMENT
              : {
                  x: 0.1,
                  z: 0.15,
                  y: Math.min(hoverHeight - 0.7, 1.35 + shawarmaRise * 1.35 + buyerRise * (hoverHeight - 1.6)),
                  a: shownTime * 150,
                  roll: 18 * Math.sin(shownTime * 2),
                },
          );
        }
        grandmaShoes.forEach((shoe, i) => {
          const fallT = shownTime - 11.5 - i * 0.35;
          const shoeDropHeight = hoverHeight - 1.4;
          shoe.set(
            fallT < 0 || sceneTime < 0
              ? HIDDEN_PLACEMENT
              : {
                  x: i ? 0.16 : -0.14,
                  z: i ? 0.12 : -0.05,
                  y: Math.max(0, shoeDropHeight - 4.9 * fallT * fallT),
                  a: i ? -24 : 15,
                  pitch: fallT < 1.2 ? fallT * 220 : 0,
                  roll: ((i && fallT > 1.2) as number | boolean, 0),
                },
          );
        });
        walkRoute(
          grandma,
          cycleTime,
          [
            [1, -6.4, 3.2],
            [13, 6.4, 3.4, -70],
            [19, 6.4, 3.4],
            [31, -6.4, 3.2, 60],
          ],
          'relax',
          {
            strideAmount: 0.7,
            stepLength: 0.7,
          },
        );
      },
    };
  },
};

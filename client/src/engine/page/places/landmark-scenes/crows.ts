import {
  DEG_TO_RAD,
  HIDDEN_PLACEMENT,
  PAPER_WHITE,
  addBoneMesh,
  buildBird,
  glossColor,
  headingDegrees,
  horizontalRing,
  localSpot,
  walkRoute,
} from '../street-scene-kit.ts';
import { smoothStepPose } from '../../people/pose-math.ts';
import { handPoses } from '../scene-kit/hand-poses.ts';
import { makeHandPose } from '../scene-kit/kit.ts';
import { mirrorHandPose, poseWithHands, setBoneToHand } from '../scene-kit.ts';
import { blendPoses, namedPoses } from '../../people/pose-library.ts';
import { lerp } from '../../../shared/math/scalar.ts';
import type { Scene } from '../scene-engine.ts';
import type { Bird } from '../street-scene-kit.ts';

export const crowsScene: Scene = {
  id: 'crows',
  title: 'Вороны-рэкетиры',
  words: 'ворона шаверма александровский парк',
  x: 112,
  y: 1803,
  yaw: 200,
  see: 200,
  near: 40,
  r: 26,
  size: 16,
  clear: 7,
  from: localSpot(112, 1803, 200, -2.6, 3.9, 0.1, 0.9, -16),
  note: 'Александровский парк, местная бригада. Шаверму лучше отдать сразу',
  build(stage) {
    const crows: Bird[] = [];
    for (let i = 0; i < 7; i++) {
      crows.push(
        buildBird(stage, {
          body: '#77756f',
          wing: '#141519',
          head: '#101114',
          beak: '#1c1c1e',
          neck: 0.09,
          up: 16,
          beakLength: 0.16,
          tail: 1,
          slim: 0.72,
        }),
      );
    }
    const bossCrow = crows[0];
    stage.mesh(
      {
        bone: bossCrow.headBone,
      },
      (painter) => {
        painter.loft(
          [
            horizontalRing(0.2, 0, 0.03, 0.085, 0.09),
            horizontalRing(0.26, 0, 0.03, 0.08, 0.085),
            horizontalRing(0.28, 0, 0.03, 0.03, 0.03),
          ],
          glossColor('#6b6257'),
          1,
        );
        painter.box(0, 0.195, 0.13, 0.13, 0.015, 0.1, glossColor('#5a5248'));
      },
    );
    stage.mesh(
      {
        bone: bossCrow.headBone,
      },
      (painter) =>
        painter.cylinder(
          0,
          0,
          0,
          [
            [0.075, 0],
            [0.09, 0.02],
            [0.075, 0.04],
          ],
          [0.8, 0.55, 0.1, 0.1],
          12,
        ),
    );
    const buyer = stage.man({
      x: 0,
      z: 0,
      a: 0,
      top: '#e0592a',
      pants: '#33415c',
      hat: 'beanie',
      hatc: '#f2be2c',
      solid: false,
    });
    const shawarma = addBoneMesh(stage, (painter) => {
      painter.cylinder(
        0,
        -0.17,
        0,
        [
          [0, 0],
          [0.055, 0.02],
          [0.075, 0.2],
        ],
        glossColor('#f0ede4'),
        10,
      );
      painter.cylinder(
        0,
        0.02,
        0,
        [
          [0.073, 0],
          [0.08, 0.12],
          [0.05, 0.17],
          [0, 0.18],
        ],
        glossColor('#d9a55c'),
        10,
      );
      painter.box(0.02, 0.17, 0, 0.08, 0.04, 0.05, glossColor('#5e9a35'));
      painter.box(-0.03, 0.17, 0.01, 0.05, 0.04, 0.05, glossColor('#c4392a'));
    });
    const napkin = addBoneMesh(stage, (painter) => painter.box(0, 0, 0, 0.22, 0.01, 0.2, glossColor(PAPER_WHITE)), HIDDEN_PLACEMENT);
    stage.mesh(
      {
        x: 3.3,
        z: -0.7,
      },
      (painter) => {
        painter.cylinder(
          0,
          0,
          0,
          [
            [0.24, 0],
            [0.28, 0.75],
            [0.31, 0.78],
            [0.31, 0.82],
            [0.25, 0.82],
            [0.22, 0.3],
          ],
          glossColor('#2d5a48', 0.1),
          14,
        );
      },
    );
    stage.solid(3.3, -0.7, 0.3);
    const crowSpots = [
      [0.1, 2],
      [-1.5, 1.5],
      [1.4, 1.75],
      [-2.2, 0.2],
      [2.4, 0.6],
      [1, 2.8],
      [2.3, 1.9],
    ];
    return {
      tick(time: number) {
        const cycleTime = time < 0 ? 0 : time % 27;
        const disperse = smoothStepPose(cycleTime, 20.5, 23.5);
        const closeIn = smoothStepPose(cycleTime, 1.5, 5);
        const surrender = smoothStepPose(cycleTime, 5.6, 7);
        const isLeaving = cycleTime > 7.6;
        const eatPose = poseWithHands(
          {
            ...namedPoses.relax,
            head: [4 + 4 * Math.sin(cycleTime * 5), 0, 0],
          },
          handPoses.sipCup,
        );
        const lookAroundPose = poseWithHands(
          {
            ...namedPoses.relax,
            torso: [-8, 0, 0],
            head: [22, 22 * Math.sin(cycleTime * 2.4), 0],
          },
          makeHandPose('R', [-0.055, 1.24, 0.22], [0.15, 1, 0]),
          mirrorHandPose({
            handPoint: [-0.04, 1.27, 0.275],
            fingerDirection: [0.85, 0.35, -0.25],
            palmNormal: [0.1, 0.05, -1],
            elbowDirection: [-0.7, -1, 0],
          }),
        );
        let unusedSlot;
        if (isLeaving) {
          if (cycleTime > 20) {
            walkRoute(
              buyer,
              cycleTime,
              [
                [20, 0.4, -5.6],
                [24, 0, -0.2, 0],
              ],
              eatPose,
              {
                strideAmount: 0.8,
                stepLength: 0.7,
                adjustPose: (pose) => poseWithHands(pose, handPoses.holdCup),
              },
            );
          } else {
            walkRoute(
              buyer,
              cycleTime,
              [
                [7.6, 0, -0.2],
                [8.4, 0, -0.2],
                [12.4, 0.4, -5.6, 0],
              ],
              {
                ...namedPoses.hands,
                leftArm: [150, 30, 0],
                rightArm: [150, 30, 0],
              },
              {
                back: 1,
                carry: {
                  ...namedPoses.hands,
                  leftArm: [158, 26, 0],
                  rightArm: [158, 26, 0],
                },
                strideAmount: 0.8,
                stepLength: 0.6,
              },
            );
          }
        } else {
          buyer.at(0, -0.2, 0).pose(
            cycleTime < 1.4
              ? eatPose
              : blendPoses(
                  blendPoses(eatPose, lookAroundPose, smoothStepPose(cycleTime, 1.4, 2)),
                  {
                    ...namedPoses.squat,
                    rightArm: [78, 0, 0],
                    rightElbow: 6,
                    head: [10, 0, 0],
                  },
                  surrender,
                ),
          );
        }
        if (!isLeaving && surrender < 0.35) {
          setBoneToHand(shawarma, buyer, 'R');
        } else if (isLeaving) {
          const dropT = smoothStepPose(cycleTime, 8.4, 8.7);
          if (cycleTime > 20) {
            setBoneToHand(shawarma, buyer, 'R');
          } else {
            shawarma.set(
              cycleTime > 14
                ? {
                    x: -0.23,
                    y: 0.07,
                    z: 0.55,
                    roll: 90,
                    scale: [0.6, 0.35, 0.6],
                  }
                : {
                    x: -0.23,
                    y: lerp(0.17, 0.08, dropT),
                    z: 0.55 + 0.02 * Math.sin(cycleTime * 20),
                    roll: 90 * dropT,
                    a: cycleTime > 9 ? 6 * Math.sin(cycleTime * 17) : 0,
                  },
            );
          }
        } else {
          const hand = buyer.hand('R');
          shawarma.set({
            x: hand.x,
            y: Math.max(0.17, hand.y + 0.1),
            z: hand.z + 0.03,
            roll: surrender * 0,
          });
        }
        crows.forEach((crow, i) => {
          const [spotX, spotZ] = crowSpots[i];
          const closeness = i ? lerp(1, 0.72, closeIn) : lerp(1, 0.62, closeIn);
          const isHopping = cycleTime > 1.5 && cycleTime < 5 && time >= 0;
          const swarm = smoothStepPose(cycleTime, 8.6, 9.8) * (1 - disperse);
          const swarmAngle = (i / 7) * 6.2832 + 0.4;
          let crowX = lerp(spotX * closeness, -0.23 + Math.cos(swarmAngle) * 0.62, swarm);
          let crowZ = lerp(spotZ * closeness, 0.55 + Math.sin(swarmAngle) * 0.62, swarm);
          let crowHeading = headingDegrees(-0.1 * (1 - swarm) - 0.23 * swarm - crowX, -0.2 * (1 - swarm) + 0.55 * swarm - crowZ);
          let crowY = isHopping
            ? Math.abs(Math.sin(cycleTime * 7 + i * 1.7)) * 0.09
            : swarm > 0 && swarm < 1
              ? 0.22 * Math.sin(swarm * 3.14)
              : 0;
          let crowAnimation: { turn?: number; nod: number; bow: number; flap?: number } = {
            turn: isHopping ? 0 : 14 * Math.sin(cycleTime * 1.3 + i * 2),
            nod: 8,
            bow: 4,
          };
          if (cycleTime > 20) {
            crowAnimation = {
              bow: 4,
              nod: 8,
              turn: 14 * Math.sin(cycleTime * 1.3 + i * 2),
              flap: disperse > 0 && disperse < 1 ? 0.4 + 0.4 * Math.sin(cycleTime * 14 + i) : 0,
            };
          }
          if (swarm >= 1 && cycleTime < 14) {
            crowAnimation = {
              bow: 44 * Math.pow(Math.abs(Math.sin(cycleTime * 4.4 + i * 1.3)), 2),
              nod: 20,
              flap: 0,
            };
          }
          if (cycleTime > 14 && cycleTime < 20 && i != 4) {
            crowAnimation = {
              bow: 0,
              nod: -14,
              flap: i && cycleTime < 17.5 ? 0.55 + 0.45 * Math.sin(cycleTime * 13 + i) : 0,
              turn: 20 * Math.sin(cycleTime + i),
            };
          }
          if (i == 0 && cycleTime > 4.4 && cycleTime < 5.6) {
            crowAnimation = {
              bow: 12,
              nod: 30 * Math.abs(Math.sin(cycleTime * 6)),
              flap: 0.25,
            };
          }
          if (i == 4 && cycleTime > 13.6 && cycleTime < 20.5) {
            const stealT = smoothStepPose(cycleTime, 13.6, 16.6);
            const fromX = crowX;
            const fromZ = crowZ;
            crowX = lerp(fromX, 2.75, stealT);
            crowZ = lerp(fromZ, -0.45, stealT);
            crowY = stealT < 1 ? 0.09 * Math.abs(Math.sin(cycleTime * 7)) : 0;
            crowHeading = stealT < 1 ? headingDegrees(2.75 - fromX, -0.45 - fromZ) : headingDegrees(0.55, -0.25);
            crowAnimation = {
              bow: smoothStepPose(cycleTime, 17, 17.5) * (1 - smoothStepPose(cycleTime, 17.9, 18.3)) * -14,
              nod: stealT < 1 ? 0 : -20,
              flap: smoothStepPose(cycleTime, 16.8, 17.2) * (1 - smoothStepPose(cycleTime, 18, 18.4)) * 0.5,
            };
            napkin.set(
              cycleTime < 17.4
                ? {
                    x: crowX - Math.sin(crowHeading * DEG_TO_RAD) * 0.36,
                    z: crowZ + Math.cos(crowHeading * DEG_TO_RAD) * 0.36,
                    y: crowY + 0.44 + 0.25 * smoothStepPose(cycleTime, 16.9, 17.3),
                    pitch: 70,
                    a: crowHeading,
                  }
                : cycleTime < 18
                  ? {
                      x: 3.3,
                      z: -0.7,
                      y: 0.95 - (cycleTime - 17.4) * 0.4,
                      pitch: 20,
                    }
                  : HIDDEN_PLACEMENT,
            );
          } else if (i == 4) {
            napkin.set(HIDDEN_PLACEMENT);
          }
          crow.set(
            {
              x: crowX,
              y: crowY,
              z: crowZ,
              a: crowHeading,
              scale: i ? 0.72 : 0.98,
            },
            crowAnimation,
          );
        });
      },
    };
  },
};

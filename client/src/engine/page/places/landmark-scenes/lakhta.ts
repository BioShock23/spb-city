// @ts-nocheck
import { DEG_TO_RAD, addBoneMesh, glossColor, headingDegrees, horizontalRing, makeCueTrigger } from '../street-scene-kit.ts';
import { smoothStepPose } from '../../people/pose-math.ts';
import { namedPoses } from '../../people/pose-library.ts';
import { makeHandPose } from '../scene-kit/kit.ts';
import type { Scene } from '../scene-engine.ts';

export const lakhtaScene: Scene = {
  id: 'lakhta',
  title: 'Облако зацепилось за шпиль',
  words: 'лахта центр башня облако альпинист',
  x: -7300,
  y: 5230,
  yaw: 110,
  see: 1500,
  near: 520,
  r: 160,
  size: 1100,
  from: [-7300, 5230, 291, 35],
  note: 'Лахта Центр, 462 метра. Облака регулярно цепляются за шпиль, снимает их дежурный альпинист',
  build(stage) {
    const [towerX, towerZ] = stage.at(-7704.6, 5354);
    const cue = makeCueTrigger();
    const faceHeading = headingDegrees(-towerX, -towerZ);
    const cloudBone = stage.bone();
    const cloudWhite = glossColor('#eef1f5');
    const cloudShadow = glossColor('#c9d0da');
    stage.mesh(
      {
        bone: cloudBone,
      },
      (painter) => {
        const cloudPuffs = [
          [0, 0, 0, 30],
          [-34, -4, 4, 24],
          [32, -3, -3, 25],
          [-58, -9, 0, 15],
          [58, -8, 2, 16],
          [-16, 15, -4, 22],
          [17, 17, 3, 23],
          [0, 27, 0, 15],
          [-44, 8, -8, 14],
          [45, 9, 6, 14],
          [-20, -9, 16, 18],
          [22, -10, -14, 18],
          [4, -10, 18, 19],
        ];
        for (const [puffX, puffY, puffZ, puffRadius] of cloudPuffs) {
          const puffRing = (heightShare: number, radiusShare: number) =>
            horizontalRing(puffY + puffRadius * heightShare, puffX, puffZ, puffRadius * radiusShare, puffRadius * radiusShare * 0.8, 16);
          painter.loft([puffRing(-0.96, 0.1), puffRing(-0.85, 0.5), puffRing(-0.68, 0.74), puffRing(-0.45, 0.89)], cloudShadow, 1);
          painter.loft(
            [
              puffRing(-0.45, 0.89),
              puffRing(-0.1, 1),
              puffRing(0.3, 0.95),
              puffRing(0.65, 0.74),
              puffRing(0.88, 0.42),
              puffRing(0.97, 0.12),
            ],
            cloudWhite,
            1,
          );
        }
      },
    );
    const climber = stage.man({
      x: towerX,
      z: towerZ,
      height: 112,
      y: 330,
      top: '#f26a1b',
      pants: '#1c2433',
      vest: '#d8e000',
      glove: '#111111',
      rightHandPose: 1,
      leftHandPose: 1,
      solid: false,
    });
    stage.mesh(
      {
        man: climber,
        hold: 'head',
      },
      (painter) =>
        painter.loft(
          [horizontalRing(0.02, 0, 0, 0.13, 0.15), horizontalRing(0.1, 0, 0, 0.12, 0.14), horizontalRing(0.17, 0, 0, 0.05, 0.06)],
          glossColor('#f4c81c', 0.1),
          1,
        ),
    );
    const safetyRope = addBoneMesh(stage, (painter) =>
      painter.cylinder(
        0,
        0,
        0,
        [
          [0.45, 0],
          [0.45, 1],
        ],
        glossColor('#c4121a'),
        6,
      ),
    );
    const cloudPoker = addBoneMesh(stage, (painter) => {
      painter.cylinder(
        0,
        -14,
        0,
        [
          [0.7, 0],
          [0.7, 34],
        ],
        glossColor('#2a2d33'),
        6,
      );
      painter.box(3, 19, 0, 7, 1.3, 1.3, glossColor('#c9ced3', 0.1));
      painter.box(6, 14.5, 0, 1.3, 5, 1.3, glossColor('#c9ced3', 0.1));
    });
    const unusedSideVector = [Math.cos((-faceHeading + 90) * DEG_TO_RAD), Math.sin((-faceHeading + 90) * DEG_TO_RAD)];
    return {
      tick(time: number) {
        const sceneTime = Math.max(0, time);
        const cycleTime = sceneTime % 30;
        const isPoking = cycleTime > 2 && cycleTime < 9 ? 1 : 0;
        const driftAway = smoothStepPose(cycleTime, 9.2, 18);
        const returnProgress = smoothStepPose(cycleTime, 25, 30);
        const squash = isPoking * (0.1 + 0.1 * Math.abs(Math.sin((cycleTime - 2) * 2.24)));
        const jiggle = cycleTime > 9 && cycleTime < 10.4 ? Math.sin((cycleTime - 9) * 14) * (1 - (cycleTime - 9) / 1.4) * 0.16 : 0;
        const driftDistance = driftAway * 260 * 1 + ((cycleTime > 25) as boolean, 0);
        const cloudShift = cycleTime < 25 ? driftDistance : -330 * (1 - returnProgress);
        cloudBone.set({
          x: towerX - unusedSideVector[0] * 0 + cloudShift * -Math.cos(faceHeading * DEG_TO_RAD),
          z: towerZ - cloudShift * Math.sin(faceHeading * DEG_TO_RAD),
          y: 528 + driftAway * 36 * (cycleTime < 25 ? 1 : 0) + 3 * Math.sin(sceneTime * 0.7),
          a: faceHeading,
          scale: [2.9 * (1 + squash + jiggle), 2.5 * (1 - squash * 0.4 - jiggle), 1.8],
          roll: isPoking ? 5 * Math.sin((cycleTime - 2) * 2.24) : 0,
        });
        const isJabbing = cycleTime > 2 && cycleTime < 9;
        const climberY = 386 + (isJabbing ? 9 * Math.abs(Math.sin((cycleTime - 2) * 2.24)) : 0);
        const climberX = towerX - Math.sin(faceHeading * DEG_TO_RAD) * 44;
        const climberZ = towerZ + Math.cos(faceHeading * DEG_TO_RAD) * 44;
        climber.at(climberX, climberZ, faceHeading + 180 - 30, climberY - 62).pose({
          ...namedPoses.reach,
          ...(cycleTime < 9
            ? {
                rightGrip: makeHandPose('R', [-0.02, 1.96, 0.16], [0, 1, 0.1]),
                leftGrip: makeHandPose('L', [-0.02, 1.78, 0.15], [0, 1, 0.1]),
              }
            : {
                leftArm: [40 + 50 * Math.sin(sceneTime * 2), 60, 0],
                rightArm: [160, 30 + 22 * Math.sin(sceneTime * 6), 0],
              }),
          free: 1,
          leftLeg: [30 + 6 * Math.sin(sceneTime * 2), 14],
          rightLeg: [20 - 6 * Math.sin(sceneTime * 2), 14],
          leftKnee: 60,
          rightKnee: 46,
        });
        const hand = climber.hand('R');
        cloudPoker.set(
          cycleTime < 9.2
            ? {
                x: hand.x,
                y: hand.y,
                z: hand.z,
                a: faceHeading,
                scale: 3.2,
                roll: -6 + 10 * Math.sin((cycleTime - 2) * 2.24) * isPoking,
              }
            : {
                x: hand.x,
                y: hand.y,
                z: hand.z,
                a: faceHeading,
                scale: 3.2,
                roll: 150,
              },
        );
        safetyRope.set({
          x: towerX - Math.sin(faceHeading * DEG_TO_RAD) * 3,
          z: towerZ + Math.cos(faceHeading * DEG_TO_RAD) * 3,
          y: climberY - 20,
          pitch: 0,
          scale: [2, 80, 2],
        });
      },
    };
  },
};

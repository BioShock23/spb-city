// @ts-nocheck
import { addPoliceCar, buildOfficer, buildPatrolChat, poseFacingPlayer, posedWith } from './kit.ts';
import { handPoses } from '../scene-kit/hand-poses.ts';
import { smoothStepPose } from '../../people/pose-math.ts';
import { blendPoses } from '../../people/pose-library.ts';
import type { Stage } from '../scene-engine/stage.ts';

/** двое полицейских играют в шахматы у машины */
export const chessPatrolScene = (stage: Stage, variant, chatLines: string[]) => {
  const chat = buildPatrolChat(stage, chatLines);
  const flashCar = addPoliceCar(stage, 'police', {
    x: -2.7,
    z: -1.1,
    a: 90,
  });
  const leftOfficer = buildOfficer(
    stage,
    {
      x: 1.15,
      z: 0.5,
      a: -90,
    },
    variant,
  );
  const rightOfficer = buildOfficer(
    stage,
    {
      x: 2.75,
      z: 0.5,
      a: 90,
    },
    variant + 1,
  );
  stage.mesh(
    {
      x: 1.95,
      z: 0.5,
    },
    (tableMesh) => {
      tableMesh.box(0, 0.66, 0, 0.7, 0.035, 0.6, [0.3, 0.19, 0.09, 0]);
      for (const side of [1, -1]) {
        for (const z of [0.24, -0.24]) {
          tableMesh.box(side * 0.3, 0, z, 0.03, 0.66, 0.03, [0.4, 0.4, 0.42, 0.1]);
        }
      }
      tableMesh.box(0, 0.696, 0, 0.42, 0.02, 0.42, [0.62, 0.45, 0.25, 0]);
      for (let file = 0; file < 8; file++) {
        for (let rank = 0; rank < 8; rank++) {
          if ((file + rank) & 1) {
            tableMesh.box(-0.175 + file * 0.05, 0.717, -0.175 + rank * 0.05, 0.05, 0.003, 0.05, [0.09, 0.045, 0.02, 0]);
          }
        }
      }
      [
        [0, 0],
        [0, 2],
        [0, 3],
        [1, 1],
        [1, 4],
        [1, 6],
        [2, 3],
        [3, 4],
        [7, 1],
        [7, 4],
        [7, 6],
        [6, 2],
        [6, 5],
        [5, 4],
        [4, 3],
      ].forEach(([file, rank]) =>
        tableMesh.cylinder(
          -0.175 + file * 0.05,
          0.718,
          -0.175 + rank * 0.05,
          [
            [0.018, 0],
            [0.009, 0.03],
            [0.014, 0.045],
            [0, 0.06 + ((file * rank) % 3) * 0.012],
          ],
          file < 4 ? [0.75, 0.65, 0.48, 0] : [0.05, 0.03, 0.02, 0.1],
          6,
        ),
      );
      for (const side of [1, -1]) {
        tableMesh.box(side * 0.8, 0.43, 0, 0.46, 0.035, 0.46, [0.05, 0.1, 0.25, 0]);
        tableMesh.box(side * 1.04, 0.47, 0, 0.03, 0.42, 0.46, [0.05, 0.1, 0.25, 0]);
        for (const x of [0.6, 1]) {
          for (const z of [0.2, -0.2]) {
            tableMesh.box(side * x, 0, z, 0.025, 0.44, 0.025, [0.4, 0.4, 0.42, 0.1]);
          }
        }
      }
    },
  );
  const thinkPose = posedWith('sit', {
    leftLeg: [80, 9],
    rightLeg: [80, 9],
    torso: [16, 0, 0],
    head: [22, 0, 0],
    rightGrip: handPoses.handOnChin,
  });
  const movePose = posedWith('sit', {
    leftLeg: [80, 9],
    rightLeg: [80, 9],
    torso: [22, 0, 0],
    head: [18, 0, 0],
    rightGrip: {
      root: 1,
      handPoint: [-0.02, 0.84, 0.56],
      fingerDirection: [0.1, -0.75, 0.7],
      palmNormal: [0.1, -0.7, -0.7],
      elbowDirection: [-0.8, -0.5, -0.2],
    },
  });
  return {
    tick(time: number) {
      flashCar(false);
      const elapsed = Math.max(0, time);
      const cycle = elapsed % 16;
      const moveAmount = (start: number) => smoothStepPose(cycle, start, start + 0.7) - smoothStepPose(cycle, start + 1.4, start + 2.1);
      const lookUp = smoothStepPose(elapsed, 1.5, 2.5) * (1 - smoothStepPose(Math.sin(elapsed * 0.35), 0.2, 0.6));
      leftOfficer.pose(blendPoses(thinkPose, movePose, moveAmount(5)));
      poseFacingPlayer(stage, rightOfficer, blendPoses(thinkPose, movePose, moveAmount(12)), time < 0 ? 0 : lookUp * (1 - moveAmount(12)));
      chat(time, leftOfficer, rightOfficer);
    },
  };
};

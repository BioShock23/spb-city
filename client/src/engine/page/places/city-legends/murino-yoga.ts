import { stargazerPoses, stargazerScene, swayPose } from './kit.ts';
import { BELOW_GROUND, createSpeechBubble, fadeWindow, sampleTrack } from '../scene-kit.ts';
import { smoothStepPose } from '../../people/pose-math.ts';
import { blendPoses, makeWalkPose, namedPoses, walkCycleLength } from '../../people/pose-library.ts';
import { lerpDegrees } from '../../../shared/math/scalar.ts';
import type { PersonSpec } from '../scene-engine/stage.ts';
import type { StargazerPose } from './kit.ts';
import type { Pose } from '../../people/pose-library.ts';
import type { PosedPerson } from '../../people/figure.ts';

/** сценка: инструктор по йоге и застывшие зеваки в Мурино */
export const murinoYogaScene = stargazerScene(
  {
    id: 'stars2',
    title: 'Мурино: вечная йога',
    x: 6361,
    y: 13084,
    yaw: 150,
    dist: 8,
    note: 'Мурино, двор. Инструктор по йоге решил, что это его группа. Гибкость отличная, на вопросы не отвечают.',
  },
  (stage) => {
    const gazers = ([
      [
        -2.2,
        -0.4,
        -55,
        'd',
        {
          top: '#394b63',
          pants: '#22242c',
        },
      ],
      [
        -0.2,
        -1.2,
        70,
        'a',
        {
          top: '#7b7f86',
          hat: 'beanie',
          hatc: '#8a2b22',
        },
      ],
      [
        1.9,
        -0.6,
        -60,
        'b',
        {
          isFemale: 1,
          long: 1,
          top: '#a8586f',
          pants: '#23262e',
        },
      ],
      [
        3.7,
        -1.5,
        -30,
        'c',
        {
          top: '#50603c',
          hat: 'hood',
          hatc: '#50603c',
        },
      ],
    ] as [number, number, number, StargazerPose, PersonSpec][]).map(([x, z, yaw, poseKey, look]): [PosedPerson, Pose] => [
      stage.man({
        x,
        z,
        a: yaw,
        pose: stargazerPoses[poseKey],
        ...look,
      }),
      stargazerPoses[poseKey],
    ]);
    const instructor = stage.man({
      x: -7,
      z: 1.8,
      top: '#19a08d',
      pants: '#5a2f8a',
      shoes: '#f0ece2',
      height: 1.8,
      hair: '#c79a55',
    });
    const mat = stage.bone();
    stage.mesh(
      {
        bone: mat,
      },
      (matMesh) => matMesh.box(0, 0, 0, 0.62, 0.025, 1.7, [0.5, 0.1, 0.42, 0]),
    );
    const rolledMat = stage.bone();
    stage.mesh(
      {
        bone: rolledMat,
      },
      (rolledMesh) =>
        rolledMesh.cylinder(
          0,
          -0.32,
          0,
          [
            [0.075, 0],
            [0.075, 0.64],
          ],
          [0.5, 0.1, 0.42, 0],
          10,
        ),
    );
    const inhaleBubble = createSpeechBubble(stage, 'И вдо-о-ох…', 2);
    const groupBubble = createSpeechBubble(stage, 'Группа, тянемся!', 2.5);
    const praiseBubble = createSpeechBubble(stage, 'Вот это растяжка', 2.5);
    const yogaRoute = [
      [0, 7.5, 2.3],
      [5.4, -0.1, 1.7],
      [6, -0.1, 1.7],
    ];
    return (time: number, elapsed: number) => {
      {
        const cycle = time < 7.8 ? -1 : (time - 7.8) % 21;
        const bubbleY = 2.15;
        inhaleBubble(-0.1, bubbleY, 1.7, fadeWindow(cycle, 0.4, 3.4));
        groupBubble(-0.1, bubbleY, 1.7, fadeWindow(cycle, 5, 8));
        praiseBubble(-0.1, 1.9, 1.7, fadeWindow(cycle, 11, 14.5));
      }
      gazers.forEach(([gazer, pose], i) => gazer.pose(swayPose(pose, elapsed, i)));
      const walkTime = Math.max(0, time);
      const at = sampleTrack(yogaRoute, walkTime);
      const unroll = smoothStepPose(walkTime, 7.4, 8.2);
      const joinAmount = smoothStepPose(walkTime, 9.4, 11.6);
      const deepenAmount = smoothStepPose(walkTime, 14.6, 16.6);
      mat.set(
        walkTime > 7.6
          ? {
              x: -0.1,
              y: 0.05,
              z: 1.7,
              scale: [1, 1, unroll + 0.01],
            }
          : BELOW_GROUND,
      );
      const joinPose = blendPoses(
        {
          ...namedPoses.relax,
          head: [0, 30 * Math.sin(walkTime * 2.2) * smoothStepPose(walkTime, 5.6, 6) * (1 - unroll), 0],
        },
        stargazerPoses.a,
        joinAmount,
      );
      instructor
        .at(at.x, at.z, lerpDegrees(at.a, 180, smoothStepPose(walkTime, 5.4, 6)), 0.14 * unroll)
        .pose(
          at.isMoving
            ? makeWalkPose(at.travelled / walkCycleLength, 1)
            : unroll < 1 && walkTime > 6.6
              ? blendPoses(namedPoses.relax, namedPoses.bag, Math.sin(Math.min(1, unroll) * Math.PI))
              : swayPose(completePose(blendPoses(joinPose, stargazerPoses.b, deepenAmount)), elapsed * 1.2 * joinAmount, 5),
        );
      if (walkTime < 7.5) {
        const hand = instructor.hand('R');
        rolledMat.set({
          x: hand.x,
          y: hand.y,
          z: hand.z,
          pitch: 90,
          a: at.a,
        });
      } else {
        rolledMat.set(BELOW_GROUND);
      }
    };
  },
);

const completePose = (pose: Pose) => ({
  ...pose,
  torso: pose.torso || [0, 0, 0],
  head: pose.head || [0, 0, 0],
  leftKnee: pose.leftKnee ?? 2,
  rightKnee: pose.rightKnee ?? 2,
});

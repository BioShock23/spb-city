import { buildCartGranny, stargazerPoses, stargazerScene, swayPose, walkCartGranny } from './kit.ts';
import { attachMeshToHand, placementToMatrix } from '../scene-kit.ts';
import type { PersonSpec } from '../scene-engine/stage.ts';
import type { StargazerPose } from './kit.ts';
import type { Pose } from '../../people/pose-library.ts';
import type { PosedPerson } from '../../people/figure.ts';

/** сценка: зеваки в Девяткино и голубь */
export const devyatkinoStargazersScene = stargazerScene(
  {
    id: 'stars1',
    title: 'Любуются на звёзды',
    x: 7021.5,
    y: 12400.5,
    yaw: 250,
    dist: 7.5,
    note: 'Девяткино. Любуются на звёзды в любое время суток. Не падают: закон притяжения тут работает по желанию.',
  },
  (stage) => {
    const gazers = ([
      [
        -1.9,
        0,
        -72,
        'a',
        {
          top: '#2b2f3a',
          hat: 'hood',
          hatc: '#2b2f3a',
        },
      ],
      [
        0.1,
        -0.7,
        62,
        'b',
        {
          top: '#6d2d2a',
          pants: '#3a3f4a',
          hat: 'cap',
          hatc: '#1c1c20',
        },
      ],
      [
        2,
        0.2,
        68,
        'e',
        {
          top: '#8a8577',
          pants: '#22242c',
          hat: 'beanie',
          hatc: '#4b5a3a',
          rightHandPose: 1,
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
    attachMeshToHand(stage, gazers[2][0], 'R', (mugMesh) => {
      mugMesh.cylinder(
        0,
        -0.08,
        0,
        [
          [0.03, 0],
          [0.045, 0.2],
        ],
        [0.75, 0.68, 0.55, 0],
        8,
      );
      mugMesh.cylinder(
        0,
        0.1,
        0,
        [
          [0.04, 0],
          [0.05, 0.05],
          [0.02, 0.09],
        ],
        [0.45, 0.3, 0.12, 0],
        8,
      );
    });
    const pigeon = stage.bone();
    stage.mesh(
      {
        bone: pigeon,
      },
      (pigeonMesh) => {
        const grey = [0.2, 0.22, 0.26, 0];
        pigeonMesh.loft(
          [
            [-0.16, 0.02],
            [-0.08, 0.06],
            [0.02, 0.075],
            [0.09, 0.05],
            [0.12, 0.03],
          ].map(([z, radius]) =>
            Array.from(
              {
                length: 8,
              },
              (unusedElement, i) => [Math.cos(i * 0.785) * radius, 0.1 + Math.sin(i * 0.785) * radius + z * 0.25, z],
            ),
          ),
          grey,
          1,
        );
        pigeonMesh.cylinder(
          0,
          0.14,
          0.11,
          [
            [0.03, 0],
            [0.036, 0.05],
            [0.015, 0.09],
          ],
          [0.08, 0.16, 0.15, 0],
          7,
        );
        pigeonMesh.box(0, 0.185, 0.16, 0.014, 0.014, 0.04, [0.5, 0.3, 0.2, 0]);
        for (const side of [-1, 1]) {
          pigeonMesh.box(side * 0.025, 0, 0.02, 0.01, 0.06, 0.01, [0.6, 0.2, 0.15, 0]);
        }
      },
    );
    const cartGranny = buildCartGranny(stage);
    const grannyRoute = [
      [0, 9, 1.8],
      [6, 3.7, 1.7],
      [12.4, 3.7, 1.7],
      [22, -7.5, 2.4],
      [23, -7.5, 2.4],
    ];
    return (time: number, elapsed: number) => {
      gazers.forEach(([gazer, pose], i) => gazer.pose(swayPose(pose, elapsed, i)));
      pigeon.set(
        gazers[1][0].boneMatrices[1].clone().multiply(
          placementToMatrix({
            x: 0,
            y: 1.36,
            z: -0.13,
            pitch: -62,
            scale: 1.15,
          }),
        ),
      );
      walkCartGranny(cartGranny, grannyRoute, time, 130, 6.8);
    };
  },
);

import { buildCartGranny, stargazerPoses, stargazerScene, swayPose, walkCartGranny } from './kit.ts';
import { RADIANS_PER_DEGREE, headingDegrees, placementToMatrix } from '../scene-kit.ts';
import { smoothStepPose } from '../../people/pose-math.ts';
import { Vector3 } from 'three';
import { fract } from '../../../shared/math/scalar.ts';
import type { PersonSpec } from '../scene-engine/stage.ts';
import type { StargazerPose } from './kit.ts';
import type { Pose } from '../../people/pose-library.ts';
import type { PosedPerson } from '../../people/figure.ts';

/** сценка: собака ждёт хозяина, который смотрит на звёзды */
export const kudrovoDogScene = stargazerScene(
  {
    id: 'stars3',
    title: 'Кудрово: собака ждёт',
    x: 10752,
    y: -3318,
    yaw: 205,
    dist: 8,
    note: 'Кудрово. Собака вышла погулять на десять минут. Хозяин любуется на звёзды третий час.',
  },
  (stage) => {
    const gazers = ([
      [
        -1.2,
        0,
        -58,
        'b',
        {
          top: '#c08a2e',
          pants: '#2b3a55',
          hat: 'beanie',
          hatc: '#20242e',
        },
      ],
      [
        2.1,
        -0.5,
        -75,
        'a',
        {
          top: '#26323f',
          coat: 1,
          hat: 'cap',
          hatc: '#5a5f66',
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
    const dogBody = stage.bone();
    const dogHead = stage.bone();
    const dogTail = stage.bone();
    const leash = stage.bone();
    const brown = [0.36, 0.2, 0.09, 0];
    const cream = [0.75, 0.68, 0.58, 0];
    stage.mesh(
      {
        bone: dogBody,
      },
      (bodyMesh) => {
        const dogRing = (z: number, y: number, halfWidth: number, halfHeight: number) =>
          Array.from(
            {
              length: 8,
            },
            (unusedElement, i) => [Math.cos(i * 0.785) * halfWidth, y + Math.sin(i * 0.785) * halfHeight, z],
          );
        bodyMesh.loft(
          [
            dogRing(-0.3, 0.16, 0.1, 0.1),
            dogRing(-0.18, 0.2, 0.13, 0.15),
            dogRing(0, 0.32, 0.12, 0.15),
            dogRing(0.12, 0.44, 0.1, 0.14),
            dogRing(0.17, 0.55, 0.07, 0.08),
          ],
          brown,
          1,
        );
        for (const side of [-1, 1]) {
          bodyMesh.box(side * 0.07, 0, 0.15, 0.05, 0.36, 0.06, cream);
          bodyMesh.box(side * 0.12, 0, -0.12, 0.07, 0.08, 0.26, brown);
          bodyMesh.box(side * 0.07, 0, 0.19, 0.055, 0.045, 0.1, cream);
        }
        bodyMesh.box(0, 0.5, 0.12, 0.17, 0.035, 0.15, [0.6, 0.03, 0.03, 0]);
      },
    );
    stage.mesh(
      {
        bone: dogHead,
      },
      (headMesh) => {
        headMesh.box(0, -0.02, 0, 0.18, 0.17, 0.18, brown, 0.85, 0.85);
        headMesh.box(0, -0.02, 0.13, 0.09, 0.08, 0.13, cream, 0.8, 0.8);
        headMesh.box(0, 0.04, 0.2, 0.04, 0.03, 0.02, [0.02, 0.02, 0.02, 0.1]);
        for (const side of [-1, 1]) {
          headMesh.box(side * 0.1, 0, -0.02, 0.035, 0.15, 0.09, [0.16, 0.08, 0.04, 0]);
          headMesh.box(side * 0.045, 0.085, 0.09, 0.022, 0.022, 0.01, [0.02, 0.02, 0.02, 0.1]);
        }
      },
    );
    stage.mesh(
      {
        bone: dogTail,
      },
      (tailMesh) => tailMesh.box(0, 0, -0.12, 0.04, 0.04, 0.26, brown),
    );
    stage.mesh(
      {
        bone: leash,
      },
      (leashMesh) => leashMesh.box(0, 0, 0.5, 0.016, 0.016, 1, [0.5, 0.03, 0.03, 0]),
    );
    const cartGranny = buildCartGranny(stage, {
      top: '#3f5a4a',
      hatc: '#b5574a',
    });
    const grannyRoute = [
      [0, -9, 2],
      [6, -3.4, 1.8],
      [12.4, -3.4, 1.8],
      [22, 7.8, 2.4],
      [23, 7.8, 2.4],
    ];
    return (time: number, elapsed: number) => {
      gazers.forEach(([gazer, pose], i) => gazer.pose(swayPose(pose, elapsed, i)));
      const ownerHand = gazers[0][0].hand('R');
      const dogX = 0.15;
      const dogZ = 0.75;
      const cycle = fract(elapsed / 6);
      const turnHead = smoothStepPose(cycle, 0.1, 0.2) * (1 - smoothStepPose(cycle, 0.45, 0.55));
      const lookUp = smoothStepPose(cycle, 0.7, 0.78) * (1 - smoothStepPose(cycle, 0.86, 0.94));
      const dogMatrix = placementToMatrix({
        x: dogX,
        z: dogZ,
        a: 20,
      });
      dogBody.set(dogMatrix);
      dogHead.set(
        dogMatrix.clone().multiply(
          placementToMatrix({
            y: 0.62,
            z: 0.17,
            a: turnHead * 75,
            pitch: -turnHead * 18 + lookUp * -22,
            roll: 8 * Math.sin(elapsed * 0.8),
          }),
        ),
      );
      dogTail.set(
        dogMatrix.clone().multiply(
          placementToMatrix({
            y: 0.1,
            z: -0.28,
            a: (time > 7 && time < 13 ? 38 : 9) * Math.sin(elapsed * (time > 7 && time < 13 ? 13 : 3)),
          }),
        ),
      );
      const collar = new Vector3(dogX, 0.55, dogZ + 0.1);
      const leashVector = collar.clone().sub(ownerHand);
      const leashLength = leashVector.length();
      leash.set({
        x: ownerHand.x,
        y: ownerHand.y,
        z: ownerHand.z,
        a: headingDegrees(leashVector.x, leashVector.z),
        pitch: Math.asin(-leashVector.y / leashLength) / RADIANS_PER_DEGREE,
        scale: [1, 1, leashLength],
      });
      walkCartGranny(cartGranny, grannyRoute, time, -130, 6.8);
    };
  },
);

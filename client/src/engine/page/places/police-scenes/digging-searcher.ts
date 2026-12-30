import { buildCourier, playRouteActor, posedWith } from './kit.ts';
import { createShaft } from '../scene-kit.ts';
import { handPoses } from '../scene-kit/hand-poses.ts';
import { smoothStepPose } from '../../people/pose-math.ts';
import { lerp } from '../../../shared/math/scalar.ts';
import type { Scene } from '../scene-engine.ts';

/** сценка: человек перекапывает двор в поисках закладки */
export const diggingSearcherScene = (slug: string, x: number, y: number, yaw: number, note: string, options: { t?: string } = {}): Scene => ({
  id: 'klad_' + slug,
  title: options.t || 'Археолог',
  words: 'закладка копает ямы',
  x,
  y,
  yaw,
  see: 170,
  near: 36,
  r: 20,
  size: 14,
  hidden: options.t ? 0 : 1,
  note,
  clear: 4,
  build(stage) {
    const digger = buildCourier(stage, {
      top: '#4a3b2c',
      hatc: '#3b2f24',
    });
    const holes = [
      [-3.2, 0.4],
      [-2.3, 1.7],
      [-1.6, -0.6],
      [-0.7, 0.9],
      [0.2, -0.9],
      [0.6, 1.9],
      [1.4, 0.4],
      [2.3, -0.6],
      [2.6, 1.5],
    ];
    stage.mesh({}, (holesMesh) => {
      for (const [x, z] of holes) {
        holesMesh.cylinder(
          x,
          0,
          z,
          [
            [0.3, 0],
            [0.29, 0.015],
            [0, 0.02],
          ],
          [0.012, 0.009, 0.007, 0],
          10,
        );
        holesMesh.cylinder(
          x + 0.42,
          0,
          z - 0.1,
          [
            [0.3, 0],
            [0.2, 0.13],
            [0.02, 0.21],
          ],
          [0.075, 0.05, 0.032, 0],
          8,
        );
      }
    });
    const shovel = stage.bone();
    const shovelAim = (swing: number) => createShaft([-0.04, -0.1 + 0.1 * swing, 0.6], [0, 1, -0.36 + 0.06 * swing]);
    const restShovel = shovelAim(0.4);
    stage.mesh(
      {
        bone: shovel,
      },
      (shovelMesh) => {
        shovelMesh.cylinder(
          0,
          0.25,
          0,
          [
            [0.016, 0],
            [0.016, 0.85],
          ],
          [0.3, 0.2, 0.1, 0],
          6,
        );
        shovelMesh.box(0, 0, 0, 0.2, 0.28, 0.025, [0.25, 0.26, 0.28, 0.1], 0.6);
        shovelMesh.box(0, 1.08, 0, 0.14, 0.03, 0.03, [0.3, 0.2, 0.1, 0]);
      },
    );
    const digPose = (time: number) => ({
      torso: [24 + 6 * Math.sin(time * 5), 0, 0],
      head: [10, 0, 0],
      rightGrip: shovelAim(Math.sin(time * 5)).gripRight(1),
      leftGrip: shovelAim(Math.sin(time * 5)).gripLeft(0.62),
      leftLeg: [18, 5],
      rightLeg: [-8, 5],
      leftKnee: 20,
      rightKnee: 10,
    });
    const restPose = (time: number) =>
      posedWith('relax', {
        rightGrip: handPoses.handOnChin,
        leftGrip: restShovel.gripLeft(0.92),
        head: [14, 14 * Math.sin(time * 1.5), 0],
      });
    return {
      tick(time: number) {
        const elapsed = Math.max(0, time);
        const round = Math.floor(elapsed / 7);
        const loopTime = elapsed % 7;
        const hole = holes[(round * 4 + 2) % 9];
        const nextHole = holes[(round * 4 + 6) % 9];
        playRouteActor(
          digger,
          [
            [0, hole[0], hole[1] - 0.5, 24, digPose],
            [3.6, hole[0], hole[1] - 0.5, 24, restPose],
            [
              5,
              hole[0],
              hole[1] - 0.5,
              null,
              0,
              {
                leftGrip: restShovel.gripLeft(0.92),
              },
            ],
            [7, nextHole[0], nextHole[1] - 0.5, 24, digPose],
          ],
          loopTime,
        );
        shovelAim(loopTime < 3.8 ? lerp(Math.sin(loopTime * 5), 0.4, smoothStepPose(loopTime, 3.6, 3.8)) : 0.4).set(shovel, digger);
      },
    };
  },
});

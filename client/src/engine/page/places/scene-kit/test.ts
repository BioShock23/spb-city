import { blendPoses, makeWalkPose, namedPoses, walkCycleLength } from '../../people/pose-library.ts';
import { smoothStepPose } from '../../people/pose-math.ts';
import type { Scene } from '../scene-engine.ts';
import type { HatKind } from '../../people/body/outfit.ts';
import type { PoseName } from '../../people/pose-library.ts';

export const testScene: Scene = {
  id: 'test',
  title: 'Проба',
  x: 52,
  y: -60,
  yaw: 20,
  see: 200,
  near: 40,
  hidden: 1,
  note: 'Проба',
  build(kit) {
    (Object.keys(namedPoses) as PoseName[]).forEach((poseName, poseIndex) => {
      const dummy = kit.man({
        x: -7 + (poseIndex % 8) * 2,
        z: -4 + (poseIndex >> 3) * 2.6,
        pose: namedPoses[poseName],
        top: ['#33415c', '#7a2f2a', '#4b5a3a', '#c9b48a'][poseIndex % 4],
        isFemale: poseIndex % 3 == 1,
        hat: [, 'beanie', 'police', 'cap', 'hood'][poseIndex % 5] as HatKind,
        hatc: '#1c2030',
        coat: poseIndex % 5 == 2 ? 1 : 0,
      });
    });
    const officer = kit.man({
      x: -4,
      z: 3.6,
      a: 90,
      top: '#1c2030',
      vest: '#c8d400',
      stripe: '#dddddd',
      hat: 'police',
      hatc: '#1d2740',
    });
    kit.mesh(
      {
        man: officer,
        hold: 'R',
      },
      (builder) =>
        builder.cylinder(
          0,
          -0.3,
          0,
          [
            [0.02, 0],
            [0.02, 0.6],
          ],
          [0.02, 0.02, 0.02, 0.1],
          8,
        ),
    );
    kit.panel(
      {
        x: 0,
        z: -5,
        y: 0,
      },
      4,
      2,
      kit.paintTexture(512, 256, (ctx, width, height) => {
        ctx.fillStyle = '#d23';
        ctx.fillRect(0, 0, width, height);
        ctx.fillStyle = '#fff';
        ctx.font = '700 90px sans-serif';
        ctx.fillText('Питер', 90, 160);
      }),
    );
    return {
      tick(time: number) {
        if (time < 0) {
          return officer.at(-4, 3.6, 90).pose(namedPoses.belt);
        }
        const walked = Math.min(7, time * 1.3);
        officer
          .at(-4 + walked, 3.6, 90)
          .pose(
            walked < 7
              ? makeWalkPose(walked / walkCycleLength)
              : blendPoses(makeWalkPose(walked / walkCycleLength), namedPoses.belt, smoothStepPose(time, 5.4, 5.9)),
          );
      },
    };
  },
};

import { attachMeshToHand, mirrorHandPose } from '../scene-kit.ts';
import { handPoses } from '../scene-kit/hand-poses.ts';
import { makeHandPose } from '../scene-kit/kit.ts';
import { buildOfficer, phoneScrollPose, poseFacingPlayer } from './kit.ts';
import { smoothStepPose } from '../../people/pose-math.ts';
import { makeWalkPose, namedPoses, walkCycleLength } from '../../people/pose-library.ts';
import type { Scene } from '../scene-engine.ts';
import type { Stage } from '../scene-engine/stage.ts';
import type { Pose } from '../../people/pose-library.ts';
import type { PosedPerson } from '../../people/figure.ts';

const passportHandTarget = makeHandPose('R', [-0.1, 1.24, 0.3], [0.1, 1, 0.1], [0.3, 0.15, -1]);

/** описание сценки наряда у метро */
export const metroPatrolScene = (slug: string, x: number, y: number, yaw: number, isDocumentCheck = 0, note = '', viewFrom?: number[]): Scene => ({
  id: 'nar_' + slug,
  title: 'Наряд у метро',
  words: 'полиция менты',
  x,
  y,
  yaw,
  see: 130,
  near: 45,
  r: 14,
  size: 10,
  hidden: 1,
  clear: 5,
  note,
  from: viewFrom,
  build(stage: Stage) {
    const variant = slug.length + Math.abs(x | 0);
    const officer = buildOfficer(
      stage,
      {
        rightHandPose: isDocumentCheck ? 1 : undefined,
      },
      variant,
    );
    const partner = buildOfficer(
      stage,
      {
        phone: !isDocumentCheck,
      },
      variant + 2,
    );
    const suspect = isDocumentCheck
      ? stage.man({
          x: 0.9,
          z: 0.7,
          a: 150,
          height: 1.72,
          top: '#6b5136',
          pants: '#2b3140',
          hat: 'beanie',
          hatc: '#7a2230',
        })
      : null;
    if (isDocumentCheck) {
      stage.mesh(
        {
          man: suspect!,
          hold: 'back',
        },
        (backpackMesh) => backpackMesh.box(0, -0.2, -0.06, 0.32, 0.46, 0.2, [0.05, 0.09, 0.06, 0], 0.8, 0.85),
      );
      attachMeshToHand(stage, officer, 'R', (passportMesh) => {
        passportMesh.box(0.004, -0.05, 0.055, 0.01, 0.14, 0.1, [0.35, 0.02, 0.03, 0]);
        passportMesh.box(0.011, -0.045, 0.055, 0.004, 0.13, 0.09, [0.8, 0.78, 0.7, 0]);
      });
    }
    return {
      tick(time: number) {
        const elapsed = Math.max(0, time);
        if (isDocumentCheck) {
          officer.at(-0.1, -0.25, -35);
          const reading = smoothStepPose(Math.sin(elapsed * 0.5), -0.2, 0.2);
          poseFacingPlayer(
            stage,
            officer,
            {
              torso: [4, 0, 0],
              head: [22 * reading, -6 * reading, 0],
              rightGrip: passportHandTarget,
              leftGrip: mirrorHandPose(handPoses.handOnHip),
            },
            1 - reading,
          );
          partner.at(-1.5, 0.35, -70);
          poseFacingPlayer(stage, partner, namedPoses.belt);
          suspect!.at(0.9, 0.7, 130);
          suspect!.pose({
            ...namedPoses.relax,
            head: [-4, 20 * Math.sin(elapsed * 0.7), 0],
            leftLeg: [4, 5],
            rightLeg: [-3, 4 + 3 * Math.sin(elapsed * 3)],
          });
          return;
        }
        const loopTime = elapsed % 30;
        const progress = loopTime < 5 ? loopTime / 5 : loopTime < 15 ? 1 : loopTime < 20 ? 1 - (loopTime - 15) / 5 : 0;
        const isWalking = loopTime < 5 || (loopTime > 15 && loopTime < 20);
        const walkYaw = isWalking ? (loopTime < 5 ? -90 : 90) : null;
        ([
          [officer, -0.2, namedPoses.belt],
          [partner, 0.75, phoneScrollPose],
        ] as [PosedPerson, number, Pose][]).forEach(([man, z, idlePose], i) => {
          man.at(-3 + i * 0.25 + 5.6 * progress, z, walkYaw ?? -12 + i * 20);
          if (isWalking && time >= 0) {
            man.pose(makeWalkPose((5.6 * progress) / walkCycleLength + i * 0.3, 0.75, i ? undefined : namedPoses.belt));
          } else {
            poseFacingPlayer(stage, man, idlePose, i ? smoothStepPose(Math.sin(elapsed * 0.6), 0.2, 0.6) : 1);
          }
        });
      },
    };
  },
});

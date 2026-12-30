import { makeWalkPose, namedPoses, walkCycleLength } from '../../people/pose-library.ts';
import { attachMeshToHand, mirrorHandPose } from '../scene-kit.ts';
import { chessPatrolScene } from './chess-patrol.ts';
import {
  addPoliceCar,
  buildOfficer,
  buildPatrolChat,
  headingDegrees,
  phoneScrollPose,
  poseFacingPlayer,
  sipCoffeePose,
  yawnStretchPose,
} from './kit.ts';
import { smoothStepPose } from '../../people/pose-math.ts';
import { lerp } from '../../../shared/math/scalar.ts';
import type { Scene } from '../scene-engine.ts';
import type { Flag } from '../../../shared/math/scalar.ts';
import type { Pose } from '../../people/pose-library.ts';

interface PatrolOptions {
  /** с названием сценка попадает в список мест */
  title?: string;
  /** реплики напарников */
  say?: string[];
  /** прислонился к машине */
  lean?: Flag;
  /** играют в шахматы */
  chess?: Flag;
  /** зеркально по X */
  flip?: Flag;
  /** модель машины */
  car?: string;
  light?: Flag;
}

const binocularHandTarget = {
  handPoint: [-0.082, 1.665, 0.215],
  fingerDirection: [0.3, 0.75, 0.1],
  palmNormal: [0.9, -0.2, -0.35],
  elbowDirection: [-0.9, -1, 0.1],
};

const leanPose = {
  ...namedPoses.crossed,
  torso: [-8, 0, 0],
  leftLeg: [14, 4],
  rightLeg: [22, -5],
  leftKnee: 2,
  rightKnee: 6,
};

const binocularScanPose = (time: number) => ({
  rightGrip: binocularHandTarget,
  leftGrip: mirrorHandPose(binocularHandTarget),
  torso: [10, 22 * Math.sin(time * 0.5), 0],
  leftLeg: [10, 6],
  rightLeg: [-8, 6],
  leftKnee: 12,
  rightKnee: 8,
});

/** описание сценки патруля у парка */
export const parkPatrolScene = (slug: string, x: number, y: number, yaw: number, variant: number, note: string, options: PatrolOptions = {}): Scene => ({
  id: 'duty_' + slug,
  title: options.title || 'Патруль у парка',
  words: 'полиция менты патруль парк',
  x,
  y,
  yaw,
  see: 180,
  near: 40,
  r: 22,
  size: 14,
  hidden: options.title ? 0 : 1,
  note,
  clear: 6,
  build(stage) {
    if (options.chess) {
      return chessPatrolScene(stage, variant, options.say!);
    }
    const chat = buildPatrolChat(stage, options.say);
    const mirror = options.flip ? -1 : 1;
    const flipX = (offset: number) => offset * mirror;
    const carKind = options.car || (variant % 3 == 1 ? 'bobik' : 'police');
    const flashCar = addPoliceCar(stage, carKind, {
      x: -2.7 * mirror,
      z: -0.9,
      a: variant % 2 ? -90 : 90,
    });
    const officer = buildOfficer(
      stage,
      {
        x: 0.75,
        z: -0.1,
        phone: !options.lean && (variant % 4 == 0 || variant % 4 == 3),
        rightHandPose: variant % 4 == 1 ? 1 : undefined,
      },
      variant,
    );
    const partner = buildOfficer(
      stage,
      {
        x: 2.3,
        z: 0.7,
      },
      variant + 1,
    );
    const parkYaw = variant % 2 ? 20 : -14;
    if (variant % 4 == 1) {
      attachMeshToHand(stage, officer, 'R', (cupMesh) => {
        cupMesh.cylinder(
          0,
          -0.06,
          0,
          [
            [0.028, 0],
            [0.038, 0.12],
            [0.04, 0.125],
          ],
          [0.75, 0.72, 0.66, 0],
          8,
        );
        cupMesh.cylinder(
          0,
          0.062,
          0,
          [
            [0.041, 0],
            [0.036, 0.015],
          ],
          [0.05, 0.03, 0.02, 0.1],
          8,
        );
      });
    }
    if (variant % 4 == 2) {
      stage.mesh(
        {
          man: officer,
          hold: 'head',
          y: 0,
          z: 0.17,
        },
        (binocularMesh) => {
          for (const side of [1, -1]) {
            binocularMesh.cylinder(
              side * 0.034,
              -0,
              0,
              [
                [0.028, 0],
                [0.03, 0.07],
              ],
              [0.02, 0.02, 0.02, 0.1],
              8,
            );
          }
        },
      );
    }
    const officerPosture = options.lean
      ? variant % 4 == 1
        ? (time: number) => ({
            ...sipCoffeePose(time),
            torso: leanPose.torso,
            leftLeg: leanPose.leftLeg,
            rightLeg: leanPose.rightLeg,
            leftKnee: 2,
            rightKnee: 6,
          })
        : leanPose
      : [phoneScrollPose, sipCoffeePose, binocularScanPose, phoneScrollPose][variant % 4];
    const officerX = (options.lean ? -2.5 : 0.75) * mirror;
    const officerZ = options.lean ? 0.28 : -0.1;
    const partnerPosture = [namedPoses.belt, yawnStretchPose, namedPoses.crossed, yawnStretchPose][variant % 4];
    const resolveTimedPose = (pose: Pose | ((time: number) => Pose), time: number) => (typeof pose == 'function' ? pose(time) : pose);
    return {
      tick(time: number) {
        flashCar(options.light && time >= 0 ? time * 0.6 : false);
        const elapsed = Math.max(0, time);
        officer.at(officerX, officerZ, options.lean ? 0 : flipX(parkYaw));
        const glance = variant % 4 == 2 ? 0 : smoothStepPose(Math.sin(elapsed * 0.35 - 1), 0.1, 0.5);
        const officerPose = resolveTimedPose(officerPosture, elapsed);
        if (variant % 4 == 2) {
          officer.pose(officerPose);
        } else {
          poseFacingPlayer(
            stage,
            officer,
            {
              ...officerPose,
              head: [lerp(officerPose.head?.[0] || 0, 0, glance), 0, 0],
            },
            glance,
          );
        }
        const stroll = smoothStepPose(elapsed, 2.5, 4.3) - smoothStepPose(elapsed, 15, 17);
        const isWalking = (elapsed > 2.5 && elapsed < 4.3) || (elapsed > 15 && elapsed < 17);
        const z = 0.7 + 1.6 * stroll;
        const x = (2.3 - 0.3 * stroll) * mirror;
        partner.at(x, z, isWalking ? headingDegrees(-0.3 * mirror, 1.6) + (elapsed > 15 ? 180 : 0) : -8 * mirror);
        if (isWalking) {
          partner.pose(makeWalkPose((stroll * 1.6) / walkCycleLength, 0.8, namedPoses.belt));
        } else {
          poseFacingPlayer(stage, partner, resolveTimedPose(stroll > 0.5 ? namedPoses.belt : partnerPosture, elapsed), time < 0 ? 0 : 1);
        }
        chat(time, officer, partner);
      },
    };
  },
});

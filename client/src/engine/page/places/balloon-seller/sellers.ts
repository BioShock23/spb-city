import { smoothStepPose } from '../../people/pose-math.ts';
import { namedPoses } from '../../people/pose-library.ts';
import { HIDDEN_PLACE, rampUpDown } from '../scene-kit.ts';
import { runPose } from '../police-scenes/kit.ts';
import { lerp } from '../../../shared/math/scalar.ts';
import type { BalloonCast } from './cast.ts';
import type { PosedPerson } from '../../people/figure.ts';

/** что происходит в сценке сейчас */
export interface BalloonMoment {
  hasPoliceRaid: number;
  cycleTime: number;
  /** продавцы заметили полицию, от 0 до 1 */
  alarm: number;
  isRaid: boolean;
}

/** продавец убегает от облавы с баллоном под мышкой */
const fleeWithTank = (seller: PosedPerson, tank: BalloonCast['tanks'][number], sellerIndex: number, homeX: number, homeZ: number, cycleTime: number) => {
  const fledDistance = (cycleTime - 23) * 4.4;
  const x = homeX - fledDistance;
  if (fledDistance < 34) {
    seller.at(x, homeZ + 0.9 * Math.min(1, fledDistance / 3) + sellerIndex * 0.5, -90).pose({
      ...runPose(fledDistance / 2.4),
      rightArm: [70, 8, 0],
      rightElbow: 70,
    });
    tank.b.set({
      x: x - 0.25,
      y: 0.55,
      z: homeZ + 0.95 * Math.min(1, fledDistance / 3) + sellerIndex * 0.5 + 0.3,
      roll: 78,
      scale: 1,
    });
  } else {
    seller.at(homeX, -60, 0);
    tank.b.set(HIDDEN_PLACE);
  }
};

/** продавцы надувают шары и бегут от облавы */
export const animateSellers = ({ sellers, tanks, sellerBalloons }: BalloonCast, { cycleTime, alarm, isRaid }: BalloonMoment) => {
  sellers.forEach((seller, sellerIndex: number) => {
    const homeX = [-0.75, 1.05][sellerIndex];
    const homeZ = [-0.4, -0.55][sellerIndex];
    if (isRaid && cycleTime < 36.4) {
      fleeWithTank(seller, tanks[sellerIndex], sellerIndex, homeX, homeZ, cycleTime);
      sellerBalloons[sellerIndex].set(HIDDEN_PLACE);
      return;
    }
    tanks[sellerIndex].b.set({
      x: tanks[sellerIndex].x,
      z: tanks[sellerIndex].z,
    });
    const sellerCycle = (cycleTime + sellerIndex * 4.5) % 9;
    const bending = rampUpDown(sellerCycle, 2.4, 3, 6.4, 7);
    const facingSide = sellerIndex ? -1 : 1;
    seller.at(homeX, homeZ, lerp(facingSide * -58, sellerIndex ? 20 : -6, bending) + 8 * Math.sin(cycleTime * 0.8 + sellerIndex));
    const isAlarmed = alarm > 0.5;
    seller.pose(
      isAlarmed
        ? {
            ...namedPoses.relax,
            head: [-4, 60 * Math.sin(cycleTime * 9), 0],
            torso: [-6, 0, 0],
          }
        : {
            torso: [lerp(12, 5, bending), 0, 0],
            head: [lerp(22, -3, bending), 6 * Math.sin(cycleTime * 1.4), 0],
            leftLeg: [6, 6],
            rightLeg: [-4, 6],
            leftKnee: 6,
            rightKnee: 6,
            leftArm: [14, 10, 0],
            leftElbow: 36,
            rightGrip: {
              handPoint: [lerp(-0.12, -0.2, bending), lerp(1.2, 1.27, bending), lerp(0.4, 0.47, bending)],
              fingerDirection: [0.1, 0.35, 1],
              palmNormal: [1, 0, 0],
              elbowDirection: [-0.7, -1, -0.2],
            },
          },
    );
    const handElements = seller.boneMatrices[14].elements;
    const hand = seller.hand('R');
    sellerBalloons[sellerIndex].set(
      isAlarmed
        ? HIDDEN_PLACE
        : {
            x: hand.x + 0.02,
            y: hand.y + 0.04,
            z: hand.z + 0.05,
            scale: 0.15 + 0.85 * smoothStepPose(sellerCycle, 0.2, 2.2) * (1 - smoothStepPose(sellerCycle, 8.2, 8.9)),
            roll: 6 * Math.sin(cycleTime * 2 + sellerIndex),
          },
    );
  });
};

/** связка шаров качается, а в облаву улетает */
export const animateBunch = (bunchBone: BalloonCast['bunchBone'], { cycleTime, isRaid }: BalloonMoment) => {
  bunchBone.set(
    isRaid && cycleTime < 36.4
      ? {
          y: Math.min(60, (cycleTime - 23) ** 1.4 * 1.6),
          x: -(cycleTime - 23) * 0.5,
        }
      : {
          y: 0.02 * Math.sin(cycleTime * 1.7),
          roll: 1.2 * Math.sin(cycleTime * 0.9),
        },
  );
};

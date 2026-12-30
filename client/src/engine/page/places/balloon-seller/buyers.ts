import { smoothStepPose } from '../../people/pose-math.ts';
import { blendPoses } from '../../people/pose-library.ts';
import { DEGREE, HIDDEN_PLACE, rampUpDown } from '../scene-kit.ts';
import { drinkGrip, idleSwayPose } from '../dumskaya.ts';
import { lerp } from '../../../shared/math/scalar.ts';
import type { BalloonCast } from './cast.ts';
import type { BalloonMoment } from './sellers.ts';

/** покупатель садится на землю, когда приехала полиция */
const sitThroughRaid = (buyer: BalloonCast['buyers'][number], buyerIndex: number, cycleTime: number) => {
  const sitDown = smoothStepPose(cycleTime, 23, 24.4);
  buyer.man.at(buyer.x, buyer.z, buyer.a * 0.3).pose(
    blendPoses(
      idleSwayPose(cycleTime, buyerIndex),
      {
        leftLeg: [88, 15],
        rightLeg: [99, 11],
        leftKnee: 6,
        rightKnee: 38,
        free: 1,
        dy: -0.8,
        torso: [-8, 0, 5 * Math.sin(cycleTime + buyerIndex)],
        head: [6 + 8 * Math.sin(cycleTime * 0.8 + buyerIndex), 20 * Math.sin(cycleTime * 0.6 + buyerIndex * 2), 10],
        leftArm: [-28, 14, 0],
        rightArm: [-28, 14, 0],
        leftElbow: 6,
        rightElbow: 6,
      },
      sitDown,
    ),
  );
};

const laughingPose = (cycleTime: number, buyerIndex: number, inhaling: number, laughStrength: number) => ({
  leftLeg: [5, 6],
  rightLeg: [-4, 6],
  leftKnee: 6 + 14 * laughStrength,
  rightKnee: 6 + 20 * laughStrength,
  torso: [
    3 - 6 * inhaling + 10 * laughStrength * (0.5 + 0.5 * Math.sin(cycleTime * 9)),
    6 * laughStrength * Math.sin(cycleTime * 1.7),
    8 * laughStrength * Math.sin(cycleTime * 1.9 + buyerIndex),
  ],
  head: [
    -8 * inhaling + 4 * laughStrength * Math.sin(cycleTime * 9),
    14 * laughStrength * Math.sin(cycleTime * 1.3),
    12 * laughStrength * Math.sin(cycleTime * 1.6 + buyerIndex),
  ],
  roll: 6 * laughStrength * Math.sin(cycleTime * 1.7 + buyerIndex),
  leftArm: [10 + 20 * laughStrength, 8 + 24 * laughStrength, 0],
  leftElbow: 24 + 40 * laughStrength,
  rightArm: [10, 10 + 26 * laughStrength, 0],
  rightElbow: 30,
});

/** покупатели вдыхают гелий и смеются */
export const animateBuyers = ({ buyers }: BalloonCast, { cycleTime, hasPoliceRaid }: BalloonMoment) => {
  buyers.forEach((buyer, buyerIndex: number) => {
    const buyerCycle = (cycleTime + buyerIndex * 5.2) % 15.5;
    const isCalm = !hasPoliceRaid || cycleTime < 22.6 || cycleTime > 36.4;
    const inhaling = rampUpDown(buyerCycle, 0.8, 1.5, 5.2, 5.6);
    const giggling = rampUpDown(buyerCycle, 6, 6.8, 13.6, 14.8);
    const laughStrength = giggling * (1 + 0.3 * buyerIndex);
    const man = buyer.man;
    if (hasPoliceRaid && cycleTime >= 22.6 && cycleTime < 36.4) {
      sitThroughRaid(buyer, buyerIndex, cycleTime);
      buyer.b.set(HIDDEN_PLACE);
      return;
    }
    man.at(
      buyer.x + 0.12 * laughStrength * Math.sin(cycleTime * 1.3 + buyerIndex),
      buyer.z + 0.1 * laughStrength * Math.cos(cycleTime * 1.1 + buyerIndex),
      lerp(buyer.a, buyer.a * 0.35, giggling),
    );
    const laughPose = laughingPose(cycleTime, buyerIndex, inhaling, laughStrength);
    man.pose(
      inhaling > 0.02
        ? {
            ...laughPose,
            rightGrip: {
              ...drinkGrip(),
              w: inhaling,
            },
          }
        : laughPose,
    );
    const headPos = man.head();
    const headingRad = man.a * DEGREE;
    const mouthOffset = 0.165;
    const balloonSize = buyerCycle < 0.8 ? 0 : 1 - 0.72 * smoothStepPose(buyerCycle, 1.6, 5.2);
    buyer.b.set(
      isCalm && inhaling > 0.6
        ? {
            x: headPos.x + Math.sin(headingRad) * mouthOffset,
            y: headPos.y - 0.13,
            z: headPos.z + Math.cos(headingRad) * mouthOffset,
            pitch: 74,
            a: -man.a,
            scale: Math.max(0.02, balloonSize),
          }
        : HIDDEN_PLACE,
    );
  });
};

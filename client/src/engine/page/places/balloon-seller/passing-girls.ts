import { vectorLength } from '../../../shared/math/vector-length.ts';
import { gripLibrary, makeWalkPose, walkCycleLength } from '../../people/pose-library.ts';
import { rampUpDown } from '../scene-kit.ts';
import { headingTo, idleSwayPose, raisedPalmGrip } from '../dumskaya.ts';
import { clampUnit, lerp } from '../../../shared/math/scalar.ts';
import type { BalloonCast } from './cast.ts';
import type { BalloonMoment } from './sellers.ts';
import type { PosedPerson } from '../../people/figure.ts';

const girlPaths = [
  [
    [-13, 1.2],
    [-0.6, 1.05],
    [13, 1.25],
  ],
  [
    [-14, 1.7],
    [-1.35, 1.45],
    [12.4, 1.75],
  ],
];

/** ставит человека на ломаный путь, false: путь пройден */
const walkAlongPath = (walker: PosedPerson, path: number[][], distance: number) => {
  let segment = 0;
  for (; segment < path.length - 2; segment++) {
    const segmentLength = vectorLength(path[segment + 1][0] - path[segment][0], path[segment + 1][1] - path[segment][1]);
    if (distance < segmentLength) {
      break;
    }
    distance -= segmentLength;
  }
  const from = path[segment];
  const to = path[segment + 1];
  const edgeLength = vectorLength(to[0] - from[0], to[1] - from[1]);
  const t = clampUnit(distance / edgeLength);
  walker.at(lerp(from[0], to[0], t), lerp(from[1], to[1], t), headingTo(from[0], from[1], to[0], to[1]));
  return t < 1;
};

/** девушки проходят мимо, останавливаются и отказываются от шарика */
export const animatePassingGirls = ({ passingGirls }: BalloonCast, { cycleTime }: BalloonMoment) => {
  const stopDistance = 12.5;
  const girlTime = cycleTime;
  passingGirls.forEach((girl, girlIndex: number) => {
    const stopTime = 1 + stopDistance / 1.35;
    const walked = girlTime < stopTime ? girlTime * 1.35 : girlTime < stopTime + 4.4 ? stopTime * 1.35 : (girlTime - 4.4) * 1.35;
    const isStopped = girlTime >= stopTime && girlTime < stopTime + 4.4;
    const distance = Math.min(walked, 40);
    const isWalking = walkAlongPath(girl, girlPaths[girlIndex], distance - 1.35);
    if (distance - 1.35 >= 26) {
      girl.at(13 + girlIndex, -60, 0);
    }
    if (isStopped || !isWalking) {
      const refusing = isStopped ? rampUpDown(girlTime, stopTime + 0.6, stopTime + 1, stopTime + 3.4, stopTime + 3.9) : 0;
      girl.at(girl.x, girl.z, isStopped ? (girlIndex ? 160 : 172) : 90).pose({
        ...idleSwayPose(cycleTime, girlIndex),
        head: [0, (girlIndex ? 20 : 26) * refusing * Math.sin(cycleTime * 7), 0],
        torso: [-5 * refusing, 0, 0],
        ...(girlIndex
          ? {
              rightGrip: gripLibrary.crossedArmRight,
              leftGrip: gripLibrary.crossedArmLeft,
            }
          : {
              rightGrip: {
                ...raisedPalmGrip,
                w: Math.max(0.01, refusing),
              },
            }),
      });
    } else {
      girl.pose(makeWalkPose((distance + girlIndex * 0.4) / walkCycleLength, 0.95));
    }
    passingGirls[girlIndex].stopTime = stopTime;
  });
};

import { namedPoses } from '../../people/pose-library.ts';
import { HIDDEN_PLACE } from '../scene-kit.ts';
import { runPose } from '../police-scenes/kit.ts';
import type { BalloonCast } from './cast.ts';
import type { BalloonMoment } from './sellers.ts';

/** полицейские прибегают, брошенные шары улетают */
export const animateRaid = ({ police, looseBalloons }: BalloonCast, { cycleTime }: BalloonMoment) => {
  police.forEach((officer, officerIndex: number) => {
    const runDistance = (cycleTime - 22.8 - officerIndex * 0.35) * 4.1;
    if (cycleTime < 22.8 || cycleTime > 36.4) {
      officer.at(12 + officerIndex, -60, 0);
    } else if (runDistance < 17 - officerIndex * 1.2) {
      officer.at(15 - runDistance, 1.45 + officerIndex * 0.25, -90).pose(runPose(runDistance / 2.4));
    } else {
      officer
        .at(-2 + officerIndex * 1.2, 1.45 + officerIndex * 0.25, officerIndex ? -165 : 170)
        .pose(officerIndex ? namedPoses.crossed : namedPoses.belt);
    }
  });
  looseBalloons.forEach((balloon, balloonIndex: number) => {
    const riseTime = cycleTime - 23.1 - balloonIndex * 0.25;
    balloon.set(
      riseTime > 0 && riseTime < 13
        ? {
            x: -1 + balloonIndex * 0.8 + 0.5 * Math.sin(riseTime + balloonIndex),
            y: 1.4 + riseTime * 1.5,
            z: -0.4 + 0.3 * Math.cos(riseTime * 0.8 + balloonIndex),
          }
        : HIDDEN_PLACE,
    );
  });
};

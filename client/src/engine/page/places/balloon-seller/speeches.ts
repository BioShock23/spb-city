import { rampUpDown } from '../scene-kit.ts';
import { isPlayerWithin } from '../dumskaya.ts';
import type { Stage } from '../scene-engine/stage.ts';
import type { BalloonCast } from './cast.ts';
import type { BalloonMoment } from './sellers.ts';
import type { SpeechSign } from '../scene-kit.ts';
import type { PosedPerson } from '../../people/figure.ts';

/** реплики по ходу сценки, вторая тройка только при облаве */
export const showSpeeches = (scene: Stage, speeches: SpeechSign[], { sellers, buyers, passingGirls, police }: BalloonCast, { cycleTime, hasPoliceRaid }: BalloonMoment) => {
  const sayAbove = (speaker: PosedPerson, speech: SpeechSign, opacity: number) => {
    const headPos = speaker.head();
    speech.show(headPos.x, headPos.y + 0.3, headPos.z + 0.1, opacity);
  };
  const firstStopTime = passingGirls[0].stopTime!;
  const isAudible = hasPoliceRaid || isPlayerWithin(scene, 15) ? 1 : 0;
  sayAbove(sellers[0], speeches[0], isAudible * rampUpDown(cycleTime, 1, 1.3, 4, 4.3));
  sayAbove(
    sellers[0],
    speeches[1],
    isAudible * rampUpDown(cycleTime, firstStopTime + 0.1, firstStopTime + 0.3, firstStopTime + 1.5, firstStopTime + 1.7),
  );
  sayAbove(
    passingGirls[0],
    speeches[2],
    isAudible * rampUpDown(cycleTime, firstStopTime + 1.3, firstStopTime + 1.5, firstStopTime + 3.4, firstStopTime + 3.6),
  );
  sayAbove(buyers[0].man, speeches[3], isAudible * rampUpDown(cycleTime, 6.2, 6.5, 8.9, 9.2));
  sayAbove(buyers[1].man, speeches[4], isAudible * rampUpDown(cycleTime, 15.8, 16.1, 18.6, 18.9));
  if (hasPoliceRaid) {
    sayAbove(sellers[1], speeches[5], rampUpDown(cycleTime, 22.2, 22.4, 24, 24.3));
    sayAbove(police[0], speeches[6], rampUpDown(cycleTime, 25, 25.2, 27.8, 28));
    sayAbove(buyers[2].man, speeches[7], rampUpDown(cycleTime, 28.6, 28.9, 33, 33.3));
  }
};

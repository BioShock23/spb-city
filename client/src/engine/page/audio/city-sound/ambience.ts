// @ts-nocheck
import { loopClip } from '../play-clip.ts';

/** мотор катера и куранты; записи места лежат в scape.ts, машин и трамваев в traffic-voices.ts */
export function createAmbience(audio, strike) {
  let lastQuarter = -1;
  let boatEngine = null;
  const playBoatEngine = ({ boat, speed }) => {
    if (!boat && !boatEngine) return;
    if (!boatEngine) {
      boatEngine = { isLoading: true };
      audio.loadClip('city/boat').then((clip) => clip && (boatEngine = loopClip(audio.context, clip, audio.world)));
    }
    if (boatEngine.isLoading) return;
    boatEngine.gain.setTargetAtTime(boat ? Math.min(0.9, 0.25 + 0.045 * speed) : 0, audio.context.currentTime, 0.2);
    boatEngine.rate.setTargetAtTime(0.45 + Math.min(0.9, speed * 0.045), audio.context.currentTime, 0.2);
  };
  /** куранты бьют каждые четверть часа, в полдень стреляет пушка */
  const strikeClock = (surroundings) => {
    const date = new Date();
    const quarter = date.getHours() * 4 + ((date.getMinutes() / 15) | 0);
    if (lastQuarter < 0) {
      lastQuarter = quarter;
    } else if (quarter != lastQuarter) {
      lastQuarter = quarter;
      const volume = 0.35 / (1 + surroundings.fort / 700);
      if (surroundings.fort < 4000) {
        const strikeCount = quarter % 4 ? 1 : (quarter / 4) % 12 || 12;
        for (let strikeIndex = 0; strikeIndex < strikeCount; strikeIndex++) {
          setTimeout(() => audio.isOn && strike(volume, quarter % 4 ? 1.25 : 1), strikeIndex * 2600);
        }
      }
      if (quarter == 48) {
        surroundings.noon();
      }
    }
  };
  return function update(surroundings) {
    if (!audio.context || !audio.isOn) {
      return;
    }
    surroundings = {
      speed: 0,
      fort: 10000,
      ...surroundings,
    };
    playBoatEngine(surroundings);
    strikeClock(surroundings);
  };
}

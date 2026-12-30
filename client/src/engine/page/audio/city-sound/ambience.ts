import { loopClip } from '../play-clip.ts';
import type { AudioState } from './voices.ts';
import type { LoopedClip } from '../play-clip.ts';
import type { SoundLevels } from '../../player/surroundings/sound-levels.ts';

/** мотор катера и куранты; записи места лежат в scape.ts, машин и трамваев в traffic-voices.ts */
type BoatEngine = LoopedClip & { isLoading?: boolean };

/** что слышно вокруг: лодка под игроком, расстояние до крепости, полуденный выстрел */
export interface Surroundings extends Partial<SoundLevels> {
  listenerHeight?: number;
  boat?: boolean;
  speed?: number;
  winter?: boolean;
  rain?: number;
  night?: boolean;
  noon?: () => void;
}

export function createAmbience(audio: AudioState, strike: (level: number, rate: number) => unknown) {
  let lastQuarter = -1;
  let boatEngine: BoatEngine | null = null;
  const playBoatEngine = ({ boat, speed }: Surroundings) => {
    if (!boat && !boatEngine) return;
    if (!boatEngine) {
      boatEngine = { isLoading: true } as BoatEngine;
      audio.loadClip('city/boat').then((clip) => clip && (boatEngine = loopClip(audio.context, clip, audio.world)));
    }
    if (boatEngine.isLoading) return;
    boatEngine.gain.setTargetAtTime(boat ? Math.min(0.9, 0.25 + 0.045 * speed!) : 0, audio.context.currentTime, 0.2);
    boatEngine.rate.setTargetAtTime(0.45 + Math.min(0.9, speed! * 0.045), audio.context.currentTime, 0.2);
  };
  /** куранты бьют каждые четверть часа, в полдень стреляет пушка */
  const strikeClock = (surroundings: Surroundings) => {
    const date = new Date();
    const quarter = date.getHours() * 4 + ((date.getMinutes() / 15) | 0);
    if (lastQuarter < 0) {
      lastQuarter = quarter;
    } else if (quarter != lastQuarter) {
      lastQuarter = quarter;
      const volume = 0.35 / (1 + surroundings.fort! / 700);
      if (surroundings.fort! < 4000) {
        const strikeCount = quarter % 4 ? 1 : (quarter / 4) % 12 || 12;
        for (let strikeIndex = 0; strikeIndex < strikeCount; strikeIndex++) {
          setTimeout(() => audio.isOn && strike(volume, quarter % 4 ? 1.25 : 1), strikeIndex * 2600);
        }
      }
      if (quarter == 48) {
        surroundings.noon!();
      }
    }
  };
  return function update(surroundings: Surroundings) {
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

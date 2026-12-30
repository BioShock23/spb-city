import type { LoadClip } from '../clips.ts';

const EDGE = 0.1;
const TURN = 1.4;
const UNHEARD = 0.004;
const REST = 8;

/** громкость записей в игре; в файлах они все одинаково громкие */
const LEVELS = { avenue: 0.38, people: 0.42, yard: 0.3, quay: 0.9, park: 0.36, night: 0.24, rain: 0.34, wind: 0.5 };

/**
 * Фоновые записи по кругу. Каждая грузится, когда впервые понадобилась, и отдыхает, когда её не слышно.
 * Запись в файле замкнута в кольцо, а края повторены, поэтому стыка нет. Длина у всех разная, и вместе они не повторяются.
 */
/** фоновый звук; `source` есть, пока он играет */
interface Bed {
  name: string;
  level: number;
  clip: AudioBuffer | null;
  isAsked: boolean;
  source: AudioBufferSourceNode | null;
  gain: GainNode | null;
  quietSince: number;
}

export function createBeds(context: AudioContext, output: AudioNode, loadClip: LoadClip) {
  const beds = Object.entries(LEVELS).map(([name, level]): Bed => ({ name, level, clip: null, isAsked: false, source: null, gain: null, quietSince: 0 }));

  const play = (bed: Bed) => {
    bed.gain = context.createGain();
    bed.gain.gain.value = 0;
    bed.gain.connect(output);
    bed.source = context.createBufferSource();
    bed.source.buffer = bed.clip;
    bed.source.loop = true;
    bed.source.loopStart = EDGE;
    bed.source.loopEnd = bed.clip!.duration - EDGE;
    bed.source.connect(bed.gain);
    bed.source.start(0, EDGE + Math.random() * (bed.clip!.duration - 2 * EDGE));
  };
  const stop = (bed: Bed) => {
    bed.source!.stop();
    bed.gain!.disconnect();
    bed.source = null;
  };

  return function update(levels: Partial<Record<string, number>>) {
    const now = context.currentTime;
    for (const bed of beds) {
      const wanted = levels[bed.name] ?? 0;
      const isHeard = wanted > UNHEARD;
      if (isHeard && !bed.isAsked) {
        bed.isAsked = true;
        loadClip(`city/${bed.name}`).then((clip) => (bed.clip = clip));
      }
      if (isHeard) bed.quietSince = now;
      if (isHeard && bed.clip && !bed.source) play(bed);
      if (!bed.source) continue;
      bed.gain!.gain.setTargetAtTime(isHeard ? bed.level * wanted : 0, now, TURN);
      if (now - bed.quietSince > REST) stop(bed);
    }
  };
}

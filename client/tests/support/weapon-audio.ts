/** узел: у каждого вида заполнены свои поля */
interface AudioNodeDouble {
  target: AudioNodeDouble | null;
  gain?: { value: number };
  pan?: { value: number };
}

interface SourceDouble extends AudioNodeDouble {
  buffer: { file: string };
  playbackRate: { value: number };
}


export interface PlayedSound {
  file: string;
  level: number;
  rate: number;
  when: number;
  offset: number;
  pan: number | null;
  /** дошёл ли до выхода */
  heard: boolean;
}

export interface GunAudioDouble {
  context: AudioContext;
  output: AudioNode;
  requested: string[];
  played: PlayedSound[];
}

/** Поддельные AudioContext и загрузка звуков: всё, что дошло до динамиков, попадает в журнал played. */
export const createAudio = ({ samples = () => [0.5], missing = [], sampleRate = 1000 }: { samples?: (file: string) => ArrayLike<number>; missing?: string[]; sampleRate?: number } = {}): GunAudioDouble => {
  const requested: string[] = [];
  const played: PlayedSound[] = [];
  const fileOf = (url: string) => url.replace(/^.*\//, '').replace(/\.m4a$/, '');

  (globalThis as { fetch: unknown }).fetch = async (url: string) => {
    requested.push(url);
    const file = fileOf(url);
    return { ok: !missing.includes(file), status: missing.includes(file) ? 404 : 200, arrayBuffer: async () => file };
  };

  const node = <Fields extends object>(fields: Fields) => ({
    ...fields,
    target: null,
    connect(this: AudioNodeDouble, target: AudioNodeDouble) {
      this.target = target;
      return target;
    },
  });
  const output = node({ name: 'output' });

  globalThis.StereoPannerNode = function (owner: unknown, { pan }: { pan: number }) {
    return node({ pan: { value: pan }, owner });
  } as unknown as typeof StereoPannerNode;

  const chainFrom = (start: AudioNodeDouble | null): AudioNodeDouble[] => (start ? [start, ...chainFrom(start.target)] : []);

  const context = {
    async decodeAudioData(file: string) {
      const data = Float32Array.from(samples(file));
      return { file, sampleRate, getChannelData: () => data };
    },
    createGain: () => node({ gain: { value: 1 } }),
    createBufferSource: () => node({
      buffer: null,
      playbackRate: { value: 1 },
      start(this: SourceDouble, when: number, offset: number) {
        const chain = chainFrom(this.target);
        const panner = chain.find((link) => link.pan);
        played.push({
          file: this.buffer.file,
          level: chain[0].gain!.value,
          rate: this.playbackRate.value,
          when,
          offset,
          pan: panner ? panner.pan!.value : null,
          heard: chain.includes(output),
        });
      },
    }),
  };

  return { context, output, requested, played } as unknown as GunAudioDouble;
};

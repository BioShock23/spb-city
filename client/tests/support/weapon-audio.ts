// @ts-nocheck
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
  const requested = [];
  const played = [];
  const fileOf = (url) => url.replace(/^.*\//, '').replace(/\.m4a$/, '');

  globalThis.fetch = async (url) => {
    requested.push(url);
    const file = fileOf(url);
    return { ok: !missing.includes(file), status: missing.includes(file) ? 404 : 200, arrayBuffer: async () => file };
  };

  const node = (fields) => ({
    ...fields,
    target: null,
    connect(target) {
      this.target = target;
      return target;
    },
  });
  const output = node({ name: 'output' });

  globalThis.StereoPannerNode = function (owner, { pan }) {
    return node({ pan: { value: pan }, owner });
  };

  const chainFrom = (start) => (start ? [start, ...chainFrom(start.target)] : []);

  const context = {
    async decodeAudioData(file) {
      const data = Float32Array.from(samples(file));
      return { file, sampleRate, getChannelData: () => data };
    },
    createGain: () => node({ gain: { value: 1 } }),
    createBufferSource: () => node({
      buffer: null,
      playbackRate: { value: 1 },
      start(when, offset) {
        const chain = chainFrom(this.target);
        const panner = chain.find((link) => link.pan);
        played.push({
          file: this.buffer.file,
          level: chain[0].gain.value,
          rate: this.playbackRate.value,
          when,
          offset,
          pan: panner ? panner.pan.value : null,
          heard: chain.includes(output),
        });
      },
    }),
  };

  return { context, output, requested, played };
};

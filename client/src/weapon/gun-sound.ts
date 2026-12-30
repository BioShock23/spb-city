import { SOUNDS } from './gun-sound/table.ts';

/** запись и секунда, с которой в ней начинается звук */
interface Clip {
  buffer: AudioBuffer;
  start: number;
}

interface Playing {
  level: number;
  rate: number;
  pan: number;
  tone: number;
  delay: number;
  /** насколько гуляет высота; знак всегда звучит одинаково */
  spread: number;
}

/** куда идут выстрелы и куда перезарядка, гильзы и щелчки */
export interface GunOuts {
  shots: AudioNode;
  hands: AudioNode;
  /** звук убийства: мимо компрессора стрельбы, иначе очередь его заглушит */
  signs?: AudioNode;
}

const SIGN = 'kill';

export type GunSound = ReturnType<typeof createGunSound>;

const SILENCE = 0.02;
const PITCH_SPREAD = 0.03;
const FILES = [...new Set(Object.values(SOUNDS).flatMap(({ files }) => files))];

const soundStart = (buffer: AudioBuffer) => {
  const samples = buffer.getChannelData(0);
  const first = samples.findIndex((value: number) => Math.abs(value) > SILENCE);
  return Math.max(0, first / buffer.sampleRate - 0.001);
};

const loadClip = async (context: BaseAudioContext, folder: string, file: string) => {
  const response = await fetch(`${folder}${file}.m4a`);
  if (!response.ok) throw new Error(`Звук ${file}: ${response.status}`);
  const buffer = await context.decodeAudioData(await response.arrayBuffer());
  return { buffer, start: soundStart(buffer) };
};

const pickFile = (files: string[], previous?: string) => {
  const fresh = files.filter((file) => files.length === 1 || file !== previous);
  return fresh[Math.floor(Math.random() * fresh.length)];
};

const startClip = (context: BaseAudioContext, output: AudioNode, clip: Clip, { level, rate, pan, tone, delay, spread }: Playing) => {
  const source = Object.assign(context.createBufferSource(), { buffer: clip.buffer });
  const gain = context.createGain();
  gain.gain.value = level;
  source.playbackRate.value = rate * (1 + (Math.random() * 2 - 1) * spread);
  if (tone) source.connect(new BiquadFilterNode(context, { type: 'lowpass', frequency: tone, Q: 0 })).connect(gain);
  else source.connect(gain);
  if (pan) gain.connect(new StereoPannerNode(context, { pan })).connect(output);
  else gain.connect(output);
  source.start(delay && context.currentTime + delay, clip.start);
};

/** outputs: отдельно для выстрелов shots и для перезарядки, гильз и щелчков hands. */
export const createGunSound = (context: BaseAudioContext, outputs: GunOuts, folder = 'sounds/') => {
  const clips = new Map<string, Clip>();
  const last = new Map<string, string>();
  const ready = Promise.all(FILES.map(async (file) => clips.set(file, await loadClip(context, folder, file))))
    .catch((error) => console.warn(error.message));

  const outputOf = (step: string) => {
    if (step === 'shot' || step === 'quiet') return outputs.shots;
    return (step === SIGN && outputs.signs) || outputs.hands;
  };

  const play = (step: string, weapon?: string | null, loudness = 1, pan = 0, tone = 0, delay = 0) => {
    const name = `${weapon}-${step}` in SOUNDS ? `${weapon}-${step}` : step;
    const { files, level, rate = 1 } = SOUNDS[name];
    const file = pickFile(files, last.get(name));
    last.set(name, file);
    const clip = clips.get(file);
    if (clip) startClip(context, outputOf(step), clip, { level: level * loudness, rate, pan, tone, delay, spread: step === SIGN ? 0 : PITCH_SPREAD });
  };
  return { play, ready };
};

import type { Game } from '../engine/page/boot/startup/game-object.ts';

/** каким сделать звук; flap: хлопки ткани */
export interface Mix {
  level: number;
  tone: number;
  pan?: number;
  flap?: number;
}

/** звук из узлов: источники и настройка под то, что слышно */
interface Sounding {
  sources: AudioScheduledSourceNode[];
  tune: (mix: Mix) => void;
}

export type Build = (context: BaseAudioContext, output: AudioNode) => Sounding;

/** куда подключать: узел или параметр, который звук качает */
type Target = AudioNode | AudioParam;

export type Sounds = () => Pick<Game['citySound'], 'audioContext' | 'out'>;

const NOISE_SECONDS = 3;
const FADE = 0.12;
const SILENT = 0.001;
const FORGET = 1.5;

const createNoise = (context: BaseAudioContext) => {
  const buffer = context.createBuffer(1, NOISE_SECONDS * context.sampleRate, context.sampleRate);
  const samples = buffer.getChannelData(0);
  let brown = 0;
  for (let i = 0; i < samples.length; i++) {
    brown = (brown + 0.04 * (Math.random() * 2 - 1)) / 1.04;
    samples[i] = brown * 3;
  }
  const seam = 4000;
  for (let i = 0; i < seam; i++) samples[samples.length - seam + i] = samples[samples.length - seam + i] * (1 - i / seam) + samples[i] * (i / seam);
  return { buffer, loopStart: seam / context.sampleRate };
};

export const createTools = (context: BaseAudioContext) => {
  const sources: AudioScheduledSourceNode[] = [];
  const noise = createNoise(context);
  const tools = {
    sources,
    set: (param: AudioParam, value: number, time = FADE) => param.setTargetAtTime(value, context.currentTime, time),
    gain: (value: number, target: Target) => {
      const node = context.createGain();
      node.gain.value = value;
      node.connect(target as AudioNode);
      return node;
    },
    filter: (type: BiquadFilterType, frequency: number, q: number, target: Target) => {
      const node = Object.assign(context.createBiquadFilter(), { type });
      node.frequency.value = frequency;
      node.Q.value = q;
      node.connect(target as AudioNode);
      return node;
    },
    tone: (type: OscillatorType, frequency: number, target: Target) => {
      const node = Object.assign(context.createOscillator(), { type });
      node.frequency.value = frequency;
      node.connect(target as AudioNode);
      node.start();
      sources.push(node);
      return node;
    },
    noise: (target: Target) => {
      const node = Object.assign(context.createBufferSource(), { ...noise, loop: true, loopEnd: NOISE_SECONDS });
      node.connect(target as AudioNode);
      node.start(0, Math.random() * 2);
      sources.push(node);
      return node;
    },
  };
  return tools;
};

/** Источник, который заводится, когда его слышно, и убирается, когда замолчал. */
export const createVoice = (sounds: Sounds, build: Build) => {
  let voice: (Sounding & { output: GainNode }) | null = null;
  let quiet = 0;
  const silence = { level: 0, tone: 300, pan: 0 };

  const stop = () => {
    voice!.output.disconnect();
    for (const source of voice!.sources) source.stop();
    voice = null;
  };

  return (mix: Mix | null, dt: number) => {
    const { audioContext: ac, out } = sounds();
    const audible = Boolean(mix) && mix!.level > SILENT;
    if (!ac || (!voice && !audible)) return;
    if (!voice) {
      const output = ac.createGain();
      output.connect(out!);
      voice = { output, ...build(ac, output) };
    }
    quiet = audible ? 0 : quiet + dt;
    if (quiet > FORGET) return stop();
    voice.tune(audible ? mix! : silence);
  };
};

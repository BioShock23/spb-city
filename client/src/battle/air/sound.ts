import type { Game } from '../../engine/page/boot/startup/game-object.ts';
import type { AirMix } from './loudness.ts';

/** звук из узлов: источники и настройка под то, что слышно */
interface Sounding {
  sources: AudioScheduledSourceNode[];
  tune: (mix: AirMix) => void;
}

type Build = (context: BaseAudioContext, output: AudioNode) => Sounding;

/** куда подключать: узел или параметр, который звук качает */
type Target = AudioNode | AudioParam;

type Sounds = () => Pick<Game['citySound'], 'audioContext' | 'out'>;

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

const createTools = (context: BaseAudioContext) => {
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

/** Звёздный мотор: низкий рокот винта, дробь цилиндров и шелест воздуха. */
const buildMotor: Build = (context, output) => {
  const { gain, filter, tone, noise, set, sources } = createTools(context);
  const pan = context.createStereoPanner();
  pan.connect(output);
  const master = gain(0, pan);
  const muffler = filter('lowpass', 600, 0.4, master);
  const beat = gain(0.75, muffler);
  tone('sawtooth', 58, gain(0.42, beat));
  tone('sawtooth', 87.4, gain(0.2, beat));
  tone('triangle', 116.7, gain(0.3, beat));
  noise(filter('bandpass', 340, 0.6, gain(0.8, beat)));
  tone('sine', 14.5, gain(0.22, beat.gain));
  tone('sine', 0.37, gain(0.08, beat.gain));
  return {
    sources,
    tune({ level, tone: frequency, pan: side }) {
      set(master.gain, level);
      set(muffler.frequency, frequency, 0.2);
      set(pan.pan, side!);
    },
  };
};

/** Ровный поток с порывами и хлопки ткани, пока купол раскрывается. */
const buildWind: Build = (context, output) => {
  const { gain, filter, tone, noise, set, sources } = createTools(context);
  const master = gain(0, output);
  const gusts = gain(0.8, master);
  const stream = filter('bandpass', 400, 0.45, gusts);
  const hiss = filter('highpass', 1800, 0.3, gain(0.5, gusts));
  const flaps = gain(0, output);
  const cloth = gain(0.5, filter('lowpass', 900, 0.7, flaps));
  noise(stream);
  noise(hiss);
  noise(cloth);
  tone('sine', 0.23, gain(0.16, gusts.gain));
  tone('sine', 0.61, gain(0.09, gusts.gain));
  tone('square', 12, gain(0.5, cloth.gain));
  return {
    sources,
    tune({ level, tone: frequency, flap = 0 }) {
      set(master.gain, level, 0.2);
      set(stream.frequency, frequency, 0.2);
      set(flaps.gain, flap, 0.06);
    },
  };
};

/** Источник, который заводится, когда его слышно, и убирается, когда замолчал. */
const createVoice = (sounds: Sounds, build: Build) => {
  let voice: (Sounding & { output: GainNode }) | null = null;
  let quiet = 0;
  const silence = { level: 0, tone: 300, pan: 0 };

  const stop = () => {
    voice!.output.disconnect();
    for (const source of voice!.sources) source.stop();
    voice = null;
  };

  return (mix: AirMix | null, dt: number) => {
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

export const createAirSound = (game: Pick<Game, 'citySound'>) => {
  const sounds: Sounds = () => game.citySound;
  return { motor: createVoice(sounds, buildMotor), wind: createVoice(sounds, buildWind) };
};

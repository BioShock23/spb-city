import { between } from '../shared/random.ts';
import { createSoundFiles } from '../shared/sound-files.ts';

export type CrashSound = ReturnType<typeof createCrashSound>;

const FILES = {
  big: ['crash-big-1', 'crash-big-2', 'crash-big-3', 'crash-big-4'],
  crunch: ['crash-mid-1', 'crash-mid-2', 'crash-mid-3', 'crash-mid-4', 'crash-mid-5'],
  glass: ['crash-glass-1', 'crash-glass-2', 'crash-glass-3'],
};
const WEIGHT = 'crash-big-3';
const HEAVY = 0.35;
const GLASS = 0.45;
const LIMITER = { threshold: -9, knee: 4, ratio: 12, attack: 0.001, release: 0.12 };

const { max, min } = Math;

const createLimiter = (context: BaseAudioContext, output: AudioNode) => {
  const limiter = context.createDynamicsCompressor();
  for (const [name, value] of Object.entries(LIMITER)) limiter[name as keyof typeof LIMITER].value = value;
  limiter.connect(output);
  return limiter;
};

const createPicker = () => {
  const last = new Map<string, string>();
  return (kind: keyof typeof FILES) => {
    const fresh = FILES[kind].filter((name) => name !== last.get(kind));
    last.set(kind, fresh[Math.floor(Math.random() * fresh.length)]);
    return last.get(kind)!;
  };
};

export const createCrashSound = (context: BaseAudioContext, output: AudioNode, folder = 'sounds/') => {
  const files = createSoundFiles(context, folder);
  const limiter = createLimiter(context, output);
  const pick = createPicker();
  const clips = new Map<string, AudioBuffer>();
  const skidLevel = context.createGain();
  skidLevel.gain.value = 0;
  skidLevel.connect(limiter);

  const loadSkid = async () => {
    const [buffer, { slide }] = await Promise.all([files.clip('car-loops'), files.json('car-loops')]);
    const source = Object.assign(context.createBufferSource(), { buffer, loop: true, loopStart: slide.at, loopEnd: slide.at + slide.length });
    source.playbackRate.value = 0.85;
    source.connect(skidLevel);
    source.start(0, slide.at);
  };
  const ready = Promise.all([...Object.values(FILES).flat().map(async (name) => clips.set(name, await files.clip(name))), loadSkid()])
    .catch((error) => console.warn(error.message));

  const lowpass = (frequency: number, target: AudioNode) => {
    const node = Object.assign(context.createBiquadFilter(), { type: 'lowpass' } as const);
    node.frequency.value = frequency;
    node.connect(target);
    return node;
  };
  const play = (name: string, target: AudioNode, { level, rate, delay = 0 }: { level: number; rate: number; delay?: number }) => {
    const buffer = clips.get(name);
    if (!buffer) return;
    const source = Object.assign(context.createBufferSource(), { buffer });
    const gain = context.createGain();
    gain.gain.value = level;
    source.playbackRate.value = rate;
    source.connect(gain).connect(target);
    source.start(context.currentTime + delay);
  };

  return {
    ready,
    hit(power: number, { nearness = 1, side = 0 } = {}) {
      const place = context.createStereoPanner();
      place.pan.value = side * 0.7;
      place.connect(limiter);
      const air = lowpass(900 + 17000 * nearness * nearness, place);
      const loudness = nearness * (0.14 + 1.1 * power);

      play(WEIGHT, lowpass(240, air), { level: loudness * 1.5, rate: between(0.7, 0.85) });
      play(pick('crunch'), lowpass(1800 + 14000 * power, air), { level: loudness * 0.8, rate: between(0.85, 1.1) });
      if (power > HEAVY) play(pick('big'), air, { level: loudness * min(1, power * 1.2), rate: between(0.9, 1.08), delay: between(0, 0.02) });
      if (power > GLASS) play(pick('glass'), air, { level: loudness * max(0.25, power * 0.55), rate: between(0.92, 1.1), delay: between(0.03, 0.09) });
    },
    skid: (level: number) => skidLevel.gain.setTargetAtTime(level, context.currentTime, 0.06),
  };
};

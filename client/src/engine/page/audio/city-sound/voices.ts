import type { LoadClip } from '../clips.ts';

/** простые звуки, из которых собраны остальные: тон и всплеск шума */
/** звук города: пока он не запущен, `context` и шин ещё нет */
export interface AudioState {
  context: AudioContext;
  world: GainNode;
  city: GainNode;
  isOn: boolean;
  channels: { siren?: SirenChannel };
  loadClip: LoadClip;
  /** случайная запись из набора */
  pick: ((name: string) => AudioBuffer | undefined) | undefined;
  whiteNoise: AudioBuffer;
}

/** ручки сирены: громкость, срез, сторона и скорость завывания */
interface SirenChannel {
  g: AudioParam;
  frequency: AudioParam;
  pan: AudioParam;
  wobbleFrequency: AudioParam;
}

export type Voices = ReturnType<typeof createVoices>;

export function createVoices(audio: AudioState) {
  const now = () => audio.context.currentTime;
  const glide = (parameter: AudioParam, target: number, timeConstant = 0.15) => parameter.setTargetAtTime(target, now(), timeConstant);
  const playTone = (
    frequency: number,
    duration: number,
    volume: number,
    pan = 0,
    waveform: OscillatorType = 'sine',
    endFrequency?: number,
  ) => {
    const oscillator = audio.context.createOscillator();
    const gain = audio.context.createGain();
    const panner = audio.context.createStereoPanner();
    const startTime = now();
    oscillator.type = waveform;
    oscillator.frequency.setValueAtTime(frequency, startTime);
    if (endFrequency) {
      oscillator.frequency.exponentialRampToValueAtTime(endFrequency, startTime + duration);
    }
    gain.gain.setValueAtTime(0.0001, startTime);
    gain.gain.linearRampToValueAtTime(volume, startTime + Math.min(0.012, duration * 0.2));
    gain.gain.exponentialRampToValueAtTime(0.0001, startTime + duration);
    panner.pan.value = pan;
    oscillator.connect(gain);
    gain.connect(panner);
    panner.connect(audio.world);
    oscillator.start(startTime);
    oscillator.stop(startTime + duration + 0.05);
  };
  const playNoise = (
    frequency: number,
    resonance: number,
    duration: number,
    volume: number,
    filterType: BiquadFilterType = 'bandpass',
    noise?: AudioBuffer,
  ) => {
    const source = audio.context.createBufferSource();
    const filter = audio.context.createBiquadFilter();
    const gain = audio.context.createGain();
    const startTime = now();
    source.buffer = noise || audio.whiteNoise;
    filter.type = filterType;
    filter.frequency.value = frequency;
    filter.Q.value = resonance;
    gain.gain.setValueAtTime(volume, startTime);
    gain.gain.exponentialRampToValueAtTime(0.0001, startTime + duration);
    source.connect(filter);
    filter.connect(gain);
    gain.connect(audio.world);
    source.start(startTime, Math.random() * 2.5, duration + 0.05);
  };
  return { now, glide, playTone, playNoise };
}

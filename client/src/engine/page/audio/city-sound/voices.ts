// @ts-nocheck
/** простые звуки, из которых собраны остальные: тон и всплеск шума */
export function createVoices(audio) {
  const now = () => audio.context.currentTime;
  const glide = (parameter, target, timeConstant = 0.15) => parameter.setTargetAtTime(target, now(), timeConstant);
  const playTone = (frequency, duration: number, volume, pan = 0, waveform = 'sine', endFrequency) => {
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
  const playNoise = (frequency, resonance, duration: number, volume, filterType = 'bandpass', noise) => {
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

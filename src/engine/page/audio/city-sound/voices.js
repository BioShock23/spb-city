/** простые звуки, из которых собраны остальные: шумовая петля, тон, всплеск шума, колокол */
export function createVoices(audio) {
  const now = () => audio.context.currentTime;
  const makeLoopChannel = (noise, filterType, frequency, resonance = 0.7, withPan) => {
    const source = audio.context.createBufferSource();
    const filter = audio.context.createBiquadFilter();
    const gain = audio.context.createGain();
    source.buffer = noise;
    source.loop = true;
    source.loopEnd = noise.duration - 2000 / audio.context.sampleRate;
    filter.type = filterType;
    filter.frequency.value = frequency;
    filter.Q.value = resonance;
    gain.gain.value = 0;
    source.connect(filter);
    filter.connect(gain);
    let panner = null;
    if (withPan) {
      panner = audio.context.createStereoPanner();
      gain.connect(panner);
      panner.connect(audio.master);
    } else {
      gain.connect(audio.master);
    }
    source.start(0, Math.random() * 2);
    return {
      g: gain.gain,
      frequency: filter.frequency,
      pan: panner && panner.pan,
    };
  };
  const glide = (parameter, target, timeConstant = 0.15) => parameter.setTargetAtTime(target, now(), timeConstant);
  const playTone = (frequency, duration, volume, pan = 0, waveform = 'sine', endFrequency) => {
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
    panner.connect(audio.master);
    oscillator.start(startTime);
    oscillator.stop(startTime + duration + 0.05);
  };
  const playNoise = (frequency, resonance, duration, volume, filterType = 'bandpass', noise) => {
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
    gain.connect(audio.master);
    source.start(startTime, Math.random() * 2.5, duration + 0.05);
  };
  const ringBell = (volume, pan = 0, pitch = 1) => {
    for (const [frequency, partialVolume, partialDuration] of [
      [220, 0.5, 5],
      [440, 0.7, 4],
      [528, 0.5, 3.2],
      [660, 0.4, 2.6],
      [880, 0.35, 2],
      [1210, 0.2, 1.2],
    ]) {
      playTone(frequency * pitch, partialDuration, volume * partialVolume, pan);
    }
  };
  return { now, makeLoopChannel, glide, playTone, playNoise, ringBell };
}

/** шорох лезвий по льду и удары прыжков */
export function createSkatingSound(host) {
  let noiseSource = null;
  let noiseFilter;
  let noiseGain;
  const setBladeSound = (volume, frequency) => {
    const audio = host.ac();
    if (!audio || !host.snd()) {
      if (noiseGain) {
        noiseGain.gain.value = 0;
      }
      return;
    }
    if (!noiseSource) {
      const buffer = audio.createBuffer(1, audio.sampleRate * 2, audio.sampleRate);
      const samples = buffer.getChannelData(0);
      for (let i = 0; i < samples.length; i++) {
        samples[i] = Math.random() * 2 - 1;
      }
      noiseSource = audio.createBufferSource();
      noiseSource.buffer = buffer;
      noiseSource.loop = true;
      noiseFilter = audio.createBiquadFilter();
      noiseFilter.type = 'bandpass';
      noiseFilter.Q.value = 0.8;
      noiseGain = audio.createGain();
      noiseGain.gain.value = 0;
      noiseSource
        .connect(noiseFilter)
        .connect(noiseGain)
        .connect(host.out() || audio.destination);
      noiseSource.start();
    }
    noiseGain.gain.setTargetAtTime(volume, audio.currentTime, 0.035);
    noiseFilter.frequency.setTargetAtTime(frequency, audio.currentTime, 0.05);
  };
  const playThud = (volume, pitch = 900) => {
    const audio = host.ac();
    if (!audio || !host.snd()) {
      return;
    }
    const oscillator = audio.createOscillator();
    const gain = audio.createGain();
    const now = audio.currentTime;
    oscillator.type = 'triangle';
    oscillator.frequency.setValueAtTime(pitch * 0.3, now);
    oscillator.frequency.exponentialRampToValueAtTime(55, now + 0.12);
    gain.gain.setValueAtTime(volume, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.2);
    oscillator.connect(gain).connect(host.out() || audio.destination);
    oscillator.start(now);
    oscillator.stop(now + 0.22);
  };
  return { setBladeSound, playThud };
}

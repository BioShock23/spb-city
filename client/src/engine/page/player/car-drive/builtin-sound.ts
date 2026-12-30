import type { Flag } from '../../../shared/math/scalar.ts';
import type { CarGame, PlayerCar } from '../car-drive.ts';

const makeNoiseBuffer = (audioContext: AudioContext, seconds: number) => {
  const buffer = audioContext.createBuffer(1, audioContext.sampleRate * seconds, audioContext.sampleRate);
  const samples = buffer.getChannelData(0);
  for (let i = 0; i < samples.length; i++) {
    samples[i] = Math.random() * 2 - 1;
  }
  return buffer;
};

const createEngineAudio = (game: CarGame) => {
  const audioContext = game.getAudioContext();
  if (!audioContext) {
    return null;
  }
  const destination = game.out() || audioContext.destination;
  const masterGain = audioContext.createGain();
  masterGain.gain.value = 0;
  masterGain.connect(destination);
  const harmonics = [0, 0.16, 1, 0.22, 0.62, 0.12, 0.34, 0.08, 0.2, 0.05, 0.12];
  const engineWave = audioContext.createPeriodicWave(new Float32Array(harmonics.length), new Float32Array(harmonics));
  const engineOscillator = audioContext.createOscillator();
  const engineFilter = audioContext.createBiquadFilter();
  const engineGain = audioContext.createGain();
  const tremoloGain = audioContext.createGain();
  const firingLfo = audioContext.createOscillator();
  const lfoDepth = audioContext.createGain();
  engineOscillator.setPeriodicWave(engineWave);
  engineFilter.type = 'lowpass';
  engineFilter.Q.value = 1.1;
  engineGain.gain.value = 0;
  tremoloGain.gain.value = 1;
  firingLfo.type = 'triangle';
  lfoDepth.gain.value = 0.12;
  firingLfo.connect(lfoDepth);
  lfoDepth.connect(tremoloGain.gain);
  engineOscillator.connect(engineFilter);
  engineFilter.connect(tremoloGain);
  tremoloGain.connect(engineGain);
  engineGain.connect(masterGain);
  engineOscillator.start();
  firingLfo.start();
  const noiseBuffer = makeNoiseBuffer(audioContext, 2.7);
  const makeNoiseVoice = (filterType: BiquadFilterType, frequency: number, quality: number) => {
    const source = audioContext.createBufferSource();
    const filter = audioContext.createBiquadFilter();
    const gain = audioContext.createGain();
    source.buffer = noiseBuffer;
    source.loop = true;
    filter.type = filterType;
    filter.frequency.value = frequency;
    filter.Q.value = quality;
    gain.gain.value = 0;
    source.connect(filter);
    filter.connect(gain);
    gain.connect(masterGain);
    source.start(0, Math.random() * 2);
    return {
      frequency: filter.frequency,
      g: gain.gain,
    };
  };
  const hornGain = audioContext.createGain();
  hornGain.gain.value = 0;
  hornGain.connect(masterGain);
  for (const hornFrequency of [392, 494]) {
    const hornOscillator = audioContext.createOscillator();
    const hornFilter = audioContext.createBiquadFilter();
    hornOscillator.type = 'sawtooth';
    hornOscillator.frequency.value = hornFrequency;
    hornFilter.type = 'bandpass';
    hornFilter.frequency.value = 1100;
    hornFilter.Q.value = 0.7;
    hornOscillator.connect(hornFilter);
    hornFilter.connect(hornGain);
    hornOscillator.start();
  }
  return {
    audioContext,
    masterVolume: masterGain.gain,
    engineFrequency: engineOscillator.frequency,
    firingFrequency: firingLfo.frequency,
    engineCutoff: engineFilter.frequency,
    g: engineGain.gain,
    hornVolume: hornGain.gain,
    noiseBuffer,
    output: masterGain,
    intake: makeNoiseVoice('bandpass', 420, 0.9),
    tyre: makeNoiseVoice('lowpass', 220, 0.6),
    wind: makeNoiseVoice('bandpass', 900, 0.5),
    wet: makeNoiseVoice('highpass', 2600, 0.4),
  };
};

/**
 * Прежний звук машины. updateEngine никто не зовёт: мотор ведёт hooks.car.sound.
 * Без него engineAudio пуст, поэтому щелчок поворотника и стук на рельсах молчат.
 */
export function createBuiltinSound({ game, car }: { game: CarGame; car: PlayerCar }) {
  const { sharedUniforms: uniforms } = game;
  const carState = car.carState;
  let engineAudio: ReturnType<typeof createEngineAudio> = null;
  let soundTimer = 0;
  const updateEngine = (dt: number, isHonking: Flag) => {
    if (!engineAudio && !car.on) {
      return;
    }
    if (!dt) {
      if (engineAudio) {
        engineAudio.masterVolume.setTargetAtTime(0, engineAudio.audioContext.currentTime, 0.08);
      }
      return;
    }
    if ((soundTimer -= dt) > 0) {
      return;
    }
    soundTimer = 0.03;
    if (!game.isSoundOn()) {
      if (engineAudio) {
        engineAudio.masterVolume.setTargetAtTime(0, engineAudio.audioContext.currentTime, 0.05);
      }
      return;
    }
    if (!(engineAudio ||= createEngineAudio(game))) {
      return;
    }
    const now = engineAudio.audioContext.currentTime;
    const speed = Math.abs(carState.speed);
    const rpm = carState.rpm;
    const throttle = carState.throttle;
    const rampParam = (audioParam: AudioParam, target: number, smoothing = 0.05) => audioParam.setTargetAtTime(target, now, smoothing);
    rampParam(engineAudio.masterVolume, 1, 0.1);
    rampParam(engineAudio.engineFrequency, rpm / 60, 0.04);
    rampParam(engineAudio.firingFrequency, rpm / 120, 0.05);
    rampParam(engineAudio.engineCutoff, 170 + rpm * 0.09 + throttle * 520);
    rampParam(engineAudio.g, 0.085 + 0.05 * throttle + 0.03 * Math.min(1, rpm / 5000));
    rampParam(engineAudio.intake.frequency, 260 + rpm * 0.11);
    rampParam(engineAudio.intake.g, 0.012 + 0.05 * throttle * Math.min(1, rpm / 3500));
    rampParam(engineAudio.tyre.frequency, 130 + speed * 13);
    rampParam(engineAudio.tyre.g, Math.min(0.22, speed * 0.011));
    rampParam(engineAudio.wind.frequency, 500 + speed * 22);
    rampParam(engineAudio.wind.g, Math.min(0.07, speed * speed * 0.00008));
    rampParam(engineAudio.wet.g, uniforms.uWet.value * Math.min(0.05, speed * 0.003) * (1 - uniforms.uWinter.value));
    rampParam(engineAudio.hornVolume, isHonking ? 0.16 : 0, 0.012);
  };
  const playNoiseBurst = (frequency: number, quality: number, duration: number, volume: number, filterType: BiquadFilterType = 'bandpass') => {
    if (!engineAudio || !game.isSoundOn()) {
      return;
    }
    const audioContext = engineAudio.audioContext;
    const source = audioContext.createBufferSource();
    const filter = audioContext.createBiquadFilter();
    const gain = audioContext.createGain();
    const now = audioContext.currentTime;
    source.buffer = engineAudio.noiseBuffer;
    filter.type = filterType;
    filter.frequency.value = frequency;
    filter.Q.value = quality;
    gain.gain.setValueAtTime(volume, now);
    gain.gain.exponentialRampToValueAtTime(0.0008, now + duration);
    source.connect(filter);
    filter.connect(gain);
    gain.connect(engineAudio.output);
    source.start(now, Math.random() * 2, duration + 0.05);
  };
  const playGearClunk = () => playNoiseBurst(210, 1.2, 0.07, 0.2);
  const playBumpThud = (strength: number) => playNoiseBurst(95, 0.8, 0.12, 0.5 * strength, 'lowpass');
  const playBlinkerClick = (isOn: boolean) => playNoiseBurst(isOn ? 1900 : 1300, 5, 0.022, 0.16);
  return { updateEngine, playGearClunk, playBumpThud, playBlinkerClick };
}

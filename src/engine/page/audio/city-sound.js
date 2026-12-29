import { createAmbience } from './city-sound/ambience.js';
import { createExplosions } from './city-sound/explosions.js';
import { createImpacts } from './city-sound/impacts.js';
import { createMetroSound } from './city-sound/metro.js';
import { makeNoise } from './city-sound/noise.js';
import { createSignals } from './city-sound/signals.js';
import { createVoices } from './city-sound/voices.js';
import { createLimiter } from './limiter.js';

/** весь звук города синтезом: ветер, дождь, машины, трамвай, птицы, куранты */
export function createCitySound() {
  let preparedContext;
  let analyser;
  const audio = {
    context: undefined,
    master: undefined,
    isOn: true,
    /** постоянно звучащие петли, их громкость меняется каждый кадр */
    channels: {},
    carChannels: [],
    whiteNoise: undefined,
    brownNoise: undefined,
    /** один отсчёт на стук колёс в метро и на пение птиц */
    nextSoundTimer: 0,
  };
  const voices = createVoices(audio);
  const { glide, makeLoopChannel } = voices;
  const impacts = createImpacts(audio, voices);
  const explosions = createExplosions(audio, voices);
  const signals = createSignals(audio, voices);
  const metroSound = createMetroSound(audio, voices);
  const startChannels = () => {
    audio.channels.wind = makeLoopChannel(audio.brownNoise, 'bandpass', 320, 0.5);
    audio.channels.rain = makeLoopChannel(audio.whiteNoise, 'highpass', 2600, 0.3);
    audio.channels.rlow = makeLoopChannel(audio.whiteNoise, 'bandpass', 780, 0.5);
    audio.channels.leaf = makeLoopChannel(audio.whiteNoise, 'bandpass', 3400, 0.45);
    audio.channels.city = makeLoopChannel(audio.brownNoise, 'lowpass', 210, 0.4);
    audio.channels.water = makeLoopChannel(audio.whiteNoise, 'bandpass', 620, 0.8);
    audio.channels.engine = makeLoopChannel(audio.brownNoise, 'lowpass', 150, 2);
    audio.channels.tram = makeLoopChannel(audio.brownNoise, 'lowpass', 260, 1.2, 1);
    audio.channels.railHiss = makeLoopChannel(audio.whiteNoise, 'bandpass', 1900, 3, 1);
    audio.channels.trainRumble = makeLoopChannel(audio.brownNoise, 'lowpass', 420, 2);
    for (let i = 0; i < 4; i++) {
      audio.carChannels.push(makeLoopChannel(audio.whiteNoise, 'bandpass', 420, 0.7, 1));
    }
  };
  return {
    hit: impacts.hit,
    ouch: impacts.ouch,
    bump: impacts.bump,
    get on() {
      return audio.isOn;
    },
    get audioContext() {
      return audio.context;
    },
    get out() {
      return audio.master;
    },
    level() {
      if (!analyser) {
        return null;
      }
      const samples = new Float32Array(analyser.fftSize);
      analyser.getFloatTimeDomainData(samples);
      let peak = 0;
      let squareSum = 0;
      for (const sample of samples) {
        peak = Math.max(peak, Math.abs(sample));
        squareSum += sample * sample;
      }
      return [peak, Math.sqrt(squareSum / samples.length)].map((amplitude) => +(20 * Math.log10(amplitude + 0.000001)).toFixed(1));
    },
    toggle() {
      audio.isOn = !audio.isOn;
      if (audio.context) {
        glide(audio.master.gain, audio.isOn ? 0.8 : 0, 0.08);
      }
      return audio.isOn;
    },
    wake() {
      if (audio.context && audio.context.state != 'running' && !document.hidden) {
        audio.context.resume().catch(() => {});
      }
    },
    sleep() {
      if (audio.context && audio.context.state == 'running') {
        audio.context.suspend().catch(() => {});
      }
    },
    prep() {
      if (preparedContext) {
        return;
      }
      if (navigator.audioSession) {
        navigator.audioSession.type = 'playback';
      }
      const AudioContextClass = window.AudioContext || window.webkitAudioContext;
      if (AudioContextClass) {
        preparedContext = new AudioContextClass();
        audio.whiteNoise = makeNoise(preparedContext, 4);
        audio.brownNoise = makeNoise(preparedContext, 5, 1);
      }
    },
    start() {
      if (audio.context) {
        return this.wake();
      }
      this.prep();
      if (!preparedContext) {
        return;
      }
      audio.context = preparedContext;
      if (audio.context.state != 'running') {
        audio.context.resume().catch(() => {});
      }
      audio.master = audio.context.createGain();
      audio.master.gain.value = audio.isOn ? 0.8 : 0;
      const compressor = audio.context.createDynamicsCompressor();
      compressor.threshold.value = -16;
      compressor.ratio.value = 5;
      audio.master.connect(compressor);
      compressor.connect(createLimiter(audio.context));
      analyser = audio.context.createAnalyser();
      analyser.fftSize = 16384;
      compressor.connect(analyser);
      startChannels();
    },
    siren: signals.siren,
    tramBell: signals.tramBell,
    purr: impacts.purr,
    sub1: metroSound.sub1,
    sub: metroSound.sub,
    metro: metroSound.metro,
    boom: explosions.boom,
    thunder: explosions.thunder,
    cannon: explosions.cannon,
    step: impacts.step,
    update: createAmbience(audio, voices),
  };
}

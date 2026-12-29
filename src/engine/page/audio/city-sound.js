import { clamp } from '../../shared/math/scalar.js';

/** запас звука в секундах: с самым маленьким тяжёлый кадр рвёт звук, и динамики трещат */
const SOUND_RESERVE = 0.04;

/** весь звук города синтезом: ветер, дождь, машины, трамвай, птицы, куранты */
export function createCitySound() {
  let context;
  let preparedContext;
  let analyser;
  let master;
  let isOn = true;
  const channels = {};
  let whiteNoise;
  let brownNoise;
  const carChannels = [];
  let nextSoundTimer = 0;
  let gullTimer = 5;
  let lastQuarter = -1;
  let lastStepPhase = 0;
  const now = () => context.currentTime;
  const makeNoise = (seconds, isBrown, audioContext = preparedContext) => {
    const buffer = audioContext.createBuffer(1, seconds * audioContext.sampleRate, audioContext.sampleRate);
    const samples = buffer.getChannelData(0);
    let brown = 0;
    for (let i = 0; i < samples.length; i++) {
      const white = Math.random() * 2 - 1;
      brown = (brown + 0.02 * white) / 1.02;
      samples[i] = isBrown ? brown * 3.5 : white;
    }
    const fadeLength = 2000;
    for (let i = 0; i < fadeLength; i++) {
      samples[i] = samples[i] * (i / fadeLength) + samples[samples.length - fadeLength + i] * (1 - i / fadeLength);
    }
    return buffer;
  };
  const makeLoopChannel = (noise, filterType, frequency, resonance = 0.7, withPan) => {
    const source = context.createBufferSource();
    const filter = context.createBiquadFilter();
    const gain = context.createGain();
    source.buffer = noise;
    source.loop = true;
    source.loopEnd = noise.duration - 2000 / context.sampleRate;
    filter.type = filterType;
    filter.frequency.value = frequency;
    filter.Q.value = resonance;
    gain.gain.value = 0;
    source.connect(filter);
    filter.connect(gain);
    let panner = null;
    if (withPan) {
      panner = context.createStereoPanner();
      gain.connect(panner);
      panner.connect(master);
    } else {
      gain.connect(master);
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
    const oscillator = context.createOscillator();
    const gain = context.createGain();
    const panner = context.createStereoPanner();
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
    panner.connect(master);
    oscillator.start(startTime);
    oscillator.stop(startTime + duration + 0.05);
  };
  const playNoise = (frequency, resonance, duration, volume, filterType = 'bandpass', noise) => {
    const source = context.createBufferSource();
    const filter = context.createBiquadFilter();
    const gain = context.createGain();
    const startTime = now();
    source.buffer = noise || whiteNoise;
    filter.type = filterType;
    filter.frequency.value = frequency;
    filter.Q.value = resonance;
    gain.gain.setValueAtTime(volume, startTime);
    gain.gain.exponentialRampToValueAtTime(0.0001, startTime + duration);
    source.connect(filter);
    filter.connect(gain);
    gain.connect(master);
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
  return {
    hit(kind, strength, pan = 0) {
      if (!context || !isOn || strength < 0.02) {
        return;
      }
      const pitchJitter = 0.9 + Math.random() * 0.2;
      if (kind == 'metal') {
        playTone(520 * pitchJitter, 0.22, 0.1 * strength, pan, 'triangle');
        playTone(1370 * pitchJitter, 0.12, 0.05 * strength, pan, 'triangle');
        playNoise(900 * pitchJitter, 1.2, 0.09, 0.3 * strength);
      } else if (kind == 'glass') {
        playTone(2900 * pitchJitter, 0.28, 0.09 * strength, pan);
        playTone(4350 * pitchJitter, 0.16, 0.05 * strength, pan);
      } else if (kind == 'ball') {
        playTone(190 * pitchJitter, 0.13, 0.4 * strength, pan, 'sine', 110);
        playNoise(520, 0.8, 0.05, 0.16 * strength);
      } else if (kind == 'snow') {
        playNoise(1500 * pitchJitter, 0.6, 0.11, 0.34 * strength);
        playNoise(260, 0.8, 0.09, 0.3 * strength, 'lowpass');
      } else if (kind == 'splash') {
        playNoise(700 * pitchJitter, 0.5, 0.5, 0.3 * strength);
        playNoise(2600, 0.6, 0.7, 0.12 * strength);
      } else if (kind == 'melon') {
        playNoise(240, 0.8, 0.16, 0.8 * strength, 'lowpass');
        playNoise(900, 0.7, 0.22, 0.3 * strength);
      } else if (kind == 'alarm0' || kind == 'alarm1') {
        playTone(kind == 'alarm0' ? 620 : 830, 0.3, 0.22 * strength, pan, 'square');
      } else if (kind == 'horn') {
        for (const frequency of [415, 330]) {
          playTone(frequency, 0.34, 0.13 * strength, pan, 'square');
        }
      } else if (kind == 'quack') {
        playTone(210, 0.22, 0.22 * strength, pan, 'sawtooth', 150);
        playTone(318, 0.22, 0.1 * strength, pan, 'square', 225);
      } else if (kind == 'throw') {
        playNoise(900, 0.8, 0.12, 0.1 * strength);
      } else if (kind == 'wing') {
        for (let flapIndex = 0; flapIndex < 9; flapIndex++) {
          setTimeout(
            () => isOn && playNoise(1100 + Math.random() * 500, 0.9, 0.045, 0.085 * strength * (1 - flapIndex * 0.07)),
            flapIndex * 58 + Math.random() * 20,
          );
        }
      } else if (kind == 'flap') {
        playNoise(300, 0.7, 0.14, 0.2 * strength, 'lowpass');
      } else {
        playNoise((kind == 'box' ? 230 : 480) * pitchJitter, 0.9, 0.1, 0.5 * strength, kind == 'box' ? 'lowpass' : 'bandpass');
      }
    },
    ouch(voice) {
      if (!(!context || !isOn)) {
        playTone(voice < 0.5 ? 430 : 300, 0.16, 0.05, 0, 'sawtooth', voice < 0.5 ? 620 : 240);
      }
    },
    bump(strength) {
      if (!(!context || !isOn)) {
        playNoise(180, 0.8, 0.28, 0.5 * strength, 'lowpass');
        playNoise(2400, 1.5, 0.12, 0.12 * strength);
      }
    },
    get on() {
      return isOn;
    },
    get audioContext() {
      return context;
    },
    get out() {
      return master;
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
      isOn = !isOn;
      if (context) {
        glide(master.gain, isOn ? 0.8 : 0, 0.08);
      }
      return isOn;
    },
    wake() {
      if (context && context.state != 'running' && !document.hidden) {
        context.resume().catch(() => {});
      }
    },
    sleep() {
      if (context && context.state == 'running') {
        context.suspend().catch(() => {});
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
        preparedContext = new AudioContextClass({ latencyHint: SOUND_RESERVE });
        whiteNoise = makeNoise(4);
        brownNoise = makeNoise(5, 1);
      }
    },
    start() {
      if (context) {
        return this.wake();
      }
      this.prep();
      if (!preparedContext) {
        return;
      }
      context = preparedContext;
      if (context.state != 'running') {
        context.resume().catch(() => {});
      }
      master = context.createGain();
      master.gain.value = isOn ? 0.8 : 0;
      const compressor = context.createDynamicsCompressor();
      compressor.threshold.value = -16;
      compressor.ratio.value = 5;
      master.connect(compressor);
      compressor.connect(context.destination);
      analyser = context.createAnalyser();
      analyser.fftSize = 16384;
      compressor.connect(analyser);
      channels.wind = makeLoopChannel(brownNoise, 'bandpass', 320, 0.5);
      channels.rain = makeLoopChannel(whiteNoise, 'highpass', 2600, 0.3);
      channels.rlow = makeLoopChannel(whiteNoise, 'bandpass', 780, 0.5);
      channels.leaf = makeLoopChannel(whiteNoise, 'bandpass', 3400, 0.45);
      channels.city = makeLoopChannel(brownNoise, 'lowpass', 210, 0.4);
      channels.water = makeLoopChannel(whiteNoise, 'bandpass', 620, 0.8);
      channels.engine = makeLoopChannel(brownNoise, 'lowpass', 150, 2);
      channels.tram = makeLoopChannel(brownNoise, 'lowpass', 260, 1.2, 1);
      channels.railHiss = makeLoopChannel(whiteNoise, 'bandpass', 1900, 3, 1);
      channels.trainRumble = makeLoopChannel(brownNoise, 'lowpass', 420, 2);
      for (let i = 0; i < 4; i++) {
        carChannels.push(makeLoopChannel(whiteNoise, 'bandpass', 420, 0.7, 1));
      }
    },
    siren(distance, pan) {
      if (context) {
        if (distance > 600 || !isOn) {
          if (channels.siren) {
            glide(channels.siren.g, 0, 0.4);
          }
          return;
        }
        if (!channels.siren) {
          const sawWave = context.createOscillator();
          const squareWave = context.createOscillator();
          const wobble = context.createOscillator();
          const wobbleDepth = context.createGain();
          const filter = context.createBiquadFilter();
          const gain = context.createGain();
          const panner = context.createStereoPanner();
          sawWave.type = 'sawtooth';
          squareWave.type = 'square';
          sawWave.frequency.value = 900;
          squareWave.frequency.value = 905;
          wobble.type = 'triangle';
          wobble.frequency.value = 0.42;
          wobbleDepth.gain.value = 430;
          wobble.connect(wobbleDepth);
          wobbleDepth.connect(sawWave.frequency);
          wobbleDepth.connect(squareWave.frequency);
          filter.type = 'lowpass';
          filter.frequency.value = 2200;
          filter.Q.value = 0.6;
          gain.gain.value = 0;
          sawWave.connect(filter);
          squareWave.connect(filter);
          filter.connect(gain);
          gain.connect(panner);
          panner.connect(master);
          sawWave.start();
          squareWave.start();
          wobble.start();
          channels.siren = {
            g: gain.gain,
            frequency: filter.frequency,
            pan: panner.pan,
            wobbleFrequency: wobble.frequency,
          };
        }
        channels.siren.g.cancelScheduledValues(now());
        glide(channels.siren.g, (0.1 / (1 + (distance * distance) / 3600)) * Math.max(0, 1 - distance / 420), 0.2);
        channels.siren.g.setTargetAtTime(0, now() + 1, 0.3);
        channels.siren.frequency.setTargetAtTime(500 + 2600 / (1 + distance / 60), now(), 0.2);
        channels.siren.pan.setTargetAtTime(pan, now(), 0.15);
        channels.siren.wobbleFrequency.setTargetAtTime(Math.floor(now() / 6) % 3 == 2 ? 3.2 : 0.42, now(), 0.05);
      }
    },
    tramBell(tram, panAt) {
      if (!context || !isOn) {
        return;
      }
      const volume = 0.22 / (1 + (tram.distance * tram.distance) / 500);
      const pan = panAt(tram.x, tram.y);
      playTone(1480, 0.5, volume, pan, 'triangle');
      setTimeout(() => context && playTone(1480, 0.6, volume, pan, 'triangle'), 190);
    },
    purr() {
      if (!(!context || !isOn)) {
        for (let i = 0; i < 46; i++) {
          setTimeout(() => isOn && playNoise(95, 1.4, 0.05, 0.16 * (0.6 + 0.4 * Math.sin(i * 0.27)), 'lowpass'), i * 42);
        }
      }
    },
    sub1(kind) {
      if (!(!context || !isOn)) {
        if (kind == 'chime') {
          playTone(784, 0.5, 0.09, 0, 'triangle');
          setTimeout(() => context && playTone(587, 0.7, 0.09, 0, 'triangle'), 260);
        } else {
          playNoise(900, 0.8, 0.35, 0.12);
          playNoise(240, 0.8, 0.25, 0.2, 'lowpass');
        }
      }
    },
    sub(metro, dt) {
      if (!context) {
        return;
      }
      if (!metro) {
        glide(channels.trainRumble.g, 0);
        glide(channels.engine.g, 0);
        glide(channels.railHiss.g, 0);
        return;
      }
      if (!isOn) {
        return;
      }
      for (const channelName of ['wind', 'rain', 'rlow', 'city', 'leaf', 'water', 'tram']) {
        glide(channels[channelName].g, 0);
      }
      for (const channel of carChannels) {
        glide(channel.g, 0);
      }
      const trainNoise = Math.max(metro.rideShake, metro.near * 0.8);
      glide(channels.trainRumble.g, 0.05 + trainNoise * 0.6);
      channels.trainRumble.frequency.setTargetAtTime(130 + trainNoise * 520, now(), 0.2);
      glide(channels.railHiss.g, metro.near * 0.05 + metro.rideShake * 0.03);
      channels.railHiss.pan.setTargetAtTime(0, now(), 0.1);
      glide(channels.engine.g, metro.isOnEscalator * 0.32);
      channels.engine.frequency.setTargetAtTime(170, now(), 0.2);
      if (metro.rideShake > 0.1) {
        nextSoundTimer -= dt * metro.rideShake;
        if (nextSoundTimer < 0) {
          nextSoundTimer = 0.95;
          playNoise(150, 1, 0.12, 0.3 * metro.rideShake, 'lowpass');
          setTimeout(() => isOn && playNoise(150, 1, 0.12, 0.26 * metro.rideShake, 'lowpass'), 120);
        }
      }
      const stepPhase = Math.floor(metro.bobPhase / Math.PI);
      if (metro.step && stepPhase != lastStepPhase) {
        lastStepPhase = stepPhase;
        playNoise(1700 + Math.random() * 400, 1.4, 0.05, 0.12);
        playNoise(190, 1.1, 0.09, 0.16, 'lowpass');
      }
    },
    metro() {
      if (!context) {
        return;
      }
      const startTime = now();
      channels.trainRumble.g.setTargetAtTime(0.9, startTime, 0.15);
      channels.trainRumble.frequency.setValueAtTime(200, startTime);
      channels.trainRumble.frequency.linearRampToValueAtTime(700, startTime + 1);
      channels.trainRumble.g.setTargetAtTime(0, startTime + 1.15, 0.35);
    },
    boom(distance) {
      if (!context || !isOn) {
        return;
      }
      const volume = 1 / (1 + distance / 260);
      const unusedPan = Math.random() * 0.8 - 0.4;
      setTimeout(
        () => {
          if (isOn) {
            playNoise(120, 0.7, 1.1, volume * 1.1, 'lowpass', brownNoise);
            playNoise(700, 0.5, 0.22, volume * 0.22, 'lowpass');
            for (let i = 0; i < 14; i++) {
              setTimeout(() => isOn && playNoise(3000 + Math.random() * 2500, 3, 0.035, volume * 0.09), 500 + Math.random() * 1300);
            }
          }
        },
        Math.min(3000, distance / 0.34),
      );
    },
    thunder(distance) {
      if (!context || !isOn) {
        return;
      }
      const volume = 1 / (1 + distance / 1500);
      const closeness = clamp(1 - distance / 1800, 0, 1);
      const rumbleDuration = 2.6 + Math.min(4, distance / 900);
      setTimeout(
        () => {
          if (!(!isOn || !context)) {
            if (closeness > 0) {
              playNoise(3200, 0.6, 0.16, closeness * 0.5);
              playNoise(1400, 0.5, 0.5, closeness * 0.6);
              setTimeout(() => isOn && playNoise(2200, 0.6, 0.2, closeness * 0.35), 90);
            }
            playNoise(75, 0.7, rumbleDuration, volume * 2.4, 'lowpass', brownNoise);
            playNoise(260 - closeness * -240, 0.5, 0.9 + closeness * 0.5, volume * (0.5 + closeness * 0.6), 'lowpass');
            for (let i = 0, delay = 0.25; delay < rumbleDuration; i++, delay += 0.2 + Math.random() * 0.55) {
              setTimeout(
                () =>
                  isOn &&
                  playNoise(
                    60 + Math.random() * 90,
                    0.8,
                    0.7 + Math.random(),
                    volume * 1.5 * Math.exp(-delay * 0.45) * (0.5 + Math.random()),
                    'lowpass',
                    brownNoise,
                  ),
                delay * 1000,
              );
            }
          }
        },
        Math.min(9000, distance / 0.34),
      );
    },
    cannon(distance) {
      if (!context) {
        return;
      }
      const volume = 1.4 / (1 + distance / 900);
      playNoise(90, 0.8, 2.6, volume * 2, 'lowpass', brownNoise);
      playNoise(400, 0.5, 0.6, volume * 0.5, 'lowpass');
    },
    step(surface) {
      if (!(!context || !isOn)) {
        if (surface == 'snow') {
          playNoise(2600 + Math.random() * 700, 0.9, 0.13, 0.16);
        } else if (surface == 'roof') {
          playNoise(420 + Math.random() * 120, 2.2, 0.16, 0.2);
          playNoise(1900, 2.5, 0.05, 0.05);
        } else if (surface == 'grass') {
          playNoise(700 + Math.random() * 300, 0.6, 0.1, 0.1);
        } else {
          playNoise(1500 + Math.random() * 500, 1.2, 0.045, 0.13);
          playNoise(170, 1.1, 0.07, 0.22, 'lowpass');
        }
      }
    },
    update(surroundings, dt) {
      if (!context || !isOn) {
        return;
      }
      surroundings = {
        listenerHeight: 0,
        water: 0,
        green: 0,
        road: 0,
        speed: 0,
        cars: [],
        fort: 10000,
        rain: 0,
        car: -1,
        ...surroundings,
      };
      const altitude = clamp(surroundings.listenerHeight / 250, 0, 1);
      glide(channels.wind.g, 0.05 + altitude * 0.5 + surroundings.water * 0.09 + Math.min(0.45, surroundings.speed * 0.006));
      channels.wind.frequency.setTargetAtTime(260 + 140 * Math.sin(now() * 0.23) + altitude * 200, now(), 0.6);
      glide(channels.rain.g, surroundings.rain * 0.05 * (1 - altitude * 0.5), 0.6);
      glide(channels.rlow.g, surroundings.rain * (0.045 + 0.012 * Math.sin(now() * 0.6)), 0.6);
      glide(channels.city.g, (0.18 + 0.3 * surroundings.road) * (1 - altitude * 0.6) * (surroundings.winter ? 0.6 : 1));
      glide(channels.water.g, surroundings.water * (1 - altitude) * (0.1 + 0.05 * Math.sin(now() * 1.7) + 0.035 * Math.sin(now() * 2.9)));
      glide(
        channels.leaf.g,
        surroundings.winter
          ? 0
          : surroundings.green * (1 - altitude) * (0.05 + 0.022 * Math.sin(now() * 0.37) + 0.012 * Math.sin(now() * 0.9)),
        0.5,
      );
      const gearPhase = surroundings.car < 0 ? 0 : (surroundings.car % 9) / 9;
      glide(
        channels.engine.g,
        surroundings.boat ? 0.35 + 0.07 * surroundings.speed : surroundings.car >= 0 ? 0.4 + 0.02 * surroundings.car : 0,
      );
      channels.engine.frequency.setTargetAtTime(
        surroundings.car >= 0 ? 85 + gearPhase * 95 + surroundings.car * 3 : 70 + surroundings.speed * 11,
        now(),
        0.12,
      );
      if (!channels.carMotor) {
        const oscillator = context.createOscillator();
        const filter = context.createBiquadFilter();
        const gain = context.createGain();
        oscillator.type = 'sawtooth';
        filter.type = 'lowpass';
        filter.frequency.value = 260;
        gain.gain.value = 0;
        oscillator.connect(filter);
        filter.connect(gain);
        gain.connect(master);
        oscillator.start();
        channels.carMotor = {
          frequency: oscillator.frequency,
          g: gain.gain,
        };
      }
      glide(channels.carMotor.g, surroundings.car >= 0 ? 0.05 + 0.0012 * surroundings.car : 0);
      channels.carMotor.frequency.setTargetAtTime(38 + gearPhase * 48 + Math.max(0, surroundings.car) * 0.7, now(), 0.1);
      if (surroundings.car > 4) {
        glide(channels.railHiss.g, 0);
      }
      const cars = surroundings.cars;
      for (let i = 0; i < 4; i++) {
        const car = cars[i];
        if (!car) {
          glide(carChannels[i].g, 0);
          continue;
        }
        glide(carChannels[i].g, Math.min(0.24, (0.32 * (0.12 + car.speed / 13)) / (1 + (car.distance * car.distance) / 70)), 0.12);
        carChannels[i].frequency.setTargetAtTime(260 + car.speed * 48, now(), 0.2);
        carChannels[i].pan.setTargetAtTime(car.pan, now(), 0.1);
      }
      const tram = surroundings.tram;
      if (tram) {
        const volume = (1 / (1 + (tram.distance * tram.distance) / 260)) * Math.min(1, tram.speed / 8);
        glide(channels.tram.g, volume * 0.95);
        glide(channels.railHiss.g, volume * 0.035 * (1 + Math.sin(now() * 5)));
        channels.tram.pan.setTargetAtTime(tram.pan, now(), 0.1);
        channels.railHiss.pan.setTargetAtTime(tram.pan, now(), 0.1);
        channels.tram.frequency.setTargetAtTime(120 + tram.speed * 22, now(), 0.2);
      } else {
        glide(channels.tram.g, 0);
        glide(channels.railHiss.g, 0);
      }
      nextSoundTimer -= dt;
      if (
        nextSoundTimer < 0 &&
        ((nextSoundTimer = 0.5 + (Math.random() * 3.2) / (surroundings.green + 0.12)),
        surroundings.green > 0.12 && !surroundings.winter && !surroundings.night && !(surroundings.rain > 0.3) && altitude < 0.3)
      ) {
        const pitch = 2600 + Math.random() * 2200;
        const pan = Math.random() * 1.6 - 0.8;
        const volume = 0.035 + 0.06 * surroundings.green * Math.random();
        const chirpCount = (2 + Math.random() * 5) | 0;
        const variation = Math.random();
        for (let i = 0; i < chirpCount; i++) {
          setTimeout(
            () =>
              isOn &&
              playTone(
                pitch * (1 + 0.12 * Math.sin(i * variation * 7)),
                0.07 + 0.05 * variation,
                volume,
                pan,
                'sine',
                pitch * (variation < 0.5 ? 1.35 : 0.78),
              ),
            i * (90 + 60 * variation),
          );
        }
      }
      gullTimer -= dt;
      if (gullTimer < 0 && ((gullTimer = 5 + Math.random() * 13), surroundings.water > 0.45 && !surroundings.winter)) {
        const pan = Math.random() * 1.6 - 0.8;
        const cryCount = (2 + Math.random() * 3) | 0;
        for (let i = 0; i < cryCount; i++) {
          setTimeout(() => isOn && playTone(1500 + Math.random() * 120, 0.24, 0.028, pan, 'sawtooth', 900), i * 290);
        }
      }
      const date = new Date();
      const quarter = date.getHours() * 4 + ((date.getMinutes() / 15) | 0);
      if (lastQuarter < 0) {
        lastQuarter = quarter;
      } else if (quarter != lastQuarter) {
        lastQuarter = quarter;
        const volume = 0.35 / (1 + surroundings.fort / 700);
        if (surroundings.fort < 4000) {
          const strikeCount = quarter % 4 ? 1 : (quarter / 4) % 12 || 12;
          for (let strikeIndex = 0; strikeIndex < strikeCount; strikeIndex++) {
            setTimeout(() => isOn && ringBell(volume, 0, quarter % 4 ? 1.3 : 0.8), strikeIndex * 1900);
          }
        }
        if (quarter == 48) {
          surroundings.noon();
        }
      }
    },
  };
}

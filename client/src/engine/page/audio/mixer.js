import { createEcho } from './echo.js';
import { createLimiter } from './limiter.js';

const LEVEL = 0.8;
const ECHO = { weapons: 1, world: 0.35 };
const DUCK = { deepest: 0.4, attack: 0.012, hold: 0.14, release: 0.45 };

const createPress = (context, output) => {
  const press = context.createDynamicsCompressor();
  press.threshold.value = -16;
  press.ratio.value = 5;
  press.connect(output);
  return press;
};

/**
 * Пульт: weapons для стрельбы, world для машин, шагов и ударов, city для фона.
 * У стрельбы свой компрессор, поэтому выстрел не давит остальное; фон под неё уступает сам, через duck.
 */
export function createMixer(context, isOn) {
  const master = context.createGain();
  master.gain.value = isOn ? 1 : 0;
  master.connect(createLimiter(context));
  const analyser = context.createAnalyser();
  analyser.fftSize = 16384;
  master.connect(analyser);

  const bus = (output) => {
    const input = context.createGain();
    input.gain.value = LEVEL;
    input.connect(output);
    return input;
  };
  const common = createPress(context, master);
  const quieter = context.createGain();
  quieter.connect(common);
  const buses = { weapons: bus(createPress(context, master)), world: bus(common), city: bus(quieter) };

  const echo = createEcho(context, master);
  for (const [name, level] of Object.entries(ECHO)) {
    const send = context.createGain();
    send.gain.value = level;
    buses[name].connect(send);
    send.connect(echo.input);
  }

  return {
    ...buses,
    place: echo.place,
    turn(on) {
      master.gain.setTargetAtTime(on ? 1 : 0, context.currentTime, 0.08);
    },
    /** фон ненадолго уступает выстрелу; loudness: 1 у своего, меньше у далёкого */
    duck(loudness) {
      const now = context.currentTime;
      const depth = 1 - (1 - DUCK.deepest) * Math.min(1, loudness);
      quieter.gain.cancelScheduledValues(now);
      quieter.gain.setTargetAtTime(depth, now, DUCK.attack);
      quieter.gain.setTargetAtTime(1, now + DUCK.hold, DUCK.release);
    },
    /** пик и средняя громкость в децибелах */
    level() {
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
  };
}

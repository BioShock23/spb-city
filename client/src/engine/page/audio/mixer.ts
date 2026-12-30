import { createEcho } from './echo.ts';
import { createLimiter } from './limiter.ts';
import type { Space } from './space.ts';

const LEVEL = 0.8;
/** тихое отдаётся только от близких стен: во дворе и в метро */
const QUIET_ECHO = { yard: 0.3, hall: 0.5 };
const DUCK = { deepest: 0.4, attack: 0.012, hold: 0.14, release: 0.45 };

const createPress = (context: AudioContext, output: AudioNode) => {
  const press = context.createDynamicsCompressor();
  press.threshold.value = -16;
  press.ratio.value = 5;
  press.connect(output);
  return press;
};

/**
 * Пульт: shots для выстрелов, hands для перезарядки и гильз, world для машин, шагов и ударов, city для фона, signs для знаков игроку и music для музыки: эти две ничто не глушит.
 * У стрельбы свой компрессор, поэтому выстрел не давит остальное; фон под неё уступает сам, через duck.
 */
export function createMixer(context: AudioContext, isOn: boolean) {
  const master = context.createGain();
  master.gain.value = isOn ? 1 : 0;
  master.connect(createLimiter(context));
  const analyser = context.createAnalyser();
  analyser.fftSize = 16384;
  master.connect(analyser);

  const bus = (output: AudioNode) => {
    const input = context.createGain();
    input.gain.value = LEVEL;
    input.connect(output);
    return input;
  };
  const common = createPress(context, master);
  const quieter = context.createGain();
  quieter.connect(common);
  const gun = createPress(context, master);
  const buses = { shots: bus(gun), hands: bus(gun), world: bus(common), city: bus(quieter), signs: bus(master), music: bus(master) };

  const echo = createEcho(context, master);
  const quiet = context.createGain();
  quiet.gain.value = 0;
  buses.shots.connect(echo.input);
  buses.hands.connect(quiet);
  buses.world.connect(quiet);
  quiet.connect(echo.input);

  return {
    ...buses,
    place(space: Space) {
      echo.place(space);
      quiet.gain.setTargetAtTime(space.yard * QUIET_ECHO.yard + space.hall * QUIET_ECHO.hall, context.currentTime, 0.35);
    },
    turn(on: boolean) {
      master.gain.setTargetAtTime(on ? 1 : 0, context.currentTime, 0.08);
    },
    /** фон ненадолго уступает выстрелу; loudness: 1 у своего, меньше у далёкого */
    duck(loudness: number) {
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

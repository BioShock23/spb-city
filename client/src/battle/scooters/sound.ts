import { clamp } from '../../shared/math.ts';
import { createTools, createVoice } from '../voice.ts';
import type { Game } from '../../engine/page/boot/startup/game-object.ts';
import type { Build, Mix } from '../voice.ts';

const LOUDEST = 0.07;
const HEARD = 45;
const NEAR = 6;
const FASTEST = 12;

/** Электромотор: тонкий вой, который растёт со скоростью, и шорох колёс. */
const buildMotor: Build = (context, output) => {
  const { gain, filter, tone, noise, set, sources } = createTools(context);
  const pan = context.createStereoPanner();
  pan.connect(output);
  const master = gain(0, pan);
  const soft = filter('lowpass', 1400, 0.3, master);
  const whine = [tone('triangle', 120, gain(0.5, soft)), tone('sine', 242, gain(0.35, soft))];
  const wheels = filter('bandpass', 700, 0.5, gain(0.9, master));
  noise(wheels);
  return {
    sources,
    tune({ level, tone: frequency, pan: side = 0 }) {
      set(master.gain, level);
      whine.forEach(({ frequency: param }, i) => set(param, frequency * (i ? 2.02 : 1), 0.08));
      set(pan.pan, side);
    },
  };
};

/** Каким слышно самокат: speed его скорость, distance до него, pan с какой он стороны. */
export const hearScooter = (speed: number, distance = 0, pan = 0): Mix => {
  const share = clamp(speed / FASTEST, 0, 1.2);
  const near = distance > HEARD ? 0 : 1 / (1 + (distance / NEAR) ** 2);
  return { level: LOUDEST * share * near, tone: 110 + 190 * share, pan };
};

export const createScooterSound = (game: Pick<Game, 'citySound'>) => {
  const sounds = () => game.citySound;
  return { own: createVoice(sounds, buildMotor), other: createVoice(sounds, buildMotor) };
};

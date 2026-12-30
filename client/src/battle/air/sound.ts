import { createTools, createVoice } from '../voice.ts';
import type { Game } from '../../engine/page/boot/startup/game-object.ts';
import type { Build, Sounds } from '../voice.ts';

/** Звёздный мотор: низкий рокот винта, дробь цилиндров и шелест воздуха. */
const buildMotor: Build = (context, output) => {
  const { gain, filter, tone, noise, set, sources } = createTools(context);
  const pan = context.createStereoPanner();
  pan.connect(output);
  const master = gain(0, pan);
  const muffler = filter('lowpass', 600, 0.4, master);
  const beat = gain(0.75, muffler);
  tone('sawtooth', 58, gain(0.42, beat));
  tone('sawtooth', 87.4, gain(0.2, beat));
  tone('triangle', 116.7, gain(0.3, beat));
  noise(filter('bandpass', 340, 0.6, gain(0.8, beat)));
  tone('sine', 14.5, gain(0.22, beat.gain));
  tone('sine', 0.37, gain(0.08, beat.gain));
  return {
    sources,
    tune({ level, tone: frequency, pan: side }) {
      set(master.gain, level);
      set(muffler.frequency, frequency, 0.2);
      set(pan.pan, side!);
    },
  };
};

/** Ровный поток с порывами и хлопки ткани, пока купол раскрывается. */
const buildWind: Build = (context, output) => {
  const { gain, filter, tone, noise, set, sources } = createTools(context);
  const master = gain(0, output);
  const gusts = gain(0.8, master);
  const stream = filter('bandpass', 400, 0.45, gusts);
  const hiss = filter('highpass', 1800, 0.3, gain(0.5, gusts));
  const flaps = gain(0, output);
  const cloth = gain(0.5, filter('lowpass', 900, 0.7, flaps));
  noise(stream);
  noise(hiss);
  noise(cloth);
  tone('sine', 0.23, gain(0.16, gusts.gain));
  tone('sine', 0.61, gain(0.09, gusts.gain));
  tone('square', 12, gain(0.5, cloth.gain));
  return {
    sources,
    tune({ level, tone: frequency, flap = 0 }) {
      set(master.gain, level, 0.2);
      set(stream.frequency, frequency, 0.2);
      set(flaps.gain, flap, 0.06);
    },
  };
};

export const createAirSound = (game: Pick<Game, 'citySound'>) => {
  const sounds: Sounds = () => game.citySound;
  return { motor: createVoice(sounds, buildMotor), wind: createVoice(sounds, buildWind) };
};

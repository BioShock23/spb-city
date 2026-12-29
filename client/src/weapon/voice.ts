// @ts-nocheck
import { createGunSound } from './gun-sound.ts';

/** Насколько выстрел приглушает город: глушитель почти не мешает. */
const DUCKS = { shot: 1, quiet: 0.15 };

/** Звук оружия через звук игры: заводится, когда игра включила свой, и молчит, когда тот выключен. */
export const createGunVoice = (game) => {
  let sound = null;
  const prepare = () => {
    const { audioContext: context, gunOuts, out } = game.citySound;
    if (context && out) sound ??= createGunSound(context, gunOuts ?? { shots: out, hands: out });
  };
  const play = (step: string, weapon, loudness?, pan?, tone?, delay?) => {
    prepare();
    if (!sound || game.citySound.on === false || game.citySound.audioContext.state !== 'running') return;
    sound.play(step, weapon, loudness, pan, tone, delay);
    if (step in DUCKS) game.citySound.duck?.((loudness ?? 1) * DUCKS[step]);
  };
  return { prepare, play };
};

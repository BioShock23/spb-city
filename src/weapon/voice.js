import { createGunSound } from './gun-sound.js';

/** Звук оружия через звук игры: заводится, когда игра включила свой, и молчит, когда тот выключен. */
export const createGunVoice = (game) => {
  let sound = null;
  const prepare = () => {
    const { ac: context, out } = game.SN;
    if (context && out) sound ??= createGunSound(context, out);
  };
  const play = (step, weapon, loudness, pan, tone) => {
    prepare();
    if (sound && game.SN.on !== false && game.SN.ac.state === 'running') sound.play(step, weapon, loudness, pan, tone);
  };
  return { prepare, play };
};

import { createGunSound } from './gun-sound.ts';
import type { Game } from '../engine/page/boot/startup/game-object.ts';
import type { GunSound } from './gun-sound.ts';

export type GunVoice = ReturnType<typeof createGunVoice>;

/** Насколько выстрел приглушает город: глушитель почти не мешает. */
const DUCKS: Record<string, number> = { shot: 1, quiet: 0.15 };

/** Звук оружия через звук игры: заводится, когда игра включила свой, и молчит, когда тот выключен. */
export const createGunVoice = (game: Pick<Game, 'citySound'>) => {
  let sound: GunSound | null = null;
  const prepare = () => {
    const { audioContext: context, gunOuts, out } = game.citySound;
    if (context && out) sound ??= createGunSound(context, gunOuts ?? { shots: out, hands: out });
  };
  const play = (step: string, weapon?: string | null, loudness?: number, pan?: number, tone?: number, delay?: number) => {
    prepare();
    if (!sound || game.citySound.on === false || game.citySound.audioContext!.state !== 'running') return;
    sound.play(step, weapon, loudness, pan, tone, delay);
    if (step in DUCKS) game.citySound.duck?.((loudness ?? 1) * DUCKS[step]);
  };
  return { prepare, play };
};

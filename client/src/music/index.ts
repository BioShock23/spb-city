import { everyFrame } from '../shared/frame.ts';
import { createPlayer } from './player.ts';
import { BATTLE_PAUSES, CITY_PAUSES, createRadio } from './radio.ts';
import { chooseForBattle, piecesAhead } from './score.ts';
import type { BattleRound } from '../battle/round.ts';
import type { Game } from '../engine/page/boot/startup/game-object.ts';

interface MusicParts {
  battling: boolean;
  /** бой и часы сервера, пока есть связь */
  battle: () => { round: Pick<BattleRound, 'phase' | 'data' | 'result'>; now: number } | null;
  wanted: () => boolean;
}

/** связь моргнула: сколько миллисекунд музыка этого не замечает */
const PATIENCE = 6000;

/** Музыка: в бою по кругу и этапу, в спокойное время короткие случайные мелодии. */
export const startMusic = (game: Pick<Game, 'citySound'>, { battling, battle, wanted }: MusicParts) => {
  const player = createPlayer(() => game.citySound);
  const radio = createRadio(battling ? BATTLE_PAUSES : CITY_PAUSES);

  let heardAt = 0;

  const stepBattle = (time: number) => {
    const fight = battle();
    if (!fight) return time - heardAt > PATIENCE ? player.step(null) : undefined;
    heardAt = time;
    const { phase, data, result } = fight.round;
    const facts = { phase, zone: data?.zone ?? null, now: fight.now, out: Boolean(result) };
    const { play, room } = chooseForBattle(facts);
    const calm = radio.step(time, room);
    player.step(play ?? calm, piecesAhead(facts), room > 0 || result?.place === 1);
  };

  everyFrame((time) => {
    if (!game.citySound.audioContext) return;
    if (battling) stepBattle(time);
    else player.step(radio.step(time, wanted() ? 0 : Infinity));
  });
};

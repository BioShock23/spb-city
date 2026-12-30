import { everyFrame } from '../../shared/frame.ts';
import { createShotArrow, SHOT_ARROW_STYLE } from '../../ui/shot-arrow.ts';
import type { Game } from '../../engine/page/boot/startup/game-object.ts';

const LONGEST_STEP = 0.1;

/** Откуда попали в игрока. В городе это показывает полиция, в бою её нет. */
export const startShotArrow = (game: Pick<Game, 'player'>) => {
  const arrow = createShotArrow();
  document.head.append(Object.assign(document.createElement('style'), { textContent: SHOT_ARROW_STYLE }));
  document.body.append(arrow.root);
  let previous = performance.now();
  everyFrame((now: number) => {
    arrow.show(game.player, Math.min(LONGEST_STEP, Math.max(0, now - previous) / 1000));
    previous = now;
  });
  return arrow;
};

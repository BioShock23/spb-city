import type { Game } from '../../engine/page/boot/startup/game-object.ts';
import type { Point } from '../../shared/point.ts';

const STEP = 1.5;

/** На чём лежит вещь, упавшая с высоты height: крыша под ней или земля. */
export const surfaceBelow = (game: Pick<Game, 'roofWalker' | 'ground' | 'waterLevel'>, { x, y, height }: Point & { height: number }) => {
  const roof = game.roofWalker.surfaceHeight(x, y, 1);
  if (roof > 0 && roof <= height + STEP) return roof;
  return game.ground(x, y, height) ?? game.waterLevel;
};

import { createChill } from './chill.ts';
import { isShown, nextCircle } from './circle.ts';
import { drawBig, drawMini } from './maps.ts';
import { createWall } from './wall.ts';
import type { CityMapKit } from '../../engine-hooks.ts';
import type { Game } from '../../engine/page/boot/startup/game-object.ts';
import type { DrawKit } from '../../world/instances.ts';
import type { BattleRound } from '../round.ts';
import type { ZoneView } from './maps.ts';

/** Граница круга в городе, на миникарте и на карте. */
export const startZone = (game: Pick<Game, 'player'>, { round, now }: { round: BattleRound; now: () => number }) => {
  const drawWall = createWall();
  const chill = createChill();

  const describe = (): ZoneView | null => {
    const time = now();
    const circle = isShown(round) ? round.circle(time) : null;
    const outside = !round.result && round.isOutside(game.player, time);
    return circle && { player: game.player, circle, next: nextCircle(round, time), outside, plane: round.plane(time), flight: round.data!.flight };
  };

  return {
    step: () => chill.show(!round.result && round.isOutside(game.player, now())),
    draw: (kit: DrawKit) => drawWall(kit, isShown(round) ? round.circle(now()) : null),
    drawMap(canvas: CanvasRenderingContext2D, scale: number, edge: number) {
      const view = describe();
      if (view) drawMini(canvas, view, scale, edge);
    },
    drawCityMap(kit: CityMapKit) {
      const view = describe();
      if (view) drawBig(kit, view);
    },
  };
};

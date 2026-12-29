// @ts-nocheck
import { createChill } from './chill.ts';
import { isShown, nextCircle } from './circle.ts';
import { drawBig, drawMini } from './maps.ts';
import { createWall } from './wall.ts';

/** Граница круга в городе, на миникарте и на карте. */
export const startZone = (game, { round, now }) => {
  const drawWall = createWall();
  const chill = createChill();

  const describe = () => {
    const time = now();
    const circle = isShown(round) ? round.circle(time) : null;
    const outside = !round.result && round.isOutside(game.player, time);
    return circle && { player: game.player, circle, next: nextCircle(round, time), outside, plane: round.plane(time), flight: round.data.flight };
  };

  return {
    step: () => chill.show(!round.result && round.isOutside(game.player, now())),
    draw: (kit) => drawWall(kit, isShown(round) ? round.circle(now()) : null),
    drawMap(canvas, scale: number, edge: number) {
      const view = describe();
      if (view) drawMini(canvas, view, scale, edge);
    },
    drawCityMap(kit) {
      const view = describe();
      if (view) drawBig(kit, view);
    },
  };
};

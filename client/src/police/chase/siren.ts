// @ts-nocheck
import { clamp } from '../../shared/math.ts';

const HEARD = 300;
const EVERY = 0.12;

const { cos, hypot, max, sin } = Math;

/** Сирена ближайшей машины и мигалки двух ближайших. */
export const createSiren = (game, state, units) => {
  let noise = 0;

  const nearestFirst = () =>
    units
      .map(({ body }) => ({ body, away: hypot(body.x - game.player.x, body.y - game.player.y) }))
      .sort((one, two) => one.away - two.away);

  return {
    step(dt: number) {
      noise -= dt;
      if (noise > 0) return;
      noise = EVERY;
      const [near] = nearestFirst();
      if (!near || !state.level || near.away > HEARD) return;
      const { x, y, yaw } = game.player;
      const [dx, dy] = [near.body.x - x, near.body.y - y];
      game.citySound.siren(18 + near.away, clamp((dx * cos(yaw) - dy * sin(yaw)) / max(4, near.away), -0.8, 0.8));
    },
    lights(uniform) {
      if (!units.length || !state.level) return;
      const [one, two = one] = nearestFirst();
      uniform.set(one.body.x, -one.body.y, two.body.x, -two.body.y);
    },
  };
};

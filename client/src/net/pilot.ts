// @ts-nocheck
import { airMode } from '../shared/air-mode.ts';

const EYES = 1.72;
const JUMP = 5;
const LONGEST = 0.1;

/** Сам игрок глазами камеры за спиной: в том же виде, что и остальные игроки. */
export const createPilot = (game, numberOf) => {
  let last = null;
  const placeNow = () => ({ x: game.player.x, y: game.player.y, height: game.player.eyeHeight - EYES });
  return {
    step(dt: number) {
      const place = placeNow();
      const from = last && dt > 0 && Math.hypot(place.x - last.x, place.y - last.y, place.height - last.height) < JUMP ? last : place;
      last = place;
      const { yaw, pitch } = game.player;
      const { canopy = 1, bank, sink = 0 } = game.glider ?? {};
      return {
        id: numberOf(), mode: airMode(game), weapon: 'empty', dead: 0, pace: 0, phase: 0, kick: 0,
        ...place, vx: (place.x - from.x) / (dt || LONGEST), vy: (place.y - from.y) / (dt || LONGEST),
        yaw, pitch, canopy, prone: 1 - canopy, bank, sink,
      };
    },
    placeNow,
  };
};

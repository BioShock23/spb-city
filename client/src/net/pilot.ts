import { airMode } from '../shared/air-mode.ts';
import type { Game } from '../engine/page/boot/startup/game-object.ts';
import type { FlightState } from '../engine/page/player/glide/flight.ts';
import type { Figure } from './figures.ts';

/** свой игрок со стороны, canopy: насколько раскрыт купол */
export interface Pilot extends Figure {
  canopy: number;
  bank?: number;
}

const EYES = 1.72;
const JUMP = 5;
const LONGEST = 0.1;

/** Сам игрок глазами камеры за спиной: в том же виде, что и остальные игроки. */
export const createPilot = (game: Pick<Game, 'player' | 'glider' | 'mode'>, numberOf: () => number | null) => {
  let last: { x: number; y: number; height: number } | null = null;
  const placeNow = () => ({ x: game.player.x, y: game.player.y, height: game.player.eyeHeight - EYES });
  return {
    step(dt: number): Pilot {
      const place = placeNow();
      const from = last && dt > 0 && Math.hypot(place.x - last.x, place.y - last.y, place.height - last.height) < JUMP ? last : place;
      last = place;
      const { yaw, pitch } = game.player;
      const { canopy = 1, bank, sink = 0 } = game.glider ?? ({} as Partial<FlightState>);
      return {
        id: numberOf()!, mode: airMode(game), weapon: 'empty', dead: 0, pace: 0, phase: 0, kick: 0,
        ...place, vx: (place.x - from.x) / (dt || LONGEST), vy: (place.y - from.y) / (dt || LONGEST),
        yaw, pitch, canopy, prone: 1 - canopy, bank, sink,
      };
    },
    placeNow,
  };
};

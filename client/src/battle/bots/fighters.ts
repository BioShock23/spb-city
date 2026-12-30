import { isInAir } from '../../shared/air-mode.ts';
import type { Game } from '../../engine/page/boot/startup/game-object.ts';
import type { Motion, Neighbor, ServerMessage, Stance } from '../../net/protocol.ts';
import type { Health } from '../../player/health.ts';
import type { BattleRound } from '../round.ts';
import type { Bot } from './bot.ts';
import type { Standing } from './marksmanship.ts';

/** живой боец: бот, игрок другой игры или свой */
export interface Fighter extends Standing {
  id: number;
  human: boolean;
  vx: number;
  vy: number;
}

interface FighterParts {
  round: Pick<BattleRound, 'own' | 'isOut'>;
  health?: { state: Pick<Health['state'], 'value'> } | null;
}

type Heard = Pick<Neighbor, 'health' | 'motion'>;

const SILENT = 1500;
const GUESS = 0.35;
const EYES = 1.72;
const HIDDEN = new Set<string>(['plane', 'boat', 'tram', 'fly', 'sub']);
const UNSEEN = { x: 0, y: 0, at: 0, vx: 0, vy: 0 };

/** Все живые бойцы, кого могут заметить боты: свои боты, соседи из снимков и сам игрок, которого в снимках нет. */
export const createFighters = (game: Pick<Game, 'mode' | 'player' | 'carState'>, { round, health }: FighterParts) => {
  const near = new Map<number, Heard>();
  const people = new Set<number>();
  const lastSelf = { ...UNSEEN };

  const self = (now: number): Fighter | null => {
    const { mode, player: pl, carState: drv } = game;
    if (!round.own || round.isOut(round.own) || HIDDEN.has(mode) || mode === 'intro' || (health?.state.value ?? 100) <= 0) return null;
    const place = mode === 'car' ? { mode, x: drv.x, y: drv.y, height: drv.g } : { mode: isInAir(mode) ? mode : 'walk', stance: (pl as { stance?: Stance }).stance, x: pl.x, y: pl.y, height: pl.eyeHeight - EYES };
    const seconds = (now - lastSelf.at) / 1000;
    if (seconds > 0.09) {
      const usable = seconds < 0.6;
      Object.assign(lastSelf, { vx: usable ? (place.x - lastSelf.x) / seconds : 0, vy: usable ? (place.y - lastSelf.y) / seconds : 0, x: place.x, y: place.y, at: now });
    }
    return { ...place, id: round.own, human: true, vx: lastSelf.vx, vy: lastSelf.vy };
  };

  const other = (id: number, { motion }: Heard, now: number): Fighter => {
    const seconds = Math.min(GUESS, Math.max(0, now - motion.at) / 1000);
    return { id, human: people.has(id), mode: motion.mode, stance: motion.stance, x: motion.x + motion.vx * seconds, y: motion.y + motion.vy * seconds, height: motion.height, vx: motion.vx, vy: motion.vy };
  };

  return {
    receive(message: ServerMessage) {
      if (message.type === 'welcome') {
        near.clear();
        people.clear();
        Object.assign(lastSelf, UNSEEN);
        for (const { id, bot } of message.people) if (!bot) people.add(id);
      } else if (message.type === 'joined' && !message.bot) people.add(message.id);
      else if (message.type === 'left') {
        near.delete(message.id);
        people.delete(message.id);
      } else if (message.type === 'snapshot') {
        const present = new Set(message.neighbors.map(({ id }) => id));
        for (const id of near.keys()) if (!present.has(id)) near.delete(id);
        for (const { id, health: left, motion } of message.neighbors) near.set(id, { health: left, motion });
      }
    },
    place: (id: number): Motion | null => near.get(id)?.motion ?? null,
    /** bots: свои боты, их места известны точнее, чем в снимках. */
    all(bots: Map<number, Bot>, now: number) {
      const list: Fighter[] = [...bots.values()].filter(({ mode }) => !HIDDEN.has(mode)).map((bot) => ({ id: bot.id, human: false, mode: bot.mode, stance: bot.stance, x: bot.x, y: bot.y, height: bot.height, vx: bot.told?.vx ?? 0, vy: bot.told?.vy ?? 0 }));
      for (const [id, neighbor] of near) {
        const { mode, at } = neighbor.motion;
        if (bots.has(id) || id === round.own || !neighbor.health || HIDDEN.has(mode) || round.isOut(id) || now - at > SILENT) continue;
        list.push(other(id, neighbor, now));
      }
      const own = self(now);
      if (own) list.push(own);
      return list;
    },
  };
};

import type { Phase, Zone } from '../net/protocol.ts';

/** одна музыка: куски играют подряд, последний переходит в первый */
export interface Tune {
  name: string;
  pieces: string[];
  /** через сколько секунд вступает следующий кусок; файл длиннее, в нём ещё хвост эха */
  step: number;
  level: number;
  /** за сколько секунд затихает, когда её сменили */
  fade: number;
  /** сыграть один раз */
  once?: boolean;
  /** последний удар и сколько секунд длится такт: обрывать можно только на его границе */
  ending?: { piece: string; bar: number };
}

export interface BattleFacts {
  phase: Phase | null;
  zone: Pick<Zone, 'stage' | 'since' | 'until'> | null;
  now: number;
  /** игрок выбыл или победил */
  out: boolean;
}

/** play: что играет, room: сколько миллисекунд тишины впереди, когда не играет ничего */
export interface Choice {
  play: Tune | null;
  room: number;
}

const BAR = (60 / 88) * 4;
const BARS_IN_PIECE = 4;

const WAIT: Tune = { name: 'wait', pieces: ['wait'], step: 41.048, level: 0.5, fade: 5 };
const FLIGHT: Tune = { name: 'flight', pieces: ['drop'], step: (60 / 151) * 4 * 40, level: 0.3, fade: 8 };

/** чем дальше, тем злее */
const STORMS = [['storm-1', 'storm-2'], ['storm-3', 'storm-4'], ['storm-5', 'storm-6'], ['storm-7', 'storm-8', 'storm-9']];
/** злость первой и второй половины каждого сжатия */
const STAGES = [[0, 1], [1, 2], [1, 2], [2, 3], [3, 3]];
const ENDING = { piece: 'storm-end', bar: BAR };
/** с какой злости сжатие кончается ударом; тихое затихает само */
const LOUD = 2;

const SILENCE: Choice = { play: null, room: 0 };

const angerOf = (stage: number) => STAGES[Math.min(Math.max(stage, 1), STAGES.length) - 1]!;

const createStorm = (anger: number): Tune => ({ name: 'storm', pieces: STORMS[anger]!, step: BAR * BARS_IN_PIECE, level: 0.4, fade: 7, ...(anger >= LOUD && { ending: ENDING }) });

const chooseForFight = ({ stage, since, until }: NonNullable<BattleFacts['zone']>, now: number): Choice => {
  if (now < since) return { play: null, room: since - now };
  const [first, second] = angerOf(stage) as [number, number];
  return { play: createStorm(now < (since + until) / 2 ? first : second), room: 0 };
};

/** Музыка боя: сбор, полёт и сжатие круга. Пока круг стоит, играть может случайная. */
export const chooseForBattle = ({ phase, zone, now, out }: BattleFacts): Choice => {
  if (phase === 'gathering') return { play: WAIT, room: 0 };
  if (out || !zone) return SILENCE;
  if (phase === 'flight') return { play: FLIGHT, room: 0 };
  return phase === 'fight' ? chooseForFight(zone, now) : SILENCE;
};

/** Что понадобится скоро: сжатие должно начаться без ожидания загрузки. */
export const piecesAhead = ({ phase, zone, out }: BattleFacts) =>
  out || !zone || (phase !== 'flight' && phase !== 'fight') ? [] : [...new Set(angerOf(zone.stage).flatMap((anger) => STORMS[anger]!)), ENDING.piece];

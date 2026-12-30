import type { Tune } from './score.ts';

type Range = readonly [from: number, to: number];

interface RadioOptions {
  random?: () => number;
  /** через сколько миллисекунд сыграть первую и какие паузы между остальными */
  first: Range;
  pause: Range;
}

const SECONDS = [33.8, 35.2, 39.1, 24.8, 31.2];
export const LONGEST = 40_000;
/** запас на загрузку: мелодия кончается сама, её не обрывают по часам */
const SLACK = 8;

export const CITY_PAUSES = { first: [40_000, 90_000], pause: [150_000, 330_000] } as const;
export const BATTLE_PAUSES = { first: [6000, 30_000], pause: [90_000, 180_000] } as const;

const createTune = (index: number): Tune => ({ name: `lull-${index + 1}`, pieces: [`lull-${index + 1}`], step: SECONDS[index]!, level: 0.36, fade: 9, once: true });

/**
 * Короткая музыка, которая время от времени звучит сама, а потом надолго замолкает.
 * step(now, room): room говорит, сколько ещё будет спокойно, 0 обрывает её.
 */
export const createRadio = ({ random = Math.random, first, pause }: RadioOptions) => {
  const within = ([from, to]: Range) => from + (to - from) * random();
  let next: number | null = null;
  let last = -1;
  let playing: { tune: Tune; until: number } | null = null;

  const choose = () => {
    const others = SECONDS.map((_, index) => index).filter((index) => index !== last);
    return (last = others[Math.floor(random() * others.length)]!);
  };

  return {
    step(now: number, room: number): Tune | null {
      if (playing && (room <= 0 || now >= playing.until)) {
        playing = null;
        next = now + within(pause);
      }
      if (playing || room <= 0) return playing?.tune ?? null;
      next ??= now + within(first);
      if (now < next || room < LONGEST) return null;
      const index = choose();
      playing = { tune: createTune(index), until: now + (SECONDS[index]! + SLACK) * 1000 };
      return playing.tune;
    },
  };
};

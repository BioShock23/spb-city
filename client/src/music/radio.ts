import type { Tune } from './score.ts';

type Range = readonly [from: number, to: number];

interface RadioOptions {
  random?: () => number;
  /** через сколько миллисекунд сыграть первую и какие паузы между остальными */
  first: Range;
  pause: Range;
}

const SECONDS = [28.8, 30.2, 34, 19.8, 26.2];
export const LONGEST = 35_000;

export const CITY_PAUSES = { first: [40_000, 90_000], pause: [150_000, 330_000] } as const;
export const BATTLE_PAUSES = { first: [6000, 30_000], pause: [90_000, 180_000] } as const;

const createTune = (index: number): Tune => ({ name: `calm-${index + 1}`, pieces: [`calm-${index + 1}`], step: SECONDS[index]!, level: 0.32, fade: 2.5, once: true });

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
      playing = { tune: createTune(index), until: now + SECONDS[index]! * 1000 };
      return playing.tune;
    },
  };
};

import type { Pong } from './protocol.ts';

export type Clock = ReturnType<typeof createClock>;

const MEMORY = 10;

/** Часы сервера: верит тому ответу из последних, который вернулся быстрее всех. */
export const createClock = (local = () => performance.now()) => {
  let samples: { trip: number; shift: number }[] = [];
  let shift = 0;
  return {
    now: () => local() + shift,
    start(time: number) {
      samples = [];
      shift = time - local();
    },
    learn({ stamp, time }: Pong) {
      const received = local();
      const trip = received - stamp;
      samples = [...samples, { trip, shift: time + trip / 2 - received }].slice(-MEMORY);
      shift = samples.reduce((best, sample) => (sample.trip < best.trip ? sample : best)).shift;
    },
    get trip() {
      return samples.length ? Math.min(...samples.map(({ trip }) => trip)) : null;
    },
  };
};

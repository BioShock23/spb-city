import { speedBetween } from './self.ts';
import type { Police } from './fight.ts';
import type { Officer } from './protocol.ts';
import type { Place } from './self.ts';

export type Force = ReturnType<typeof createForce>;

type Reported = Place & { number: number; health: number };

const EVERY = 100;

/** Рассказывает серверу о полиции, которая гонится за этим игроком. */
export const createForce = ({ police, send }: { police: () => Pick<Police, 'report'> | null | undefined; send: (officers: Officer[]) => void }) => {
  let last = { now: -Infinity, places: new Map<number, Reported>() };

  return {
    step(now: number, at: number) {
      const time = now - last.now;
      if (time < EVERY - 5) return;
      const officers = police()?.report() ?? [];
      if (!officers.length && !last.places.size) return;
      const moving = officers.map(({ number, health, ...place }) => {
        const before = last.places.get(number);
        const speed = before ? speedBetween(before, place, time) : { vx: 0, vy: 0, spin: 0 };
        return { number, health, motion: { at, ...place, ...speed } };
      });
      last = { now, places: new Map(officers.map((officer) => [officer.number, officer])) };
      send(moving);
    },
  };
};

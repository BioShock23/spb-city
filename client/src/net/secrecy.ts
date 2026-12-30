import type { Mark } from './map.ts';
import type { Peers } from './peers.ts';
import type { Phase, ServerMessage } from './protocol.ts';

export type Secrecy = ReturnType<typeof createSecrecy>;

const LOUD = 2000;
const HEARD = 150;

/**
 * Что игроку можно знать о чужих. В городе всех видно на карте и по никам,
 * а в бою место выдаёт только недавний выстрел рядом. Кто выбыл, видит всех.
 */
export const createSecrecy = ({ battle, peers }: { battle: boolean; peers: Pick<Peers, 'own' | 'place' | 'marks'> }) => {
  const shots = new Map<number, number>();
  let phase: Phase | null = null;
  let watching = false;

  const isOpen = () => !battle || watching || (phase !== 'flight' && phase !== 'fight');

  const loud = (player: { x: number; y: number }, now: number): Mark[] =>
    [...shots].flatMap(([id, at]) => {
      const place = now - at <= LOUD && peers.place(id);
      return place && Math.hypot(place.x - player.x, place.y - player.y) <= HEARD ? [{ id, x: place.x, y: place.y, loud: true }] : [];
    });

  return {
    receive(message: ServerMessage) {
      if (message.type === 'welcome') {
        [phase, watching] = [null, false];
        shots.clear();
      } else if (message.type === 'round') phase = message.phase;
      else if (message.type === 'placed' && message.id === peers.own) watching = true;
    },
    /** Игрок выстрелил во время now. */
    heard: (id: number, now: number) => shots.set(id, now),
    /** Видны ли ники. */
    get open() {
      return isOpen();
    },
    /** Кого поставить на миникарту. */
    marks: (player: { x: number; y: number }, now: number) => (isOpen() ? peers.marks().filter(({ mode }) => mode !== 'plane') : loud(player, now)),
  };
};

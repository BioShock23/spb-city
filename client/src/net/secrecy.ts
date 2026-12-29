// @ts-nocheck
const LOUD = 2000;
const HEARD = 150;

/**
 * Что игроку можно знать о чужих. В городе всех видно на карте и по никам,
 * а в бою место выдаёт только недавний выстрел рядом. Кто выбыл, видит всех.
 */
export const createSecrecy = ({ battle, peers }) => {
  const shots = new Map();
  let phase = null;
  let watching = false;

  const isOpen = () => !battle || watching || (phase !== 'flight' && phase !== 'fight');

  const loud = (player, now: number) =>
    [...shots].flatMap(([id, at]) => {
      const place = now - at <= LOUD && peers.place(id);
      return place && Math.hypot(place.x - player.x, place.y - player.y) <= HEARD ? [{ id, x: place.x, y: place.y, loud: true }] : [];
    });

  return {
    receive(message) {
      if (message.type === 'welcome') {
        [phase, watching] = [null, false];
        shots.clear();
      } else if (message.type === 'round') phase = message.phase;
      else if (message.type === 'placed' && message.id === peers.own) watching = true;
    },
    /** Игрок выстрелил во время now. */
    heard: (id, now) => shots.set(id, now),
    /** Видны ли ники. */
    get open() {
      return isOpen();
    },
    /** Кого поставить на миникарту. */
    marks: (player, now: number) => (isOpen() ? peers.marks().filter(({ mode }) => mode !== 'plane') : loud(player, now)),
  };
};

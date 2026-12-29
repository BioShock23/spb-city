import { createTrack } from './track.js';

const TOP_PACE = 9;
const RUNNING = 3;
const STEP_LENGTH = { run: 2.7, walk: 1.45 };

/** Другие игроки: кто в игре, кто рядом и где его рисовать. */
export const createPeers = () => {
  const names = new Map();
  const near = new Map();
  let own = null;
  let dots = [];

  const see = (neighbors) => {
    const present = new Set(neighbors.map(({ id }) => id));
    for (const id of near.keys()) if (!present.has(id)) near.delete(id);
    for (const { id, motion } of neighbors) {
      if (!near.has(id)) near.set(id, { track: createTrack(), phase: 0, shown: null });
      near.get(id).track.push(motion);
    }
  };

  const clear = () => {
    names.clear();
    near.clear();
    dots = [];
  };

  const walk = (peer, place, dt) => {
    const { shown } = peer;
    const pace = shown && dt > 0 ? Math.hypot(place.x - shown.x, place.y - shown.y) / dt : 0;
    peer.pace = Math.min(TOP_PACE, (peer.pace ?? 0) + (pace - (peer.pace ?? 0)) * Math.min(1, dt * 10));
    peer.phase += (peer.pace * dt * Math.PI * 2) / (peer.pace > RUNNING ? STEP_LENGTH.run : STEP_LENGTH.walk);
    peer.shown = place;
  };

  return {
    get online() {
      return names.size;
    },
    clear,
    name: (id) => names.get(id) ?? '',
    /** Возвращает короткую новость для игрока, если она есть. */
    receive(message) {
      if (message.type === 'welcome') {
        clear();
        own = message.id;
        for (const { id, name } of message.people) names.set(id, name);
      } else if (message.type === 'joined') {
        names.set(message.id, message.name);
        return `${message.name} в игре`;
      } else if (message.type === 'left') {
        const name = names.get(message.id);
        names.delete(message.id);
        near.delete(message.id);
        dots = dots.filter(({ id }) => id !== message.id);
        return name && `${name} уходит`;
      } else if (message.type === 'snapshot') see(message.neighbors);
      else if (message.type === 'overview') dots = message.dots.filter(({ id }) => id !== own);
      return null;
    },
    /** Все, кого рисовать в этом кадре. */
    step: (now, dt) =>
      [...near].map(([id, peer]) => {
        const place = peer.track.show(now, dt);
        walk(peer, place, dt);
        return { ...place, id, name: names.get(id) ?? '', phase: peer.phase, pace: peer.pace };
      }),
    /** Для карты: рядом точно, вдали по редкой сводке. */
    marks: () => dots.map((dot) => ({ ...dot, ...near.get(dot.id)?.shown, id: dot.id })),
  };
};

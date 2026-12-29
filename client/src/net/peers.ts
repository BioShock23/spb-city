// @ts-nocheck
import { walk } from './gait.ts';
import { createTrack } from './track.ts';

const LONG_AGO = 60;
const EYES = { walk: 1.72, car: 1.35 };

/** Другие игроки: кто в игре, кто рядом и где его рисовать. */
export const createPeers = () => {
  const names = new Map();
  const near = new Map();
  let own = null;
  let dots = [];

  const see = (neighbors) => {
    const present = new Set(neighbors.map(({ id }) => id));
    for (const id of near.keys()) if (!present.has(id)) near.delete(id);
    for (const { id, health, stars, motion } of neighbors) {
      if (!near.has(id)) near.set(id, { track: createTrack(), phase: 0, shown: null, health, dead: health ? 0 : LONG_AGO });
      const peer = near.get(id);
      peer.track.push(motion);
      Object.assign(peer, { health, stars });
    }
  };

  const clear = () => {
    names.clear();
    near.clear();
    dots = [];
  };

  return {
    get online() {
      return names.size;
    },
    clear,
    name: (id) => names.get(id) ?? '',
    get own() {
      return own;
    },
    /** Где игрока видно сейчас или undefined, если он далеко. */
    place: (id) => near.get(id)?.shown,
    /** Живые игроки в розыске рядом, пешком или за рулём: за ними гонится любая полиция. */
    wanted: () =>
      [...near].flatMap(([id, { shown, health, stars, lowered }]) => {
        if (!stars || !health || !shown || !EYES[shown.mode]) return [];
        const { x, y, height, yaw, mode, vx, vy } = shown;
        return [{ id, x, y, eyes: height + EYES[mode] - lowered, mode, yaw, vx, vy, speed: Math.hypot(vx, vy) }];
      }),
    nudge: (id, push) => near.get(id)?.track.nudge(push),
    recoil(id) {
      if (near.has(id)) near.get(id).kick = 1;
    },
    /** Возвращает короткую новость для игрока, если она есть. */
    receive(message) {
      if (message.type === 'welcome') {
        clear();
        own = message.id;
        for (const { id, name } of message.people) names.set(id, name);
      } else if (message.type === 'joined') {
        names.set(message.id, message.name);
        return message.bot ? null : `${message.name} в игре`;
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
    step: (now, dt: number) =>
      [...near].map(([id, peer]) => {
        const place = peer.track.show(now, dt);
        walk(peer, place, dt);
        return { ...place, id, name: names.get(id) ?? '', phase: peer.phase, pace: peer.pace, health: peer.health, dead: peer.dead, kick: peer.kick, prone: peer.prone, sink: peer.sink, crouched: peer.crouched, sliding: peer.sliding, lowered: peer.lowered };
      }),
    /** Для карты: рядом точно, вдали по редкой сводке. */
    marks: () => dots.map((dot) => ({ ...dot, ...near.get(dot.id)?.shown, id: dot.id })),
  };
};

import { createStage, NEVER, UNDERGROUND } from '../shared/stage.js';
import { walkPose } from '../shared/walk-pose.js';

const SLOTS = 16;
const LOOKS = [
  { h: 1.8, top: '#c8452f', pants: '#23262d', hair: '#3a2a1e' },
  { h: 1.7, f: 1, top: '#2f7d6b', pants: '#1d2433', hair: '#7a5530' },
  { h: 1.84, top: '#e0b43c', pants: '#39414f', hair: '#1c1a19' },
  { h: 1.74, top: '#3f5fb0', pants: '#5a4a3a', hair: '#6a4a2a', skin: '#e0b592' },
  { h: 1.68, f: 1, top: '#8b4a9c', pants: '#22252b', hair: '#c79a5b' },
  { h: 1.78, top: '#e8e4da', pants: '#2f4a63', hair: '#4a3626' },
  { h: 1.86, top: '#26292f', pants: '#6b6f78', hair: '#a8703c' },
  { h: 1.72, f: 1, top: '#d97a3a', pants: '#2b2f3a', hair: '#2a1d16' },
];

const build = (scene) => {
  for (let i = 0; i < SLOTS; i++) scene.man({ ...LOOKS[i % LOOKS.length], shoes: '#15161a', solid: false, y: UNDERGROUND, x: i });
  return {};
};

const createPlace = () => ({ id: 'players', t: '', x: 0, y: 0, yaw: 0, see: NEVER, hidden: 1, size: 300, untouchable: true, build });

const poseOf = (peer) => {
  const pose = walkPose(peer);
  return { ...pose, head: [pose.head[0] - (peer.pitch * 180) / Math.PI, 0, 0] };
};

/** Фигуры других игроков. Место в сцене закреплено за игроком, пока он виден. */
export const createFigures = (game) => {
  const stage = createStage(game, createPlace());
  const owners = new Array(SLOTS).fill(null);

  const seat = (id) => {
    if (owners.includes(id)) return;
    const wanted = id % SLOTS;
    const slot = owners[wanted] === null ? wanted : owners.indexOf(null);
    if (slot >= 0) owners[slot] = id;
  };

  return {
    show(peers) {
      const walkers = new Map(peers.map((peer) => [peer.id, peer]));
      owners.forEach((id, slot) => {
        if (id === null || walkers.has(id)) return;
        owners[slot] = null;
        stage.hide(slot);
      });
      if (!walkers.size) return;
      for (const id of walkers.keys()) seat(id);
      if (!stage.call(game.pl)) return;
      owners.forEach((id, slot) => {
        if (id === null) stage.hide(slot);
        else stage.show(slot, walkers.get(id), poseOf(walkers.get(id)));
      });
    },
  };
};

import { FALL_TIME, fallAmount } from '../people/body.js';
import { lyingPose } from '../people/scene-pose.js';
import { aimPose } from '../shared/aim-pose.js';
import { createStage, NEVER, UNDERGROUND } from '../shared/stage.js';
import { walkPose } from '../shared/walk-pose.js';
import { barrelOf, createGuns } from './guns.js';

const SLOTS = 16;
const RUNNING = 3.5;
const DEGREES = 180 / Math.PI;
const CARRY = { aR: [38, -22, 0], eR: 62, aL: [48, -34, 0], eL: 58 };
const CARRIED = { turn: -50, lift: 25 };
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

const isArmed = ({ weapon, dead }) => !dead && weapon !== 'empty';
const isRunning = ({ pace }) => pace > RUNNING;

const poseOf = (peer) => {
  const pitch = peer.pitch * DEGREES;
  if (peer.dead) return lyingPose(walkPose({ phase: 0, pace: 0 }), { sign: -1, amount: fallAmount(peer.dead) });
  if (isArmed(peer) && !isRunning(peer)) return aimPose({ ...peer, pitch });
  const pose = walkPose(peer);
  return { ...pose, ...(isArmed(peer) && CARRY), head: [pose.head[0] - pitch, 0, 0] };
};

/** Фигуры других игроков с оружием в руках. Место в сцене закреплено за игроком, пока он виден. */
export const createFigures = (game, { onFall } = {}) => {
  const owners = new Array(SLOTS).fill(null);
  const bleeding = new Set();
  let guns = [];
  let shown = new Map();

  const build = (scene) => {
    guns = LOOKS.concat(LOOKS).map((look, i) => {
      scene.man({ ...look, shoes: '#15161a', solid: false, y: UNDERGROUND, x: i });
      return createGuns(scene);
    });
    return {};
  };
  const stage = createStage(game, { id: 'players', t: '', x: 0, y: 0, yaw: 0, see: NEVER, hidden: 1, size: 300, untouchable: true, build });

  const seat = (id) => {
    if (owners.includes(id)) return;
    const wanted = id % SLOTS;
    const slot = owners[wanted] === null ? wanted : owners.indexOf(null);
    if (slot >= 0) owners[slot] = id;
  };

  const hide = (slot) => {
    stage.hide(slot);
    guns[slot]('empty');
  };

  const show = (slot, peer) => {
    stage.show(slot, peer, poseOf(peer));
    if (!isArmed(peer)) return guns[slot]('empty');
    const { x, y, z } = stage.man(slot).hand('R');
    const [turn, lift] = isRunning(peer) ? [CARRIED.turn, CARRIED.lift] : [0, peer.pitch * DEGREES + peer.kick * 9];
    return guns[slot](peer.weapon, { x, y, z, a: peer.yaw * DEGREES + turn, rx: -lift });
  };

  const bleed = (peer) => {
    if (!peer.dead) bleeding.delete(peer.id);
    else if (peer.dead > FALL_TIME && !bleeding.has(peer.id)) {
      bleeding.add(peer.id);
      if (peer.dead < FALL_TIME * 3) onFall?.(peer);
    }
  };

  return {
    /** В кого можно попасть: живые, кого сейчас видно на экране. */
    targets: () =>
      owners.flatMap((id) => {
        const peer = shown.get(id);
        return peer && !peer.dead ? [{ kind: 'player', id, x: peer.x, z: -peer.y, bottom: peer.height, height: 1.84, radius: 0.3 }] : [];
      }),
    /** Конец ствола игрока или null, если фигуры сейчас нет. */
    muzzle(id) {
      const [slot, peer] = [owners.indexOf(id), shown.get(id)];
      if (slot < 0 || !peer) return null;
      const hand = stage.man(slot).hand('R');
      const [x, y] = stage.scene().world(hand.x, hand.z);
      const [reach, flat] = [barrelOf(peer.weapon), Math.cos(peer.pitch)];
      return [x + Math.sin(peer.yaw) * flat * reach, hand.y + stage.base + 0.05 + Math.sin(peer.pitch) * reach, -y - Math.cos(peer.yaw) * flat * reach];
    },
    /** expected: в игре есть другие, фигуры стоит подготовить, даже если рядом пока никого. */
    show(peers, expected = true) {
      const walkers = new Map(peers.map((peer) => [peer.id, peer]));
      shown = new Map();
      const leaving = owners.flatMap((id, slot) => (id === null || walkers.has(id) ? [] : [slot]));
      for (const slot of leaving) owners[slot] = null;
      if (stage.scene()) leaving.forEach(hide);
      if (!walkers.size && !expected) return;
      for (const id of walkers.keys()) seat(id);
      if (!stage.call(game.pl)) return;
      shown = walkers;
      peers.forEach(bleed);
      owners.forEach((id, slot) => (id === null ? hide(slot) : show(slot, walkers.get(id))));
    },
  };
};

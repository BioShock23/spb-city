import { fallAmount } from '../people/body.js';
import { lyingPose } from '../people/scene-pose.js';
import { aimPose } from '../shared/aim-pose.js';
import { headingOf } from '../shared/heading.js';
import { NEVER, UNDERGROUND } from '../shared/stage.js';
import { walkPose } from '../shared/walk-pose.js';
import { barrelOf, createGuns } from './guns.js';
import { createTroupe } from './troupe.js';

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

/** Сидит в подвеске параплана: ноги вперёд, руки наверху держат клеванты. */
const GLIDE = { free: true, dy: 0.02, tilt: -14, tor: [10, 0, 0], lL: [82, 6], lR: [76, 6], kL: 52, kR: 44, aL: [152, 14, 0], aR: [152, 14, 0], eL: 46, eR: 46 };

const isGliding = ({ mode, dead }) => mode === 'glide' && !dead;
const isArmed = ({ weapon, dead, mode }) => !dead && mode !== 'glide' && weapon !== 'empty';
const isRunning = ({ pace }) => pace > RUNNING;

const poseOf = (peer) => {
  const pitch = peer.pitch * DEGREES;
  if (peer.dead) return lyingPose(walkPose({ phase: 0, pace: 0 }), { sign: -1, amount: fallAmount(peer.dead) });
  if (isGliding(peer)) return { ...GLIDE, head: [-pitch * 0.5, 0, 0] };
  if (isArmed(peer) && !isRunning(peer)) return aimPose({ ...peer, pitch });
  const pose = walkPose(peer);
  return { ...pose, ...(isArmed(peer) && CARRY), head: [pose.head[0] - pitch, 0, 0] };
};

/** Фигуры других игроков с оружием в руках. */
export const createFigures = (game, { onFall, slots = SLOTS } = {}) => {
  let guns = [];

  const build = (scene) => {
    guns = Array.from({ length: slots }, (_, i) => {
      const look = LOOKS[i % LOOKS.length];
      scene.man({ ...look, shoes: '#15161a', solid: false, y: UNDERGROUND, x: i });
      return createGuns(scene);
    });
    return {};
  };

  const troupe = createTroupe(game, {
    place: { id: 'players', t: '', x: 0, y: 0, yaw: 0, see: NEVER, hidden: 1, size: 300, untouchable: true, build },
    slots,
    poseOf,
    dress(slot, peer) {
      if (!peer || !isArmed(peer)) return guns[slot]('empty');
      const { x, y, z } = troupe.man(slot).hand('R');
      const [turn, lift] = isRunning(peer) ? [CARRIED.turn, CARRIED.lift] : [0, peer.pitch * DEGREES + peer.kick * 9];
      return guns[slot](peer.weapon, { x, y, z, a: peer.yaw * DEGREES + turn, rx: -lift });
    },
    onFall,
  });

  return { targets: troupe.targets, drawn: troupe.drawn, show: (peers, expected) => troupe.show(peers.map((peer) => (isGliding(peer) ? { ...peer, yaw: headingOf(peer) } : peer)), expected), muzzle: (id) => troupe.muzzle(id, ({ weapon }) => barrelOf(weapon)) };
};

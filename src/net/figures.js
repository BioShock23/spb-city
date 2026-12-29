import { fallAmount } from '../people/body.js';
import { lyingPose } from '../people/scene-pose.js';
import { aimPose } from '../shared/aim-pose.js';
import { isInAir } from '../shared/air-mode.js';
import { headingOf } from '../shared/heading.js';
import { lerp } from '../shared/smoothing.js';
import { NEVER, UNDERGROUND } from '../shared/stage.js';
import { walkPose } from '../shared/walk-pose.js';
import { barrelOf, createGuns } from './guns.js';
import { createTroupe } from './troupe.js';

const SLOTS = 16;
const RUNNING = 3.5;
const DEGREES = 180 / Math.PI;
const CARRY = { rightArm: [38, -22, 0], rightElbow: 62, leftArm: [48, -34, 0], leftElbow: 58 };
const CARRIED = { turn: -50, lift: 25 };
const LOOKS = [
  { height: 1.8, top: '#c8452f', pants: '#23262d', hair: '#3a2a1e' },
  { height: 1.7, isFemale: 1, top: '#2f7d6b', pants: '#1d2433', hair: '#7a5530' },
  { height: 1.84, top: '#e0b43c', pants: '#39414f', hair: '#1c1a19' },
  { height: 1.74, top: '#3f5fb0', pants: '#5a4a3a', hair: '#6a4a2a', skin: '#e0b592' },
  { height: 1.68, isFemale: 1, top: '#8b4a9c', pants: '#22252b', hair: '#c79a5b' },
  { height: 1.78, top: '#e8e4da', pants: '#2f4a63', hair: '#4a3626' },
  { height: 1.86, top: '#26292f', pants: '#6b6f78', hair: '#a8703c' },
  { height: 1.72, isFemale: 1, top: '#d97a3a', pants: '#2b2f3a', hair: '#2a1d16' },
];

/** Сидит в подвеске параплана: ноги вперёд, руки наверху держат клеванты. */
const GLIDE = { free: true, dy: 0.02, tilt: -14, torso: [10, 0, 0], leftLeg: [82, 6], rightLeg: [76, 6], leftKnee: 52, rightKnee: 44, leftArm: [152, 14, 0], rightArm: [152, 14, 0], leftElbow: 46, rightElbow: 46 };

/** Падает животом вниз, руки и ноги в стороны. */
const FALL = { free: true, dy: 0.5, tilt: 78, torso: [-8, 0, 0], leftLeg: [-12, 20], rightLeg: [-12, 20], leftKnee: 40, rightKnee: 40, leftArm: [70, 75, 0], rightArm: [70, 75, 0], leftElbow: 60, rightElbow: 60 };

const mix = (from, to, part) => (Array.isArray(from) ? from.map((value, i) => lerp(value, to[i], part)) : typeof from === 'number' ? lerp(from, to, part) : to);
const airPose = (prone) => Object.fromEntries(Object.keys(GLIDE).map((key) => [key, mix(GLIDE[key], FALL[key], prone)]));

const isGliding = ({ mode, dead }) => isInAir(mode) && !dead;
const isArmed = ({ weapon, dead, mode }) => !dead && !isInAir(mode) && weapon !== 'empty';
const isRunning = ({ pace }) => pace > RUNNING;

const poseOf = (peer) => {
  const pitch = peer.pitch * DEGREES;
  if (peer.dead) return lyingPose(walkPose({ phase: 0, pace: 0 }), { sign: -1, amount: fallAmount(peer.dead) });
  if (isGliding(peer)) return { ...airPose(peer.prone ?? 0), head: [-pitch * 0.5, 0, 0] };
  if (isArmed(peer) && !isRunning(peer)) return aimPose({ ...peer, pitch });
  const pose = walkPose(peer);
  return { ...pose, ...(isArmed(peer) && CARRY), head: [pose.head[0] - pitch, 0, 0] };
};

/** В полёте смотрит туда, куда летит. */
const alongFlight = (peer) => (isGliding(peer) ? { ...peer, yaw: headingOf(peer) } : peer);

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
    place: { id: 'players', title: '', x: 0, y: 0, yaw: 0, see: NEVER, hidden: 1, size: 1000, far: 600, untouchable: true, build },
    slots,
    poseOf,
    dress(slot, peer) {
      if (!peer || !isArmed(peer)) return guns[slot]('empty');
      const { x, y, z } = troupe.man(slot).hand('R');
      const [turn, lift] = isRunning(peer) ? [CARRIED.turn, CARRIED.lift] : [0, peer.pitch * DEGREES + peer.kick * 9];
      return guns[slot](peer.weapon, { x, y, z, a: peer.yaw * DEGREES + turn, pitch: -lift });
    },
    onFall,
  });

  return { targets: troupe.targets, drawn: troupe.drawn, show: (peers, expected) => troupe.show(peers.map(alongFlight), expected), move: (peer) => troupe.move(alongFlight(peer)), muzzle: (id) => troupe.muzzle(id, ({ weapon }) => barrelOf(weapon)) };
};

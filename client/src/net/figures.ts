import { Vector3 } from 'three';
import { isInAir } from '../shared/air-mode.ts';
import { fallShape } from '../shared/fall-shape.ts';
import { headingOf } from '../shared/heading.ts';
import { ridePose } from '../shared/ride-pose.ts';
import { DECK } from '../shared/stance.ts';
import { mixPose } from '../shared/mix-pose.ts';
import { NEVER, UNDERGROUND } from '../shared/stage.ts';
import { deathPose } from './body/death.ts';
import { createBody } from './body/motion.ts';
import { bodyPose } from './body/pose.ts';
import { barrelOf, createGuns } from './guns.ts';
import { createTroupe } from './troupe.ts';
import type { Game } from '../engine/page/boot/startup/game-object.ts';
import type { Pose } from '../engine/page/people/pose-library.ts';
import type { Stage } from '../engine/page/places/scene-engine/stage.ts';
import type { Fall } from '../shared/fall-shape.ts';
import type { Stance, Weapon } from './protocol.ts';
import type { Held } from './body/arms.ts';
import type { Body } from './body/motion.ts';
import type { Actor } from './troupe.ts';

/** фигура игрока: чужого или своего, когда его видно со стороны */
export interface Figure extends Actor {
  mode: string;
  weapon: Weapon;
  stance?: Stance;
  vx: number;
  vy: number;
  pace: number;
  phase: number;
  kick: number;
  /** лежит на воздухе: от 0 под куполом до 1 в падении */
  prone?: number;
  sink?: number;
  crouched?: number;
  sliding?: number;
  body?: Body | undefined;
}

export type Figures = ReturnType<typeof createFigures>;

const SLOTS = 16;
const CHEST = 1;
/** Пальцы сжаты вокруг оружия. */
const FISTS = { leftHandPose: 1, rightHandPose: 1 };
const DEGREES = 180 / Math.PI;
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
/** Летит вперёд: вытянулся, руки отведены назад. */
const REACH = { ...FALL, tilt: 96, torso: [-4, 0, 0], leftLeg: [-4, 9], rightLeg: [-4, 9], leftKnee: 12, rightKnee: 12, leftArm: [-22, 38, 0], rightArm: [-22, 38, 0], leftElbow: 14, rightElbow: 14 };
/** Пикирует головой вниз: руки прижаты, ноги вместе. */
const DIVE = { ...REACH, tilt: 152, leftLeg: [-2, 3], rightLeg: [-2, 3], leftKnee: 6, rightKnee: 6, leftArm: [-10, 10, 0], rightArm: [-10, 10, 0], leftElbow: 6, rightElbow: 6 };
/** Тормозит: сел на поток, ноги вперёд. */
const FLARE = { ...FALL, tilt: 46, leftLeg: [30, 18], rightLeg: [30, 18] };
const SIDE_ROLL = 38;

const isGliding = ({ mode, dead }: Pick<Figure, 'mode' | 'dead'>) => isInAir(mode) && !dead;
const isArmed = ({ weapon, dead, mode }: Pick<Figure, 'weapon' | 'mode' | 'dead'>) => !dead && !isInAir(mode) && weapon !== 'empty';
const isRiding = ({ stance, dead }: Pick<Figure, 'stance' | 'dead'>) => stance === 'ride' && !dead;
const STILL = createBody();

const fallPose = (peer: Fall) => {
  const { reach, aside, dive } = fallShape(peer);
  const pose = mixPose(mixPose(FALL, reach < 0 ? FLARE : REACH, Math.abs(reach)), DIVE, dive);
  return { ...pose, roll: aside * SIDE_ROLL };
};

/** Поза и то, как в руках лежит оружие. */
const describe = (peer: Figure): { pose: Pose; held: Held | null } => {
  const pitch = peer.pitch * DEGREES;
  const { body = STILL } = peer;
  if (peer.dead) return { pose: deathPose(peer.dead, peer.id, body.falls), held: null };
  if (isGliding(peer)) return { pose: { ...mixPose({ ...GLIDE, roll: 0 }, fallPose({ sink: 0, ...peer }), peer.prone ?? 0), head: [-pitch * 0.5, 0, 0] }, held: null };
  const riding = isRiding(peer);
  if (riding && !isArmed(peer)) return { pose: ridePose(pitch), held: null };
  return bodyPose(body, { weapon: peer.weapon, pitch, kick: peer.kick, crouched: peer.crouched ?? 0, sliding: peer.sliding ?? 0, riding });
};

/** В полёте и на самокате без оружия смотрит туда, куда движется. На самокате стоит выше земли. */
const alongWay = (peer: Figure) => {
  if (isGliding(peer)) return { ...peer, yaw: headingOf(peer) };
  const turn = peer.body?.turn ?? 0;
  if (!isRiding(peer)) return { ...peer, turn };
  return isArmed(peer) ? { ...peer, height: peer.height + DECK, turn } : { ...peer, height: peer.height + DECK, yaw: headingOf(peer) };
};

/** Фигуры других игроков с оружием в руках. */
export const createFigures = (game: Game, { onFall, slots = SLOTS }: { onFall?: (figure: Figure) => void; slots?: number } = {}) => {
  let guns: ReturnType<typeof createGuns>[] = [];
  const holds = new Map<number, Held | null>();
  const grip = new Vector3();

  const poseOf = (peer: Figure) => {
    const { pose, held } = describe(peer);
    holds.set(peer.id, held);
    return pose;
  };

  const build = (scene: Stage) => {
    guns = Array.from({ length: slots }, (_, i) => {
      const look = LOOKS[i % LOOKS.length];
      scene.man({ ...look, ...FISTS, shoes: '#15161a', solid: false, y: UNDERGROUND, x: i });
      return createGuns(scene);
    });
    return {};
  };

  const troupe = createTroupe<Figure>(game, {
    place: { id: 'players', title: '', x: 0, y: 0, yaw: 0, see: NEVER, hidden: 1, size: 1000, far: 600, untouchable: true, build },
    slots,
    poseOf,
    dress(slot: number, peer: Figure | null) {
      const held = peer && holds.get(peer.id);
      if (!held) return guns[slot]('empty');
      const { x, y, z } = grip.fromArray(held.at).applyMatrix4(troupe.man(slot)!.boneMatrices[CHEST]);
      return guns[slot](peer.weapon, { x, y, z, a: peer.yaw * DEGREES + held.turn, pitch: -held.lift });
    },
    onFall,
  });

  return { targets: troupe.targets, drawn: troupe.drawn, show: (peers: Figure[], expected?: boolean) => troupe.show(peers.map(alongWay), expected), move: (peer: Figure) => troupe.move(alongWay(peer)), muzzle: (id: number) => troupe.muzzle(id, ({ weapon }) => barrelOf(weapon)) };
};

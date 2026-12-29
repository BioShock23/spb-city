// @ts-nocheck
import { clamp, mix } from '../shared/math.ts';
import { approach } from '../shared/smoothing.ts';
import { eyePlace } from './aim.ts';
import { REST } from './catalog.ts';
import { rotate } from './projection.ts';

const RELOAD_LOOK = [-0.03, 0.03, 0.035];
const SWAY_LIMIT = 0.03;
const FLASH_GONE = 0.12;
/** На узком экране телефона оружие дальше от глаз, иначе закрывает улицу. */
const NARROW_BACK = 0.12;

const { abs, cos, hypot, min, sin } = Math;

/** Как оружие держат: подъём, отдача ствола вверх, качание от поворотов, положение руки. */
export const createStance = () => ({
  raise: 0, slide: 0, flash: 0, flashTurn: 0, rise: 0, climb: 0,
  tilt: REST, lift: REST, hand: REST, handTurn: REST,
  sway: [0, 0], look: [0, 0], position: [0, 0], pace: 0,
});

export const takeInHands = (stance, weapon) =>
  Object.assign(stance, { raise: 0, flash: 0, rise: 0, climb: 0, tilt: REST, lift: REST, hand: weapon?.hand ?? REST, handTurn: REST });

export const poseOf = (weapon, reload) =>
  reload ? reload.pose(reload.time) : { gun: { shift: REST, turn: REST }, hand: { shift: weapon.hand, turn: REST }, magazine: weapon.pump ? 'none' : 'fitted' };

export const followPose = (stance, { gun, hand }, dt: number) => {
  stance.slide *= Math.exp(-dt * 24);
  stance.tilt = mix(stance.tilt, gun.turn, approach(dt, 24));
  stance.lift = mix(stance.lift, gun.shift, approach(dt, 24));
  stance.hand = mix(stance.hand, hand.shift, approach(dt, 45));
  stance.handTurn = mix(stance.handTurn, hand.turn, approach(dt, 45));
  stance.flash = stance.flash > FLASH_GONE ? stance.flash * Math.exp(-dt * 38) : 0;
  stance.raise += (1 - stance.raise) * approach(dt, 9);
};

/** Уводит взгляд вверх после выстрелов и возвращает на 60 % назад. Отдаёт новый наклон взгляда. */
export const climbView = (stance, pitch: number, dt: number) => {
  const rise = stance.rise * approach(dt, 45);
  const settle = stance.climb * approach(dt, 7);
  stance.rise -= rise;
  stance.climb += rise * 0.6 - settle;
  return clamp(pitch + rise - settle, -1.5, 1.5);
};

/** Качает оружие вслед за поворотом взгляда. Отдаёт скорость игрока, м/с. */
export const followPlayer = (stance, { yaw, pitch, x, y }, dt: number) => {
  const look = [yaw, pitch];
  stance.sway = stance.sway.map((value: number, i: number) =>
    clamp(value * Math.exp(-dt * 9) + clamp(look[i] - stance.look[i], -0.2, 0.2) * 0.12, -SWAY_LIMIT, SWAY_LIMIT));
  const walked = min(1, hypot(x - stance.position[0], y - stance.position[1]));
  Object.assign(stance, { look, position: [x, y] });
  return walked / dt || 0;
};

const bob = (phase: number, strength: number) => [sin(phase * 2) * 0.007 * strength, -abs(cos(phase * 2)) * 0.008 * strength];

/** Отдача крутит оружие вокруг кисти, при прицеливании вокруг прицела. */
const kick = ({ offset, turn: steady }, recoil, { sight, kick: aimedKick }, aim: number) => {
  const strength = 1 + (aimedKick - 1) * aim;
  const pivot = mix(recoil.pivot, sight, aim);
  const turn = recoil.turn().map((value: number, i: number) => value * strength + steady[i]);
  const [before, after] = [steady, turn].map((angles) => rotate(pivot, angles));
  return { turn, offset: recoil.shift().map((value: number, i: number) => offset[i] + value * strength + before[i] - after[i]) };
};

/** Место оружия в осях камеры: carried с учётом бега, у глаза при aim равном 1. */
export const holdWeapon = (stance, { view, carried, recoil, aim, carry, breadth, phase, speed, dt }) => {
  const loose = 1 - aim * 0.8;
  const [aside, up] = bob(phase, stance.pace * clamp(1 - carry, 0, 1));
  stance.pace = stance.pace * Math.exp(-dt * 8) + min(1, speed / 3) * approach(dt, 8);
  const hip = [carried.at[0] * (0.25 + 0.75 * breadth), carried.at[1], carried.at[2] - NARROW_BACK * (1 - breadth)];
  const place = mix(hip, eyePlace(view), aim);
  const offset = [
    place[0] + (aside - stance.sway[0]) * loose,
    place[1] + (up - stance.sway[1]) * loose - (1 - stance.raise) * 0.25,
    place[2],
  ].map((value, i) => value + stance.lift[i]);
  const turn = [(stance.raise - 1) * 0.7, stance.sway[0] * 1.5 * loose, 0].map((value, i) => value + carried.turn[i] * (1 - aim) + stance.tilt[i]);
  return kick({ offset, turn }, recoil, view, aim);
};

/** Углы камеры с отдачей, бегом и наклоном при перезарядке. */
export const shakeView = (angles, { tilt }, recoilTurn: number[], jolt: number[], aim: number) =>
  angles.map((value: number, i: number) => value + jolt[i] + recoilTurn[i] * (1 - 0.35 * aim) + tilt[i] * RELOAD_LOOK[i]);

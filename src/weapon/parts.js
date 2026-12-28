import { mix } from '../shared/math.js';
import { smooth } from '../shared/smoothing.js';
import { add } from '../shared/vectors.js';
import { pointOn } from './projection.js';
import { PUMP_TIME } from './reload.js';

export const FALL_TIME = 0.8;
const HAND_BELOW_VIEW = -0.45;
const PULLED = PUMP_TIME * 0.35;
const PUSHED = PUMP_TIME * 0.5;

const pumpShift = (time) => {
  if (time >= PUMP_TIME) return 0;
  if (time >= PUSHED) return 1 - smooth((time - PUSHED) / (PUMP_TIME - PUSHED));
  return time >= PULLED ? 1 : smooth(time / PULLED);
};

const slideShift = (weapon, { pumped, locked }, { slide }) => {
  if (weapon.pump) return pumpShift(pumped);
  return locked ? 1 : slide;
};

const magazineGrip = ({ grip, grab }) => add(grip, grab);

const placeMagazine = (place, weapon, { hand, handTurn }) => {
  if (place === 'none') return null;
  if (place === 'fitted') return {};
  return { shift: hand.map((value, i) => value - weapon.grab[i]), turn: handTurn, pivot: magazineGrip(weapon) };
};

/** Сдвиги деталей: затвор, магазин и рука. null: деталь не видна. */
export const placeParts = (weapon, trigger, stance, magazine) => {
  const slide = { shift: [0, 0, slideShift(weapon, trigger, stance) * weapon.slideTravel] };
  const onPump = weapon.pump && magazine === 'none' && Math.hypot(...stance.hand) < 0.02;
  const hand = { shift: onPump ? add(stance.hand, slide.shift) : stance.hand, turn: stance.handTurn, pivot: weapon.grip };
  return {
    gun: { frame: {}, slide, magazine: placeMagazine(magazine, weapon, stance) },
    hand: stance.hand[1] < HAND_BELOW_VIEW ? null : hand,
  };
};

/** Рука отпустила оружие и машет сама по себе, share от 0 до 1. */
export const placeFreeHand = ({ grip }, held, { hand, handTurn }, free, share) => ({
  offset: mix(pointOn(held, add(grip, hand)), free.at, share),
  turn: mix(add(held.turn, handTurn), free.turn, share),
  parts: { hand: { shift: grip.map((value) => -value) } },
});

export const placeFallenMagazine = (weapon, { offset, turn, velocity, spin, age }) => ({
  offset: offset.map((value, i) => value + velocity[i] * age - (i === 1 ? 4.9 * age * age : 0)),
  turn,
  parts: { magazine: { turn: spin.map((value) => value * age), pivot: magazineGrip(weapon) } },
});

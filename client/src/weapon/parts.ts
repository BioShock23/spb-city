import { clamp, mix } from '../shared/math.ts';
import { smooth } from '../shared/smoothing.ts';
import { add } from '../shared/vectors.ts';
import { pointOn } from './projection.ts';
import { REST } from './catalog.ts';
import type { Weapon, WeaponName } from './catalog.ts';
import type { Carried } from './lean.ts';
import type { HoldState } from './pose.ts';
import type { Held } from './projection.ts';
import type { Fling, MagazinePlace } from './reload/plan.ts';
import type { TriggerState } from './trigger.ts';

/** сдвиг детали, поворот и точка, вокруг которой она вертится */
export interface PartPlace {
  shift?: number[];
  turn?: number[];
  pivot?: number[];
}

/** старый магазин летит на землю */
export interface FallenMagazine extends Fling, Held {
  name: WeaponName;
  part: string;
  age: number;
}

type Mechanism = Pick<TriggerState, 'pumped' | 'locked'>;
type HandState = Pick<HoldState, 'hand' | 'handTurn'>;

export const FALL_TIME = 0.8;
const HAND_BELOW_VIEW = -0.45;
const PULLED = 0.35;
const PUSHED = 0.5;

const ramp = (value: number, from: number, to: number) => smooth(clamp((value - from) / (to - from), 0, 1));

const pumpShift = (part: number) => (part < PUSHED ? ramp(part, 0, PULLED) : 1 - ramp(part, PUSHED, 1));

/** Правая рука берёт рукоять затвора, поднимает, тянет, толкает и опускает. */
const workBolt = (part: number) => ({
  reach: ramp(part, 0, 0.2) - ramp(part, 0.76, 1),
  turn: ramp(part, 0.2, 0.3) - ramp(part, 0.64, 0.74),
  pull: ramp(part, 0.3, 0.44) - ramp(part, 0.5, 0.64),
});

const placeBolt = ({ bolt, cycle, slideTravel }: Weapon, { pumped }: Mechanism) => {
  const { reach, turn, pull } = workBolt(Math.min(1, pumped / cycle!.time));
  const back = [0, 0, pull * slideTravel];
  return {
    slide: { shift: back, turn: [0, 0, turn * bolt!.turn], pivot: bolt!.axis },
    right: { shift: add(mix(REST, bolt!.reach, reach), add(back, [0, turn * 0.03, 0])) },
  };
};

const slideShift = (weapon: Weapon, { pumped, locked }: Mechanism, { slide }: Pick<HoldState, 'slide'>) => {
  if (weapon.pump) return pumpShift(Math.min(1, pumped / weapon.cycle!.time));
  return locked ? 1 : slide;
};

const magazineGrip = ({ grip, grab }: Weapon) => add(grip, grab);

const placeMagazine = (place: MagazinePlace, weapon: Weapon, { hand, handTurn }: HandState): PartPlace | null => {
  if (place === 'none') return null;
  if (place === 'fitted') return {};
  return { shift: hand.map((value: number, i: number) => value - weapon.grab[i]), turn: handTurn, pivot: magazineGrip(weapon) };
};

/** Сдвиги деталей: затвор, магазин и рука. null: деталь не видна. */
export const placeParts = (weapon: Weapon, trigger: Mechanism, stance: HandState & Pick<HoldState, 'slide'>, magazine: MagazinePlace): { gun: Record<string, PartPlace | null>; hand: PartPlace | null } => {
  const slide = { shift: [0, 0, slideShift(weapon, trigger, stance) * weapon.slideTravel] };
  const onPump = weapon.pump && magazine === 'none' && Math.hypot(...stance.hand) < 0.02;
  const hand = { shift: onPump ? add(stance.hand, slide.shift) : stance.hand, turn: stance.handTurn, pivot: weapon.grip };
  return {
    gun: { frame: {}, slide, magazine: placeMagazine(magazine, weapon, stance), ...(weapon.bolt && placeBolt(weapon, trigger)) },
    hand: stance.hand[1] < HAND_BELOW_VIEW ? null : hand,
  };
};

/** Рука отпустила оружие и машет сама по себе, share от 0 до 1. */
export const placeFreeHand = ({ grip }: Weapon, held: Held, { hand, handTurn }: HandState, free: Carried, share: number) => ({
  offset: mix(pointOn(held, add(grip, hand)), free.at, share),
  turn: mix(add(held.turn, handTurn), free.turn, share),
  parts: { hand: { shift: grip.map((value: number) => -value) } },
});

export const placeFallenMagazine = (weapon: Weapon, { offset, turn, velocity, spin, age }: Omit<FallenMagazine, 'name' | 'part'>) => ({
  offset: offset.map((value: number, i: number) => value + velocity[i] * age - (i === 1 ? 4.9 * age * age : 0)),
  turn,
  parts: { magazine: { turn: spin.map((value: number) => value * age), pivot: magazineGrip(weapon) } },
});

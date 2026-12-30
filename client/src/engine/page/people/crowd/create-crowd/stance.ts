import { clamp } from '../../../../shared/math/scalar.ts';
import { accessoryOptionIds } from '../../accessories.ts';
import { handOptionIds } from '../../body.ts';
import { allRightHandBits, clipHandMasks, crowdClips } from '../../crowd-animation.ts';
import { TAU } from '../../poses.ts';
import { pedestrianTypeByName } from '../kit.ts';
import { standFrameAt } from './gait.ts';
import type { CrowdPerson } from '../../walkers/kit.ts';
import type { Appearance } from './appearance.ts';

/** походки, при которых руки заняты вещью */
export const propWalks: Record<string, number> = {
  pram: 1,
  cart: 1,
  dog: 1,
  stick: 1,
  case: 1,
  run: 1,
};

/** клипы, вещи и кадры человека на этот кадр */
export interface Stance {
  walkClip: string;
  standClip: string;
  partMask: number;
  carriesClosedUmbrella: boolean;
  walkFrame: number;
  standFrame: number;
  standWeight: number;
}

/** как человек идёт и стоит и что у него в руках: зонт в дождь, руки в карманах, ребёнок за руку, телефон */
export const chooseStance = (person: CrowdPerson, look: Appearance, winterFlag: number, rainLevel: number, stance: Stance) => {
  let walkClip = look.walkClip;
  let standClip = person.sit
    ? person.act
      ? person.act.clip
      : 'sit'
    : person.act && !(look.busy && person.act.clip != 'fear')
      ? person.act.clip
      : look.standClip;
  let partMask = look.partMask;
  const hasFreeHands = !propWalks[walkClip] && !person.sit && !person.hand;
  const usesUmbrella = hasFreeHands && rainLevel > 0.1 + 0.4 * ((person.seed * 5.3) % 1) && (person.seed * 7.7) % 1 < 0.72;
  const carriesClosedUmbrella = !usesUmbrella && hasFreeHands && !winterFlag && (person.seed * 7.7) % 1 < 0.05 && !(partMask & look.bagBit);
  if (usesUmbrella) {
    walkClip = 'umb';
    standClip = 'sUmb';
    partMask |= 1 << accessoryOptionIds.umbrella;
  } else if (carriesClosedUmbrella && !person.act) {
    walkClip = 'case';
    standClip = 'sCase';
    partMask |= 1 << accessoryOptionIds.umbrella;
  } else if (winterFlag && (walkClip == 'w' || walkClip == 'wf') && (person.seed * 13.3) % 1 < 0.7) {
    walkClip = 'hun';
    if (!person.act) {
      standClip = 'sHun';
    }
  }
  if (person.hand && !usesUmbrella) {
    const handSuffix = (person.hand > 0 ? 'L' : 'R') + (look.typeIndex == pedestrianTypeByName.kid ? 0 : person.isWithChild ? 1 : 2);
    walkClip = 'h' + handSuffix;
    if (!person.act) {
      standClip = 's' + handSuffix;
    }
  }
  if (look.hasJacket) {
    if (walkClip == 'poc') {
      walkClip = 'pocJ';
    }
    if (standClip == 'sPoc') {
      standClip = 'sPocJ';
    }
  }
  if (partMask & (1 << accessoryOptionIds.stick) && standClip != 'sOld') {
    partMask &= ~(1 << accessoryOptionIds.stick);
  }
  if (
    (walkClip == 'phone' && person.walkAmount! > 0.5) ||
    standClip == 'sPhone' ||
    standClip == 'sText' ||
    standClip == 'sitPh' ||
    standClip == 'stairPh' ||
    standClip == 'photo'
  ) {
    partMask |= 1 << accessoryOptionIds.phone;
  }
  person.walkClip = walkClip;
  partMask +=
    carriesClosedUmbrella && walkClip == 'case'
      ? clipHandMasks.umb
      : clipHandMasks[person.walkAmount! > 0.5 ? walkClip : standClip] || clipHandMasks.s;
  if (partMask & look.bagBit && !(partMask & (1 << accessoryOptionIds.phone))) {
    partMask = partMask - (partMask & allRightHandBits) + 2 ** handOptionIds.R1;
  }
  stance.walkClip = walkClip;
  stance.standClip = standClip;
  stance.partMask = partMask;
  stance.carriesClosedUmbrella = carriesClosedUmbrella;
};

/** кадры анимации и доля стойки, смена стойки идёт плавно */
export const chooseFrames = (person: CrowdPerson, now: number, stance: Stance) => {
  const { walkClip, standClip } = stance;
  if (person.standClip !== standClip) {
    person.previousClip = person.standClip;
    person.standClip = standClip;
    person.blendStart = now;
  }
  const blend = clamp((now - person.blendStart!) / 0.4, 0, 1);
  let walkFrame = crowdClips[walkClip].firstFrame + (person.gaitPhase! / TAU) * crowdClips[walkClip][0];
  let standFrame = standFrameAt(standClip, now, person.seed);
  let standWeight = 1 - clamp(person.walkAmount!, 0, 1);
  if (person.walkAmount! < 0.1 && blend < 1 && person.previousClip) {
    walkFrame = standFrameAt(person.previousClip, now, person.seed);
    standWeight = blend * blend * (3 - 2 * blend);
  }
  stance.walkFrame = walkFrame;
  stance.standFrame = standFrame;
  stance.standWeight = standWeight;
};

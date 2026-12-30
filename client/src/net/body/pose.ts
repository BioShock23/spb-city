import { lerp } from '../../shared/smoothing.ts';
import { holdOf, holdWeapon, swingArms } from './arms.ts';
import { bendLeg, lowerToReach, planLegs } from './legs.ts';
import { courseOf } from './motion.ts';
import type { Pose } from '../../engine/page/people/pose-library.ts';
import type { Held } from './arms.ts';
import type { Lowness } from './legs.ts';
import type { Body } from './motion.ts';

export interface Stand extends Lowness {
  weapon: string;
  /** взгляд вверх, в градусах */
  pitch: number;
  kick: number;
}

const { cos, PI, sin } = Math;
const DEGREES = 180 / PI;
const TAU = PI * 2;
const LEAN = { armed: 7, walk: 2, run: 9, sprint: 7, crouch: 24, slide: -27, ahead: 1.9, aside: 1.7 };

/** Поза живого и оружие в его руках. Фигура при этом повёрнута по тазу: взгляд плюс body.turn. */
export const bodyPose = (body: Body, { weapon, pitch, kick, crouched, sliding, riding }: Stand): { pose: Pose; held: Held | null } => {
  const armed = weapon !== 'empty';
  const { phase, going, running, ready, turn, air, hurt, time } = body;
  const course = body.pace > 0.05 ? courseOf(body, body.yaw) - turn : 0;
  const plan = planLegs(body, course, { crouched, sliding, riding });
  const hips = lowerToReach(plan.feet, plan.hips);
  const [left, right] = plan.feet.map((foot, leg) => bendLeg(foot, leg ? -1 : 1, hips));

  const forward = body.backing ? -0.35 : cos(courseOf(body, body.yaw));
  const breath = sin(time * 1.7) * (1 - going);
  const upright = (armed ? LEAN.armed * ready : 0) + LEAN.walk * going + forward * running * (LEAN.run + LEAN.sprint * (1 - ready)) + body.leanAhead * LEAN.ahead + breath * 0.8 + cos(phase * TAU * 2) * going * 1.4;
  const lean = lerp(lerp(upright, upright * 0.4 + LEAN.crouch, crouched), LEAN.slide, sliding) - pitch * 0.3 + body.dip * 70 + 6 * air - hurt * 13;
  const blade = armed ? holdOf(weapon).blade * ready : 0;
  const counter = cos(phase * TAU) * going * (armed ? lerp(8, 3, ready) : lerp(6, 11, running));
  const twist = blade + counter + hurt * 9;
  const roll = body.leanAside * LEAN.aside + sin(phase * TAU) * going * 1.2 * running;
  const chest = [lean, twist, roll];

  const arms = armed ? holdWeapon(weapon, body, chest, { lift: pitch, kick }) : null;
  return {
    held: arms?.held ?? null,
    pose: {
      free: true,
      dy: -hips.drop,
      pelvisShift: hips.shift, pelvisYaw: hips.yaw, pelvisRoll: hips.roll,
      torso: [lean, twist - turn * DEGREES, roll],
      head: [-pitch - lean + 3, -twist, armed ? 6 * ready - roll * 0.6 : -roll * 0.6],
      leftLeg: left.leg, rightLeg: right.leg, leftKnee: left.knee, rightKnee: right.knee,
      leftFoot: plan.feet[0].toe, rightFoot: plan.feet[1].toe,
      ...(arms ? arms.grips : swingArms(body, lean)),
    },
  };
};

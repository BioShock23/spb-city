import { clamp } from '../../shared/math.ts';
import { lerp, smooth } from '../../shared/smoothing.ts';
import { dutyOf } from './motion.ts';
import type { Body } from './motion.ts';

/** щиколотка от точки под тазом: x влево, y вверх, z вперёд, в метрах; toe: носок вверх, в градусах */
export interface Foot {
  x: number;
  y: number;
  z: number;
  toe: number;
}

/** таз от своего места у стоящего прямо */
export interface Hips {
  shift: number;
  drop: number;
  yaw: number;
  roll: number;
}

export interface Lowness {
  crouched: number;
  sliding: number;
  riding?: boolean;
}

const { acos, asin, atan2, cos, hypot, max, min, PI, sin } = Math;
const DEGREES = 180 / PI;
const TAU = PI * 2;

const HIP = { side: 0.092, height: 0.92 };
const ANKLE = 0.09;
/** От щиколотки до подушечки стопы. */
const BALL = 0.13;
const [THIGH, SHIN] = [0.42, 0.41];
const STRAIGHT = THIGH + SHIN - 0.004;
const LONGEST_STEP = { stand: 1.16, crouch: 0.78 };

const mixFoot = (from: Foot, to: Foot, part: number): Foot => ({ x: lerp(from.x, to.x, part), y: lerp(from.y, to.y, part), z: lerp(from.z, to.z, part), toe: lerp(from.toe, to.toe, part) });

/** Левая чуть впереди, как стоят с оружием. */
const STAND = [{ x: 0.13, y: ANKLE, z: 0.12, toe: 0 }, { x: -0.15, y: ANKLE, z: -0.13, toe: 0 }];
/** На одном колене. */
const KNEEL = [{ x: 0.14, y: ANKLE, z: 0.3, toe: 0 }, { x: -0.13, y: 0.185, z: -0.36, toe: -58 }];
const SLIDE = [{ x: 0.1, y: 0.12, z: 0.74, toe: 34 }, { x: -0.24, y: 0.13, z: 0.06, toe: -8 }];
const DECK = [{ x: 0.05, y: ANKLE, z: 0.2, toe: 0 }, { x: -0.06, y: ANKLE, z: -0.18, toe: 0 }];
/** В прыжке: одно колено подтянуто, вторая нога сзади. */
const JUMP = [{ x: 0.11, y: 0.4, z: 0.16, toe: -14 }, { x: -0.12, y: 0.24, z: -0.24, toe: -34 }];

const DROP = { stand: 0.022, walk: 0.008, kneel: 0.43, creep: 0.36, slide: 0.66, run: 0.045, jump: 0.04 };

/** Гладко ведёт от одного значения к другому, выходя и приходя с заданным наклоном. */
const hermite = (from: number, to: number, slope: number, t: number) => {
  const [t2, t3] = [t * t, t * t * t];
  return (2 * t3 - 3 * t2 + 1) * from + (t3 - 2 * t2 + t) * slope + (3 * t2 - 2 * t3) * to + (t3 - t2) * slope;
};

/** Носок стоит на месте, пятка поднята на столько градусов: где при этом щиколотка. */
const roll = (toe: number) => {
  const [s, c] = [sin(-toe / DEGREES), cos(toe / DEGREES)];
  return { y: BALL * s + ANKLE * c, z: ANKLE * s + BALL * (1 - c) };
};

/** Ступня на своём круге. Пока стоит, едет назад ровно со скоростью тела, поэтому по земле не скользит. */
const footAt = (at: number, { pace, cadence, running, backing }: Body, low: number): Omit<Foot, 'x'> => {
  const duty = dutyOf(running);
  const travel = min(lerp(LONGEST_STEP.stand, LONGEST_STEP.crouch, low), (pace / cadence) * duty);
  const brisk = lerp(0.55, 1, clamp(pace / 2, 0, 1));
  const behind = backing ? 0.02 : -0.11 * brisk;
  const [strikes, pushes] = backing ? [-12, -8] : [lerp(18, 5, running) * brisk, -lerp(38, 48, running) * brisk];
  const heel = roll(pushes);
  if (at < duty) {
    const part = at / duty;
    const strike = strikes * (1 - smooth(clamp(part / 0.22, 0, 1)));
    const toe = strike + pushes * smooth(clamp((part - 0.35) / 0.65, 0, 1));
    const ankle = roll(min(0, toe));
    return { z: travel * (0.5 - part) + behind + ankle.z, y: ankle.y + max(0, strike) * 0.0012, toe };
  }
  const part = (at - duty) / (1 - duty);
  const slope = -travel * ((1 - duty) / duty) * lerp(0.7, 0.3, running);
  const lift = lerp(0.07, 0.27, running) * (1 - 0.35 * low) * (backing ? 0.6 : 1);
  const end = roll(min(0, strikes));
  return {
    z: hermite(-travel / 2 + heel.z, travel / 2 + end.z, slope, part) + behind,
    y: lerp(heel.y, end.y, smooth(part)) + lift * sin(PI * part ** lerp(0.85, 0.72, running)),
    toe: lerp(pushes, strikes, smooth(part)),
  };
};

/** Ступни и таз тела. course: куда идут ноги относительно таза, в радианах вправо. */
export const planLegs = (body: Body, course: number, { crouched, sliding, riding = false }: Lowness): { feet: Foot[]; hips: Hips } => {
  const { phase, running, going, shuffling, air } = body;
  const duty = dutyOf(running);
  const [s, c] = [sin(course), cos(course)];
  const width = lerp(0.115, 0.075, running) + 0.03 * crouched;
  const still = riding ? DECK : STAND;
  const feet = [0, 1].map((leg) => {
    const side = leg ? -1 : 1;
    const at = (phase + leg * 0.5) % 1;
    const rest = mixFoot(still[leg], KNEEL[leg], crouched);
    const lifted = { ...rest, y: rest.y + 0.075 * shuffling * max(0, sin(at * TAU)) };
    const { z, ...step } = footAt(at, body, crouched);
    const along = body.backing ? -1 : 1;
    const walking = { ...step, x: width * side - z * along * s, z: z * along * c, toe: step.toe * (body.backing ? 0.35 : Math.abs(c)) };
    const grounded = mixFoot(lifted, walking, going);
    return mixFoot(mixFoot(grounded, SLIDE[leg], sliding), JUMP[leg], air * (1 - sliding));
  });

  const middle = (phase - duty / 2) * TAU;
  const bob = cos(middle * 2) * lerp(0.02, -0.024, running) * going;
  const low = lerp(DROP.kneel, DROP.creep, going);
  const upright = DROP.stand + lerp(DROP.walk, DROP.run, running) * going;
  const drop = lerp(lerp(upright, low, crouched), DROP.slide, sliding) - bob * (1 - sliding) + DROP.jump * air + body.dip;
  const sway = cos(middle) * going * (1 - sliding);
  return {
    feet,
    hips: {
      drop,
      shift: sway * lerp(0.026, 0.012, running),
      yaw: -cos(phase * TAU) * lerp(6, 11, running) * going * (1 - sliding) * c,
      roll: sway * lerp(3, 2, running),
    },
  };
};

/** Углы бедра и колена, при которых щиколотка окажется в нужной точке. */
export const bendLeg = (foot: Foot, side: number, { drop, shift, yaw }: Hips) => {
  const twist = yaw / DEGREES;
  const x = (foot.x - shift) * side - HIP.side * cos(twist);
  const y = foot.y - (HIP.height - drop);
  const z = foot.z + side * HIP.side * sin(twist);
  const reach = clamp(hypot(x, y, z), 0.2, STRAIGHT);
  const knee = acos(clamp((reach * reach - THIGH * THIGH - SHIN * SHIN) / (2 * THIGH * SHIN), -1, 1));
  const [down, back] = [THIGH + SHIN * cos(knee), -SHIN * sin(knee)];
  const aside = asin(clamp(x / max(down, 0.15), -0.7, 0.7));
  const flat = down * cos(aside);
  const forward = atan2(z, max(-y, 0.02)) - atan2(back, flat);
  return { leg: [forward * DEGREES, aside * DEGREES], knee: knee * DEGREES };
};

/** Дальше таз за ногами не опускается: приседать на каждом шаге люди не умеют. */
const GIVES = 0.018;
const HIGHEST_HEEL = -64;

/** Сколько ноге не хватает до ступни. */
const missing = (foot: Foot, side: number, { drop, shift }: Hips) => hypot(foot.x - shift - side * HIP.side, HIP.height - drop - foot.y, foot.z) - STRAIGHT;

/** Нога сзади не достаёт: пятка поднимается выше, а носок остаётся на месте. */
const raiseHeel = (foot: Foot, side: number, hips: Hips): Foot => {
  if (foot.z > 0 || foot.toe > 0) return foot;
  const start = roll(foot.toe);
  let raised = foot;
  while (missing(raised, side, hips) > 0 && raised.toe > HIGHEST_HEEL) {
    const toe = raised.toe - 3;
    const now = roll(toe);
    raised = { ...foot, toe, y: foot.y + now.y - start.y, z: foot.z + now.z - start.z };
  }
  return raised;
};

/** Чтобы ноги доставали до земли: сначала поднимается пятка, потом чуть опускается таз. */
export const settle = (feet: Foot[], hips: Hips): { feet: Foot[]; hips: Hips } => {
  const raised = feet.map((foot, leg) => raiseHeel(foot, leg ? -1 : 1, hips));
  const lacking = max(0, ...raised.map((foot, leg) => missing(foot, leg ? -1 : 1, hips)));
  return { feet: raised, hips: { ...hips, drop: hips.drop + min(GIVES, lacking * 1.2) } };
};

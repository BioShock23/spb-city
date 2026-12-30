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

const { acos, asin, atan2, cos, hypot, max, min, PI, sin, sqrt } = Math;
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

const DROP = { stand: 0.022, kneel: 0.43, creep: 0.36, slide: 0.66, run: 0.075, jump: 0.04 };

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
  const behind = -0.07 * running * (backing ? 0 : 1);
  const [strikes, pushes] = backing ? [-12, -8] : [lerp(18, 5, running), -lerp(32, 46, running)];
  const heel = roll(pushes);
  if (at < duty) {
    const part = at / duty;
    const strike = strikes * (1 - smooth(clamp(part / 0.22, 0, 1)));
    const toe = strike + pushes * smooth(clamp((part - 0.5) / 0.5, 0, 1));
    const ankle = roll(min(0, toe));
    return { z: travel * (0.5 - part) + behind + ankle.z, y: ankle.y + max(0, strike) * 0.0012, toe };
  }
  const part = (at - duty) / (1 - duty);
  const slope = -travel * ((1 - duty) / duty) * lerp(0.7, 0.3, running);
  const lift = lerp(0.085, 0.4, running) * (1 - 0.35 * low) * (backing ? 0.6 : 1);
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
  const bob = cos(middle * 2) * lerp(0.017, -0.036, running) * going;
  const low = lerp(DROP.kneel, DROP.creep, going);
  const upright = DROP.stand + DROP.run * running * going;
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

/** Доля подъёма, на которой нога ещё достаёт до земли: таз опускается, если шаг слишком широкий. */
export const lowerToReach = (feet: Foot[], hips: Hips): Hips => {
  const extra = feet.map((foot, leg) => {
    const x = foot.x - hips.shift - (leg ? -HIP.side : HIP.side);
    const highest = foot.y + sqrt(max(0, STRAIGHT ** 2 - x * x - foot.z * foot.z));
    return HIP.height - hips.drop - highest;
  });
  return { ...hips, drop: hips.drop + clamp(max(...extra), 0, 0.12) };
};

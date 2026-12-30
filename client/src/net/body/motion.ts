import { wrapAngle } from '../../shared/angles.ts';
import { clamp } from '../../shared/math.ts';
import { approach, lerp, smooth } from '../../shared/smoothing.ts';
import type { Stance } from '../protocol.ts';

/** как тело движется сейчас; скорости в м/с, углы в радианах, доли от 0 до 1 */
export interface Body {
  vx: number;
  vy: number;
  pace: number;
  /** доля круга шага: в начале круга левая ступня встаёт на землю */
  phase: number;
  /** кругов шага в секунду */
  cadence: number;
  /** насколько ноги шагают, а не стоят */
  going: number;
  /** бег вместо шага: обе ноги бывают в воздухе */
  running: number;
  /** таз повёрнут от взгляда вправо: ноги идут по ходу, а корпус целится */
  turn: number;
  /** пятится: ноги шагают назад */
  backing: boolean;
  /** переступает на месте, догоняя взгляд */
  shuffling: number;
  /** наклон вперёд и вправо от разгона и поворотов, м/с */
  leanAhead: number;
  leanAside: number;
  air: number;
  /** насколько присел от удара о землю, м, и с какой скоростью приседает */
  dip: number;
  dipping: number;
  sinking: number;
  /** оружие у плеча, а не поперёк груди */
  ready: number;
  /** секунд с последнего выстрела */
  calm: number;
  /** вздрогнул от раны */
  hurt: number;
  health: number;
  /** часы дыхания, с */
  time: number;
  /** прошлый взгляд */
  yaw: number;
  /** куда валится убитый: 1 вперёд, -1 назад */
  falls: number;
}

/** что известно о теле в этом кадре */
export interface Seen {
  /** скорость, м/с */
  vx: number;
  vy: number;
  /** скорость вниз, м/с */
  sink: number;
  yaw: number;
  mode: string;
  stance: Stance | undefined;
  kick: number;
  health: number;
}

const { atan2, abs, cos, exp, hypot, max, min, PI, sign, sin } = Math;

const RUN = { from: 2, to: 4.6 };
/** Быстрее этого оружие несут поперёк груди, если только что не стреляли. */
const SPRINT = { from: 4.4, to: 5.3 };
const SPRINT_CONE = 0.9;
const RAISED = 0.9;
/** Дальше таз от взгляда не отворачивается. */
const TWIST = 1.08;
const BACK = { enter: 2, leave: 1.65 };
const MOVING = 0.7;
/** В приседе шаги короче и чаще. */
const CROUCHED = 1.35;
const PATIENCE = 0.85;
const SHUFFLE = { rate: 7, pace: 1.7, done: 0.06 };
const FALLING = { from: 1.6, to: 3.4 };
const LANDING = { stiff: 190, damped: 19, hit: 0.75, deepest: 0.3 };

export const createBody = (yaw = 0): Body => ({
  vx: 0, vy: 0, pace: 0, phase: 0, cadence: 1, going: 0, running: 0, turn: 0, backing: false, shuffling: 0, leanAhead: 0, leanAside: 0,
  air: 0, dip: 0, dipping: 0, sinking: 0, ready: 1, calm: 10, hurt: 0, health: 100, time: 0, yaw, falls: -1,
});

/** Сколько кругов шага в секунду на этой скорости: быстрее бежит в основном за счёт длины шага. */
export const cadenceOf = (pace: number) => 1.92 - 0.95 * exp(-pace / 3);

/** Какую долю круга ступня стоит на земле. */
export const dutyOf = (running: number) => lerp(0.56, 0.24, running);

const share = (value: number, { from, to }: { from: number; to: number }) => smooth(clamp((value - from) / (to - from), 0, 1));

/** Куда тело движется относительно взгляда: 0 вперёд, вправо положительный. */
export const courseOf = ({ vx, vy }: Pick<Body, 'vx' | 'vy'>, yaw: number) => wrapAngle(atan2(vx, vy) - yaw);

const turnHips = (body: Body, { yaw, stance }: Seen, dt: number) => {
  body.turn = wrapAngle(body.turn - wrapAngle(yaw - body.yaw));
  body.yaw = yaw;
  if (body.pace > MOVING) {
    const course = courseOf(body, yaw);
    const glides = stance === 'slide' || stance === 'ride';
    body.backing = !glides && abs(course) > (body.backing ? BACK.leave : BACK.enter);
    const along = body.backing ? course - sign(course) * PI : course;
    body.turn += (clamp(along, -TWIST, TWIST) - body.turn) * approach(dt, 9);
    body.shuffling *= exp(-dt * 10);
    return;
  }
  const isLate = abs(body.turn) > (body.shuffling > 0.2 ? SHUFFLE.done : PATIENCE);
  body.shuffling += (Number(isLate) - body.shuffling) * approach(dt, 14);
  if (isLate) body.turn *= exp(-dt * SHUFFLE.rate);
  body.turn = clamp(body.turn, -1.4, 1.4);
};

const land = (body: Body, { sink, mode }: Seen, dt: number) => {
  const flying = mode === 'walk' ? share(abs(body.sinking), FALLING) : 0;
  const fell = body.sinking;
  body.sinking += (sink - body.sinking) * approach(dt, 22);
  if (body.air > 0.4 && fell > 2.5 && sink < fell * 0.4) {
    body.dipping += min(fell, 9) * LANDING.hit;
    body.air *= 0.3;
    body.sinking = 0;
  } else body.air += (flying - body.air) * approach(dt, 13);
  for (let left = dt; left > 0; left -= 0.008) {
    const step = min(left, 0.008);
    body.dipping -= (LANDING.stiff * body.dip + LANDING.damped * body.dipping) * step;
    body.dip = clamp(body.dip + body.dipping * step, -0.04, LANDING.deepest);
  }
};

const carry = (body: Body, { kick, yaw, stance }: Seen, dt: number) => {
  body.calm = kick > 0.9 ? 0 : body.calm + dt;
  const rushes = stance !== 'slide' && stance !== 'ride' && stance !== 'crouch' && body.calm > RAISED && abs(courseOf(body, yaw)) < SPRINT_CONE;
  const ready = rushes ? 1 - share(body.pace, SPRINT) : 1;
  body.ready += (ready - body.ready) * approach(dt, ready > body.ready ? 16 : 7);
};

/** Двигает тело на один кадр. */
export const stepBody = (body: Body, seen: Seen, dt: number) => {
  if (dt <= 0) return;
  body.time += dt;
  const [vx, vy] = [body.vx, body.vy];
  body.vx += (seen.vx - vx) * approach(dt, 13);
  body.vy += (seen.vy - vy) * approach(dt, 13);
  body.pace = hypot(body.vx, body.vy);

  const [ax, ay] = [seen.vx - body.vx, seen.vy - body.vy];
  const [s, c] = [sin(seen.yaw), cos(seen.yaw)];
  body.leanAhead += (clamp(ax * s + ay * c, -6, 6) - body.leanAhead) * approach(dt, 7);
  body.leanAside += (clamp(ax * c - ay * s, -6, 6) - body.leanAside) * approach(dt, 7);

  turnHips(body, seen, dt);
  land(body, seen, dt);
  carry(body, seen, dt);

  const steps = seen.stance !== 'slide' && seen.stance !== 'ride';
  body.going += (Number(steps) * clamp(body.pace / 1.1, 0, 1) - body.going) * approach(dt, 14);
  body.running = share(body.pace, RUN);
  const low = seen.stance === 'crouch';
  body.cadence += (cadenceOf(body.pace) * (low ? CROUCHED : 1) - body.cadence) * approach(dt, 12);
  const pace = max(body.cadence * clamp(body.pace / 0.5, 0, 1), SHUFFLE.pace * body.shuffling);
  body.phase = (body.phase + (body.backing ? -1 : 1) * pace * dt * (1 - body.air * 0.75) + 1) % 1;

  body.falls = body.running > 0.5 && !body.backing ? 1 : -1;
  if (seen.health < body.health) body.hurt = min(1, body.hurt + (body.health - seen.health) / 30);
  body.health = seen.health;
  body.hurt *= exp(-dt * 7);
};

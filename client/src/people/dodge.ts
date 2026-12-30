import { clamp } from '../shared/math.ts';
import { createFooting, isChild } from './man.ts';
import type { Walker } from '../engine/page/people/walkers/kit.ts';
import type { DrivenCar } from '../engine/shared/driving/drive.ts';
import type { PeopleParts } from './index.ts';

/** машина игрока, от которой отбегают */
export type DangerousCar = Pick<DrivenCar, 'a' | 'speed' | 'sideSpeed'> & { x: number; y: number };

/** прохожий отбегает от машины */
export interface Dodge {
  /** в какую сторону от машины: 1 вправо, -1 влево */
  side: number;
  since: number;
  speed: number;
  limit: number;
  /** походка до испуга */
  walk?: string;
}

type CarMotion = ReturnType<typeof motionOf>;
type Threat = ReturnType<typeof threat>;

const CAR = { length: 2.45, width: 1.2 };
const NOTICE_TIME = 1.7;
const RUN_ACCELERATION = 13;
const LONGEST_STEP = 0.05;
const STANDING = 0.5;
const FAR = 60;

const motionOf = (car: DangerousCar) => {
  const pace = Math.hypot(car.speed, car.sideSpeed);
  const nose = [Math.sin(car.a), Math.cos(car.a)];
  const course =
    pace > STANDING
      ? [(nose[0] * car.speed + nose[1] * car.sideSpeed) / pace, (nose[1] * car.speed - nose[0] * car.sideSpeed) / pace]
      : nose;
  return { pace, nose, course };
};

const threat = (pace: number, along: number, across: number, width: number) => {
  const approaching = pace > STANDING && along > -CAR.length && along < CAR.length + 1 + pace * NOTICE_TIME;
  return { danger: approaching && Math.abs(across) < width, passing: approaching && Math.abs(across) < width + 2.5 };
};

const turnTowards = (yaw: number, target: number, part: number) => yaw + Math.atan2(Math.sin(target - yaw), Math.cos(target - yaw)) * part;

/** Прохожие замечают машину игрока и отбегают с её пути. */
export const createDodge = ({ game, now, crowd, car, fallen, running, dodging }: PeopleParts & { car: () => DangerousCar | null | undefined }) => {
  const { canStand, shift } = createFooting(game);
  let avoided = 0;

  const stop = (man: Walker) => {
    const dodge = dodging.get(man);
    if (!dodge) return;
    if (man.appearance && dodge.walk && !running.has(man)) man.appearance.walkClip = dodge.walk;
    dodging.delete(man);
  };

  const walkAround = (man: Walker, along: number, across: number, [sin, cos]: number[], dt: number) => {
    const depth = CAR.width - Math.abs(across);
    if (depth <= 0 || Math.abs(along) >= CAR.length) return;
    const out = Math.sign(across || 1) * Math.min(depth, 2.6 * dt);
    const pass = Math.sign(along || 1) * 1.4 * dt;
    shift(man, cos * out + sin * pass, -sin * out + cos * pass);
  };

  const start = (man: Walker, across: number, [sin, cos]: number[]) => {
    const side = Math.sign(across || Math.random() - 0.5);
    const free = (way: number) => canStand(man.x + cos * way * 1.5, man.y - sin * way * 1.5);
    dodging.set(man, {
      side: free(side) || !free(-side) ? side : -side,
      since: now() + (isChild(man) ? 0 : 0.08 + Math.random() * 0.34),
      speed: 0,
      limit: 3.7 + Math.random() * 1.5,
      walk: man.appearance?.walkClip,
    });
  };

  const rest = (man: Walker, passing: boolean, time: number) => {
    if (passing) man.act = { clip: 'fear', endsAt: time + 0.35, yaw: man.yaw };
    else stop(man);
  };

  const flee = (man: Walker, dodge: Dodge, { danger, passing }: Threat, { course: [sin, cos], pace }: CarMotion, dt: number) => {
    const time = now();
    if (time < dodge.since) return;
    const limit = danger ? Math.min(dodge.limit, 1.7 + pace * 0.45) : 0;
    const change = RUN_ACCELERATION * dt;
    dodge.speed += clamp(limit - dodge.speed, -change, change);
    if (!danger && dodge.speed < 0.2) {
      rest(man, passing, time);
      return;
    }
    const [dx, dy] = [cos * dodge.side, -sin * dodge.side];
    const yaw = Math.atan2(dx, dy);
    man.yaw = turnTowards(man.yaw || 0, yaw, Math.min(1, dt * 11));
    man.act = { clip: 'fear', endsAt: time + 0.35, yaw };
    man.lookAtPlayerUntil = time + 1.5;
    if (man.appearance && !man.appearance.busy && dodge.speed > 2) man.appearance.walkClip = 'run';
    shift(man, dx * dodge.speed * dt, dy * dodge.speed * dt);
  };

  const react = (man: Walker, { x, y }: DangerousCar, motion: CarMotion, leads: boolean, dt: number) => {
    const { pace, nose, course } = motion;
    const [dx, dy] = [man.x - x, man.y - y];
    const dodges = dodging.has(man);
    if (dx * dx + dy * dy > FAR * FAR && !dodges) return;
    const [along, across] = [dx * course[0] + dy * course[1], dx * course[1] - dy * course[0]];
    if (pace <= STANDING && !dodges) {
      walkAround(man, along, across, nose, dt);
      return;
    }
    const signs = threat(pace, along, across, (dodges ? 2.5 : 1.6) + (leads ? 0.7 : 0));
    if (signs.danger && !dodges) start(man, across, course);
    const dodge = dodging.get(man);
    if (dodge) flee(man, dodge, signs, motion, dt);
  };

  return {
    stop,
    step() {
      const dt = clamp(now() - avoided, 0, LONGEST_STEP);
      avoided = now();
      if (!dt) return;
      const danger = car();
      if (game.mode !== 'car' || !danger) {
        for (const man of dodging.keys()) stop(man);
        return;
      }
      const men = crowd().filter((man) => man.x !== undefined && !man.isHidden && !man.sit && !fallen.has(man));
      const leaders = new Set(men.filter((man) => man.leader).map((man) => man.leader));
      const present = new Set(men);
      for (const man of dodging.keys()) if (!present.has(man)) stop(man);
      const motion = motionOf(danger);
      for (const man of men) if (!man.leader) react(man, danger, motion, leaders.has(man), dt);
    },
  };
};

import { clamp01, lerp, wrapAngle } from '../../../shared/math/scalar.ts';
import { fallFor, bankForLook, bankForTurn, limitBank, sinkFor, trimFor, turnRate } from './steering.ts';
import { slideAlongWalls, turnFromWalls, wayOffSight } from './walls.ts';
import type { BodySpot } from '../ride/camera.ts';
import type { Surface } from '../solid-top.ts';

const GRAVITY = 18;
/** сильнее этого из пике не выйти: перегрузка */
const PULL_OUT = 30;
const OPENING = 1;
const CLOSING = 0.4;
const PLANE_PUSH = 20;

const SPEED_EASE = 0.9;
const SINK_EASE = 2;
/** чем быстрее падал, тем резче тормозит раскрытый купол */
const BRAKING = 0.16;
const CUSHION_EASE = 14;
const BANK_EASE = 2.6;
const WALL_BANK = 0.75;
const WALL_DRAG = 1.6;
const WALL_TURN = 3;
const FALL_LOOK = 7;
const FALL_BANK = 0.5;
/** как быстро воздух разворачивает падающее тело и как быстро купол гасит его боковой снос и лишний разгон */
const FALL_GRIP = { idle: 0.6, pushed: 1.7 };
const DRIFT_FADES = 2.5;
const RUSH = { from: 24, to: 34, fades: 1.2 };
/** над памятником и над недостроенной плиткой падать нельзя: купол раскрывается сам */
const NO_FALL = 90;

const CUSHION = 6;
const TOUCH_SPEED = 4;
const TOUCH_SINK = 1.3;
const HOLD = 45;
/** по крыше собора пешком не ходят: купол проносит над ней и дальше */
const SKIM = 2;
const SKIM_LIFT = 6;
const SKIM_PATIENCE = 3;
const LEAVE_SPEED = 8;

/** Что полёт знает о городе. */
export interface FlightWorld {
  surfaceAt: (x: number, y: number, height: number) => Surface;
}

/** Клямки от -1 до 1, look и gaze: куда смотрит игрок и насколько вверх. */
export interface FlightControls {
  turn: number;
  pitch: number;
  look: number;
  gaze?: number;
}

/** С чего начинается полёт. */
export interface FlightStart extends BodySpot {
  yaw: number;
  speed?: number;
  sink?: number;
  opening?: number;
  isOpen?: boolean;
}

export interface FlightState extends BodySpot {
  course: number;
  speed: number;
  sink: number;
  bank: number;
  /** насколько раскрыт купол, от 0 до 1 */
  canopy: number;
  isOpen: boolean;
  /** высота над тем, что внизу */
  above: number;
  /** снос мимо курса: на восток и на север */
  drift: number[];
}

const ease = (dt: number, rate: number) => 1 - Math.exp(-dt * rate);
const smooth = (share: number) => share * share * (3 - 2 * share);

/**
 * Полёт на параплане: чистый расчёт, без клавиш, камеры и города.
 * world.surfaceAt(x, y, height): верх того, что в этой точке, { height, kind }.
 * kind: ground, water, roof, sight (памятник, сесть нельзя) или loading (плитка ещё строится).
 * speed и sink: с какой скоростью начал, opening: за сколько секунд раскроется купол, isOpen: раскрывается ли он сразу.
 * drift: снос мимо курса, на восток и на север: в падении тело летит не только туда, куда смотрит.
 * Углы по часовой стрелке от севера, крен вправо положительный, height это ноги.
 */
export function createFlight({ x, y, height, yaw, speed = PLANE_PUSH, sink = 0, opening = OPENING, isOpen = true }: FlightStart, world: FlightWorld) {
  const flight: FlightState = { x, y, height, course: yaw, speed, sink, bank: 0, canopy: 0, isOpen, above: Infinity, drift: [0, 0] };
  let unfolded = 0;
  let turnBank = 0;
  let lookBank = 0;
  let wallTurn = 0;
  let skimmed = 0;
  let wayOff: number | null = null;

  const steer = (dt: number, { turn, look }: FlightControls) => {
    wallTurn = flight.canopy > 0.5 ? turnFromWalls(world, flight, wallTurn) : 0;
    const wanted = bankForTurn(turn) * (1 - Math.abs(wallTurn) * 0.7) + wallTurn * WALL_BANK;
    const byHand = Math.min(1, Math.abs(turn) + Math.abs(wallTurn));
    const falling = 1 - flight.canopy;
    const response = ease(dt, BANK_EASE);
    turnBank += (wanted * flight.canopy + turn * FALL_BANK * falling - turnBank) * response;
    lookBank += (bankForLook(look, flight.course) * (1 - byHand) * flight.canopy - lookBank) * response;
    flight.bank = limitBank(turnBank + lookBank);
    const turned = turnRate(flight.bank, flight.speed) * flight.canopy * dt;
    flight.course = wrapAngle(flight.course + turned);
    turnBody(wrapAngle(look - flight.course) * ease(dt, FALL_LOOK * falling));
    const total = Math.abs(turnBank) + Math.abs(lookBank);
    return total > 0 ? (turned * Math.abs(turnBank)) / total : 0;
  };

  const velocity = () => [Math.sin(flight.course) * flight.speed + flight.drift[0], Math.cos(flight.course) * flight.speed + flight.drift[1]];

  /** раскладывает скорость на ход по курсу и снос мимо него */
  const follow = ([east, north]: number[]) => {
    const [sin, cos] = [Math.sin(flight.course), Math.cos(flight.course)];
    flight.speed = east * sin + north * cos;
    flight.drift = [east - sin * flight.speed, north - cos * flight.speed];
  };

  /** в падении тело поворачивается, а летит туда же, куда летело */
  const turnBody = (angle: number) => {
    if (!angle) {
      return;
    }
    const moving = velocity();
    flight.course = wrapAngle(flight.course + angle);
    follow(moving);
  };

  /** воздух разгоняет падающее тело туда, куда просят клавиши и взгляд */
  const pushBody = (dt: number, { ahead, aside, push }: ReturnType<typeof fallFor>, look: number) => {
    const [east, north] = velocity();
    const [sin, cos] = [Math.sin(look), Math.cos(look)];
    const share = ease(dt, lerp(FALL_GRIP.idle, FALL_GRIP.pushed, push) * (1 - flight.canopy));
    follow([lerp(east, sin * ahead + cos * aside, share), lerp(north, cos * ahead - sin * aside, share)]);
  };

  const settleSpeed = (dt: number, controls: FlightControls, surface: Surface) => {
    const trim = trimFor(controls.pitch);
    const fall = fallFor(controls);
    const canLand = surface.kind != 'sight' && surface.kind != 'loading';
    const closeness = canLand ? (1 - clamp01(flight.above / CUSHION)) * flight.canopy : 0;
    if (flight.canopy < 1) {
      pushBody(dt, fall, controls.look);
    }
    const rush = clamp01((flight.speed - RUSH.from) / (RUSH.to - RUSH.from)) * RUSH.fades;
    flight.speed += (lerp(trim.speed, TOUCH_SPEED, closeness) - flight.speed) * ease(dt, (SPEED_EASE + rush + closeness * 2) * flight.canopy);
    flight.drift = flight.drift.map((side) => side * Math.exp(-dt * DRIFT_FADES * flight.canopy));
    flight.sink += Math.max(-PULL_OUT, GRAVITY * (1 - (flight.sink / fall.sink) ** 2)) * (1 - flight.canopy) * dt;
    const extra = flight.sink - sinkFor(trim, flight.speed, flight.bank);
    flight.sink -= extra * ease(dt, (SINK_EASE + Math.max(0, extra) * BRAKING) * flight.canopy);
    if (canLand) {
      const tooFast = Math.max(0, flight.sink - TOUCH_SINK - Math.max(0, flight.above) * 1.1);
      flight.sink -= tooFast * (flight.canopy == 1 ? 1 : ease(dt, CUSHION_EASE * flight.canopy));
    } else if (surface.kind == 'loading' && flight.above < HOLD) {
      flight.sink = 0;
    }
  };

  const travel = (dt: number) => {
    const [moveX, moveY] = velocity().map((part) => part * dt);
    const { x, y, touched, away } = slideAlongWalls(world, flight, moveX, moveY);
    flight.x = x;
    flight.y = y;
    if (!touched) {
      return 0;
    }
    flight.speed *= Math.exp(-dt * WALL_DRAG);
    flight.drift = flight.drift.map((side) => side * Math.exp(-dt * WALL_DRAG));
    if (!away || flight.canopy < 0.5) {
      return 0;
    }
    const [awayX, awayY] = away;
    const side = Math.sign(awayX * Math.cos(flight.course) - awayY * Math.sin(flight.course)) || 1;
    const isHeadingIn = awayX * Math.sin(flight.course) + awayY * Math.cos(flight.course) < 0.1;
    const turned = isHeadingIn ? side * WALL_TURN * dt : 0;
    flight.course = wrapAngle(flight.course + turned);
    return turned;
  };

  /** застрял между башнями: купол сам уходит кратчайшим путём, поднимаясь над тем, что мешает */
  const leaveSight = (dt: number) => {
    wayOff ??= wayOffSight(world, flight);
    const turned = wrapAngle(wayOff - flight.course) * ease(dt, WALL_TURN);
    flight.course = wrapAngle(flight.course + turned);
    const x = flight.x + Math.sin(wayOff) * LEAVE_SPEED * dt;
    const y = flight.y + Math.cos(wayOff) * LEAVE_SPEED * dt;
    const surface = world.surfaceAt(x, y, flight.height);
    if (surface.kind == 'ground' || surface.kind == 'water' || surface.height <= flight.height) {
      flight.x = x;
      flight.y = y;
    } else {
      flight.height += (flight.sink + SKIM_LIFT) * dt;
    }
    return turned;
  };

  /** возвращает, на что сел, или null */
  const descend = (dt: number) => {
    flight.height -= flight.sink * dt;
    const surface = world.surfaceAt(flight.x, flight.y, flight.height);
    if (surface.kind != 'sight') {
      skimmed = 0;
      wayOff = null;
    } else {
      const lowest = surface.height + SKIM;
      if (flight.height < lowest) {
        flight.height = Math.min(lowest, flight.height + (flight.sink + SKIM_LIFT) * dt);
        flight.sink = 0;
        skimmed += dt;
      }
    }
    flight.above = Math.max(0, flight.height - surface.height);
    if (flight.height > surface.height || surface.kind == 'sight' || surface.kind == 'loading') {
      return null;
    }
    flight.height = surface.height;
    return surface.kind;
  };

  const unfold = (dt: number, { kind }: Surface) => {
    if ((kind == 'sight' || kind == 'loading') && flight.above < NO_FALL) {
      flight.isOpen = true;
    }
    unfolded = clamp01(unfolded + (flight.isOpen ? dt / opening : -dt / CLOSING));
    flight.canopy = smooth(clamp01((unfolded - 0.25) / 0.75));
  };

  return {
    state: flight,
    open: () => (flight.isOpen = true),
    close: () => (flight.isOpen = false),
    /**
     * turn и pitch от -1 до 1, look и gaze: куда смотрит игрок и насколько вверх.
     * turned: на сколько повернуть взгляд вместе с куполом, landed: на что сел или null.
     */
    step(dt: number, controls: FlightControls) {
      const surface = world.surfaceAt(flight.x, flight.y, flight.height);
      flight.above = Math.max(0, flight.height - surface.height);
      unfold(dt, surface);
      const steered = steer(dt, controls);
      settleSpeed(dt, controls, surface);
      const deflected = skimmed > SKIM_PATIENCE ? leaveSight(dt) : travel(dt);
      return { turned: steered + deflected, landed: descend(dt) };
    },
  };
}

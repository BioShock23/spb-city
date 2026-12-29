import { clamp01, lerp, wrapAngle } from '../../../shared/math/scalar.js';
import { bankForLook, bankForTurn, limitBank, sinkFor, trimFor, turnRate } from './steering.js';
import { slideAlongWalls, turnFromWalls, wayOffSight } from './walls.js';

const GRAVITY = 9.8;
const OPENING = 1;
const PLANE_PUSH = 20;

const SPEED_EASE = 0.9;
const SINK_EASE = 2;
const BANK_EASE = 2.6;
const WALL_BANK = 0.75;
const WALL_DRAG = 1.6;
const WALL_TURN = 3;

const CUSHION = 6;
const TOUCH_SPEED = 4;
const TOUCH_SINK = 1.3;
const HOLD = 45;
/** по крыше собора пешком не ходят: купол проносит над ней и дальше */
const SKIM = 2;
const SKIM_LIFT = 6;
const SKIM_PATIENCE = 3;
const LEAVE_SPEED = 8;

const ease = (dt, rate) => 1 - Math.exp(-dt * rate);
const smooth = (share) => share * share * (3 - 2 * share);

/**
 * Полёт на параплане: чистый расчёт, без клавиш, камеры и города.
 * world.surfaceAt(x, y, height): верх того, что в этой точке, { height, kind }.
 * kind: ground, water, roof, sight (памятник, сесть нельзя) или loading (плитка ещё строится).
 * speed и sink: с какой скоростью начал, opening: за сколько секунд раскроется купол.
 * Углы по часовой стрелке от севера, крен вправо положительный, height это ноги.
 */
export function createFlight({ x, y, height, yaw, speed = PLANE_PUSH, sink = 0, opening = OPENING }, world) {
  const flight = { x, y, height, course: yaw, speed, sink, bank: 0, canopy: 0, above: Infinity };
  let age = 0;
  let turnBank = 0;
  let lookBank = 0;
  let wallTurn = 0;
  let skimmed = 0;
  let wayOff = null;

  const steer = (dt, { turn, look }) => {
    wallTurn = flight.canopy > 0.5 ? turnFromWalls(world, flight, wallTurn) : 0;
    const wanted = bankForTurn(turn) * (1 - Math.abs(wallTurn) * 0.7) + wallTurn * WALL_BANK;
    const byHand = Math.min(1, Math.abs(turn) + Math.abs(wallTurn));
    const response = ease(dt, BANK_EASE);
    turnBank += (wanted * flight.canopy - turnBank) * response;
    lookBank += (bankForLook(look, flight.course) * (1 - byHand) * flight.canopy - lookBank) * response;
    flight.bank = limitBank(turnBank + lookBank);
    const turned = turnRate(flight.bank, flight.speed) * dt;
    flight.course = wrapAngle(flight.course + turned);
    const total = Math.abs(turnBank) + Math.abs(lookBank);
    return total > 0 ? (turned * Math.abs(turnBank)) / total : 0;
  };

  const settleSpeed = (dt, pitch, surface) => {
    const trim = trimFor(pitch);
    const canLand = surface.kind != 'sight' && surface.kind != 'loading';
    const closeness = canLand ? 1 - clamp01(flight.above / CUSHION) : 0;
    flight.speed += (lerp(trim.speed, TOUCH_SPEED, closeness) - flight.speed) * ease(dt, SPEED_EASE + closeness * 2);
    if (age < opening) {
      flight.sink += GRAVITY * (1 - flight.canopy) * dt;
    }
    flight.sink += (sinkFor(trim, flight.speed, flight.bank) - flight.sink) * ease(dt, SINK_EASE * flight.canopy);
    if (canLand) {
      flight.sink = Math.min(flight.sink, TOUCH_SINK + Math.max(0, flight.above) * 1.1);
    } else if (surface.kind == 'loading' && flight.above < HOLD) {
      flight.sink = 0;
    }
  };

  const travel = (dt) => {
    const moveX = Math.sin(flight.course) * flight.speed * dt;
    const moveY = Math.cos(flight.course) * flight.speed * dt;
    const { x, y, touched, away } = slideAlongWalls(world, flight, moveX, moveY);
    flight.x = x;
    flight.y = y;
    if (!touched) {
      return 0;
    }
    flight.speed *= Math.exp(-dt * WALL_DRAG);
    if (!away) {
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
  const leaveSight = (dt) => {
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
  const descend = (dt) => {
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

  return {
    state: flight,
    /**
     * turn и pitch от -1 до 1, look: куда смотрит игрок.
     * turned: на сколько повернуть взгляд вместе с куполом, landed: на что сел или null.
     */
    step(dt, controls) {
      age += dt;
      flight.canopy = smooth(clamp01((age - opening / 4) / (opening * 0.75)));
      const surface = world.surfaceAt(flight.x, flight.y, flight.height);
      flight.above = Math.max(0, flight.height - surface.height);
      const steered = steer(dt, controls);
      settleSpeed(dt, controls.pitch, surface);
      const deflected = skimmed > SKIM_PATIENCE ? leaveSight(dt) : travel(dt);
      return { turned: steered + deflected, landed: descend(dt) };
    },
  };
}

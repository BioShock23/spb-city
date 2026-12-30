import { vectorLength } from '../../../shared/math/vector-length.ts';
import { clamp } from '../../../shared/math/scalar.ts';
import type { BodySpot } from '../ride/camera.ts';
import type { FlightState, FlightWorld } from './flight.ts';

/** на такой край крыши купол ещё вытягивает */
const STEP_UP = 1.2;
const BODY = 1.6;
const AROUND = 12;
const LOOK_AHEAD = 1.7;
const PROBE = 3;
const SIDES = [0.4, 0.8, 1.3];

/** дом, собор или шпиль на пути: их верх выше ног */
const isWall = (world: FlightWorld, x: number, y: number, height: number) => world.surfaceAt(x, y, height).height > height + STEP_UP;

/** сколько метров вперёд свободно по этому курсу */
function freeDistance(world: FlightWorld, { x, y, height, speed, sink }: FlightState, course: number, reach: number) {
  for (let distance = PROBE; distance <= reach; distance += PROBE) {
    const heightThere = height - (sink * distance) / Math.max(speed, 1);
    if (isWall(world, x + Math.sin(course) * distance, y + Math.cos(course) * distance, heightThere)) {
      return distance - PROBE;
    }
  }
  return reach;
}

/** куда и насколько сильно отвернуть от стены впереди: от -1 до 1, 0 если путь свободен */
export function turnFromWalls(world: FlightWorld, flight: FlightState, previous: number) {
  const reach = Math.max(10, flight.speed * LOOK_AHEAD);
  const ahead = freeDistance(world, flight, flight.course, reach);
  if (ahead >= reach || isGroundAhead(world, flight, flight.course, ahead)) {
    return 0;
  }
  const openness = (side: number) =>
    SIDES.reduce((sum, turn) => sum + freeDistance(world, flight, flight.course + side * turn, reach), previous * side > 0 ? PROBE * 2 : 0);
  const side = openness(1) >= openness(-1) ? 1 : -1;
  return side * clamp(1.15 - ahead / reach, 0.3, 1);
}

/** впереди просто земля, на которую снижаемся: отворачивать не от чего */
function isGroundAhead(world: FlightWorld, { x, y, height, speed, sink }: FlightState, course: number, distance: number) {
  const there = distance + PROBE;
  const { kind } = world.surfaceAt(x + Math.sin(course) * there, y + Math.cos(course) * there, height - (sink * there) / Math.max(speed, 1));
  return kind == 'ground' || kind == 'water';
}

/** направление от стен вокруг точки или null, если они её не касаются */
function awayFromWalls(world: FlightWorld, x: number, y: number, height: number) {
  let awayX = 0;
  let awayY = 0;
  for (let i = 0; i < AROUND; i++) {
    const angle = (i / AROUND) * Math.PI * 2;
    if (isWall(world, x + Math.sin(angle) * BODY, y + Math.cos(angle) * BODY, height)) {
      awayX -= Math.sin(angle);
      awayY -= Math.cos(angle);
    }
  }
  const length = vectorLength(awayX, awayY);
  return length > 0.3 ? [awayX / length, awayY / length] : null;
}

/** сдвиг, который не заводит в стену: вдоль неё или никуда; touched: стена задета */
export function slideAlongWalls(world: FlightWorld, { x, y, height }: BodySpot, moveX: number, moveY: number) {
  const away = awayFromWalls(world, x + moveX, y + moveY, height);
  if (!away) {
    const isStuck = isWall(world, x + moveX, y + moveY, height);
    return { x: isStuck ? x : x + moveX, y: isStuck ? y : y + moveY, touched: isStuck, away };
  }
  const into = Math.min(0, moveX * away[0] + moveY * away[1]);
  const gap = vectorLength(moveX, moveY) * 0.25;
  const nextX = x + moveX - away[0] * into + away[0] * gap;
  const nextY = y + moveY - away[1] * into + away[1] * gap;
  const isFree = !isWall(world, nextX, nextY, height);
  return { x: isFree ? nextX : x, y: isFree ? nextY : y, touched: into < 0 || !isFree, away };
}

const WAYS = 16;
const FARTHEST_EDGE = 160;
const CLIMB_COST = 3;

/** курс, которым с памятника ближе всего и ниже всего уйти, если купол над ним застрял */
export function wayOffSight(world: FlightWorld, { x, y, height }: BodySpot) {
  let best = { cost: Infinity, course: 0 };
  for (let way = 0; way < WAYS; way++) {
    const course = (way / WAYS) * Math.PI * 2;
    let top = height;
    let distance = PROBE;
    for (; distance < FARTHEST_EDGE; distance += PROBE) {
      const surface = world.surfaceAt(x + Math.sin(course) * distance, y + Math.cos(course) * distance, height);
      if (surface.kind != 'sight' && surface.height <= height) {
        break;
      }
      top = Math.max(top, surface.height);
    }
    const cost = distance + (top - height) * CLIMB_COST;
    if (cost < best.cost) {
      best = { cost, course };
    }
  }
  return best.course;
}

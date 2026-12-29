// @ts-nocheck
import { clamp } from '../shared/math.ts';
import { fallAsleep, rock, slideOnRoad, sway } from './body-motion.ts';
import { CIRCLES, closingSpeed, collide, stepOutside, WALL } from './collision.ts';
import { flashHazards, smokeFromHood, throwWreckage } from './crash-effects.ts';
import { createCrashNoise } from './crash-noise.ts';
import { runOver } from './run-over.ts';
import { strengthOf } from './shove.ts';
import { createWrecks } from './wrecks.ts';

const CAR_KIND = 2;
const BUMPER = { edge: 0.9, slowest: 3, softest: 1.2 };

const { abs, cos, hypot, max, min, sin } = Math;

/** foreign: удары о машины, которые ведёт другая игра, { settled(body, ref), struck(body, ref, push) }. */
export const startCrash = ({ game, people, createCrashSound, foreign = () => null }) => {
  let world = null;
  let moving = null;
  let last = 0;
  const getWorld = () => world;
  const wrecks = createWrecks(game, getWorld);
  const noise = createCrashNoise({ game, getWorld, createCrashSound });

  const claim = (ref, vx: number, vy: number, nx: number, ny: number) => (ref.remote ? ref : wrecks.take(ref, closingSpeed(ref, vx, vy, nx, ny)));

  const strikeBody = (striker, body, nx: number, ny, px, py) => {
    const before = [body.vx, body.vy];
    const hit = collide(striker, body, nx, ny, px, py);
    if (!hit) return 0;
    body.awake = true;
    body.damage = max(body.damage, hit);
    rock(body, body.vx - before[0], body.vy - before[1]);
    throwWreckage(game.particles, px, py, body.z, striker.vx, striker.vy, hit);
    return hit;
  };

  /** Чужую машину удар здесь только подталкивает на вид, по-настоящему её двигает хозяин. body: своё тело, null для машины игрока. */
  const strikeForeign = (striker, body, ref, nx: number, ny, px, py) => {
    const links = foreign();
    if (links?.settled(body, ref)) return 0;
    const { vx, vy, w } = ref;
    const hit = collide(striker, ref, nx, ny, px, py);
    if (!hit) return 0;
    throwWreckage(game.particles, px, py, ref.z, striker.vx, striker.vy, hit);
    links?.struck(body, ref, { x: ref.vx - vx, y: ref.vy - vy, spin: ref.w - w });
    return hit;
  };

  const collideWith = (body, other, ...contact: number[]) => {
    if (!other) return collide(body, WALL, ...contact);
    if (!other.remote) return strikeBody(body, other, ...contact);
    const hit = strikeForeign(body, body, other, ...contact);
    body.damage = max(body.damage, hit);
    return hit;
  };

  const bounce = (body, other, nx: number, ny: number, px: number, py: number) => {
    const before = [body.vx, body.vy];
    const hit = collideWith(body, other, nx, ny, px, py);
    if (!(hit > 1.5)) return;
    rock(body, body.vx - before[0], body.vy - before[1]);
    if (!other) throwWreckage(game.particles, px, py, body.z, body.vx, body.vy, hit);
    noise.crunch(px, py, hit);
  };

  const pressOut = (body) => {
    let touched = false;
    const [s, c] = [sin(body.yaw), cos(body.yaw)];
    for (const offset of CIRCLES.offsets) {
      const [cx, cy] = [body.x + s * offset, body.y + c * offset];
      const [kind, dx, dy, ref] = world.press(cx, cy, CIRCLES.radius);
      const depth = hypot(dx, dy);
      if (!kind || depth < 1e-5) continue;
      touched = true;
      const [nx, ny] = [dx / depth, dy / depth];
      const step = min(depth, 0.4);
      body.x += nx * step;
      body.y += ny * step;
      const other = kind === CAR_KIND && ref ? claim(ref, body.vx, body.vy, nx, ny) : null;
      bounce(body, other, nx, ny, cx - nx * CIRCLES.radius, cy - ny * CIRCLES.radius);
    }
    return touched;
  };

  const move = (body, dt: number) => {
    const steps = clamp(Math.ceil((hypot(body.vx, body.vy) * dt) / 0.3), 1, 6);
    let touched = false;
    moving = body;
    world.gather(body.x, body.y, body.z + 0.15, 4);
    for (let i = 0; i < steps; i++) {
      const [x, y] = [body.x, body.y];
      body.x += (body.vx * dt) / steps;
      body.y += (body.vy * dt) / steps;
      body.yaw += (body.w * dt) / steps;
      touched = pressOut(body) || touched;
      const ground = world.game.ground(body.x, body.y, body.z + 0.75);
      if (ground === null || abs(ground - 0.15 - body.z) > 0.8) {
        Object.assign(body, { x, y, vx: -body.vx * 0.2, vy: -body.vy * 0.2 });
        break;
      }
      body.z += (ground - 0.15 - body.z) * min(1, (dt / steps) * 12);
    }
    moving = null;
    runOver(people, { x: body.x, y: body.y, height: body.z + 0.85, vx: body.vx, vy: body.vy, speed: hypot(body.vx, body.vy) }, BUMPER, dt);
    slideOnRoad(body, dt, { wet: game.sharedUniforms.uWet.value, winter: game.sharedUniforms.uWinter.value });
    fallAsleep(body, touched);
  };

  return {
    bodies: wrecks.bodies,
    get self() {
      return moving;
    },
    get version() {
      return wrecks.version;
    },
    get world() {
      return world;
    },
    connect(links) {
      world = links;
    },
    crunch: noise.crunch,
    parked: (cell, index) => ({ cell, index }),
    strike(car, ref, vx: number, vy: number, nx: number, ny: number, px, py) {
      const other = claim(ref, vx, vy, nx, ny);
      if (!other) return null;
      const player = { x: car.x, y: car.y, vx, vy, w: car.w, mass: 1 };
      const hit = other.remote ? strikeForeign(player, null, other, nx, ny, px, py) : strikeBody(player, other, nx, ny, px, py);
      car.w = clamp(player.w, -5, 5);
      const right = (player.vx - vx) * cos(car.a) - (player.vy - vy) * sin(car.a);
      car.rollSpeed += clamp(right * 0.09, -0.6, 0.6);
      return [player.vx, player.vy, hit];
    },
    clearParked: wrecks.clearParked,
    /** Толкает тело, в которое въехала машина из другой игры. */
    shove(body, push) {
      const strength = strengthOf(push);
      Object.assign(body, { vx: body.vx + push.x, vy: body.vy + push.y, w: body.w + push.spin, awake: true, damage: max(body.damage, strength) });
      rock(body, push.x, push.y);
      noise.crunch(body.x, body.y, strength);
    },
    block(x: number, y: number) {
      for (const body of wrecks.bodies) {
        const outside = stepOutside(body, x, y);
        if (outside) return outside;
      }
      return null;
    },
    step() {
      const now = performance.now();
      const dt = min(0.05, (now - last) / 1000);
      if (dt < 0.004) return;
      last = now;
      if (!world) return;
      noise.squeal(wrecks.bodies);
      if (!wrecks.bodies.length) return;
      wrecks.forgetFar();
      for (const body of [...wrecks.bodies]) {
        wrecks.keepHidden(body);
        if (body.awake) move(body, dt);
        sway(body, dt);
        flashHazards(body, performance.now());
        smokeFromHood(game.particles, body, dt);
      }
    },
  };
};

import { clamp } from '../../../shared/math/scalar.ts';
import type { Bird, Flock } from './create-birds.ts';
import type { WorldContext } from '../../player/on-foot.ts';
import type { createBirdPose } from './bird-pose.ts';

/** движение одной птицы: ходьба, взлёт, круги над местом и посадка */
export function createBirdFlight({
  poseBird,
  isInBuilding,
}: {
  poseBird: ReturnType<typeof createBirdPose>;
  isInBuilding: WorldContext['isInsideBuilding'];
}) {
  /** ускорение текущей птицы, один объект на всех, чтобы не создавать новые каждый кадр */
  const push = { x: -0, y: -0, z: -0 };
  const walk = (bird: Bird, flock: Flock, dt: number, clock: number) => {
    bird.wingOpen = Math.max(0, bird.wingOpen - dt * 5);
    bird.roll = 0;
    const pace = Math.sin(clock * 0.45 + bird.seed * 40);
    if (!flock.g && !flock.perch) {
      if (pace > 0.25) {
        bird.a += Math.sin(clock * 0.9 + bird.seed * 70) * dt * 1.5;
        const nextX = bird.x + Math.sin(bird.a) * 0.32 * dt;
        const nextZ = bird.z + Math.cos(bird.a) * 0.32 * dt;
        if ((nextX - flock.x) ** 2 + (nextZ - flock.y) ** 2 < 12) {
          bird.x = nextX;
          bird.z = nextZ;
        } else {
          bird.a += dt * 3;
        }
        bird.pitch = 0.12 + 0.1 * Math.sin(clock * 9 + bird.seed * 9);
      } else {
        bird.pitch = -0.75 * Math.max(0, Math.sin(clock * 5.2 + bird.seed * 60)) ** 2;
      }
    } else {
      bird.pitch = 0.1;
    }
  };
  const flyAway = (bird: Bird) => {
    const awayLength = Math.sqrt(bird.awayX * bird.awayX + bird.awayZ * bird.awayZ) || 1;
    const jitter = (bird.seed - 0.5) * 1.5;
    const dirX = bird.awayX / awayLength + (bird.awayZ / awayLength) * jitter;
    const dirZ = bird.awayZ / awayLength - (bird.awayX / awayLength) * jitter;
    push.x = dirX * 15;
    push.z = dirZ * 15;
    push.y = bird.g ? 11 : 13;
  };
  /** летит к месту посадки; true, если уже села */
  const approach = (bird: Bird) => {
    const dx = bird.targetX - bird.x;
    const dz = bird.targetZ - bird.z;
    const dy = bird.targetY + 0.02 - bird.y;
    const distance = Math.sqrt(dx * dx + dz * dz);
    const speed = Math.min(9, 0.5 + distance * 1.15);
    const climb = dy + Math.min(5, Math.max(0, distance - 1.2) * 0.35);
    push.x = ((dx / (distance + 0.01)) * speed - bird.vx) * 3.4;
    push.z = ((dz / (distance + 0.01)) * speed - bird.vz) * 3.4;
    push.y = clamp((climb * 2 - bird.vy) * 3.6, -16, 14);
    if ((distance < 0.12 && Math.abs(dy) < 0.12) || (distance < 0.4 && bird.flightTime > 25)) {
      bird.isFlying = 0;
      bird.go = 0;
      bird.x = bird.targetX;
      bird.y = bird.targetY;
      bird.z = bird.targetZ;
      bird.a = bird.targetHeading;
      bird.vx = bird.vy = bird.vz = 0;
      bird.wingOpen = 1;
      return true;
    }
    return false;
  };
  const circle = (bird: Bird, flock: Flock, clock: number) => {
    const rx = bird.x - flock.orbitX;
    const rz = bird.z - flock.orbitY;
    const radius = Math.sqrt(rx * rx + rz * rz) || 1;
    const orbitRadius = 11 + bird.seed * 7;
    const wantVx = (-rz / radius) * flock.dir * 9.5 - (rx / radius) * (radius - orbitRadius) * 0.9;
    const wantVz = (rx / radius) * flock.dir * 9.5 - (rz / radius) * (radius - orbitRadius) * 0.9;
    const wantY = 9 + bird.seed * 4 + Math.sin(clock * 0.9 + bird.seed * 9) * 1.5;
    push.x = (wantVx - bird.vx) * 2.2;
    push.z = (wantVz - bird.vz) * 2.2;
    push.y = clamp((wantY - bird.y) * 1.6 - bird.vy * 1.8, -7, 9);
  };
  const turnAlongFlight = (bird: Bird, dt: number) => {
    if (Math.sqrt(bird.vx * bird.vx + bird.vz * bird.vz) > 0.6) {
      let turn = Math.atan2(bird.vx, bird.vz) - bird.a;
      turn = Math.atan2(Math.sin(turn), Math.cos(turn));
      bird.a += turn * Math.min(1, dt * 7);
      bird.roll += (clamp(-turn * 1.5, -0.9, 0.9) - bird.roll) * Math.min(1, dt * 5);
    }
  };
  const avoidWalls = (bird: Bird, flock: Flock, dt: number) => {
    if (!bird.go && bird.flightTime > 0.4 && bird.y < 18 && (bird.wallCheckTimer = (bird.wallCheckTimer || 0) - dt) < 0) {
      bird.wallCheckTimer = 0.25;
      if (isInBuilding(bird.x + bird.vx * 0.7, bird.z + bird.vz * 0.7)) {
        flock.dir *= -1;
        bird.vx *= -0.2;
        bird.vz *= -0.2;
        bird.vy += 2;
      }
    }
  };
  const flapWings = (bird: Bird, dt: number, clock: number) => {
    const isLanding = bird.go && (bird.targetX - bird.x) ** 2 + (bird.targetZ - bird.z) ** 2 < 9;
    bird.pitch += ((isLanding ? 0.75 : clamp(bird.vy * 0.09, -0.4, 0.6)) - bird.pitch) * Math.min(1, dt * 6);
    bird.wingOpen = Math.min(1, bird.wingOpen + dt * 8);
    const flapStrength =
      bird.flightTime < 1.2 || isLanding ? 1 : bird.vy > 0.4 ? 0.8 : 0.28 + 0.4 * Math.max(0, Math.sin(clock * 0.8 + bird.seed * 20));
    bird.flapStrength = (bird.flapStrength ?? 1) + (flapStrength - (bird.flapStrength ?? 1)) * Math.min(1, dt * 5);
    bird.flapPhase += dt * (bird.g ? 17 : 30) * (0.55 + 0.45 * bird.flapStrength);
  };
  return function updateBird(bird: Bird, flock: Flock, dt: number, clock: number) {
    const size = bird.g ? 1.35 : 1;
    if (bird.isFlying == 0) {
      walk(bird, flock, dt, clock);
    } else {
      if ((bird.takeoffDelay -= dt) > 0) {
        bird.pitch = 0.35;
        return poseBird(bird, size, 1);
      }
      bird.flightTime += dt;
      if (bird.flightTime < 0.7) {
        flyAway(bird);
      } else if (bird.go) {
        if (approach(bird)) {
          return poseBird(bird, size, 0);
        }
      } else {
        circle(bird, flock, clock);
      }
      bird.vx += push.x * dt;
      bird.vy += push.y * dt;
      bird.vz += push.z * dt;
      turnAlongFlight(bird, dt);
      avoidWalls(bird, flock, dt);
      bird.x += bird.vx * dt;
      bird.y += bird.vy * dt;
      bird.z += bird.vz * dt;
      flapWings(bird, dt, clock);
    }
    poseBird(bird, size, bird.wingOpen);
  };
}

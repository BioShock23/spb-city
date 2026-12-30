import { clamp, lerp } from '../../../shared/math/scalar.ts';
import { getWakeHeight, setWakeBoats } from '../../water/wake.ts';
import { waveHeight } from '../../water/waves.ts';
import { createBoatSpray } from './boat-spray.ts';
import type { Flag } from '../../../shared/math/scalar.ts';
import type { LooseProps } from '../../props/loose-bodies/create-loose-props.ts';
import type { WakeBoat } from '../../water/wake.ts';
import type { BodyState, WorldContext } from '../on-foot.ts';
import type { CameraBob } from './camera-bob.ts';

/** точки опоры корпуса на воде: вперёд, вбок */
const BOAT_PROBES = [
  [3, 0],
  [-2.8, 0],
  [-0.3, 1.05],
  [-0.3, -1.05],
];

/** Катер на волне: z высота, r крен, air время в воздухе, y прошлый курс. */
export interface BoatState {
  z: number;
  verticalSpeed: number;
  pitch: number;
  pitchSpeed: number;
  r: number;
  rollSpeed: number;
  air: number;
  y: number;
  smoothedSpeed: number;
  cameraHeight: number;
  /** где катер был в прошлом кадре: x и w */
  x?: number;
  w?: number;
  new?: Flag;
  jumpCooldown?: number;
  hitCooldown?: number;
  /** накопленные капли из-под бортов */
  pendingSpray?: number;
}

/** Ход корпуса в этом кадре. */
export interface HullMotion {
  sinH: number;
  cosH: number;
  speed: number;
  absSpeed: number;
  /** доля глиссирования */
  planing: number;
  turnRate: number;
}

/** катер на воде: качка на волне, прыжки с гребня, удары, брызги, матрица модели */
export function createBoatHull({ context, body, cameraBob }: { context: WorldContext; body: BodyState; cameraBob: CameraBob }) {
  const { player, waterLevel: getWaterLevel } = context;
  // z высота, r крен, air время в воздухе, y прошлый курс
  const boatState: BoatState = {
    z: 0,
    verticalSpeed: 0,
    pitch: 0,
    pitchSpeed: 0,
    r: 0,
    rollSpeed: 0,
    air: 0,
    y: 0,
    smoothedSpeed: 0,
    cameraHeight: 0,
  };
  const boatMatrix = new Float64Array(9);
  const waveSurfaceAt = (x: number, y: number) => getWaterLevel() + waveHeight(x, y) + getWakeHeight(x, y);
  const probeWasWet = [0, 0, 0, 0];
  const hull: HullMotion = { sinH: 0, cosH: 0, speed: 0, absSpeed: 0, planing: 0, turnRate: 0 };
  const { splashJump, splashSlam, splashHit, sprayFromSides } = createBoatSpray({ context, boatState, hull, probeWasWet });
  const settleAfterTeleport = (heading: number) => {
    if (
      Math.abs(boatState.z - getWaterLevel()) > 4 ||
      boatState.new ||
      Math.abs(player.x - boatState.x!) + Math.abs(player.y - boatState.w!) > 25
    ) {
      boatState.z = getWaterLevel() + 0.05;
      boatState.verticalSpeed = boatState.pitchSpeed = boatState.rollSpeed = boatState.pitch = boatState.r = 0;
      boatState.new = 0;
      boatState.y = heading;
    }
  };
  /** качка за кадр; возвращает силу удара днищем */
  const floatHull = (dt: number) => {
    const { sinH, cosH, speed, absSpeed, planing, turnRate } = hull;
    const SUBSTEPS = 2;
    const stepDt = dt / SUBSTEPS;
    let slamSpeed = 0;
    for (let step = 0; step < SUBSTEPS; step++) {
      let heaveForce = 0;
      let pitchTorque = 0;
      let rollTorque = 0;
      let wetProbeCount = 0;
      for (let k = 0; k < 4; k++) {
        const [forward, side] = BOAT_PROBES[k];
        const x = player.x + sinH * forward + cosH * side;
        const y = player.y + cosH * forward - sinH * side;
        const immersion = waveSurfaceAt(x, y) - (boatState.z + forward * boatState.pitch - side * boatState.r) + 0.27;
        const depth = clamp(immersion, 0, 0.9);
        if (immersion > 0) {
          wetProbeCount++;
          const probeVelocity = boatState.verticalSpeed + forward * boatState.pitchSpeed - side * boatState.rollSpeed;
          const force = depth * 36.3 - probeVelocity * (k < 2 ? 2.6 : 2);
          heaveForce += force / 4;
          pitchTorque += force * (k == 0 ? 0.052 : k == 1 ? -0.052 : 0);
          rollTorque += k == 2 ? -force * 0.2 : k == 3 ? force * 0.2 : 0;
          if (!probeWasWet[k] && probeVelocity < -1.3) {
            slamSpeed = Math.max(slamSpeed, -probeVelocity);
          }
        }
        probeWasWet[k] = immersion > 0 ? 1 : 0;
      }
      boatState.air = wetProbeCount ? 0 : boatState.air + stepDt;
      boatState.verticalSpeed += (heaveForce - 9.81 + (wetProbeCount ? planing * 1.7 : 0)) * stepDt;
      const targetPitch = wetProbeCount
        ? clamp(speed * 0.0055, -0.03, 0.03) + planing * 0.04 + clamp((speed - boatState.smoothedSpeed) * 0.02, -0.06, 0.07)
        : -0.02;
      boatState.pitchSpeed +=
        (pitchTorque + (targetPitch - boatState.pitch) * (wetProbeCount ? 13 : 0.6) - boatState.pitchSpeed * (wetProbeCount ? 3.6 : 0.3)) *
        stepDt;
      boatState.rollSpeed +=
        (rollTorque +
          (clamp(turnRate * absSpeed * 0.036, -0.42, 0.42) - boatState.r) * (wetProbeCount ? 15 : 0.4) -
          boatState.rollSpeed * (wetProbeCount ? 3.4 : 0.3)) *
        stepDt;
      boatState.z += boatState.verticalSpeed * stepDt;
      boatState.pitch = clamp(boatState.pitch + boatState.pitchSpeed * stepDt, -0.4, 0.45);
      boatState.r = clamp(boatState.r + boatState.rollSpeed * stepDt, -0.55, 0.55);
    }
    return slamSpeed;
  };
  const jumpOffWave = (dt: number) => {
    const { sinH, cosH, speed } = hull;
    boatState.jumpCooldown = Math.max(0, (boatState.jumpCooldown || 0) - dt);
    if (speed > 8 && !boatState.jumpCooldown && !boatState.air) {
      const waveRise =
        waveSurfaceAt(player.x + sinH * 2.6, player.y + cosH * 2.6) - waveSurfaceAt(player.x + sinH * 1.3, player.y + cosH * 1.3);
      const slope = waveRise / 1.3;
      if (slope > 0.085) {
        const jumpVelocity = Math.min(4.4, 1 + speed * slope * 1.5);
        boatState.verticalSpeed = Math.max(boatState.verticalSpeed, jumpVelocity);
        boatState.z += 0.1;
        boatState.pitchSpeed += 0.15 * jumpVelocity;
        boatState.jumpCooldown = 0.9;
        if (jumpVelocity > 1.8) {
          splashJump(jumpVelocity);
        }
      }
    }
  };
  const placeModel = (scenes: LooseProps) => {
    const yaw = Math.PI - player.boatYaw!;
    const cosY = Math.cos(yaw);
    const sinY = Math.sin(yaw);
    const cosP = Math.cos(-boatState.pitch);
    const sinP = Math.sin(-boatState.pitch);
    const cosR = Math.cos(boatState.r);
    const sinR = Math.sin(boatState.r);
    const matrix = boatMatrix;
    matrix[0] = cosY * cosR + sinY * sinP * sinR;
    matrix[1] = -cosY * sinR + sinY * sinP * cosR;
    matrix[2] = sinY * cosP;
    matrix[3] = cosP * sinR;
    matrix[4] = cosP * cosR;
    matrix[5] = -sinP;
    matrix[6] = -sinY * cosR + cosY * sinP * sinR;
    matrix[7] = sinY * sinR + cosY * sinP * cosR;
    matrix[8] = cosY * cosP;
    scenes.bone(scenes.boat, matrix, player.x, boatState.z, -player.y, 1);
  };
  const sail = (dt: number, speed: number, unusedInput: number, collisionSpeed: number, wakeSources: WakeBoat[] | null | undefined) => {
    setWakeBoats(wakeSources || []);
    const heading = player.boatYaw!;
    settleAfterTeleport(heading);
    boatState.x = player.x;
    boatState.w = player.y;
    const turned = heading - boatState.y;
    boatState.y = heading;
    hull.sinH = Math.sin(heading);
    hull.cosH = Math.cos(heading);
    hull.speed = speed;
    hull.absSpeed = Math.abs(speed);
    hull.planing = clamp((hull.absSpeed - 4) / 9, 0, 1);
    hull.turnRate = Math.atan2(Math.sin(turned), Math.cos(turned)) / (dt || 1);
    const slamSpeed = floatHull(dt);
    jumpOffWave(dt);
    boatState.smoothedSpeed = lerp(boatState.smoothedSpeed, speed, 1 - Math.exp(-dt * 1.6));
    if (slamSpeed > 1.3) {
      splashSlam(slamSpeed);
      body.bounceVelocity -= slamSpeed * 0.35;
    }
    if (collisionSpeed > 1.6 && !(boatState.hitCooldown! > 0)) {
      boatState.hitCooldown = 0.5;
      boatState.pitchSpeed -= Math.min(0.9, collisionSpeed * 0.09);
      boatState.rollSpeed += (Math.random() < 0.5 ? -1 : 1) * Math.min(0.75, collisionSpeed * 0.11);
      splashHit(collisionSpeed);
      player.shake = Math.min(0.6, collisionSpeed * 0.05);
    }
    boatState.hitCooldown = Math.max(0, (boatState.hitCooldown || 0) - dt);
    sprayFromSides(dt);
    cameraBob.stepBounce(dt);
    const cameraZ = boatState.z + 1.9 - boatState.pitch * 1.9;
    boatState.cameraHeight =
      boatState.cameraHeight && Math.abs(boatState.cameraHeight - cameraZ) < 2
        ? lerp(boatState.cameraHeight, cameraZ, 1 - Math.exp(-dt * 14))
        : cameraZ;
    player.cameraHeight = player.eyeHeight = boatState.cameraHeight + body.bounceOffset * 0.6;
    player.roll = -boatState.r * 0.55;
    player.pitchOffset = boatState.pitch * 0.5;
    player.velocityX = hull.sinH * hull.speed;
    player.velocityY = hull.cosH * hull.speed;
    body.lastX = 1000000000;
    const scenes = context.things();
    if (scenes) {
      placeModel(scenes);
    }
  };
  return { sail, boatState, boatMatrix, waveSurfaceAt };
}

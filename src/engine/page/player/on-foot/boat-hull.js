import { clamp, lerp } from '../../../shared/math/scalar.js';
import { getWakeHeight, setWakeBoats } from '../../water/wake.js';
import { waveHeight } from '../../water/waves.js';
import { createBoatSpray } from './boat-spray.js';

/** точки опоры корпуса на воде: вперёд, вбок */
const BOAT_PROBES = [
  [3, 0],
  [-2.8, 0],
  [-0.3, 1.05],
  [-0.3, -1.05],
];

/** катер на воде: качка на волне, прыжки с гребня, удары, брызги, матрица модели */
export function createBoatHull({ context, body, cameraBob }) {
  const { pl: player, wl: getWaterLevel } = context;
  // z высота, p наклон носа, r крен, vz, vp, vr их скорости; air время в воздухе; y прошлый курс, v0 сглаженная скорость, cz камера
  const boatState = {
    z: 0,
    vz: 0,
    p: 0,
    vp: 0,
    r: 0,
    vr: 0,
    air: 0,
    y: 0,
    v0: 0,
    cz: 0,
  };
  const boatMatrix = new Float64Array(9);
  const waveSurfaceAt = (x, y) => getWaterLevel() + waveHeight(x, y) + getWakeHeight(x, y);
  const probeWasWet = [0, 0, 0, 0];
  const hull = { sinH: 0, cosH: 0, speed: 0, absSpeed: 0, planing: 0, turnRate: 0 };
  const { splashJump, splashSlam, splashHit, sprayFromSides } = createBoatSpray({ context, boatState, hull, probeWasWet });
  const settleAfterTeleport = (heading) => {
    if (
      Math.abs(boatState.z - getWaterLevel()) > 4 ||
      boatState.new ||
      Math.abs(player.x - boatState.x) + Math.abs(player.y - boatState.w) > 25
    ) {
      boatState.z = getWaterLevel() + 0.05;
      boatState.vz = boatState.vp = boatState.vr = boatState.p = boatState.r = 0;
      boatState.new = 0;
      boatState.y = heading;
    }
  };
  /** качка за кадр; возвращает силу удара днищем */
  const floatHull = (dt) => {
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
        const immersion = waveSurfaceAt(x, y) - (boatState.z + forward * boatState.p - side * boatState.r) + 0.27;
        const depth = clamp(immersion, 0, 0.9);
        if (immersion > 0) {
          wetProbeCount++;
          const probeVelocity = boatState.vz + forward * boatState.vp - side * boatState.vr;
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
      boatState.vz += (heaveForce - 9.81 + (wetProbeCount ? planing * 1.7 : 0)) * stepDt;
      const targetPitch = wetProbeCount
        ? clamp(speed * 0.0055, -0.03, 0.03) + planing * 0.04 + clamp((speed - boatState.v0) * 0.02, -0.06, 0.07)
        : -0.02;
      boatState.vp +=
        (pitchTorque + (targetPitch - boatState.p) * (wetProbeCount ? 13 : 0.6) - boatState.vp * (wetProbeCount ? 3.6 : 0.3)) * stepDt;
      boatState.vr +=
        (rollTorque +
          (clamp(turnRate * absSpeed * 0.036, -0.42, 0.42) - boatState.r) * (wetProbeCount ? 15 : 0.4) -
          boatState.vr * (wetProbeCount ? 3.4 : 0.3)) *
        stepDt;
      boatState.z += boatState.vz * stepDt;
      boatState.p = clamp(boatState.p + boatState.vp * stepDt, -0.4, 0.45);
      boatState.r = clamp(boatState.r + boatState.vr * stepDt, -0.55, 0.55);
    }
    return slamSpeed;
  };
  const jumpOffWave = (dt) => {
    const { sinH, cosH, speed } = hull;
    boatState.jc = Math.max(0, (boatState.jc || 0) - dt);
    if (speed > 8 && !boatState.jc && !boatState.air) {
      const waveRise =
        waveSurfaceAt(player.x + sinH * 2.6, player.y + cosH * 2.6) - waveSurfaceAt(player.x + sinH * 1.3, player.y + cosH * 1.3);
      const slope = waveRise / 1.3;
      if (slope > 0.085) {
        const jumpVelocity = Math.min(4.4, 1 + speed * slope * 1.5);
        boatState.vz = Math.max(boatState.vz, jumpVelocity);
        boatState.z += 0.1;
        boatState.vp += 0.15 * jumpVelocity;
        boatState.jc = 0.9;
        if (jumpVelocity > 1.8) {
          splashJump(jumpVelocity);
        }
      }
    }
  };
  const placeModel = (scenes) => {
    const yaw = Math.PI - player.boatYaw;
    const cosY = Math.cos(yaw);
    const sinY = Math.sin(yaw);
    const cosP = Math.cos(-boatState.p);
    const sinP = Math.sin(-boatState.p);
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
  const sail = (dt, speed, unusedInput, collisionSpeed, wakeSources) => {
    setWakeBoats(wakeSources || []);
    const heading = player.boatYaw;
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
    boatState.v0 = lerp(boatState.v0, speed, 1 - Math.exp(-dt * 1.6));
    if (slamSpeed > 1.3) {
      splashSlam(slamSpeed);
      body.bounceVelocity -= slamSpeed * 0.35;
    }
    if (collisionSpeed > 1.6 && !(boatState.ht > 0)) {
      boatState.ht = 0.5;
      boatState.vp -= Math.min(0.9, collisionSpeed * 0.09);
      boatState.vr += (Math.random() < 0.5 ? -1 : 1) * Math.min(0.75, collisionSpeed * 0.11);
      splashHit(collisionSpeed);
      player.shake = Math.min(0.6, collisionSpeed * 0.05);
    }
    boatState.ht = Math.max(0, (boatState.ht || 0) - dt);
    sprayFromSides(dt);
    cameraBob.stepBounce(dt);
    const cameraZ = boatState.z + 1.9 - boatState.p * 1.9;
    boatState.cz = boatState.cz && Math.abs(boatState.cz - cameraZ) < 2 ? lerp(boatState.cz, cameraZ, 1 - Math.exp(-dt * 14)) : cameraZ;
    player.ry = player.y3 = boatState.cz + body.bounceOffset * 0.6;
    player.roll = -boatState.r * 0.55;
    player.dpt = boatState.p * 0.5;
    player.vx = hull.sinH * hull.speed;
    player.vy_ = hull.cosH * hull.speed;
    body.lastX = 1000000000;
    const scenes = context.things();
    if (scenes) {
      placeModel(scenes);
    }
  };
  return { sail, boatState, boatMatrix, waveSurfaceAt };
}

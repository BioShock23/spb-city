import { hooks } from '../../../../game.js';
import { vectorLength } from '../../../shared/math/vector-length.js';
import { lerp } from '../../../shared/math/scalar.js';
import { waveHeight } from '../../water/waves.js';
import { pushOutOfHulls, resolveParapets } from './barriers.js';
import { jumpKeyName } from './jump-key.js';

const EYE_HEIGHT = 1.72;
const GRAVITY = 18;

/** кадр пешком: разгон, препятствия, лёд, прыжок и падение */
export function createWalk({ context, body, ice, climbing, cameraBob, swimming }) {
  const {
    pl: player,
    push: pushFromWalls,
    cars_: pushFromCars,
    trams_: pushFromTrams,
    scn: getScenes,
    ground: groundAt,
    water: isWater,
    tiles,
    tileOf,
    toast,
    fx: particles,
    wl: getWaterLevel,
    mode: getMode,
  } = context;
  const { isFrozen, isOnIceAt } = ice;
  const { findStairs, findClimbSpot, startClimb, stepClimb } = climbing;
  const { landingImpact, stepCameraBob } = cameraBob;
  const collideResult = [0, 0, 0];
  const step = { edgeSpot: null };
  const forgetMotionAfterTeleport = () => {
    if (Math.abs(player.x - body.lastX) + Math.abs(player.y - body.lastY) > 1.5) {
      body.velocityX = body.velocityY = 0;
      body.climbTween = null;
      body.bounceOffset = body.bounceVelocity = 0;
      if (player.swim && !isWater(player.x, player.y)) {
        player.swim = 0;
      }
    }
  };
  const readJumpKey = (dt, keys) => {
    body.jumpBuffer -= dt;
    if ((keys.Space && !player.sp0) || player.jq) {
      body.jumpBuffer = 0.16;
      player.jq = 0;
    }
    player.sp0 = keys.Space;
  };
  const accelerate = (dt, forwardInput, sideInput, inputLength, isRunning, isOnIce) => {
    const sinYaw = Math.sin(player.yaw);
    const cosYaw = Math.cos(player.yaw);
    player.drag = Math.max(0, (player.drag || 0) - dt * 1.6);
    const speed = ((isRunning ? 11 * hooks.player.boost() : 4.2) * (1 - 0.55 * player.drag)) / inputLength;
    const wantVx = (sinYaw * forwardInput + cosYaw * sideInput) * speed;
    const wantVy = (cosYaw * forwardInput - sinYaw * sideInput) * speed;
    const hasInput = forwardInput || sideInput;
    const response = player.air ? 1.1 : isOnIce ? (hasInput ? 1.05 : 0.42) : hasInput ? 9.5 : 12;
    const blend = 1 - Math.exp(-dt * response);
    body.velocityX += (wantVx - body.velocityX) * blend;
    body.velocityY += (wantVy - body.velocityY) * blend;
    if (!hasInput && !isOnIce && Math.abs(body.velocityX) + Math.abs(body.velocityY) < 0.06) {
      body.velocityX = body.velocityY = 0;
    }
  };
  /** сдвигает игрока мелкими шагами; false, если по дороге сменился режим */
  const moveInSubsteps = (dt) => {
    const moveX = body.velocityX * dt;
    const moveY = body.velocityY * dt;
    const substeps = Math.ceil(vectorLength(moveX, moveY) / 0.25) || 1;
    const feetZ = player.y3 - EYE_HEIGHT;
    step.edgeSpot = null;
    for (let i = 0; i < substeps; i++) {
      let [x, y] = pushFromWalls(
        ...getScenes().push(
          ...pushFromTrams(...pushFromCars(player.x, player.y, player.x + moveX / substeps, player.y + moveY / substeps)),
        ),
        0.38,
      );
      if (getMode() != 'walk') {
        return false;
      }
      const scenes = context.things();
      if (scenes) {
        const pushed = scenes.push(x, y, feetZ);
        x = pushed[0];
        y = pushed[1];
      }
      if (feetZ < 0.2 && player.g < 0) {
        pushOutOfHulls(context.hulls(), x, y, 0.4, collideResult);
        x = collideResult[1];
        y = collideResult[2];
      }
      resolveParapets(tiles.get(tileOf(x, y))?.par, x, y, 0.32, feetZ, collideResult);
      x = collideResult[1];
      y = collideResult[2];
      let ground = groundAt(x, y, feetZ);
      if (ground === null) {
        if (collideResult[0] > 0) {
          ground = collideResult[0];
        } else if (player.air || player.pr || player.g < 0 || player.wj) {
          ground = isOnIceAt(x, y) ? getWaterLevel() + 0.05 : -30;
        } else {
          const groundAlongX = groundAt(x, player.y, feetZ);
          const groundAlongY = groundAt(player.x, y, feetZ);
          if (groundAlongX !== null) {
            y = player.y;
            ground = groundAlongX;
          } else if (groundAlongY !== null) {
            x = player.x;
            ground = groundAlongY;
          } else {
            break;
          }
        }
      } else if (collideResult[0] > ground) {
        ground = collideResult[0];
      }
      if (player.g < 0 && ground > player.g + 1 && feetZ < ground - 0.6) {
        step.edgeSpot = [x, y];
        break;
      }
      player.x = x;
      player.y = y;
      player.g = ground;
      player.pr = collideResult[0] > 0 && ground == collideResult[0] ? 1 : 0;
    }
    return true;
  };
  const slideAlongObstacle = (dt, prevX, prevY, isOnIce) => {
    if (dt > 0) {
      const realVx = (player.x - prevX) / dt;
      const realVy = (player.y - prevY) / dt;
      const realSpeed = vectorLength(realVx, realVy);
      const wantSpeed = vectorLength(body.velocityX, body.velocityY);
      if (realSpeed < wantSpeed - 0.15) {
        const slideBlend = 1 - Math.exp(-dt * (isOnIce ? 30 : 24));
        if (isOnIce && wantSpeed > 2.4 && realSpeed < wantSpeed * 0.4) {
          body.velocityX = realVx - (body.velocityX - realVx) * 0.35;
          body.velocityY = realVy - (body.velocityY - realVy) * 0.35;
          landingImpact(wantSpeed * 0.7);
        } else {
          body.velocityX += (realVx - body.velocityX) * slideBlend;
          body.velocityY += (realVy - body.velocityY) * slideBlend;
        }
      }
    }
  };
  /** true, если игрок начал подниматься на набережную */
  const climbFromIce = (hasInput) => {
    const stairs = findStairs(player.x, player.y, 5.2);
    if (stairs && hasInput) {
      startClimb(stairs, 1);
      return true;
    }
    if (step.edgeSpot || (body.jumpBuffer > 0 && !player.air)) {
      const climbSpot = findClimbSpot(player.x, player.y);
      if (climbSpot && body.jumpBuffer > 0) {
        body.jumpBuffer = 0;
        startClimb(climbSpot, 1);
        return true;
      }
      if (step.edgeSpot && !body.hasShownClimbHint) {
        body.hasShownClimbHint = 1;
        toast(jumpKeyName + ' — забраться на набережную');
      }
    }
    return false;
  };
  const jumpIfAsked = () => {
    if (body.jumpBuffer > 0 && !player.air) {
      body.jumpBuffer = 0;
      player.vy = 6.6;
      player.air = true;
      player.y3 = Math.max(player.y3, player.g + EYE_HEIGHT);
      body.bounceVelocity += 0.5;
    }
  };
  /** true, если игрок упал в воду */
  const fallOrStand = (dt) => {
    const standZ = player.g + EYE_HEIGHT;
    if (player.air || player.y3 > standZ + 0.36) {
      player.air = true;
      player.vy -= GRAVITY * dt;
      player.y3 += player.vy * dt;
      if (player.y3 <= standZ && player.vy <= 0) {
        landingImpact(-player.vy);
        hooks.player.land(-player.vy);
        player.y3 = standZ;
        player.vy = 0;
        player.air = false;
      } else if (
        !isOnIceAt(player.x, player.y) &&
        isWater(player.x, player.y) &&
        player.y3 - EYE_HEIGHT < getWaterLevel() + waveHeight(player.x, player.y) &&
        player.g < getWaterLevel()
      ) {
        swimming.fallIntoWater();
        return true;
      }
    } else {
      player.y3 = lerp(player.y3, standZ, Math.min(1, dt * 16));
      if (player.y3 < standZ - 0.6) {
        player.y3 = standZ - 0.6;
      }
      player.vy = 0;
    }
    return false;
  };
  return (dt, forwardInput, sideInput, isRunning, keys) => {
    const inputLength = Math.max(1, vectorLength(forwardInput, sideInput));
    forgetMotionAfterTeleport();
    if (body.climbTween) {
      stepClimb(dt);
      return;
    }
    const isOnIce = isFrozen() && !player.air && player.g < getWaterLevel() + 0.4;
    player.onIce = isOnIce;
    readJumpKey(dt, keys);
    if (player.swim) {
      const sinYaw = Math.sin(player.yaw);
      const cosYaw = Math.cos(player.yaw);
      swimming.swim(
        dt,
        (sinYaw * forwardInput + cosYaw * sideInput) / inputLength,
        (cosYaw * forwardInput - sinYaw * sideInput) / inputLength,
        isRunning,
      );
      return;
    }
    const hasInput = forwardInput || sideInput;
    accelerate(dt, forwardInput, sideInput, inputLength, isRunning, isOnIce);
    const prevX = player.x;
    const prevY = player.y;
    if (!moveInSubsteps(dt)) {
      return;
    }
    slideAlongObstacle(dt, prevX, prevY, isOnIce);
    if (isOnIce && climbFromIce(hasInput)) {
      return;
    }
    jumpIfAsked();
    if (fallOrStand(dt)) {
      return;
    }
    const movedSpeed = vectorLength(player.x - prevX, player.y - prevY) / (dt || 1);
    if (!player.air) {
      player.bob += hooks.player.cadence(Math.min(movedSpeed, isOnIce ? (hasInput ? 2.2 : 0) : 20)) * dt;
    }
    player.vx = body.velocityX;
    player.vy_ = body.velocityY;
    player.ry = player.y3 + stepCameraBob(dt, movedSpeed);
    if (body.dripTimer > 0 && (body.dripTimer -= dt) && Math.random() < dt * 22) {
      particles.emit(1, player.x, player.ry - 0.5 - Math.random(), -player.y, 0, 0, 0, 0.3, 0.018, 0.6, 9.8, 0.8, 0.85, 0.9, 0.6);
    }
    body.lastX = player.x;
    body.lastY = player.y;
  };
}

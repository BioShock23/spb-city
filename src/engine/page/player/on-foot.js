import { hooks } from '../../../game.js';
import { vectorLength } from '../../shared/math/vector-length.js';
import { iceCoverAt, waves } from '../water/waves.js';
import { getWakeHeight, setWakeBoats } from '../water/wake.js';
import { clamp, lerp } from '../../shared/math/scalar.js';

const { waveH: playerWaveHeight, flowAt: playerFlowAt } = waves;

const playerIceAt = (x, y) => (iceCoverAt ? iceCoverAt(x, y) : 1);

const jumpKeyName = globalThis.matchMedia?.('(pointer:coarse)').matches ? 'Кнопка прыжка' : 'Пробел';

/** ходьба, прыжки, лестницы, плавание и физика катера игрока */
export function createPlayerMovement(context) {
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
    inB: isInBuilding,
    toast,
    SN: sound,
    fx: particles,
    cur: getConditions,
    wl: getWaterLevel,
    mode: getMode,
    streetTp: unusedStreetTeleport,
  } = context;
  let bounceOffset = 0;
  let bounceVelocity = 0;
  let velocityX = 0;
  let velocityY = 0;
  let lastX = 1000000000;
  let lastY = 0;
  let cameraRoll = 0;
  let bobAmount = 0;
  let climbTween = null;
  let jumpBuffer = 0;
  let hasShownClimbHint = 0;
  let dripTimer = 0;
  let bumpTimer = 0;
  const flow = [0, 0];
  const collideResult = [0, 0, 0];
  const resolveParapets = (x, y, radius, feetZ, result) => {
    result[0] = -1;
    result[1] = x;
    result[2] = y;
    const tile = tiles.get(tileOf(x, y));
    const parapets = tile && tile.par;
    if (!parapets) {
      return result;
    }
    for (let i = 0; i < parapets.length; i += 8) {
      const ax = parapets[i];
      const ay = parapets[i + 1];
      const bx = parapets[i + 2];
      const by = parapets[i + 3];
      if (Math.min(ax, bx) > x + 1.2 || Math.max(ax, bx) < x - 1.2 || Math.min(ay, by) > y + 1.2 || Math.max(ay, by) < y - 1.2) {
        continue;
      }
      const dx = bx - ax;
      const dy = by - ay;
      const segmentLength = Math.sqrt(dx * dx + dy * dy);
      const along = ((x - ax) * dx + (y - ay) * dy) / segmentLength;
      if (along < -0.2 || along > segmentLength + 0.2) {
        continue;
      }
      const sideOffset = (x - ax) * parapets[i + 6] + (y - ay) * parapets[i + 7];
      const thickness = parapets[i + 4];
      const parapetTop = parapets[i + 5];
      if (!(sideOffset > radius || sideOffset < -thickness - radius)) {
        if (feetZ > parapetTop - 0.42) {
          if (sideOffset > -thickness - radius * 0.45 && sideOffset < radius * 0.45 && parapetTop > result[0]) {
            result[0] = parapetTop;
          }
        } else {
          const targetSide = sideOffset < -thickness / 2 ? -thickness - radius : radius;
          result[1] += parapets[i + 6] * (targetSide - sideOffset);
          result[2] += parapets[i + 7] * (targetSide - sideOffset);
          x = result[1];
          y = result[2];
        }
      }
    }
    return result;
  };
  const isFrozen = () => getConditions().win > 0.5 && getWaterLevel() < -1;
  const isOnIceAt = (x, y) => isFrozen() && playerIceAt(x, y) > 0.45;
  const pushOutOfHulls = (x, y, radius, result) => {
    result[1] = x;
    result[2] = y;
    for (const hull of context.hulls()) {
      const dx = x - hull[0];
      const dy = y - hull[1];
      const sinA = Math.sin(hull[2]);
      const cosA = Math.cos(hull[2]);
      const along = dx * sinA + dy * cosA;
      const lateral = dx * cosA - dy * sinA;
      const halfLength = hull[3] + radius;
      const halfWidth = hull[4] + radius;
      if (Math.abs(along) > halfLength || Math.abs(lateral) > halfWidth) {
        continue;
      }
      let outAlong = along;
      let outLateral = lateral;
      if (halfLength - Math.abs(along) < halfWidth - Math.abs(lateral)) {
        outAlong = along < 0 ? -halfLength : halfLength;
      } else {
        outLateral = lateral < 0 ? -halfWidth : halfWidth;
      }
      result[1] = x = hull[0] + sinA * outAlong + cosA * outLateral;
      result[2] = y = hull[1] + cosA * outAlong - sinA * outLateral;
    }
    return result;
  };
  const findStairs = (x, y, maxDistance) => {
    let best = null;
    let bestDistanceSq = maxDistance * maxDistance;
    for (const [offsetX, offsetY] of [
      [0, 0],
      [40, 0],
      [-40, 0],
      [0, 40],
      [0, -40],
    ]) {
      const tile = tiles.get(tileOf(x + offsetX, y + offsetY));
      const stairs = tile && tile.sta;
      if (stairs) {
        for (let i = 0; i < stairs.length; i += 4) {
          const distanceSq = (stairs[i] - x) ** 2 + (stairs[i + 1] - y) ** 2;
          if (distanceSq < bestDistanceSq) {
            bestDistanceSq = distanceSq;
            best = [stairs[i] - stairs[i + 2] * 3.2, stairs[i + 1] - stairs[i + 3] * 3.2, Math.sqrt(distanceSq), stairs[i], stairs[i + 1]];
          }
        }
      }
    }
    return best;
  };
  const findClimbSpot = (x, y) => {
    for (let radius = 1; radius < 4.4; radius += 0.6) {
      for (let i = 0; i < 16; i++) {
        const angle = i * 0.3927;
        const edgeX = x + Math.sin(angle) * radius;
        const edgeY = y + Math.cos(angle) * radius;
        if (!isWater(edgeX, edgeY)) {
          for (const step of [1.5, 1.1, 0.7]) {
            const landX = edgeX + Math.sin(angle) * step;
            const landY = edgeY + Math.cos(angle) * step;
            if (!isWater(landX, landY) && !isInBuilding(landX, landY) && groundAt(landX, landY, 1) !== null) {
              return [landX, landY];
            }
          }
        }
      }
    }
    return null;
  };
  const startClimb = (target, duration, targetGround) => {
    const ground = targetGround ?? groundAt(target[0], target[1], 30) ?? 0.15;
    climbTween = {
      t: 0,
      s: duration,
      x0: player.x,
      y0: player.y,
      z0: player.y3,
      x: target[0],
      y: target[1],
      z: ground + 1.72,
    };
    player.swim = 0;
    velocityX = velocityY = 0;
  };
  const landingImpact = (impactSpeed) => {
    if (!(impactSpeed < 2)) {
      bounceVelocity -= Math.min(3.2, impactSpeed * 0.3);
      if (sound.hit) {
        sound.hit(isFrozen() && player.g < 0 ? 'flap' : getConditions().win > 0.5 ? 'snow' : 'flap', Math.min(1, impactSpeed / 11));
      }
      if (getConditions().win > 0.5) {
        particles.emit(10, player.x, player.g + 0.05, -player.y, 0, 0.6, 0, 1.5, 0.09, 0.6, 3, 0.85, 0.88, 0.94, 0.5);
      }
      if (impactSpeed > 9) {
        player.shake = 0.25;
      }
    }
  };
  const stepCameraBob = (dt, speed) => {
    bounceVelocity += (-bounceOffset * 190 - bounceVelocity * 17) * dt;
    bounceOffset = clamp(bounceOffset + bounceVelocity * dt, -0.42, 0.2);
    const speedShare = Math.min(1, speed / 4.2);
    const bobSine = Math.sin(player.bob);
    bobAmount = lerp(bobAmount, player.air || player.swim ? 0 : speedShare, Math.min(1, dt * 6));
    const lateralVelocity = velocityX * Math.cos(player.yaw) - velocityY * Math.sin(player.yaw);
    cameraRoll = lerp(cameraRoll, clamp(lateralVelocity * 0.0026, -0.02, 0.02) + bobSine * 0.0022 * bobAmount, Math.min(1, dt * 7));
    player.roll = cameraRoll;
    player.dpt = bounceOffset * 0.16;
    return bounceOffset + Math.abs(bobSine) * (0.034 + 0.012 * Math.min(1, speed / 11)) * bobAmount;
  };
  function walk(dt, forwardInput, sideInput, isRunning, keys) {
    const sinYaw = Math.sin(player.yaw);
    const cosYaw = Math.cos(player.yaw);
    const inputLength = Math.max(1, vectorLength(forwardInput, sideInput));
    if (Math.abs(player.x - lastX) + Math.abs(player.y - lastY) > 1.5) {
      velocityX = velocityY = 0;
      climbTween = null;
      bounceOffset = bounceVelocity = 0;
      if (player.swim && !isWater(player.x, player.y)) {
        player.swim = 0;
      }
    }
    if (climbTween) {
      climbTween.t += dt / climbTween.s;
      const t = Math.min(1, climbTween.t);
      const eased = t * t * (3 - 2 * t);
      const riseShare = Math.min(1, t * 1.5);
      player.x = lerp(climbTween.x0, climbTween.x, Math.max(0, (t - 0.3) / 0.7) ** 1.4);
      player.y = lerp(climbTween.y0, climbTween.y, Math.max(0, (t - 0.3) / 0.7) ** 1.4);
      player.y3 = lerp(climbTween.z0, climbTween.z, riseShare * riseShare * (3 - 2 * riseShare)) + Math.sin(t * Math.PI) * 0.14;
      player.g = player.y3 - 1.72;
      player.ry = player.y3;
      player.roll = Math.sin(t * 9) * 0.018 * (1 - t);
      player.dpt = -0.12 * Math.sin(eased * Math.PI);
      if (t >= 1) {
        climbTween = null;
        player.vy = 0;
        player.air = false;
        bounceVelocity = -1;
      }
      lastX = player.x;
      lastY = player.y;
      player.vx = player.vy_ = 0;
      return;
    }
    const isOnIce = isFrozen() && !player.air && player.g < getWaterLevel() + 0.4;
    player.onIce = isOnIce;
    jumpBuffer -= dt;
    if ((keys.Space && !player.sp0) || player.jq) {
      jumpBuffer = 0.16;
      player.jq = 0;
    }
    player.sp0 = keys.Space;
    if (player.swim) {
      return swim(
        dt,
        (sinYaw * forwardInput + cosYaw * sideInput) / inputLength,
        (cosYaw * forwardInput - sinYaw * sideInput) / inputLength,
        isRunning,
      );
    }
    player.drag = Math.max(0, (player.drag || 0) - dt * 1.6);
    const speed = ((isRunning ? 11 * hooks.player.boost() : 4.2) * (1 - 0.55 * player.drag)) / inputLength;
    const wantVx = (sinYaw * forwardInput + cosYaw * sideInput) * speed;
    const wantVy = (cosYaw * forwardInput - sinYaw * sideInput) * speed;
    const hasInput = forwardInput || sideInput;
    const response = player.air ? 1.1 : isOnIce ? (hasInput ? 1.05 : 0.42) : hasInput ? 9.5 : 12;
    const blend = 1 - Math.exp(-dt * response);
    velocityX += (wantVx - velocityX) * blend;
    velocityY += (wantVy - velocityY) * blend;
    if (!hasInput && !isOnIce && Math.abs(velocityX) + Math.abs(velocityY) < 0.06) {
      velocityX = velocityY = 0;
    }
    const prevX = player.x;
    const prevY = player.y;
    const moveX = velocityX * dt;
    const moveY = velocityY * dt;
    const substeps = Math.ceil(vectorLength(moveX, moveY) / 0.25) || 1;
    const feetZ = player.y3 - 1.72;
    let edgeSpot = null;
    for (let i = 0; i < substeps; i++) {
      let [x, y] = pushFromWalls(
        ...getScenes().push(
          ...pushFromTrams(...pushFromCars(player.x, player.y, player.x + moveX / substeps, player.y + moveY / substeps)),
        ),
        0.38,
      );
      if (getMode() != 'walk') {
        return;
      }
      const scenes = context.things();
      if (scenes) {
        const pushed = scenes.push(x, y, feetZ);
        x = pushed[0];
        y = pushed[1];
      }
      if (feetZ < 0.2 && player.g < 0) {
        pushOutOfHulls(x, y, 0.4, collideResult);
        x = collideResult[1];
        y = collideResult[2];
      }
      resolveParapets(x, y, 0.32, feetZ, collideResult);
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
        edgeSpot = [x, y];
        break;
      }
      player.x = x;
      player.y = y;
      player.g = ground;
      player.pr = collideResult[0] > 0 && ground == collideResult[0] ? 1 : 0;
    }
    if (dt > 0) {
      const realVx = (player.x - prevX) / dt;
      const realVy = (player.y - prevY) / dt;
      const realSpeed = vectorLength(realVx, realVy);
      const wantSpeed = vectorLength(velocityX, velocityY);
      if (realSpeed < wantSpeed - 0.15) {
        const slideBlend = 1 - Math.exp(-dt * (isOnIce ? 30 : 24));
        if (isOnIce && wantSpeed > 2.4 && realSpeed < wantSpeed * 0.4) {
          velocityX = realVx - (velocityX - realVx) * 0.35;
          velocityY = realVy - (velocityY - realVy) * 0.35;
          landingImpact(wantSpeed * 0.7);
        } else {
          velocityX += (realVx - velocityX) * slideBlend;
          velocityY += (realVy - velocityY) * slideBlend;
        }
      }
    }
    if (isOnIce) {
      const stairs = findStairs(player.x, player.y, 5.2);
      if (stairs && hasInput) {
        return startClimb(stairs, 1);
      }
      if (edgeSpot || (jumpBuffer > 0 && !player.air)) {
        const climbSpot = findClimbSpot(player.x, player.y);
        if (climbSpot && jumpBuffer > 0) {
          jumpBuffer = 0;
          return startClimb(climbSpot, 1);
        }
        if (edgeSpot && !hasShownClimbHint) {
          hasShownClimbHint = 1;
          toast(jumpKeyName + ' — забраться на набережную');
        }
      }
    }
    if (jumpBuffer > 0 && !player.air) {
      jumpBuffer = 0;
      player.vy = 6.6;
      player.air = true;
      player.y3 = Math.max(player.y3, player.g + 1.72);
      bounceVelocity += 0.5;
    }
    const standZ = player.g + 1.72;
    if (player.air || player.y3 > standZ + 0.36) {
      player.air = true;
      player.vy -= 18 * dt;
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
        player.y3 - 1.72 < getWaterLevel() + playerWaveHeight(player.x, player.y) &&
        player.g < getWaterLevel()
      ) {
        return fallIntoWater();
      }
    } else {
      player.y3 = lerp(player.y3, standZ, Math.min(1, dt * 16));
      if (player.y3 < standZ - 0.6) {
        player.y3 = standZ - 0.6;
      }
      player.vy = 0;
    }
    const movedSpeed = vectorLength(player.x - prevX, player.y - prevY) / (dt || 1);
    if (!player.air) {
      player.bob += hooks.player.cadence(Math.min(movedSpeed, isOnIce ? (hasInput ? 2.2 : 0) : 20)) * dt;
    }
    player.vx = velocityX;
    player.vy_ = velocityY;
    player.ry = player.y3 + stepCameraBob(dt, movedSpeed);
    if (dripTimer > 0 && (dripTimer -= dt) && Math.random() < dt * 22) {
      particles.emit(1, player.x, player.ry - 0.5 - Math.random(), -player.y, 0, 0, 0, 0.3, 0.018, 0.6, 9.8, 0.8, 0.85, 0.9, 0.6);
    }
    lastX = player.x;
    lastY = player.y;
  }
  function fallIntoWater() {
    player.swim = 1;
    player.air = false;
    const fallSpeed = -player.vy;
    particles.splash(
      player.x + velocityX * 0.05,
      getWaterLevel() + playerWaveHeight(player.x, player.y),
      -player.y - velocityY * 0.05,
      Math.min(1.6, 0.5 + fallSpeed * 0.1),
    );
    if (sound.hit) {
      sound.hit('splash', 1);
    }
    player.vy = -Math.min(4.6, fallSpeed * 0.5);
    velocityX *= 0.35;
    velocityY *= 0.35;
    dripTimer = 6;
    lastX = player.x;
    lastY = player.y;
    bumpTimer = 0;
    const stairs = findStairs(player.x, player.y, 160);
    toast(
      isFrozen()
        ? 'Полынья. Плыви к краю льда. ' + jumpKeyName + ' — вылезти'
        : stairs
          ? 'Вода холодная. До спуска ' + Math.round(stairs[2]) + ' м. ' + jumpKeyName + ' у стенки — вылезти'
          : 'Вода холодная. Плыви к стенке. ' + jumpKeyName + ' — вылезти',
    );
  }
  function swim(dt, dirX, dirY, isFast) {
    if (isOnIceAt(player.x, player.y)) {
      toast('Вода замёрзла. Можно вставать');
      return startClimb([player.x, player.y], 0.8, getWaterLevel() + 0.05);
    }
    const surfaceZ = getWaterLevel() + playerWaveHeight(player.x, player.y) + getWakeHeight(player.x, player.y);
    playerFlowAt(player.x, player.y, flow);
    const speed = isFast ? 2.5 : 1.5;
    const blend = 1 - Math.exp(-dt * 1.5);
    velocityX += (dirX * speed + flow[0] * 0.45 - velocityX) * blend;
    velocityY += (dirY * speed + flow[1] * 0.45 - velocityY) * blend;
    const floatZ = surfaceZ + 0.3;
    const floatError = floatZ - player.y3;
    player.vy += (floatError * 13 - player.vy * 2.6) * dt;
    player.y3 += player.vy * dt;
    if (player.y3 < surfaceZ + 0.24) {
      player.y3 = surfaceZ + 0.24;
      player.vy = Math.max(0, player.vy);
    }
    pushOutOfHulls(player.x + velocityX * dt, player.y + velocityY * dt, 0.45, collideResult);
    const x = collideResult[1];
    const y = collideResult[2];
    const isIceAhead = isOnIceAt(x + velocityX * 0.25, y + velocityY * 0.25);
    const canMove = !isIceAhead && isWater(x + velocityX * 0.12, y + velocityY * 0.12) && !context.wet(x, y);
    if (isIceAhead && jumpBuffer > 0) {
      jumpBuffer = 0;
      const speed = vectorLength(velocityX, velocityY) || 1;
      toast('На льду. Лучше лечь и не шевелиться');
      return startClimb([x + (velocityX / speed) * 1.1, y + (velocityY / speed) * 1.1], 0.9, getWaterLevel() + 0.05);
    }
    if (canMove) {
      player.x = x;
      player.y = y;
      bumpTimer = Math.max(0, bumpTimer - dt);
    } else {
      velocityX *= -0.2;
      velocityY *= -0.2;
      bumpTimer = 1;
    }
    const inputLength = vectorLength(dirX, dirY);
    player.bob += dt * (inputLength > 0.1 ? 3.1 : 1.2);
    player.g = getWaterLevel();
    const bobSine = Math.sin(player.bob);
    player.ry = Math.max(surfaceZ + 0.23, player.y3 + bobSine * 0.035);
    player.roll = bobSine * (inputLength > 0.1 ? 0.028 : 0.012);
    player.dpt = Math.cos(player.bob * 2) * 0.012;
    player.vx = velocityX;
    player.vy_ = velocityY;
    const strokeIndex = Math.floor(player.bob / Math.PI);
    if (inputLength > 0.1 && strokeIndex != player.sq) {
      player.sq = strokeIndex;
      const cosYaw = Math.cos(player.yaw);
      const sinYaw = Math.sin(player.yaw);
      const handSide = strokeIndex & 1 ? 0.42 : -0.42;
      particles.emit(
        6,
        player.x + sinYaw * 0.7 + cosYaw * handSide,
        surfaceZ + 0.02,
        -(player.y + cosYaw * 0.7 - sinYaw * handSide),
        0,
        0.9,
        0,
        0.8,
        0.035,
        0.5,
        9.8,
        0.82,
        0.87,
        0.9,
        0.8,
      );
      if (sound.hit) {
        sound.hit('splash', 0.16);
      }
    }
    lastX = player.x;
    lastY = player.y;
    if (!isWater(player.x, player.y) && getWaterLevel() < 0) {
      player.swim = 0;
      return;
    }
    const stairs = findStairs(player.x, player.y, 4.6);
    if (stairs) {
      startClimb(stairs, 1.1);
      toast('Вот и гранитный спуск');
    } else if (jumpBuffer > 0) {
      jumpBuffer = 0;
      const climbSpot = findClimbSpot(player.x, player.y);
      if (climbSpot) {
        startClimb(climbSpot, 1.25);
      } else {
        player.vy += 1.1;
      }
    }
  }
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
  const waveSurfaceAt = (x, y) => getWaterLevel() + playerWaveHeight(x, y) + getWakeHeight(x, y);
  const BOAT_PROBES = [
    [3, 0],
    [-2.8, 0],
    [-0.3, 1.05],
    [-0.3, -1.05],
  ];
  const probeWasWet = [0, 0, 0, 0];
  function sailBoat(dt, speed, unusedInput, collisionSpeed, wakeSources) {
    setWakeBoats(wakeSources || []);
    const heading = player.boatYaw;
    const sinH = Math.sin(heading);
    const cosH = Math.cos(heading);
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
    boatState.x = player.x;
    boatState.w = player.y;
    let turnRate = heading - boatState.y;
    turnRate = Math.atan2(Math.sin(turnRate), Math.cos(turnRate)) / (dt || 1);
    boatState.y = heading;
    const SUBSTEPS = 2;
    const stepDt = dt / SUBSTEPS;
    const absSpeed = Math.abs(speed);
    const planing = clamp((absSpeed - 4) / 9, 0, 1);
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
          particles.splash(player.x + sinH * 2.4, getWaterLevel() + 0.1, -(player.y + cosH * 2.4), 0.35 + jumpVelocity * 0.1);
          if (sound.hit) {
            sound.hit('splash', 0.3 + jumpVelocity * 0.1);
          }
        }
      }
    }
    boatState.v0 = lerp(boatState.v0, speed, 1 - Math.exp(-dt * 1.6));
    if (slamSpeed > 1.3) {
      const slamStrength = Math.min(1, slamSpeed / 4);
      for (const side of [-1, 1]) {
        particles.emit(
          (10 + 16 * slamStrength) | 0,
          player.x + sinH * 2.2 + cosH * side,
          getWaterLevel() + 0.15,
          -(player.y + cosH * 2.2 - sinH * side),
          sinH * speed * 0.35 + cosH * side * 2.8,
          2.2 + 2.4 * slamStrength,
          -(cosH * speed * 0.35 - sinH * side * 2.8),
          1.5,
          0.07,
          0.8,
          9.8,
          0.82,
          0.87,
          0.9,
          0.8,
        );
      }
      if (sound.hit) {
        sound.hit('splash', 0.3 + 0.6 * slamStrength);
      }
      bounceVelocity -= slamSpeed * 0.35;
    }
    if (collisionSpeed > 1.6 && !(boatState.ht > 0)) {
      boatState.ht = 0.5;
      boatState.vp -= Math.min(0.9, collisionSpeed * 0.09);
      boatState.vr += (Math.random() < 0.5 ? -1 : 1) * Math.min(0.75, collisionSpeed * 0.11);
      particles.splash(player.x + sinH * 3.6, getWaterLevel() + 0.1, -(player.y + cosH * 3.6), Math.min(1.2, collisionSpeed * 0.09));
      if (sound.bump) {
        sound.bump(Math.min(1, collisionSpeed * 0.1));
      }
      player.shake = Math.min(0.6, collisionSpeed * 0.05);
    }
    boatState.ht = Math.max(0, (boatState.ht || 0) - dt);
    boatState.sp = (boatState.sp || 0) + dt * (absSpeed > 3 && probeWasWet[2] + probeWasWet[3] ? (absSpeed - 2) * 5.5 : 0);
    for (; boatState.sp > 1;) {
      boatState.sp--;
      const side = Math.random() < 0.5 + clamp(turnRate * 0.35, -0.3, 0.3) ? 1 : -1;
      const along = 1.9 - Math.random() * 1.3 + planing * -1;
      particles.emit(
        1,
        player.x + sinH * along + cosH * side * 1.02,
        getWaterLevel() + 0.12,
        -(player.y + cosH * along - sinH * side * 1.02),
        sinH * speed * 0.42 + cosH * side * (1.4 + absSpeed * 0.2),
        1 + absSpeed * 0.13,
        -(cosH * speed * 0.42 - sinH * side * (1.4 + absSpeed * 0.2)),
        0.8,
        0.05 + absSpeed * 0.003,
        0.65,
        9.8,
        0.82,
        0.87,
        0.9,
        0.75,
      );
      if (Math.random() < 0.3) {
        particles.emit(
          1,
          player.x - sinH * 3.8 + cosH * (Math.random() - 0.5),
          getWaterLevel() + 0.06,
          -(player.y - cosH * 3.8 - sinH * (Math.random() - 0.5)),
          -sinH * 0.4,
          0.5 + absSpeed * 0.05,
          cosH * 0.4,
          0.5,
          0.2,
          0.9,
          2.5,
          0.82,
          0.87,
          0.9,
          0.25,
        );
      }
    }
    bounceVelocity += (-bounceOffset * 190 - bounceVelocity * 17) * dt;
    bounceOffset = clamp(bounceOffset + bounceVelocity * dt, -0.42, 0.2);
    const cameraZ = boatState.z + 1.9 - boatState.p * 1.9;
    boatState.cz = boatState.cz && Math.abs(boatState.cz - cameraZ) < 2 ? lerp(boatState.cz, cameraZ, 1 - Math.exp(-dt * 14)) : cameraZ;
    player.ry = player.y3 = boatState.cz + bounceOffset * 0.6;
    player.roll = -boatState.r * 0.55;
    player.dpt = boatState.p * 0.5;
    player.vx = sinH * speed;
    player.vy_ = cosH * speed;
    lastX = 1000000000;
    const scenes = context.things();
    if (scenes) {
      const yaw = Math.PI - heading;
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
    }
  }
  return {
    walk,
    boat: sailBoat,
    B: boatState,
    RB: boatMatrix,
    ice: playerIceAt,
    wetH: waveSurfaceAt,
    get tw() {
      return climbTween;
    },
    stairs: findStairs,
  };
}

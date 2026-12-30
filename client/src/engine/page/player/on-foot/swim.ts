import { vectorLength } from '../../../shared/math/vector-length.ts';
import { getWakeHeight } from '../../water/wake.ts';
import { flowAt, waveHeight } from '../../water/waves.ts';
import { pushOutOfHulls } from './barriers.ts';
import { jumpKeyName } from './jump-key.ts';
import type { Flag } from '../../../shared/math/scalar.ts';
import type { BodyState, WorldContext } from '../on-foot.ts';
import type { Climbing } from './climb.ts';
import type { IceCover } from './ice-cover.ts';

/** падение в воду и плавание: течение, волна, гребки, выход на лёд, спуск или стенку */
export function createSwimming({ context, body, ice, climbing }: { context: WorldContext; body: BodyState; ice: IceCover; climbing: Climbing }) {
  const { player, water: isWater, toast, citySound: sound, particles, waterLevel: getWaterLevel } = context;
  const { isFrozen, isOnIceAt } = ice;
  const { findStairs, findClimbSpot, startClimb } = climbing;
  const flow = [0, 0];
  const collideResult = [0, 0, 0];
  const fallIntoWater = () => {
    player.swim = 1;
    player.air = false;
    const fallSpeed = -player.verticalSpeed;
    particles.splash(
      player.x + body.velocityX * 0.05,
      getWaterLevel() + waveHeight(player.x, player.y),
      -player.y - body.velocityY * 0.05,
      Math.min(1.6, 0.5 + fallSpeed * 0.1),
    );
    if (sound.hit) {
      sound.hit('splash', 1);
    }
    player.verticalSpeed = -Math.min(4.6, fallSpeed * 0.5);
    body.velocityX *= 0.35;
    body.velocityY *= 0.35;
    body.dripTimer = 6;
    body.lastX = player.x;
    body.lastY = player.y;
    body.bumpTimer = 0;
    const stairs = findStairs(player.x, player.y, 160);
    toast(
      isFrozen()
        ? 'Полынья. Плыви к краю льда. ' + jumpKeyName + ' — вылезти'
        : stairs
          ? 'Вода холодная. До спуска ' + Math.round(stairs[2]) + ' м. ' + jumpKeyName + ' у стенки — вылезти'
          : 'Вода холодная. Плыви к стенке. ' + jumpKeyName + ' — вылезти',
    );
  };
  const floatOnWave = (dt: number, surfaceZ: number, dirX: number, dirY: number, isFast: Flag) => {
    flowAt(player.x, player.y, flow);
    const speed = isFast ? 2.5 : 1.5;
    const blend = 1 - Math.exp(-dt * 1.5);
    body.velocityX += (dirX * speed + flow[0] * 0.45 - body.velocityX) * blend;
    body.velocityY += (dirY * speed + flow[1] * 0.45 - body.velocityY) * blend;
    const floatZ = surfaceZ + 0.3;
    const floatError = floatZ - player.eyeHeight;
    player.verticalSpeed += (floatError * 13 - player.verticalSpeed * 2.6) * dt;
    player.eyeHeight += player.verticalSpeed * dt;
    if (player.eyeHeight < surfaceZ + 0.24) {
      player.eyeHeight = surfaceZ + 0.24;
      player.verticalSpeed = Math.max(0, player.verticalSpeed);
    }
  };
  /** true, если игрок лёг на край льда */
  const moveOrBump = (dt: number) => {
    pushOutOfHulls(context.hulls(), player.x + body.velocityX * dt, player.y + body.velocityY * dt, 0.45, collideResult);
    const x = collideResult[1];
    const y = collideResult[2];
    const isIceAhead = isOnIceAt(x + body.velocityX * 0.25, y + body.velocityY * 0.25);
    const canMove = !isIceAhead && isWater(x + body.velocityX * 0.12, y + body.velocityY * 0.12) && !context.wet(x, y);
    if (isIceAhead && body.jumpBuffer > 0) {
      body.jumpBuffer = 0;
      const speed = vectorLength(body.velocityX, body.velocityY) || 1;
      toast('На льду. Лучше лечь и не шевелиться');
      startClimb([x + (body.velocityX / speed) * 1.1, y + (body.velocityY / speed) * 1.1], 0.9, getWaterLevel() + 0.05);
      return true;
    }
    if (canMove) {
      player.x = x;
      player.y = y;
      body.bumpTimer = Math.max(0, body.bumpTimer - dt);
    } else {
      body.velocityX *= -0.2;
      body.velocityY *= -0.2;
      body.bumpTimer = 1;
    }

    return false;
  };
  const splashStroke = (surfaceZ: number, inputLength: number) => {
    const strokeIndex = Math.floor(player.bobPhase / Math.PI);
    if (inputLength > 0.1 && strokeIndex != player.lastStroke) {
      player.lastStroke = strokeIndex;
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
  };
  const climbOut = () => {
    const stairs = findStairs(player.x, player.y, 4.6);
    if (stairs) {
      startClimb(stairs, 1.1);
      toast('Вот и гранитный спуск');
    } else if (body.jumpBuffer > 0) {
      body.jumpBuffer = 0;
      const climbSpot = findClimbSpot(player.x, player.y);
      if (climbSpot) {
        startClimb(climbSpot, 1.25);
      } else {
        player.verticalSpeed += 1.1;
      }
    }
  };
  const swim = (dt: number, dirX: number, dirY: number, isFast: Flag) => {
    if (isOnIceAt(player.x, player.y)) {
      toast('Вода замёрзла. Можно вставать');
      startClimb([player.x, player.y], 0.8, getWaterLevel() + 0.05);
      return;
    }
    const surfaceZ = getWaterLevel() + waveHeight(player.x, player.y) + getWakeHeight(player.x, player.y);

    floatOnWave(dt, surfaceZ, dirX, dirY, isFast);
    if (moveOrBump(dt)) {
      return;
    }
    const inputLength = vectorLength(dirX, dirY);
    player.bobPhase += dt * (inputLength > 0.1 ? 3.1 : 1.2);
    player.g = getWaterLevel();
    const bobSine = Math.sin(player.bobPhase);
    player.cameraHeight = Math.max(surfaceZ + 0.23, player.eyeHeight + bobSine * 0.035);
    player.roll = bobSine * (inputLength > 0.1 ? 0.028 : 0.012);
    player.pitchOffset = Math.cos(player.bobPhase * 2) * 0.012;
    player.velocityX = body.velocityX;
    player.velocityY = body.velocityY;

    splashStroke(surfaceZ, inputLength);
    body.lastX = player.x;
    body.lastY = player.y;
    if (!isWater(player.x, player.y) && getWaterLevel() < 0) {
      player.swim = 0;
      return;
    }

    climbOut();
  };
  return { fallIntoWater, swim };
}

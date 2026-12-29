import { vectorLength } from '../../../shared/math/vector-length.js';
import { clamp, lerp, wrapAngle } from '../../../shared/math/scalar.js';
import { flowAt, waveHeight } from '../../water/waves.js';
import { photoLook } from '../../camera/film-look.js';

/** кадр на сапборде: гребки, течение, берег, качка на волне, взгляд */
export function createPaddleStep({ host, hero, skating, ride, paddler, spots }) {
  const { pl: player } = host;
  const { isOpenArea, shoreNormal } = spots;
  const rider = hero;
  const shoreOut = [0, 0];
  const current = [0, 0];
  const frame = { sinHeading: 0, cosHeading: 0, speedAlong: 0, speedSide: 0, nextX: 0, nextY: 0 };
  let strokeCount = 0;
  const paddle = (delta, forward, turn, isSprinting) => {
    const isPaddling = Math.abs(forward) > 0.15 || Math.abs(turn) > 0.15;
    rider.push += ((isPaddling ? 1 : 0) - rider.push) * Math.min(1, delta * 4);
    if (isPaddling) {
      const cycleBefore = (rider.ph / (2 * Math.PI)) % 1;
      rider.ph += delta * (isSprinting ? 7.6 : 5.2) * (forward < -0.15 ? -1 : 1);
      if (rider.ph < 0) {
        rider.ph += 200 * Math.PI;
      }
      const cycle = (rider.ph / (2 * Math.PI)) % 1;
      if ((cycleBefore > 0.9 && cycle < 0.1) || (forward < -0.15 && cycleBefore < 0.1 && cycle > 0.9)) {
        strokeCount++;
        rider.sd = turn > 0.15 ? 1 : turn < -0.15 ? -1 : strokeCount % 4 == 0 ? -rider.sd : rider.sd;
      }
      const power = cycle < 0.52 ? Math.sin((cycle / 0.52) * Math.PI) : 0;
      frame.speedAlong += forward * (isSprinting ? 4.6 : 2.7) * power * delta;
      skating.w = (skating.w || 0) + turn * (1.9 + (isSprinting ? 0.8 : 0)) * power * delta;
      if ((cycleBefore < 0.05 && cycle >= 0.05) || (cycleBefore < 0.52 && cycle >= 0.52)) {
        host.stroke(rider.bx, rider.by, cycle < 0.3 ? 0.5 : 0.3);
      }
    }
  };
  const glideAndTurn = (delta, turn) => {
    skating.w = (skating.w || 0) * Math.exp(-delta * 1.5) + turn * delta * 0.35;
    const turnRate = skating.w;
    skating.h += turnRate * delta;
    player.yaw += turnRate * delta * 0.85;
    ride.lastYaw += turnRate * delta * 0.85;
    frame.speedAlong *= Math.exp(-delta * (0.32 + 0.06 * Math.abs(frame.speedAlong)));
    frame.speedSide *= Math.exp(-delta * 1.7);
    frame.sinHeading = Math.sin(skating.h);
    frame.cosHeading = Math.cos(skating.h);
    ride.velocityX = frame.sinHeading * frame.speedAlong + frame.cosHeading * frame.speedSide;
    ride.velocityY = frame.cosHeading * frame.speedAlong - frame.sinHeading * frame.speedSide;
  };
  const slideAlongShore = (delta) => {
    shoreNormal(frame.nextX, frame.nextY, shoreOut);
    const intoShore = ride.velocityX * shoreOut[0] + ride.velocityY * shoreOut[1];
    if (intoShore < 0) {
      if (-intoShore > 1.1 && ride.time > ride.nextWarningAt) {
        ride.nextWarningAt = ride.time + 1;
        host.bump(0.2);
        rider.wob = 1;
      }
      ride.velocityX -= shoreOut[0] * intoShore * 1.4;
      ride.velocityY -= shoreOut[1] * intoShore * 1.4;
    }
    const cross = frame.sinHeading * shoreOut[1] - frame.cosHeading * shoreOut[0];
    skating.w -=
      (Math.abs(cross) < 0.05 ? 0.05 : cross) *
      delta *
      2.2 *
      Math.sign(frame.sinHeading * shoreOut[0] + frame.cosHeading * shoreOut[1] || 1) *
      -1;
    frame.nextX = player.x + shoreOut[0] * delta * 0.9;
    frame.nextY = player.y + shoreOut[1] * delta * 0.9;
    if (!host.water(frame.nextX, frame.nextY)) {
      frame.nextX = player.x;
      frame.nextY = player.y;
    }
  };
  const rideWaves = (delta) => {
    const { nextX, nextY, sinHeading, cosHeading } = frame;
    const waterLevel = host.wl();
    const waveAt = (along, across) =>
      waveHeight(nextX + sinHeading * along + cosHeading * across, nextY + cosHeading * along - sinHeading * across) +
      host.wake(nextX + sinHeading * along + cosHeading * across, nextY + cosHeading * along - sinHeading * across);
    const front = waveAt(1.3, 0);
    const back = waveAt(-1.3, 0);
    const left = waveAt(0, 0.5);
    const right = waveAt(0, -0.5);
    const surface = waterLevel + (front + back + left + right) / 4 + 0.13;
    rider.z += Math.abs(rider.z - surface) > 1 ? surface - rider.z : (surface - rider.z) * Math.min(1, delta * 7);
    rider.pt += (clamp((front - back) / 2.6, -0.25, 0.25) - rider.pt) * Math.min(1, delta * 5);
    rider.wob *= Math.exp(-delta * 1.4);
    rider.b += (clamp(right - left, -0.2, 0.2) - rider.b) * Math.min(1, delta * 5) + rider.wob * Math.sin(ride.time * 9) * 0.02;
    rider.x = nextX;
    rider.y = nextY;
    rider.h = skating.h;
    rider.v = skating.v;
    rider.t = ride.time;
    rider.look = clamp(wrapAngle(skating.h - player.yaw) * -0.4, -0.5, 0.5) * 0;
    player.g = waterLevel;
    player.y3 = player.ry = lerp(player.ry, surface + 1.5, Math.abs(player.ry - surface - 1.5) > 2 ? 1 : Math.min(1, delta * 5));
  };
  const returnLookAhead = (delta) => {
    if (Math.abs(player.yaw - ride.lastYaw) > 0.0001) {
      ride.lookIdle = 0;
    } else {
      ride.lookIdle += delta;
    }
    if (ride.lookIdle > 2) {
      player.yaw += wrapAngle(skating.h - player.yaw) * Math.min(1, delta * 1.4);
      player.pitch += (-0.13 - player.pitch) * Math.min(1, delta * 0.8);
    }
    ride.lastYaw = player.yaw;
    photoLook.roll = 0;
  };
  return (delta, forward, turn, isSprinting) => {
    ride.time += delta;
    forward = clamp(forward, -1, 1);
    turn = clamp(turn, -1, 1);
    frame.sinHeading = Math.sin(skating.h);
    frame.cosHeading = Math.cos(skating.h);
    frame.speedAlong = ride.velocityX * frame.sinHeading + ride.velocityY * frame.cosHeading;
    frame.speedSide = ride.velocityX * frame.cosHeading - ride.velocityY * frame.sinHeading;
    paddle(delta, forward, turn, isSprinting);
    glideAndTurn(delta, turn);
    flowAt(player.x, player.y, current);
    frame.nextX = player.x + (ride.velocityX + current[0] * 0.35) * delta;
    frame.nextY = player.y + (ride.velocityY + current[1] * 0.35) * delta;
    const nose = [frame.nextX + frame.sinHeading * 1.5, frame.nextY + frame.cosHeading * 1.5];
    const tail = [frame.nextX - frame.sinHeading * 1.4, frame.nextY - frame.cosHeading * 1.4];
    if (!isOpenArea(frame.nextX, frame.nextY, 0.55) || !host.water(...nose) || !host.water(...tail)) {
      slideAlongShore(delta);
    }
    ride.distanceTravelled += vectorLength(frame.nextX - player.x, frame.nextY - player.y);
    player.x = frame.nextX;
    player.y = frame.nextY;
    skating.v = vectorLength(ride.velocityX, ride.velocityY);
    rideWaves(delta);
    paddler.animate(rider, delta);
    returnLookAhead(delta);
  };
}

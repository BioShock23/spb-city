import { vectorLength } from '../../../shared/math/vector-length.js';
import { clamp, wrapAngle } from '../../../shared/math/scalar.js';
import { photoLook } from '../../camera/film-look.js';
import { createSkateJump } from './skate-jump.js';
import { createSkateObstacles } from './skate-obstacles.js';

/** кадр катания на коньках: толчок, торможение, поворот, место на льду, взгляд */
export function createSkateStep({ host, hero, skating, ride, iceHeight, trails, spray, sound, shadows, spots, companions, animateSkater }) {
  const { pl: player } = host;
  const { emitSpray, updateSpray } = spray;
  const rider = hero;
  const frame = { sinHeading: 0, cosHeading: 0, speedAlong: 0, speedSide: 0, nextX: 0, nextY: 0, isFallen: false };
  const { takeOff, flyAndSpin } = createSkateJump({ host, hero, skating, ride, frame, iceHeight, spray, sound });
  const { bounceOffShore, avoidThinIce, pushOffCompanions } = createSkateObstacles({
    host,
    hero,
    ride,
    frame,
    iceHeight,
    spray,
    sound,
    spots,
    companions,
  });
  const pushForward = (delta, forward, isSprinting) => {
    const maxSpeed = isSprinting ? 13 : 8.5;
    if (forward > 0 && !frame.isFallen) {
      rider.ph += delta * (isSprinting ? 6.6 : 4.9);
      rider.push += (1 - rider.push) * Math.min(1, delta * 4);
      frame.speedAlong +=
        forward *
        (isSprinting ? 5.6 : 3.7) *
        (0.35 + 0.9 * Math.abs(Math.sin(rider.ph))) *
        Math.max(0, 1 - frame.speedAlong / maxSpeed) *
        delta;
    } else {
      rider.push *= Math.exp(-delta * 3);
    }
  };
  const brake = (delta, forward, turn) => {
    if (forward < 0 && !frame.isFallen) {
      if (frame.speedAlong > 0.4) {
        rider.sc = Math.min(1, rider.sc + delta * 6);
        frame.speedAlong -= Math.min(frame.speedAlong, (3.5 + rider.sc * 5.5) * -forward * delta);
        if (!rider.side) {
          rider.side = turn > 0 ? -1 : 1;
        }
        if (Math.random() < delta * 70) {
          emitSpray(
            (3 + frame.speedAlong * 0.7) | 0,
            player.x + frame.sinHeading * 0.2,
            -player.y - frame.cosHeading * 0.2,
            iceHeight.value,
            ride.velocityX * 0.75,
            -ride.velocityY * 0.75,
            0.8 + frame.speedAlong * 0.16,
            1.4,
          );
        }
      } else {
        rider.sc *= Math.exp(-delta * 7);
        frame.speedAlong += (forward * 1.8 - frame.speedAlong) * Math.min(1, delta * 1.6);
      }
    } else {
      rider.sc *= Math.exp(-delta * 7);
      if (rider.sc < 0.05) {
        rider.side = 0;
      }
    }
  };
  const turnAndLean = (delta, turn) => {
    frame.speedAlong -=
      Math.sign(frame.speedAlong) *
      Math.min(Math.abs(frame.speedAlong), (frame.isFallen ? 3.2 : 0.09 + 0.035 * Math.abs(frame.speedAlong)) * delta);
    const turnRate = frame.isFallen ? 0 : turn * Math.min(2.5, 10.5 / Math.max(3, Math.abs(frame.speedAlong)));
    skating.h += turnRate * delta;
    player.yaw += turnRate * delta * 0.85;
    ride.lastYaw += turnRate * delta * 0.85;
    const grip = Math.exp(-delta * 6);
    if (Math.abs(frame.speedSide) > 1.1 && Math.random() < delta * 40) {
      emitSpray(3, player.x, -player.y, iceHeight.value, ride.velocityX * 0.5, -ride.velocityY * 0.5, 0.9, 1);
    }
    frame.speedSide *= grip;
    frame.speedAlong -= Math.abs(turnRate) * Math.abs(frame.speedAlong) * 0.035 * delta;
    frame.sinHeading = Math.sin(skating.h);
    frame.cosHeading = Math.cos(skating.h);
    ride.velocityX = frame.sinHeading * frame.speedAlong + frame.cosHeading * frame.speedSide;
    ride.velocityY = frame.cosHeading * frame.speedAlong - frame.sinHeading * frame.speedSide;
    const lean = clamp(((turnRate * Math.abs(frame.speedAlong)) / 9.8) * 0.8, -0.62, 0.62) + rider.sc * rider.side * 0;
    rider.b += ((frame.isFallen ? 0 : lean) - rider.b) * Math.min(1, delta * 6);
  };
  const placeRider = (speed) => {
    ride.distanceTravelled += vectorLength(frame.nextX - player.x, frame.nextY - player.y);
    player.x = frame.nextX;
    player.y = frame.nextY;
    skating.v = speed;
    const ice = host.wl() + 0.05;
    iceHeight.value = ice + 0.012;
    player.g = ice;
    player.y3 = player.ry = ice + 1.55 + ride.jumpHeight * 0.7;
    rider.x = frame.nextX;
    rider.y = frame.nextY;
    rider.z = ice + ride.jumpHeight;
    rider.h = skating.h;
    rider.v = speed;
    rider.t = ride.time;
    rider.w = ride.spinSpeed;
  };
  const returnLookAhead = (delta, speed) => {
    if (Math.abs(player.yaw - ride.lastYaw) > 0.0001) {
      ride.lookIdle = 0;
    } else {
      ride.lookIdle += delta;
    }
    const desiredYaw = speed > 1 && frame.speedAlong > 0 ? Math.atan2(ride.velocityX, ride.velocityY) : skating.h;
    if (ride.lookIdle > 1.4) {
      player.yaw += wrapAngle(desiredYaw - player.yaw) * Math.min(1, delta * 2.4);
      player.pitch += (-0.1 - player.pitch) * Math.min(1, delta);
    }
    ride.lastYaw = player.yaw;
    ride.cameraRoll += (-rider.b * 0.14 - ride.cameraRoll) * Math.min(1, delta * 4);
    photoLook.roll = ride.cameraRoll;
  };
  return (delta, forward, turn, isSprinting, isJumpPressed) => {
    ride.time += delta;
    trails.clock.value = ride.time + 1;
    forward = clamp(forward, -1, 1);
    turn = clamp(turn, -1, 1);
    frame.sinHeading = Math.sin(skating.h);
    frame.cosHeading = Math.cos(skating.h);
    frame.speedAlong = ride.velocityX * frame.sinHeading + ride.velocityY * frame.cosHeading;
    frame.speedSide = ride.velocityX * frame.cosHeading - ride.velocityY * frame.sinHeading;
    ride.landingTimer -= delta;
    if (ride.landingTimer < 0 && (ride.landingState == 'land' || ride.landingState == 'fall')) {
      ride.landingState = '';
    }
    frame.isFallen = ride.landingState == 'fall';
    if (isJumpPressed && !ride.wasJumpPressed && !rider.air && !frame.isFallen) {
      takeOff();
    }
    ride.wasJumpPressed = isJumpPressed;
    if (rider.air) {
      flyAndSpin(delta, turn);
    } else {
      rider.sp *= Math.exp(-delta * 7);
      pushForward(delta, forward, isSprinting);
      brake(delta, forward, turn);
      turnAndLean(delta, turn);
    }
    const speed = vectorLength(ride.velocityX, ride.velocityY);
    frame.nextX = player.x + ride.velocityX * delta;
    frame.nextY = player.y + ride.velocityY * delta;
    if (!spots.isOpenArea(frame.nextX, frame.nextY)) {
      bounceOffShore(delta);
    }
    avoidThinIce();
    pushOffCompanions();
    placeRider(speed);
    animateSkater(rider, delta, rider.air ? 'air' : ride.landingState);
    trails.updateTrails(rider);
    companions.update(delta);
    updateSpray(delta);
    shadows.placeShadows(rider, companions.list);
    sound.setBladeSound(
      rider.air
        ? 0
        : clamp(
            0.006 + speed * 0.0035 + Math.abs(rider.b) * 0.05 + rider.sc * speed * 0.028 + rider.push * Math.abs(Math.sin(rider.ph)) * 0.03,
            0,
            0.16,
          ),
      1500 + speed * 110 + rider.sc * 1500,
    );
    returnLookAhead(delta, speed);
  };
}

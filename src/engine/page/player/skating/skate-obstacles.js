import { vectorLength } from '../../../shared/math/vector-length.js';

/** что останавливает на льду: гранитный берег, полынья, другие фигуристы */
export function createSkateObstacles({ host, hero, ride, frame, iceHeight, spray, sound, spots, companions }) {
  const { pl: player } = host;
  const { emitSpray } = spray;
  const { playThud } = sound;
  const { isSolidIce, isOpenArea, shoreNormal } = spots;
  const rider = hero;
  const shoreOut = [0, 0];
  const bounceOffShore = (delta) => {
    shoreNormal(player.x, player.y, shoreOut);
    const intoShore = ride.velocityX * shoreOut[0] + ride.velocityY * shoreOut[1];
    if (intoShore < 0) {
      ride.velocityX -= shoreOut[0] * intoShore * 1.3;
      ride.velocityY -= shoreOut[1] * intoShore * 1.3;
      if (-intoShore > 5.2 && !frame.isFallen && !rider.air) {
        ride.landingState = 'fall';
        ride.landingTimer = 1.6;
        ride.jumpStreak = 0;
        host.bump(0.5);
        playThud(0.35, 500);
        host.say('Гранит крепче. Вставай');
        emitSpray(26, frame.nextX, -frame.nextY, iceHeight.value, ride.velocityX * 0.4, -ride.velocityY * 0.4, 2, 2.4);
      } else if (-intoShore > 1.4) {
        host.bump(0.15);
        playThud(0.12, 600);
      }
    }
    frame.nextX = player.x + ride.velocityX * delta;
    frame.nextY = player.y + ride.velocityY * delta;
    if (!isOpenArea(frame.nextX, frame.nextY)) {
      const slideX = player.x + shoreOut[0] * delta * 1.5;
      const slideY = player.y + shoreOut[1] * delta * 1.5;
      if (host.water(slideX, slideY)) {
        frame.nextX = slideX;
        frame.nextY = slideY;
      } else {
        frame.nextX = player.x;
        frame.nextY = player.y;
      }
    }
  };
  const avoidThinIce = () => {
    if (!isSolidIce(frame.nextX, frame.nextY) && isSolidIce(player.x, player.y)) {
      ride.velocityX *= -0.35;
      ride.velocityY *= -0.35;
      frame.nextX = player.x;
      frame.nextY = player.y;
      if (ride.time > ride.nextWarningAt) {
        ride.nextWarningAt = ride.time + 4;
        host.say('Дальше полынья. Держись ближе к берегу');
      }
    }
  };
  const pushOffCompanions = () => {
    if (companions.list) {
      for (const companion of companions.list) {
        if (companion.m.userData.on && !rider.air) {
          const dx = frame.nextX - companion.x;
          const dy = frame.nextY - companion.y;
          const distance = vectorLength(dx, dy);
          if (distance < 0.75 && distance > 0.01) {
            frame.nextX += (dx / distance) * (0.75 - distance);
            frame.nextY += (dy / distance) * (0.75 - distance);
            ride.velocityX += (dx / distance) * 0.8;
            ride.velocityY += (dy / distance) * 0.8;
          }
        }
      }
    }
  };
  return { bounceOffShore, avoidThinIce, pushOffCompanions };
}

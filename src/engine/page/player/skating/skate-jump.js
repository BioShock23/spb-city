import { wrapAngle } from '../../../shared/math/scalar.js';

const JUMP_NAMES = ['', 'Тулуп', 'Двойной тулуп', 'Тройной тулуп', 'Четверной тулуп'];

/** прыжок на коньках: отрыв, вращение, приземление или падение */
export function createSkateJump({ host, hero, skating, ride, frame, iceHeight, spray, sound }) {
  const { pl: player } = host;
  const { emitSpray } = spray;
  const { playThud } = sound;
  const rider = hero;
  const takeOff = () => {
    rider.air = 1;
    ride.jumpSpeed = 4.7 + Math.min(0.7, Math.abs(frame.speedAlong) * 0.07);
    ride.jumpHeight = 0;
    ride.spinAngle = 0;
    ride.spinSpeed = 0;
    rider.sp = 0;
    playThud(0.12);
    emitSpray(8, player.x, -player.y, iceHeight.value, ride.velocityX * 0.3, -ride.velocityY * 0.3, 1.6, 1);
  };
  const land = () => {
    ride.jumpHeight = 0;
    rider.air = 0;
    const turns = Math.round(Math.abs(ride.spinAngle) / 2 / Math.PI);
    const underRotation = Math.abs(Math.abs(ride.spinAngle) - turns * 2 * Math.PI);
    rider.sp = wrapAngle(ride.spinAngle);
    ride.spinSpeed = 0;
    if (underRotation > 2.45) {
      ride.landingState = 'fall';
      ride.landingTimer = 1.5;
      ride.jumpStreak = 0;
      host.say('Недокрут! Вставай, лёд потерпит');
      playThud(0.3, 500);
    } else {
      ride.landingState = turns ? 'land' : '';
      ride.landingTimer = 0.75;
      playThud(0.16);
      if (turns) {
        ride.jumpStreak++;
        skating.jumps++;
        host.say(JUMP_NAMES[Math.min(4, turns)] + (ride.jumpStreak > 1 ? '. Подряд: ' + ride.jumpStreak : ''));
      }
    }
    emitSpray(10 + turns * 8, player.x, -player.y, iceHeight.value, ride.velocityX * 0.4, -ride.velocityY * 0.4, 1.8, 2.2);
  };
  const flyAndSpin = (delta, turn) => {
    ride.jumpHeight += ride.jumpSpeed * delta;
    ride.jumpSpeed -= 11 * delta;
    const targetSpin = Math.abs(turn) > 0.25 ? turn * 23 : 0;
    ride.spinSpeed += (targetSpin - ride.spinSpeed) * Math.min(1, delta * (targetSpin ? 9 : 3));
    ride.spinAngle += ride.spinSpeed * delta;
    if (!targetSpin && ride.jumpSpeed < 0) {
      const snappedAngle =
        Math.round(ride.spinAngle / 2 / Math.PI + (ride.spinSpeed > 0 ? 0.22 : ride.spinSpeed < 0 ? -0.22 : 0)) * 2 * Math.PI;
      ride.spinAngle += (snappedAngle - ride.spinAngle) * Math.min(1, delta * 9);
      ride.spinSpeed *= Math.exp(-delta * 9);
    }
    rider.sp = ride.spinAngle;
    if (ride.jumpHeight <= 0) {
      land();
    }
  };
  return { takeOff, flyAndSpin };
}

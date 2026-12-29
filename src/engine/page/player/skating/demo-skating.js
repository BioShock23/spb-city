import { vectorLength } from '../../../shared/math/vector-length.js';
import { lerp, wrapAngle } from '../../../shared/math/scalar.js';

/** фигуристы для ролика: герой катится перед камерой и прыгает, остальные вокруг */
export function createDemoSkating({
  host,
  hero,
  skating,
  ride,
  iceHeight,
  trails,
  spray,
  sound,
  shadows,
  companions,
  animateSkater,
  showEffects,
}) {
  const { pl: player } = host;
  const { emitSpray, updateSpray } = spray;
  const { playThud } = sound;
  const switchDemo = (isOn) => {
    ride.isDemo = isOn;
    if (isOn) {
      companions.create();
      ride.time = 0;
      companions.list.forEach((companion, i) => {
        companion.x = 1000000000;
        companion.home = i;
        companion.wt = 0;
        companion.m.userData.on = false;
      });
      hero.m.userData.on = false;
      hero.air = 0;
    } else if (!skating.on) {
      companions.hide();
      hero.m.userData.on = false;
      showEffects(false);
    }
  };
  const animateDemoRider = (delta) => {
    const rider = hero;
    const yaw = player.yaw;
    const sinYaw = Math.sin(yaw);
    const cosYaw = Math.cos(yaw);
    const ahead = 5.6 + 0.5 * Math.sin(ride.time * 0.6);
    const weave = 0.9 * Math.sin(ride.time * 1.25 + 0.4);
    const x = player.x + sinYaw * ahead + cosYaw * weave;
    const y = player.y + cosYaw * ahead - sinYaw * weave;
    const isContinuous = rider.m.userData.on && vectorLength(x - rider.x, y - rider.y) < 3;
    const velocityX = isContinuous ? (x - rider.x) / delta : sinYaw * 5;
    const velocityY = isContinuous ? (y - rider.y) / delta : cosYaw * 5;
    const jumpT = (ride.time - 4.1) / 0.92;
    rider.v += (Math.min(9, vectorLength(velocityX, velocityY)) - rider.v) * Math.min(1, delta * 4);
    const heading = Math.atan2(velocityX, velocityY);
    if (isContinuous) {
      rider.h += wrapAngle(heading - rider.h) * Math.min(1, delta * 3);
    } else {
      rider.h = yaw;
      rider.v = 5;
      rider.lf = null;
      rider.push = 1;
    }
    rider.x = x;
    rider.y = y;
    rider.t = ride.time;
    rider.b += (0.3 * Math.sin(ride.time * 1.25 + 0.4) - rider.b) * Math.min(1, delta * 4);
    const wasAir = rider.air;
    rider.air = jumpT > 0 && jumpT < 1 ? 1 : 0;
    if (wasAir != rider.air) {
      emitSpray(16, x, -y, iceHeight.value, velocityX * 0.4, -velocityY * 0.4, 1.8, 2);
      playThud(0.12);
    }
    const jumpHeight = rider.air ? 4 * 0.95 * jumpT * (1 - jumpT) : 0;
    rider.sp = rider.air ? -jumpT * jumpT * (3 - 2 * jumpT) * 6 * Math.PI : 0;
    rider.w = rider.air ? 14 : 0;
    rider.z = host.wl() + 0.05 + jumpHeight;
    if (!rider.air) {
      rider.ph += delta * 4.6;
    }
    rider.push = lerp(rider.push, jumpT >= 1 && jumpT < 1.9 ? 0 : 1, Math.min(1, delta * 5));
    rider.m.userData.on = true;
    animateSkater(rider, delta, rider.air ? 'air' : jumpT >= 1 && jumpT < 1.9 ? 'land' : '');
    trails.updateTrails(rider);
  };
  const tick = (delta) => {
    if (ride.isDemo) {
      delta = Math.min(delta, 0.05);
      ride.time += delta;
      trails.clock.value += delta;
      iceHeight.value = host.wl() + 0.062;
      skating.h = player.yaw;
      animateDemoRider(delta);
      companions.update(delta);
      updateSpray(delta);
      shadows.placeShadows(hero, companions.list);
      showEffects(true);
    }
  };
  return { switchDemo, tick };
}

import { cityEnabled } from '../../../shared/driving/enabled.js';
import { followRoad } from '../../../shared/driving/road-surface.js';
import { hooks } from '../../../../game.js';
import { clamp } from '../../../shared/math/scalar.js';

/** кузов на подвеске: высота и уклон дороги, стыки и рельсы, качание */
export function createSuspension({ game, car, driving, motion, sound }) {
  const carState = car.D;
  const followGround = (dt) => {
    if (cityEnabled && carState.vehicleProfile) return followRoad(carState, carState.vehicleProfile, game.ground);
    const ground = game.ground(carState.x, carState.y, carState.g + 0.6);
    const groundFront = game.ground(carState.x + motion.sinHeading * 1.21, carState.y + motion.cosHeading * 1.21, carState.g + 0.6);
    const groundRear = game.ground(carState.x - motion.sinHeading * 1.21, carState.y - motion.cosHeading * 1.21, carState.g + 0.6);
    if (ground !== null) {
      const rise = ground - carState.g;
      carState.g += Math.abs(rise) > 1.5 ? rise : rise * Math.min(1, dt * 12);
      if (groundFront !== null && groundRear !== null && Math.abs(groundFront - groundRear) < 0.9) {
        carState.sp += (clamp(Math.atan((groundFront - groundRear) / 2.42), -0.15, 0.15) - carState.sp) * Math.min(1, dt * 6);
      }
    }
  };
  const feelRoadBumps = (speed) => {
    const bumpCell = Math.floor(carState.x / 2.6) * 7919 + Math.floor(carState.y / 2.6);
    if (bumpCell !== driving.lastBumpCell) {
      const noise = Math.abs(Math.sin(bumpCell * 12.9898) * 43758.5453) % 1;
      const bumpStrength = Math.min(1, speed / 12);
      const isOnTracks = game.onT(carState.x, carState.y);
      if (driving.lastBumpCell && speed > 1 && (isOnTracks || (!cityEnabled && noise < 0.3))) {
        carState.hv -= (isOnTracks ? 0.3 : 0.16) * bumpStrength;
        carState.rv += (((noise * 37) % 1) - 0.5) * (isOnTracks ? 0.3 : 0.16) * bumpStrength;
        carState.pv += (((noise * 91) % 1) - 0.5) * 0.14 * bumpStrength;
        if (isOnTracks) {
          sound.playBumpThud(bumpStrength * 0.5);
        }
      }
      driving.lastBumpCell = bumpCell;
    }
  };
  const swingBody = (dt) => {
    for (let i = 0; i < 3; i++) {
      const step = dt / 3;
      carState.pv += ((clamp(hooks.car.bodyPitch, -0.09, 0.09) - carState.p) * 95 - carState.pv * 9) * step;
      carState.p += carState.pv * step;
      carState.rv += ((clamp(hooks.car.bodyRoll, -0.17, 0.17) - carState.r) * 80 - carState.rv * 8) * step;
      carState.r += carState.rv * step;
      carState.hv += (-carState.h * 170 - carState.hv * 11) * step;
      carState.h = clamp(carState.h + carState.hv * step, -0.06, 0.05);
    }
  };
  return { followGround, feelRoadBumps, swingBody };
}

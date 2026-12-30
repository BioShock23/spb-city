import { clamp } from '../../../shared/math/scalar.ts';
import type { WorldContext } from '../on-foot.ts';
import type { BoatState, HullMotion } from './boat-hull.ts';

/** брызги катера: прыжок с волны, удар днищем, столкновение, вода из-под бортов */
export function createBoatSpray({
  context,
  boatState,
  hull,
  probeWasWet,
}: {
  context: WorldContext;
  boatState: BoatState;
  hull: HullMotion;
  probeWasWet: number[];
}) {
  const { player, citySound: sound, particles, waterLevel: getWaterLevel } = context;
  const splashJump = (jumpVelocity: number) => {
    const { sinH, cosH } = hull;
    particles.splash(player.x + sinH * 2.4, getWaterLevel() + 0.1, -(player.y + cosH * 2.4), 0.35 + jumpVelocity * 0.1);
    if (sound.hit) {
      sound.hit('splash', 0.3 + jumpVelocity * 0.1);
    }
  };
  const splashSlam = (slamSpeed: number) => {
    const { sinH, cosH, speed } = hull;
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
  };
  const splashHit = (collisionSpeed: number) => {
    const { sinH, cosH } = hull;
    particles.splash(player.x + sinH * 3.6, getWaterLevel() + 0.1, -(player.y + cosH * 3.6), Math.min(1.2, collisionSpeed * 0.09));
    if (sound.bump) {
      sound.bump(Math.min(1, collisionSpeed * 0.1));
    }
  };
  const sprayFromSides = (dt: number) => {
    const { sinH, cosH, speed, absSpeed, planing, turnRate } = hull;
    boatState.pendingSpray =
      (boatState.pendingSpray || 0) + dt * (absSpeed > 3 && probeWasWet[2] + probeWasWet[3] ? (absSpeed - 2) * 5.5 : 0);
    for (; boatState.pendingSpray > 1;) {
      boatState.pendingSpray--;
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
  };
  return { splashJump, splashSlam, splashHit, sprayFromSides };
}

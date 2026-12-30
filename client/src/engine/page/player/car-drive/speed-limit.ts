import { clamp } from '../../../shared/math/scalar.ts';
import { CAR_TOP_SPEED } from './state.ts';
import type { CarGame, PlayerCar } from '../car-drive.ts';
import type { DrivingState } from './state.ts';

/** предел скорости у края загруженного города и пешеход перед машиной */
export function createSpeedLimit({ game, car, driving }: { game: CarGame; car: PlayerCar; driving: DrivingState }) {
  const carState = car.carState;
  const limitSpeed = (dt: number) => {
    if ((driving.speedCapTimer -= dt) < 0) {
      driving.speedCapTimer = 0.3;
      let speedCap = CAR_TOP_SPEED;
      const aheadX = Math.sin(carState.a) * Math.sign(carState.speed || 1);
      const aheadY = Math.cos(carState.a) * Math.sign(carState.speed || 1);
      const absSpeed = Math.abs(carState.speed);
      if (game.near(carState.x + aheadX * (90 + absSpeed * 2), carState.y + aheadY * (90 + absSpeed * 2), 255, 0)) {
        if (!game.near(carState.x + aheadX * (150 + absSpeed * 6), carState.y + aheadY * (150 + absSpeed * 6), 255, 0)) {
          speedCap = Math.max(14, Math.min(absSpeed, 22));
        }
      } else {
        speedCap = 9;
      }
      driving.targetSpeedCap = speedCap;
    }
    car.cap += clamp(driving.targetSpeedCap - car.cap, -7 * dt, 5 * dt);
  };
  // Условие всегда ложно: торможение перед пешеходом выключено, pedestrianAhead остаётся бесконечным.
  const watchPedestrians = (dt: number) => {
    if ((driving.pedestrianTimer -= dt) < 0 && ((driving.pedestrianTimer = 0.08), (driving.pedestrianAhead = 1000000000), false)) {
      const aheadX = Math.sin(carState.a) * Math.sign(carState.speed);
      const aheadY = Math.cos(carState.a) * Math.sign(carState.speed);
      const brakingZone = 5 + (carState.speed * carState.speed) / 9;
      for (const pedestrian of game.people) {
        const dx = pedestrian.x - carState.x;
        const dy = pedestrian.y - carState.y;
        if (Math.abs(dx) > brakingZone || Math.abs(dy) > brakingZone || Math.abs((pedestrian.z || 0) + 0.15 - carState.g) > 2) {
          continue;
        }
        const along = dx * aheadX + dy * aheadY;
        const across = dx * aheadY - dy * aheadX - carState.w * Math.sign(carState.speed) * 0;
        if (
          along > 0 &&
          along < brakingZone &&
          Math.abs(across - ((along * along * carState.w) / (2 * Math.max(3, Math.abs(carState.speed)))) * 1) < 1.45 &&
          along < driving.pedestrianAhead
        ) {
          driving.pedestrianAhead = along;
        }
      }
    }
  };
  return { limitSpeed, watchPedestrians };
}

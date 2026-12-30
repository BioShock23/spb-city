import { vectorLength } from '../../../shared/math/vector-length.ts';
import { clamp } from '../../../shared/math/scalar.ts';
import type { PlayerCar } from '../car-drive.ts';
import type { BodyMotion } from './body-contact.ts';
import type { BodyFit } from './body-fit.ts';
import type { DrivingState } from './state.ts';

/** не даёт колёсам сойти с обрыва: сдвигает кузов или возвращает на последнее свободное место */
export function createEdgeGuard({ car, driving, motion, bodyFit: fit }: { car: PlayerCar; driving: DrivingState; motion: BodyMotion; bodyFit: BodyFit }) {
  const { isDropOrStep, isWheelOverEdge } = fit;
  const carState = car.carState;
  /** сдвигает машину от обрыва туда, где земля ровная */
  const slideOffEdge = () => {
    let escapeX = 0;
    let escapeY = 0;
    for (let i = 0; i < 12; i++) {
      const angle = (i * Math.PI) / 6;
      const sinAngle = Math.sin(angle);
      const cosAngle = Math.cos(angle);
      const groundSign = isDropOrStep(carState.x + sinAngle * 2.3, carState.y + cosAngle * 2.3, carState.g) ? -1 : 1;
      escapeX += sinAngle * groundSign;
      escapeY += cosAngle * groundSign;
    }
    const escapeLength = vectorLength(escapeX, escapeY);
    let isFreed = false;
    if (escapeLength > 0.5) {
      escapeX /= escapeLength;
      escapeY /= escapeLength;
      for (const nudge of [0.05, 0.12, 0.25, 0.45]) {
        if (!isFreed && !isWheelOverEdge(carState.x + escapeX * nudge, carState.y + escapeY * nudge, carState.a, carState.g)) {
          carState.x += escapeX * nudge;
          carState.y += escapeY * nudge;
          isFreed = true;
        }
      }
      if (isFreed) {
        motion.velocityX = motion.sinHeading * carState.speed + motion.cosHeading * carState.sideSpeed;
        motion.velocityY = motion.cosHeading * carState.speed - motion.sinHeading * carState.sideSpeed;
        const normalSpeed = motion.velocityX * escapeX + motion.velocityY * escapeY;
        if (normalSpeed < 0) {
          motion.impact = Math.max(motion.impact, -normalSpeed);
          motion.velocityX -= escapeX * normalSpeed * 1.05;
          motion.velocityY -= escapeY * normalSpeed * 1.05;
          const crossHeading = motion.sinHeading * escapeY - motion.cosHeading * escapeX;
          const dotHeading = motion.sinHeading * escapeX + motion.cosHeading * escapeY;
          if (Math.abs(dotHeading) < 0.97) {
            carState.a += clamp(-crossHeading * Math.sign(carState.speed || 1) * 0.02, -0.03, 0.03);
          }
        }
        carState.speed = motion.velocityX * Math.sin(carState.a) + motion.velocityY * Math.cos(carState.a);
        carState.sideSpeed = motion.velocityX * Math.cos(carState.a) - motion.velocityY * Math.sin(carState.a);
      }
    }
    return isFreed;
  };
  const returnToSafeSpot = () => {
    carState.x = driving.safeX;
    carState.y = driving.safeY;
    carState.a = driving.safeHeading;
    carState.g = driving.safeGround;
    motion.impact = Math.max(motion.impact, Math.abs(carState.speed));
    carState.speed *= -0.15;
    carState.sideSpeed = 0;
  };
  const rememberSafeSpot = () => {
    driving.safeDistance += vectorLength(carState.x - driving.safeX, carState.y - driving.safeY);
    driving.safeX = carState.x;
    driving.safeY = carState.y;
    driving.safeHeading = carState.a;
    driving.safeGround = carState.g;
  };
  const keepOffEdges = () => {
    if (isWheelOverEdge(carState.x, carState.y, carState.a, carState.g)) {
      motion.contactKind = motion.contactKind || 1;
      if (!slideOffEdge()) {
        returnToSafeSpot();
      }
    } else if (!motion.contactKind) {
      rememberSafeSpot();
    }
  };
  return keepOffEdges;
}

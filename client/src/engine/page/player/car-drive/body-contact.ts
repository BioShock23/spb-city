import { hooks } from '../../../../game.ts';
import { clamp } from '../../../shared/math/scalar.ts';
import { bodyProbes } from './body-fit.ts';
import { pushCircleOut } from './contacts.ts';
import type { CarGame, PlayerCar } from '../car-drive.ts';
import type { Contacts } from './contacts.ts';
import type { GatherCollision } from './gather-collision.ts';

/** движение кузова за кадр: направление, скорость по осям, удар и где кадр начался */
export interface BodyMotion {
  sinHeading: number;
  cosHeading: number;
  velocityX: number;
  velocityY: number;
  contactKind: number;
  impact: number;
  startX: number;
  startY: number;
}

/** движение кузова за кадр с ударами о стены и машины; скорость и удар кадра лежат в motion */
export function createBodyContact({ game, car, contacts, motion, gatherCollision }: {
  game: CarGame;
  car: PlayerCar;
  contacts: Contacts;
  motion: BodyMotion;
  gatherCollision: GatherCollision;
}) {
  const carState = car.carState;
  const pressProbe = (probe: readonly number[]) => {
    const probeAlong = probe[0];
    const contact = pushCircleOut(
      contacts,
      carState.x + motion.sinHeading * probeAlong + motion.cosHeading * probe[1],
      carState.y + motion.cosHeading * probeAlong - motion.sinHeading * probe[1],
      probe[2],
    );
    if (!contact) {
      return;
    }
    motion.contactKind = contact;
    let pushLength = Math.sqrt(contacts.pushX * contacts.pushX + contacts.pushY * contacts.pushY);
    if (pushLength < 0.00001) {
      return;
    }
    const normalX = contacts.pushX / pushLength;
    const normalY = contacts.pushY / pushLength;
    pushLength = Math.min(pushLength, 0.45);
    carState.x += normalX * pushLength;
    carState.y += normalY * pushLength;
    const lateralNormal = normalX * motion.cosHeading - normalY * motion.sinHeading;
    carState.a += clamp(lateralNormal * pushLength * probeAlong * 0.32, -0.06, 0.06);
    const normalSpeed = motion.velocityX * normalX + motion.velocityY * normalY;
    const strikeResult =
      contact == 2 && contacts.hitOwner
        ? hooks.crash.strike(
            carState,
            contacts.hitOwner,
            motion.velocityX,
            motion.velocityY,
            normalX,
            normalY,
            carState.x + motion.sinHeading * probeAlong + motion.cosHeading * probe[1] - normalX * probe[2],
            carState.y + motion.cosHeading * probeAlong - motion.sinHeading * probe[1] - normalY * probe[2],
          )
        : null;
    if (strikeResult) {
      motion.velocityX = strikeResult[0];
      motion.velocityY = strikeResult[1];
      motion.impact = Math.max(motion.impact, strikeResult[2]);
    } else if (normalSpeed < 0) {
      motion.impact = Math.max(motion.impact, -normalSpeed);
      motion.velocityX -= normalX * normalSpeed * 1.12;
      motion.velocityY -= normalY * normalSpeed * 1.12;
      const damping = 1 - Math.min(0.5, -normalSpeed * 0.03);
      motion.velocityX *= damping;
      motion.velocityY *= damping;
      if (contact == 2 && contacts.hitOwner && contacts.hitOwner.speed! < 3) {
        contacts.hitOwner.isJolted = 1;
      }
    }
    motion.sinHeading = Math.sin(carState.a);
    motion.cosHeading = Math.cos(carState.a);
    carState.speed = motion.velocityX * motion.sinHeading + motion.velocityY * motion.cosHeading;
    carState.sideSpeed = motion.velocityX * motion.cosHeading - motion.velocityY * motion.sinHeading;
  };
  const loseSpeedAtWall = (dt: number) => {
    if (motion.contactKind == 1 && dt > 0) {
      const actualSpeed = ((carState.x - motion.startX) * motion.sinHeading + (carState.y - motion.startY) * motion.cosHeading) / dt;
      if (Math.abs(carState.speed) > Math.abs(actualSpeed) + 0.3) {
        carState.speed += (actualSpeed - carState.speed) * Math.min(1, dt * 8);
      }
    }
  };
  const moveThroughObstacles = (dt: number) => {
    motion.sinHeading = Math.sin(carState.a);
    motion.cosHeading = Math.cos(carState.a);
    const travel = Math.abs(carState.speed) * dt + Math.abs(carState.sideSpeed) * dt;
    const substeps = Math.min(8, Math.ceil(travel / 0.35) || 1);
    gatherCollision(carState.x, carState.y, carState.g, 4.5 + travel);
    motion.contactKind = 0;
    motion.impact = 0;
    motion.startX = carState.x;
    motion.startY = carState.y;
    for (let s = 0; s < substeps; s++) {
      motion.velocityX = motion.sinHeading * carState.speed + motion.cosHeading * carState.sideSpeed;
      motion.velocityY = motion.cosHeading * carState.speed - motion.sinHeading * carState.sideSpeed;
      carState.x += (motion.velocityX * dt) / substeps;
      carState.y += (motion.velocityY * dt) / substeps;
      for (let probeIndex = 0; probeIndex < 11; probeIndex++) {
        pressProbe(bodyProbes[probeIndex]);
      }
    }
    loseSpeedAtWall(dt);
  };
  const feelImpact = (previousSpeed: number) => {
    if (motion.impact > 1.2) {
      car.hits++;
      game.bump(Math.min(1, motion.impact / 13));
      hooks.crash.crunch(carState.x, carState.y, motion.impact);
      carState.pitchSpeed += motion.impact * 0.05 * Math.sign(previousSpeed);
      carState.heaveSpeed -= motion.impact * 0.03;
      if (motion.contactKind == 2 && contacts.hitOwner && !contacts.hitOwner.cell && !contacts.hitOwner.body) {
        game.honk(0.8);
      }
    }
  };
  return { moveThroughObstacles, feelImpact };
}

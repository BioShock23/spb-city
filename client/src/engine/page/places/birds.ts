import { vectorLength } from '../../shared/math/vector-length.ts';
import { createBirdFlight } from './birds/bird-flight.ts';
import { createBirdPose } from './birds/bird-pose.ts';
import { createBirds, createFlocks } from './birds/create-birds.ts';
import { createFlockAlarm, startleBird } from './birds/flock-alarm.ts';
import { createLandingSpots } from './birds/landing-spots.ts';
import { createSeating } from './birds/seating.ts';
import type { PhysicsWorld } from '../math/rigid-body/create-physics-world.ts';
import type { RigidBody } from '../math/rigid-body/rigid-body.ts';
import type { WorldContext } from '../player/on-foot.ts';
import type { PlayImpact } from '../props/loose-bodies/create-loose-props/physics-environment.ts';
import type { HideSlot, SetSlotTransform } from '../props/loose-bodies/create-loose-props/slot-mesh.ts';
import type { Flock } from './birds/create-birds.ts';

export { buildBirdProtos } from './birds/bird-protos.ts';

const flockSize = (flock: Flock, isRich: boolean) => (flock.g ? (isRich ? 10 : 4) : isRich ? 24 : 10);

/** Что птицам нужно сверх общего окружения: слоты общей сетки, предметы и дороги. */
export interface BirdContext extends WorldContext {
  bone: SetSlotTransform;
  hide: HideSlot;
  physics: PhysicsWorld;
  bods: RigidBody[];
  onRoad: (x: number, y: number) => boolean;
  /** первые слоты птиц: полный набор и упрощённый */
  at: (number | undefined)[];
  playImpact: PlayImpact;
}

/** стаи голубей и чаек: посадка, испуг, полёт, крылья */
export function createBirdFlocks({
  player,
  city,
  tileSize,
  tileOf,
  tiles,
  cars,
  still: unusedStill,
  getConditions,
  waterLevel: getWaterLevel,
  qualityLevel: getQuality,
  ground: groundAt,
  water: isWater,
  onRoad: isOnRoad,
  isInsideBuilding: isInBuilding,
  citySound: sound,
  particles: unusedFx,
  bone: setBone,
  hide: hideBone,
  bods: bodies,
  at: firstSlots,
  mode: getMode,
  pan: panAt,
}: BirdContext) {
  const birds = createBirds(firstSlots);
  const flocks = createFlocks();
  let clock = 0;
  const { findLedge, placeFlock } = createLandingSpots({ player, city, tileOf, tiles, isInBuilding, groundAt, isWater, isOnRoad });
  const updateBird = createBirdFlight({ poseBird: createBirdPose({ setBone }), isInBuilding });
  const scareFlock = createFlockAlarm({ birds, player, bodies, cars, sound, panAt });
  const { settleBird, aimAtSeat } = createSeating({ groundAt });
  const hideFlock = (flock: Flock) => {
    flock.on = false;
    for (const bird of birds) {
      if (bird.g == flock.g) {
        bird.on = false;
        hideBone(bird.firstBone);
        hideBone(bird.firstBone + 1);
        hideBone(bird.firstBone + 2);
      }
    }
  };
  const spawnFlock = (flock: Flock, isRich: boolean) => {
    flock.spawnTimer = 1.2;
    flock.perch = 0;
    if (!placeFlock(flock, 16, 44)) {
      return;
    }
    flock.on = true;
    let index = 0;
    const count = flockSize(flock, isRich);
    for (const bird of birds) {
      if (bird.g == flock.g && (isRich || bird.lite)) {
        settleBird(bird, flock, index++, count);
      }
    }
    flock.spawnTimer = 6;
  };
  const chooseDestination = (flock: Flock) => {
    if (flock.g) {
      placeFlock(flock, 18, 60);
    } else {
      const ledge = (flock.perch ? 0 : Math.random() < 0.65) && findLedge(flock.x, flock.y, 60);
      if (ledge) {
        flock.ledge = ledge;
        flock.perch = 1;
      } else {
        const oldX = flock.x;
        const oldY = flock.y;
        flock.perch = 0;
        if (!placeFlock(flock, 14, 40)) {
          flock.x = oldX;
          flock.y = oldY;
        }
      }
    }
  };
  const sendToLand = (flock: Flock, isRich: boolean) => {
    flock.hasDestination = 1;
    chooseDestination(flock);
    let index = 0;
    const count = flockSize(flock, isRich);
    for (const bird of birds) {
      if (bird.g == flock.g && bird.on) {
        aimAtSeat(bird, flock, index++, count);
      }
    }
    flock.rest = 9 + Math.random() * 10;
  };
  const leavePerch = (flock: Flock) => {
    flock.fly = 0.8;
    flock.hasDestination = 0;
    flock.orbitX = flock.x;
    flock.orbitY = flock.y;
    flock.dir = 1;
    for (const bird of birds) {
      if (bird.g == flock.g && bird.on) {
        startleBird(bird, player.x - bird.x, player.y - bird.z, bird.seed * 0.9);
      }
    }
  };
  return {
    birds,
    flocks,
    step(dt: number) {
      clock += dt;
      const isRich = getQuality() > 0;
      const isDay = getConditions().night < 0.7;
      const isActive = player.eyeHeight < 40 && getMode() != 'sub';
      for (const flock of flocks) {
        flock.spawnTimer -= dt;
        const distance = vectorLength(flock.x - player.x, flock.y - player.y);
        if (flock.on && (distance > 95 || (flock.g && getConditions().win > 0.5) || !isActive)) {
          hideFlock(flock);
        }
        if (!flock.on) {
          if (flock.spawnTimer < 0 && isActive && isDay && getWaterLevel() < -1 && !(flock.g && getConditions().win > 0.5)) {
            spawnFlock(flock, isRich);
          }
          if (!flock.on) {
            continue;
          }
        }
        const flyingCount = scareFlock(flock, dt, clock);
        if (flyingCount && (flock.fly -= dt) < 0 && !flock.hasDestination) {
          sendToLand(flock, isRich);
        }
        if (!flyingCount && flock.perch && (flock.rest -= dt) < 0 && isDay) {
          leavePerch(flock);
        }
        for (const bird of birds) {
          if (bird.g == flock.g && bird.on) {
            updateBird(bird, flock, dt, clock);
          }
        }
      }
    },
  };
}

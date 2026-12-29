import { vectorLength } from '../../shared/math/vector-length.js';
import { createBirdFlight } from './birds/bird-flight.js';
import { createBirdPose } from './birds/bird-pose.js';
import { createBirds, createFlocks } from './birds/create-birds.js';
import { createFlockAlarm, startleBird } from './birds/flock-alarm.js';
import { createLandingSpots } from './birds/landing-spots.js';

export { buildBirdProtos } from './birds/bird-protos.js';

const flockSize = (flock, isRich) => (flock.g ? (isRich ? 10 : 4) : isRich ? 24 : 10);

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
}) {
  const birds = createBirds(firstSlots);
  const flocks = createFlocks();
  let clock = 0;
  const { findLedge, placeFlock } = createLandingSpots({ player, city, tileOf, tiles, isInBuilding, groundAt, isWater, isOnRoad });
  const updateBird = createBirdFlight({ poseBird: createBirdPose({ setBone }), isInBuilding });
  const scareFlock = createFlockAlarm({ birds, player, bodies, cars, sound, panAt });
  const settleBird = (bird, flock, index, count) => {
    bird.on = true;
    bird.isFlying = 0;
    bird.vx = bird.vy = bird.vz = 0;
    bird.roll = 0;
    bird.pitch = 0;
    bird.wingOpen = 0;
    if (flock.g || flock.perch) {
      const ledge = flock.ledge;
      const along =
        ((index + 0.5 + (bird.seed - 0.5) * 0.6) / count) * Math.min(ledge[4], flock.g ? 8 : count * 0.75) +
        (flock.g ? flock.ledgeOffset : Math.max(0, ledge[4] - count * 0.75) * 0.4);
      bird.x = ledge[0] + ledge[2] * along;
      bird.z = ledge[1] + ledge[3] * along;
      bird.y = ledge[5];
      bird.a = Math.atan2(ledge[6], ledge[7]) + (bird.seed - 0.5);
    } else {
      const angle = (bird.seed * 37) % 6.283;
      const radius = 0.4 + Math.sqrt(bird.seed) * 2.6;
      bird.x = flock.x + Math.sin(angle) * radius;
      bird.z = flock.y + Math.cos(angle) * radius;
      bird.y = groundAt(bird.x, bird.z, 1) ?? 0.15;
      bird.a = (bird.seed * 91) % 6.283;
    }
  };
  const hideFlock = (flock) => {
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
  const spawnFlock = (flock, isRich) => {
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
  const chooseDestination = (flock) => {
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
  /** ставит птице место посадки, сама она остаётся в полёте */
  const aimAtSeat = (bird, flock, index, count) => {
    const x = bird.x;
    const z = bird.z;
    const y = bird.y;
    const vx = bird.vx;
    const vy = bird.vy;
    const vz = bird.vz;
    const state = bird.isFlying;
    settleBird(bird, flock, index, count);
    bird.targetX = bird.x;
    bird.targetZ = bird.z;
    bird.targetY = bird.y;
    bird.targetHeading = bird.a;
    bird.x = x;
    bird.z = z;
    bird.y = y;
    bird.vx = vx;
    bird.vy = vy;
    bird.vz = vz;
    bird.isFlying = state || 1;
    bird.go = 1;
    bird.takeoffDelay = 0;
    bird.flightTime = Math.max(bird.flightTime, 1);
  };
  const sendToLand = (flock, isRich) => {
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
  const leavePerch = (flock) => {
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
    step(dt) {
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

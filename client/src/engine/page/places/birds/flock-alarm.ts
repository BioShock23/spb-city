import type { Bird, Flock } from './create-birds.ts';
import type { WorldContext } from '../../player/on-foot.ts';
import type { RigidBody } from '../../math/rigid-body/rigid-body.ts';
import type { StreetCar } from '../../traffic/cars/car-record.ts';
const findMovingCarNear = (cars: StreetCar[], x: number, y: number) => {
  for (let i = 0; i < cars.length; i++) {
    const car = cars[i];
    const dx = x - car.x;
    const dy = y - car.y;
    if (car.speed > 2 && dx * dx + dy * dy < 30) {
      return car;
    }
  }
  return null;
};

export const startleBird = (bird: Bird, awayX: number, awayZ: number, delay: number) => {
  if (!bird.isFlying) {
    bird.isFlying = 1;
    bird.takeoffDelay = delay;
    bird.flightTime = 0;
    bird.awayX = awayX;
    bird.awayZ = awayZ;
  }
};

interface FlockAlarmOptions extends Pick<WorldContext, 'player' | 'cars'> {
  birds: Bird[];
  bodies: RigidBody[];
  sound: WorldContext['citySound'];
  panAt: WorldContext['pan'];
}

/** испуг: птицы взлетают от игрока, брошенных вещей и машин и поднимают соседей */
export function createFlockAlarm({ birds, player, bodies, cars, sound, panAt }: FlockAlarmOptions) {
  /** направление от угрозы, найденной последней */
  const away = { x: -0, z: -0 };
  const isNearPlayer = (bird: Bird, scareRadius: number) => {
    const dx = bird.x - player.x;
    const dz = bird.z - player.y;
    if (Math.abs(bird.y - player.eyeHeight + 1.7) < 4 && dx * dx + dz * dz < scareRadius * scareRadius) {
      away.x = dx;
      away.z = dz;
      return true;
    }
    return false;
  };
  const isNearFlyingBody = (bird: Bird) => {
    for (const body of bodies) {
      if (body.on && body.up && body.vx * body.vx + body.vz * body.vz + body.vy * body.vy > 5) {
        const dx = bird.x - body.x;
        const dz = bird.z + body.z;
        if (dx * dx + dz * dz < 7 && Math.abs(body.y - bird.y) < 3) {
          away.x = dx;
          away.z = dz;
          return true;
        }
      }
    }
    return false;
  };
  const isNearCar = (bird: Bird, dt: number) => {
    if ((bird.carCheckTimer = (bird.carCheckTimer || 0) - dt) < 0) {
      bird.carCheckTimer = 0.2;
      const car = findMovingCarNear(cars, bird.x, bird.z);
      if (car) {
        away.x = bird.x - car.x;
        away.z = bird.z - car.y;
        return true;
      }
    }
    return false;
  };
  const startleNeighbours = (bird: Bird, flock: Flock, isMostlyFlying: boolean) => {
    let startledCount = 0;
    for (const other of birds) {
      if (other.g == flock.g && other.on && !other.isFlying) {
        const dx = other.x - bird.x;
        const dz = other.z - bird.z;
        const distance = Math.sqrt(dx * dx + dz * dz);
        if (distance < 4.5 || isMostlyFlying) {
          startleBird(other, away.x, away.z, distance * 0.07 + other.seed * 0.12);
          startledCount++;
        }
      }
    }
    return startledCount;
  };
  const playWings = (bird: Bird, flock: Flock, startledCount: number, clock: number) => {
    if (startledCount > 2 && !(flock.nextSoundAt > clock)) {
      flock.nextSoundAt = clock + 1.2;
      if (sound.hit) {
        const dx = bird.x - player.x;
        const dz = bird.z - player.y;
        sound.hit('wing', Math.min(1, startledCount / 9) / (1 + (dx * dx + dz * dz) / 160), panAt(bird.x, bird.z));
      }
    }
  };
  /** проверяет стаю и возвращает, сколько птиц летело до проверки */
  return function scareFlock(flock: Flock, dt: number, clock: number) {
    let flyingCount = 0;
    let totalCount = 0;
    const playerSpeed = Math.sqrt((player.velocityX || 0) ** 2 + (player.velocityY || 0) ** 2);
    for (const bird of birds) {
      if (!(bird.g != flock.g || !bird.on)) {
        totalCount++;
        if (bird.isFlying) {
          flyingCount++;
        }
      }
    }
    const scareRadius = 1.7 + playerSpeed * 0.62 + (flock.g ? 1.2 : 0);
    for (const bird of birds) {
      if (bird.g != flock.g || !bird.on || bird.isFlying) {
        continue;
      }
      if (isNearPlayer(bird, scareRadius) || isNearFlyingBody(bird) || isNearCar(bird, dt)) {
        playWings(bird, flock, startleNeighbours(bird, flock, flyingCount > totalCount * 0.4), clock);
        flock.fly = 5 + Math.random() * 4;
        flock.orbitX = flock.x;
        flock.orbitY = flock.y;
        flock.dir = Math.random() < 0.5 ? -1 : 1;
        flock.hasDestination = 0;
      }
    }
    return flyingCount;
  };
}

import type { KinematicPerson, KinematicVehicle, PhysicsWorld, VehicleOwner } from '../../../math/rigid-body/create-physics-world.ts';
import type { RigidBody } from '../../../math/rigid-body/rigid-body.ts';
import type { WorldContext } from '../../../player/on-foot.ts';
import type { PlayImpact } from './physics-environment.ts';

interface ObstacleParts {
  context: WorldContext;
  physics: PhysicsWorld;
  playImpact: PlayImpact;
  activity: { hasActiveBodies: number };
}

/** кто толкает предметы: игрок, прохожие и машины рядом, собираются заново каждый кадр */
export function createObstacles({ context, physics, playImpact, activity }: ObstacleParts) {
  const { player, detailTiles, cars, still: stillCars, people: walkers, trams: getTrams, mode: getMode } = context;
  const vehiclePool: KinematicVehicle[] = [];
  const personPool: KinematicPerson[] = [];
  const nextKinematicVehicle = () => {
    const vehicle =
      vehiclePool[physics.vehicles.count] ||
      (vehiclePool[physics.vehicles.count] = {
        x: 0,
        z: 0,
        sinYaw: 0,
        cosYaw: 1,
        halfLength: 2.2,
        halfWidth: 0.9,
        y: 0,
        bodyHeight: 0.85,
        cabinHeight: 1.42,
        cabinRear: -1.6,
        cabinFront: 0.7,
        reachSq: 9,
        vx: 0,
        vz: 0,
        big: 0,
        owner: null,
      });
    physics.vehicles[physics.vehicles.count++] = vehicle;
    return vehicle;
  };
  const nextKinematicPerson = () => {
    const person =
      personPool[physics.people.count] ||
      (personPool[physics.people.count] = {
        x: 0,
        z: 0,
        y: 0,
        height: 1.75,
        r: 0.24,
        vx: 0,
        vz: 0,
        isPlayer: 0,
        who: null,
        touch: null,
      });
    physics.people[physics.people.count++] = person;
    return person;
  };
  const addVehicle = (x: number, y: number, yaw: number, speed: number, height: number, busHalfLength: number, owner: VehicleOwner | null = null) => {
    const vehicle = nextKinematicVehicle();
    vehicle.owner = owner;
    vehicle.x = x;
    vehicle.z = -y;
    vehicle.sinYaw = Math.sin(yaw);
    vehicle.cosYaw = Math.cos(yaw);
    vehicle.vx = vehicle.sinYaw * speed;
    vehicle.vz = -vehicle.cosYaw * speed;
    vehicle.y = height;
    vehicle.big = busHalfLength;
    vehicle.halfLength = busHalfLength || 2.2;
    vehicle.halfWidth = busHalfLength ? 1.28 : 0.92;
    vehicle.bodyHeight = busHalfLength ? 3 : 0.86;
    vehicle.cabinHeight = busHalfLength ? 3 : 1.44;
    vehicle.reachSq = (vehicle.halfLength + 1.2) ** 2 + 2;
  };
  const playerTouch = (body: RigidBody, speed: number) => {
    player.drag = Math.min(1, (player.drag || 0) + Math.min(0.5, body.bodyType.mass * 0.012));
    if (!body.lastTouchTime || physics.time - body.lastTouchTime > 0.35) {
      body.lastTouchTime = physics.time;
      playImpact(body.bodyType.impactSound, speed * 0.8, body.x, body.z);
      if (body.bodyType.ball && body.bodyType.mass < 1 && speed > 2) {
        body.applyImpulse(0, 0.35 * Math.min(1, speed / 8), 0);
      }
    }
  };
  const isNear = (x: number, y: number, radius: number) => {
    const dx = x - player.x;
    const dy = y - player.y;
    return dx * dx + dy * dy < radius * radius;
  };
  const addPeople = () => {
    if (getMode() == 'walk' && !player.swim) {
      const playerCollider = nextKinematicPerson();
      playerCollider.x = player.x;
      playerCollider.z = -player.y;
      playerCollider.y = player.eyeHeight - 1.72;
      playerCollider.height = 1.75;
      playerCollider.r = 0.34;
      playerCollider.vx = player.velocityX || 0;
      playerCollider.vz = -(player.velocityY || 0);
      playerCollider.isPlayer = 1;
      playerCollider.who = null;
      playerCollider.touch = playerTouch;
    }
    for (const walker of walkers) {
      if (walker.yaw !== null && !walker.sit && isNear(walker.x, walker.y, 34) && physics.people.count < 40) {
        const person = nextKinematicPerson();
        person.x = walker.x;
        person.z = -walker.y;
        person.y = (walker.z || 0) + 0.1;
        person.height = 1.7;
        person.r = 0.22;
        person.vx = Math.sin(walker.yaw) * (walker.speed || 0);
        person.vz = -Math.cos(walker.yaw) * (walker.speed || 0);
        person.isPlayer = 0;
        person.who = walker;
        person.touch = null;
      }
    }
  };
  const addMovingVehicles = () => {
    for (const car of cars) {
      if (isNear(car.x, car.y, 75)) {
        addVehicle(car.x, car.y, car.yaw, car.speed || 0, car.z || 0, car.bus ? 5.9 : 0, car);
      }
    }
    for (const stillCar of stillCars) {
      if (isNear(stillCar.x, stillCar.y, 40)) {
        addVehicle(stillCar.x, stillCar.y, stillCar.yaw, 0, stillCar.z || 0, 0, stillCar);
      }
    }
    const drivenCar = context.carState();
    if (drivenCar) {
      addVehicle(drivenCar.x, drivenCar.y, drivenCar.a, drivenCar.speed, drivenCar.g - 0.15, 0);
    }
    for (const tram of getTrams()) {
      if (tram.sections && tram.distance < 70) {
        for (const section of tram.sections) {
          addVehicle(section[0], section[1], section[2], tram.speed || 0, tram.z || 0, 6.9);
        }
      }
    }
  };
  const addParkedVehicles = () => {
    for (const tile of detailTiles.values()) {
      const parked = tile.park;
      if (!(!parked || Math.abs(tile.originX + 250 - player.x) > 290 || Math.abs(tile.originY + 250 - player.y) > 290)) {
        for (let i = 0; i < parked.length; i += 4) {
          const x = tile.originX + parked[i];
          const y = tile.originY - parked[i + 1];
          if (isNear(x, y, 24) && physics.vehicles.count < 90) {
            addVehicle(x, y, Math.PI - parked[i + 2], 0, 0, 0);
          }
        }
      }
    }
  };
  const collectObstacles = () => {
    physics.vehicles.count = 0;
    physics.people.count = 0;
    addPeople();
    addMovingVehicles();
    if (physics.awakeCount || activity.hasActiveBodies) {
      addParkedVehicles();
    }
  };
  return collectObstacles;
}

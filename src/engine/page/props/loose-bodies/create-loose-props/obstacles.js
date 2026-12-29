/** кто толкает предметы: игрок, прохожие и машины рядом, собираются заново каждый кадр */
export function createObstacles({ context, physics, playImpact, activity }) {
  const { pl: player, det: detailTiles, cars, still: stillCars, men: walkers, TR: getTrams, mode: getMode } = context;
  const vehiclePool = [];
  const personPool = [];
  const nextKinematicVehicle = () => {
    const vehicle =
      vehiclePool[physics.kin.n] ||
      (vehiclePool[physics.kin.n] = {
        x: 0,
        z: 0,
        s: 0,
        c: 1,
        hu: 2.2,
        hv: 0.9,
        y: 0,
        h0: 0.85,
        h1: 1.42,
        u0: -1.6,
        u1: 0.7,
        R: 9,
        vx: 0,
        vz: 0,
        big: 0,
        o: null,
      });
    physics.kin[physics.kin.n++] = vehicle;
    return vehicle;
  };
  const nextKinematicPerson = () => {
    const person =
      personPool[physics.men.n] ||
      (personPool[physics.men.n] = {
        x: 0,
        z: 0,
        y: 0,
        h: 1.75,
        r: 0.24,
        vx: 0,
        vz: 0,
        me: 0,
        who: null,
        touch: null,
      });
    physics.men[physics.men.n++] = person;
    return person;
  };
  const addVehicle = (x, y, yaw, speed, height, busHalfLength, owner = null) => {
    const vehicle = nextKinematicVehicle();
    vehicle.o = owner;
    vehicle.x = x;
    vehicle.z = -y;
    vehicle.s = Math.sin(yaw);
    vehicle.c = Math.cos(yaw);
    vehicle.vx = vehicle.s * speed;
    vehicle.vz = -vehicle.c * speed;
    vehicle.y = height;
    vehicle.big = busHalfLength;
    vehicle.hu = busHalfLength || 2.2;
    vehicle.hv = busHalfLength ? 1.28 : 0.92;
    vehicle.h0 = busHalfLength ? 3 : 0.86;
    vehicle.h1 = busHalfLength ? 3 : 1.44;
    vehicle.R = (vehicle.hu + 1.2) ** 2 + 2;
  };
  const playerTouch = (body, speed) => {
    player.drag = Math.min(1, (player.drag || 0) + Math.min(0.5, body.T.m * 0.012));
    if (!body.kt || physics.t - body.kt > 0.35) {
      body.kt = physics.t;
      playImpact(body.T.s, speed * 0.8, body.x, body.z);
      if (body.T.ball && body.T.m < 1 && speed > 2) {
        body.imp(0, 0.35 * Math.min(1, speed / 8), 0);
      }
    }
  };
  const isNear = (x, y, radius) => {
    const dx = x - player.x;
    const dy = y - player.y;
    return dx * dx + dy * dy < radius * radius;
  };
  const addPeople = () => {
    if (getMode() == 'walk' && !player.swim) {
      const playerCollider = nextKinematicPerson();
      playerCollider.x = player.x;
      playerCollider.z = -player.y;
      playerCollider.y = player.y3 - 1.72;
      playerCollider.h = 1.75;
      playerCollider.r = 0.34;
      playerCollider.vx = player.vx || 0;
      playerCollider.vz = -(player.vy_ || 0);
      playerCollider.me = 1;
      playerCollider.who = null;
      playerCollider.touch = playerTouch;
    }
    for (const walker of walkers) {
      if (walker.yaw !== null && !walker.sit && isNear(walker.x, walker.y, 34) && physics.men.n < 40) {
        const person = nextKinematicPerson();
        person.x = walker.x;
        person.z = -walker.y;
        person.y = (walker.z || 0) + 0.1;
        person.h = 1.7;
        person.r = 0.22;
        person.vx = Math.sin(walker.yaw) * (walker.v || 0);
        person.vz = -Math.cos(walker.yaw) * (walker.v || 0);
        person.me = 0;
        person.who = walker;
        person.touch = null;
      }
    }
  };
  const addMovingVehicles = () => {
    for (const car of cars) {
      if (isNear(car.x, car.y, 75)) {
        addVehicle(car.x, car.y, car.yaw, car.v || 0, car.z || 0, car.bus ? 5.9 : 0, car);
      }
    }
    for (const stillCar of stillCars) {
      if (isNear(stillCar.x, stillCar.y, 40)) {
        addVehicle(stillCar.x, stillCar.y, stillCar.yaw, 0, stillCar.z || 0, 0, stillCar);
      }
    }
    const drivenCar = context.drv();
    if (drivenCar) {
      addVehicle(drivenCar.x, drivenCar.y, drivenCar.a, drivenCar.v, drivenCar.g - 0.15, 0);
    }
    for (const tram of getTrams()) {
      if (tram.sec && tram.d < 70) {
        for (const section of tram.sec) {
          addVehicle(section[0], section[1], section[2], tram.v || 0, tram.z || 0, 6.9);
        }
      }
    }
  };
  const addParkedVehicles = () => {
    for (const tile of detailTiles.values()) {
      const parked = tile.park;
      if (!(!parked || Math.abs(tile.ox + 250 - player.x) > 290 || Math.abs(tile.oy + 250 - player.y) > 290)) {
        for (let i = 0; i < parked.length; i += 4) {
          const x = tile.ox + parked[i];
          const y = tile.oy - parked[i + 1];
          if (isNear(x, y, 24) && physics.kin.n < 90) {
            addVehicle(x, y, Math.PI - parked[i + 2], 0, 0, 0);
          }
        }
      }
    }
  };
  const collectObstacles = () => {
    physics.kin.n = 0;
    physics.men.n = 0;
    addPeople();
    addMovingVehicles();
    if (physics.nup || activity.hasActiveBodies) {
      addParkedVehicles();
    }
  };
  return collectObstacles;
}

import { cityEnabled } from '../../../shared/driving/enabled.js';
const { sin, cos, atan2, max, abs } = Math;

/** кузов для проверки сближения: круги вдоль оси, L их центры, w радиус, h половина длины, o владелец, gh будущее положение */
const makeBody = (owner, x, y, yaw, halfLength, halfWidth, body) => {
  const hx = sin(yaw);
  const hy = cos(yaw);
  const circleCount = Math.ceil(halfLength / 1.35);
  const spacing = ((halfLength - halfWidth) / max(1, circleCount - 1)) * 2;
  if (!body || body.L.length != circleCount * 2) {
    body = {
      o: owner,
      x,
      y,
      z: 0,
      yaw,
      v: 0,
      L: new Array(circleCount * 2).fill(0),
      w: halfWidth,
      h: halfLength,
      gh: 0,
    };
  }
  const points = body.L;
  for (let i = 0; i < circleCount; i++) {
    const offset = circleCount > 1 ? -(halfLength - halfWidth) + spacing * i : 0;
    points[i * 2] = x + hx * offset;
    points[i * 2 + 1] = y + hy * offset;
  }
  body.o = owner;
  body.x = x;
  body.y = y;
  body.z = owner.z || 0;
  body.yaw = yaw;
  body.v = owner.v;
  body.w = halfWidth;
  body.h = halfLength;
  return body;
};

const makeTramBody = (tram, x, y, yaw, halfLength) => makeBody({ v: tram.v, z: tram.z || 0, tram }, x, y, yaw, halfLength, 1.28);

/** собирает кузова всего, во что машина может въехать */
export function createBodyCollector(world) {
  const parkedBodies = new WeakMap();

  const parkedBody = (parked) => {
    let body = parkedBodies.get(parked);
    if (!body || body.x !== parked.x || body.y !== parked.y || body.yaw !== parked.yaw || body.z !== (parked.z || 0)) {
      body = makeBody({ v: 0, z: parked.z || 0, still: 1 }, parked.x, parked.y, parked.yaw, 2.3, 1);
      parkedBodies.set(parked, body);
    }
    return body;
  };

  /** вагон там, где он будет через секунду-другую, чтобы ему заранее уступали */
  const addTramGhosts = (bodies, trams, tram) => {
    for (const seconds of [0.8, 1.6]) {
      const s = tram.s + tram.v * seconds;
      const point = trams.at(tram, s);
      const behind = trams.at(tram, s - 2);
      const ghost = makeTramBody(tram, point[0], point[1], atan2(point[0] - behind[0], point[1] - behind[1]), 1.3);
      ghost.gh = 1;
      bodies.push(ghost);
    }
  };

  return (trams) => {
    const bodies = [];
    for (const car of world.cars) {
      bodies.push((car.bd = makeBody(car, car.x, car.y, car.yaw, car.hl, car.wd, car.bd)));
    }
    for (const parked of world.parkedCars) {
      if (parked.on !== 0) {
        bodies.push(parkedBody(parked));
      }
    }
    const playerCar = world.playerCar && world.playerCar();
    if (playerCar) {
      const owner = cityEnabled ? { v: Math.hypot(playerCar.v, playerCar.vl || 0), z: playerCar.g || 0, player: playerCar }
        : { v: abs(playerCar.v), z: playerCar.g || 0, still: 1 };
      bodies.push(makeBody(owner, playerCar.x, playerCar.y, playerCar.a, 2.3, 0.98));
    }
    for (const tram of trams) {
      if (tram.sec) {
        for (const [x, y, yaw] of tram.sec) {
          bodies.push(makeTramBody(tram, x, y, yaw, 6.6));
        }
      }
    }
    for (const tram of trams) {
      if (tram.sec && tram.v > 1 && tram.d < 450) {
        addTramGhosts(bodies, trams, tram);
      }
    }
    return bodies;
  };
}

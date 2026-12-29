import { cityEnabled } from '../../../shared/driving/enabled.js';
import { roadNet } from '../../../shared/driving/roads.js';
import { vectorLength } from '../../../shared/math/vector-length.js';
import { clamp } from '../../../shared/math/scalar.js';
import { MAX_CARS, carWeight, createSpawnSampler, crowdFactor } from '../density.js';
import { carSpeedByClass } from './car-record.js';
import { samplePath } from './path-geometry.js';

const { sin, cos, min, max, abs, random, sqrt } = Math;

const CAR_RADIUS = 430;

/** ближайшая к точке отметка полосы, не у самых её краёв */
const nearestLanePosition = (lane, x, y) => {
  let bestDistance = 1000000000;
  let s = 0;
  for (let i = 0; i < lane.sm.length; i++) {
    const sample = lane.sm[i];
    const distance = vectorLength(sample[0] - x, sample[1] - y);
    if (distance < bestDistance) {
      bestDistance = distance;
      s = (i / (lane.sm.length - 1)) * lane.len;
    }
  }
  return clamp(s, 2.5, lane.len - 3);
};

/** модель и цвет новой машины: изредка маршрутка или редкая модель */
const chooseCarOptions = (road, isBus) => {
  const colorSeed = random();
  const options = {
    c: colorSeed,
  };
  if (isBus) {
    options.bus = 3.5;
  } else {
    const modelRoll = random();
    if (road.c && road.c < 3 && modelRoll < 0.035) {
      options.k = 4;
      options.c = colorSeed < 0.6 ? 0.05 : 0.97;
    } else if (road.c && road.c < 4 && modelRoll < 0.05) {
      options.k = 12;
      options.c = 0.7 + colorSeed * 0.2;
    } else if (modelRoll > 0.985) {
      options.k = 5 + ((random() * 3) | 0);
      options.c = 0.3 * colorSeed;
    }
  }
  return options;
};

/** свободно ли место: машина не появится в другой машине, трамвае, стоящей машине или перед носом у едущей */
const isSpotClear = (world, spot, isBus) => {
  const { cars } = world;
  const driver = cityEnabled && world.playerCar?.();
  if (driver && Math.abs((driver.g || 0) - spot[2]) < 3 &&
      vectorLength(driver.x - spot[0], driver.y - spot[1]) < 18 + vectorLength(driver.v, driver.vl || 0) * 1.5) return false;
  for (const other of cars) {
    if (
      vectorLength(other.x - spot[0], other.y - spot[1]) < (isBus && other.bus ? 19 : isBus || other.bus ? 15 : 9) &&
      abs(other.z - spot[2]) < 3
    ) {
      return false;
    }
  }
  for (const tram of world.trams()) {
    if (
      tram.sec &&
      tram.sec.some((section) => {
        const dx = section[0] - spot[0];
        const dy = section[1] - spot[1];
        const ahead = dx * spot[3] + dy * spot[4];
        return vectorLength(dx, dy) < 13 || (ahead > 0 && ahead < 45 && abs(dx * spot[4] - dy * spot[3]) < 3);
      })
    ) {
      return false;
    }
  }
  const aheadInLane = (x, y) => {
    const dx = x - spot[0];
    const dy = y - spot[1];
    return abs(dx * spot[4] - dy * spot[3]) < 3 ? dx * spot[3] + dy * spot[4] : 1000;
  };
  for (const parked of world.parkedCars) {
    if (parked.on !== 0 && abs(aheadInLane(parked.x, parked.y) - 14) < 22) {
      return false;
    }
  }
  for (const other of cars) {
    const gap = aheadInLane(other.x, other.y);
    if (gap < 0 && gap > -(10 + other.hl + other.v * 2.6) && sin(other.yaw) * spot[3] + cos(other.yaw) * spot[4] > 0.6) {
      return false;
    }
  }
  return true;
};

/** скорость, с которой новая машина успеет остановиться перед концом полосы, стоп-линией и соседом */
const safeStartSpeed = (cars, car, lane, s, road) => {
  let speed = min(carSpeedByClass[road.c] * 0.75, sqrt(4 * max(0, lane.len - s - 4)));
  for (const [stopS] of lane.sg) {
    if (stopS > s) {
      speed = min(speed, sqrt(4 * max(0, stopS - s - car.hl - 1)));
    }
  }
  for (const other of cars) {
    if (other.cp === lane && other.at > s) {
      speed = min(speed, sqrt(other.v * other.v + 4 * max(0, other.at - s - other.hl - car.hl - 2)));
    }
  }
  return speed;
};

/** появление и удаление машин вокруг игрока */
export function createSpawner({ traffic, world, graph, laneOf, addCar }) {
  const { city, cars, player } = world;
  const { roadEdges, arcOf, isDeadEndArc } = graph;
  const sampleSpawnField = createSpawnSampler(CAR_RADIUS - 20, (road) => carWeight(city, road), 190);

  /** видит ли игрок место: оно впереди него либо он высоко над улицей */
  const isVisible = (x, y, distance) => {
    const dx = x - player.x;
    const dy = y - player.y;
    return dx * sin(player.yaw) + dy * cos(player.yaw) > distance * 0.4 || (player.y3 > 60 && distance < 260);
  };

  /** возвращает число появившихся машин: 1 или 0 */
  const trySpawnCar = () => {
    const pick = traffic.spawnField.pick();
    if (!pick) {
      return 0;
    }
    const [road, segmentIndex, , x, y] = pick;
    if (world.isRoadShut(road) || road.c > 3) {
      return 0;
    }
    const distance = vectorLength(x - player.x, y - player.y);
    if (distance < (traffic.isWarm ? (isVisible(x, y, distance) ? 300 : 75) : 5)) {
      return 0;
    }
    const edge = roadEdges(road).find((candidate) => segmentIndex >= candidate.a && segmentIndex < candidate.b);
    if (!edge || edge.len < 16) {
      return 0;
    }
    const preferred = (!cityEnabled && road.ow) || random() < 0.5 ? 1 : -1;
    const arc = roadNet.directions(road, preferred).map(d => arcOf(edge, d)).find(a => !isDeadEndArc(a));
    if (!arc) return 0;
    let laneIndex = (random() * arc.n) | 0;
    const isBus = road.c && road.c < 3 && road.w > 8 && random() < 0.11;
    if (isBus) {
      laneIndex = 0;
    }
    const lane = laneOf(arc, cityEnabled ? roadNet.lane(arc, laneIndex, isBus) : laneIndex);
    if (lane.cl || lane.len < 8 || cars.some((other) => other.cv !== undefined && vectorLength(other.x - x, other.y - y) < 40)) {
      return 0;
    }
    const s = nearestLanePosition(lane, x, y);
    if (!isSpotClear(world, samplePath(lane, s), isBus)) {
      return 0;
    }
    const car = addCar(lane, s, chooseCarOptions(road, isBus));
    car.v = safeStartSpeed(cars, car, lane, s, road);
    cars.push(car);
    return 1;
  };

  /** пересчитывает, сколько машин нужно вокруг игрока */
  const updateDemand = (dt) => {
    const roads = world.roadsNearPlayer();
    traffic.spawnField = sampleSpawnField(dt, roads, player.x, player.y);
    traffic.wantedCars = traffic.spawnField
      ? traffic.flow
        ? traffic.flow.target(MAX_CARS, traffic.spawnField.total * crowdFactor('car', traffic.weather) * world.densityFactor(), cars)
        : min(MAX_CARS, traffic.spawnField.total * crowdFactor('car', traffic.weather) * world.densityFactor()) | 0
      : 0;
  };

  /** добавляет недостающие машины, не дольше полутора миллисекунд за шаг */
  const spawnMissingCars = () => {
    const { wantedCars } = traffic;
    const startedAt = performance.now();
    let carCount = cars.length;
    let attempts = traffic.isWarm ? 4 : 60;
    if (traffic.simTime - traffic.resetTime > 0.3 || !city.tram.length) {
      for (; carCount < wantedCars && attempts-- && performance.now() - startedAt < 1.5;) {
        carCount += trySpawnCar();
      }
    }
    if (carCount >= wantedCars * 0.8 || traffic.simTime - traffic.resetTime > 3) {
      traffic.isWarm = 1;
    }
    if (!cars.length && wantedCars) {
      traffic.isWarm = 0;
    }
  };

  const removeCar = (index) => {
    const car = cars[index];
    for (const grant of car.gr) {
      grant.cl.in.delete(car);
    }
    cars.splice(index, 1);
  };

  /** убирает далёкие, застрявшие и лишние машины, пока игрок их не видит */
  const removeFarCars = (dt) => {
    let surplus = cars.length - traffic.wantedCars - (cars.some((car) => car.cv !== undefined) ? 10 : 3);
    for (let i = cars.length - 1; i >= 0; i--) {
      const car = cars[i];
      const distance = vectorLength(car.x - player.x, car.y - player.y);
      const isUnseen = distance > 330 || (distance > 45 && !isVisible(car.x, car.y, distance));
      if (
        car.cv === undefined &&
        (distance > CAR_RADIUS + 45 ||
          world.isRoadShut(car.r) ||
          (isUnseen && (car.gone || car.ws > (car.rd ? 70 : 32) || (surplus > 0 && random() < dt))))
      ) {
        surplus--;
        removeCar(i);
      }
    }
  };

  const reset = () => {
    traffic.isWarm = 0;
    traffic.spawnField = null;
    sampleSpawnField.reset();
    traffic.resetTime = traffic.simTime;
  };

  return { updateDemand, spawnMissingCars, removeFarCars, removeCar, reset };
}

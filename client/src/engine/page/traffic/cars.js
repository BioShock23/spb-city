import { cityEnabled } from '../../shared/driving/enabled.js';
import { roadNet } from '../../shared/driving/roads.js';
import { trafficFlow } from '../driving/traffic-flow.js';
import { vectorLength } from '../../shared/math/vector-length.js';
import { createBodyCollector } from './cars/bodies.js';
import { advanceCar, currentPath, routePoint } from './cars/car-position.js';
import { createCar } from './cars/car-record.js';
import { createConnectors } from './cars/connectors.js';
import { createDriver } from './cars/driver.js';
import { approachJunctions, coastToJunctions } from './cars/junction-approach.js';
import { createJunctionPermits } from './cars/junction-permits.js';
import { createLanePaths } from './cars/lane-paths.js';
import { samplePath } from './cars/path-geometry.js';
import { createRoadGraph, headingAtEnd } from './cars/road-graph.js';
import { createRoutePlanner } from './cars/route-planner.js';
import { createSpawner } from './cars/spawner.js';
import { openTramDoorZones, tramBlockDistance } from './cars/tram-surroundings.js';
import { createWalkerCollector } from './cars/walkers-ahead.js';

export { nodeKey } from './cars/road-nodes.js';

const { min } = Math;

/** симуляция машин: полосы, перекрёстки, светофоры, обгоны, спавн */
export function createCarTraffic(env) {
  const world = {
    city: env.city,
    cars: env.cars,
    player: env.player,
    people: env.people,
    parkedCars: env.still,
    trams: env.trams,
    tramPassengers: env.tramPassengers,
    playerCar: env.playerCar,
    isPlayerWalking: env.walk,
    isRoadShut: env.shut,
    roadsNearPlayer: env.roads,
    densityFactor: env.densityFactor,
    randomCarModel: env.kind,
    currentWeather: env.getConditions,
    currentTime: env.time,
    beforeSpawn: env.beforeSpawn,
  };
  const { city, cars } = world;
  const traffic = {
    nextId: 1,
    nextPathId: 1,
    simTime: 0,
    frameCount: 0,
    resetTime: 0,
    isWarm: 0,
    wantedCars: 0,
    spawnField: null,
    arcLoad: new Map(),
    weather: null,
    time: 0,
    bodies: [],
    walkers: [],
    bystanders: [],
    tramDoorZones: [],
  };
  const graph = createRoadGraph({ traffic, nodeIndex: env.nodeIx });
  const laneOf = createLanePaths({ traffic, graph, signals: env.trafficSignals, city });
  const connectors = createConnectors({ traffic, graph });
  if (cityEnabled) traffic.flow = trafficFlow({lane: laneOf, at: samplePath, connect: connectors.connectLanes, roadNet});
  const extendRoute = createRoutePlanner({ traffic, world, graph, laneOf, connectors });
  const addCar = (lane, s, options) => createCar(traffic, world, lane, s, options);
  const spawner = createSpawner({ traffic, world, graph, laneOf, addCar });
  const collectBodies = createBodyCollector(world);
  const collectWalkers = createWalkerCollector(world);
  const issuePermits = createJunctionPermits({ traffic, world });
  const driveCar = createDriver({ traffic, world });

  /** отмечает машины этого шага и считает, сколько их на каждом направлении дороги */
  const countCarsOnRoads = () => {
    const { arcLoad, simTime } = traffic;
    arcLoad.clear();
    for (const car of cars) {
      car.lastStepAt = simTime;
    }
    for (const car of cars) {
      if (car.arc) {
        arcLoad.set(car.arc, (arcLoad.get(car.arc) || 0) + 1 + car.bus * 0.4);
      }
    }
  };

  function tick(dt) {
    traffic.simTime += dt;
    traffic.frameCount++;
    traffic.weather = world.currentWeather();
    traffic.time = world.currentTime();
    countCarsOnRoads();
    spawner.updateDemand(dt);
    if (world.beforeSpawn) {
      world.beforeSpawn(dt);
    }
    if (traffic.spawnField) {
      spawner.spawnMissingCars();
    }
    const trams = world.trams();
    traffic.bodies = collectBodies(trams);
    traffic.flow?.index(traffic.bodies);
    traffic.walkers = [];
    traffic.bystanders = [];
    collectWalkers(traffic.walkers, traffic.bystanders);
    traffic.tramDoorZones = openTramDoorZones(trams);
    if (traffic.frameCount & 1) {
      coastToJunctions(cars, dt);
    } else {
      traffic.flow?.plan(cars, traffic.simTime);
      issuePermits(approachJunctions(cars, extendRoute, traffic.time));
    }
    for (const car of cars) {
      driveCar(car, dt);
    }
    for (const car of cars) {
      advanceCar(car, dt, traffic.flow);
    }
    spawner.removeFarCars(dt);
  }
  const isSpotFree = (x, y) => !cars.some((car) => vectorLength(car.x - x, car.y - y) < 9 + car.bus);
  const resetTraffic = () => {
    graph.clearJunctions();
    spawner.reset();
  };

  let lastCount = 0;
  const step = (dt) => {
    if (lastCount && !cars.length) {
      resetTraffic();
    }
    for (let remaining = dt; remaining > 0.0001; remaining -= 0.034) {
      tick(min(remaining, 0.034));
    }
    lastCount = cars.length;
  };
  return {
    get want() {
      return traffic.wantedCars;
    },
    step,
    reset: resetTraffic,
    block: (tram) => tramBlockDistance(world, tram),
    free: isSpotFree,
    edges: graph.roadEdges,
    inArcs: graph.inArcs,
    arcOf: graph.arcOf,
    lane: laneOf,
    connectLanes: connectors.connectLanes,
    outs: graph.outArcs,
    add: addCar,
    clus: graph.junctionCluster,
    headAt: headingAtEnd,
    pos: routePoint,
    at: samplePath,
    kill: spawner.removeCar,
    curOf: currentPath,
    get warm() {
      return traffic.isWarm;
    },
    get simTime() {
      return traffic.simTime;
    },
  };
}

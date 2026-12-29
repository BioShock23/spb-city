import { hooks } from '../../../../game.js';
import { projectLonLat } from '../../../shared/city/grid.js';
import { vectorLength } from '../../../shared/math/vector-length.js';
import { groundHeightAt, groundHeightState, isWaterAt, roadDeckHeightAt } from '../../city/ground-height.js';
import { createTramPassengers } from '../../people/tram-passengers.js';
import { walkers, walkersState } from '../../people/walkers/kit.js';
import { isInsideBuilding } from '../../player/collision.js';
import { fadeThrough, leaveMetro, metroModeState } from '../../player/metro-mode.js';
import { placementState, player } from '../../player/placement.js';
import { citySound, soundPan } from '../../player/surroundings.js';
import { riddenTram, tramModeState } from '../../player/tram-mode.js';
import { carState } from '../../player/vehicle-modes.js';
import { placeInstances } from '../../props/prop-geometries.js';
import { ShaderTicket, sequentialTickets } from '../../render/shader-queue.js';
import { makeUniform, sharedUniforms } from '../../render/shared-uniforms.js';
import { mustCompileInSequence, renderer } from '../../render/webgl-renderer.js';
import { tileStreamingState } from '../../tiles/tile-streaming.js';
import { createCarTraffic } from '../../traffic/cars.js';
import { listMetroStations } from '../../traffic/metro-data.js';
import { createMetro } from '../../traffic/metro-ride.js';
import { createMotorcade } from '../../traffic/motorcade.js';
import { createShipTraffic } from '../../traffic/ships.js';
import {
  isOnTramRails,
  isRoadShut,
  movingCars,
  randomCarModel,
  standingCars,
  streetTrafficState,
  updateRoadsNear,
} from '../../traffic/street-traffic.js';
import { gs } from '../../ui/graphics-settings.js';
import { hudState, showToast } from '../../ui/hud.js';
import { floodState } from '../../water/flood.js';
import { currentSky } from '../../weather/day-state.js';
import { queryElement } from '../page-context.js';
import { qualityLevelState } from '../quality-level.js';
import { quality } from '../quality.js';

/** пассажиры трамваев */
export function setUpTramPassengers() {
  tramModeState.tramPassengers = createTramPassengers({
    trams: streetTrafficState.trams,
    player,
    ground: groundHeightAt,
    isInsideBuilding,
    ride: () => riddenTram,
    putDoor: (doorInstances) => placeInstances(tramModeState.tramDoorMesh, doorInstances.slice(0, 64)),
  });
}

/** поток машин, вместе с трамваями уступающий дорогу */
export function setUpCarTraffic() {
  streetTrafficState.carTraffic = createCarTraffic({
    city: tileStreamingState.city,
    trafficSignals: streetTrafficState.trafficSignals,
    nodeIx: streetTrafficState.roadsByNode,
    cars: movingCars,
    people: walkers,
    still: standingCars,
    player,
    trams: () => streetTrafficState.trams,
    tramPassengers: () => tramModeState.tramPassengers,
    getConditions: () => currentSky,
    time: () => sharedUniforms.uTime.value,
    walk: () => placementState.playerMode == 'walk',
    playerCar: () => (placementState.playerMode == 'car' ? carState : null),
    shut: isRoadShut,
    densityFactor: () => (qualityLevelState.economyLevel ? 0.7 : quality.mid && !quality.weak ? 0.65 : 1) * gs.crowd * quality.crowdScale,
    roads: updateRoadsNear,
    kind: randomCarModel,
    beforeSpawn: (dt) => {
      streetTrafficState.motorcade.step(dt);
      streetTrafficState.motorcade.lights(sharedUniforms.uSir.value);
      hooks.police.lights(sharedUniforms.uSir.value);
    },
  });
  streetTrafficState.trams.findBlockDistance = streetTrafficState.carTraffic.block;
  streetTrafficState.trams.free = streetTrafficState.carTraffic.free;
}

/** кортеж */
export function setUpMotorcade() {
  streetTrafficState.motorcade = createMotorcade({
    traffic: streetTrafficState.carTraffic,
    city: tileStreamingState.city,
    cars: movingCars,
    player,
    isOnTramTrack: isOnTramRails,
    shut: isRoadShut,
    roads: updateRoadsNear,
    ok: () =>
      (placementState.playerMode == 'walk' ||
        placementState.playerMode == 'fly' ||
        placementState.playerMode == 'roof' ||
        placementState.playerMode == 'top') &&
      floodState.waterLevel < -1,
    say: (message) => {
      hudState.placeNoteHoldUntil = performance.now() + 9000;
      const noteElement = queryElement('#note');
      noteElement.innerHTML = '<b></b>';
      noteElement.firstChild.textContent = message;
      noteElement.classList.add('on');
      hudState.shownNoteKey = 'кортеж';
    },
    siren: (motorcadeCar, groundDistance) =>
      citySound.siren(
        placementState.playerMode == 'sub' ? 1000000000 : vectorLength(groundDistance, player.eyeHeight - 2),
        motorcadeCar ? soundPan(motorcadeCar.x, motorcadeCar.y) : 0,
      ),
  });
}

/** корабли и их стоянки */
export function setUpShips() {
  streetTrafficState.ships = createShipTraffic(
    (x, y) =>
      isWaterAt(x, y) &&
      !groundHeightState.isInsidePier(x, y) &&
      !floodState.isWaterBlocked(x, y) &&
      (floodState.waterLevel < -1 || roadDeckHeightAt(x, y, 30) < -5),
    (x, y) => roadDeckHeightAt(x, y, 60) > 0.5,
  );
  for (const [x, y, shipKind] of [
    [-40, 190, 2],
    [-120, 185, 1],
    [210, 250, 1],
    [-420, 120, 1],
    [-560, 60, 2],
    [420, 320, 0],
    [-700, 250, 3],
    [-1400, -250, 1],
    [-4500, 2950, 5],
    [-4530, 2990, 5],
    [-4560, 2960, 5],
    [-4590, 2930, 5],
    [-4480, 3020, 5],
    [-4620, 2900, 5],
  ]) {
    streetTrafficState.ships.berth(x, y, shipKind);
  }
}

/** бой идёт в пустом городе: из машин на улицах только стоящие, на площадях никого */
export function emptyStreets() {
  const { trams, ships, carTraffic } = streetTrafficState;
  trams.step = ships.step = carTraffic.step = () => {};
  ships.length = ships.moor.length = 0;
  walkersState.crowd.plaza = () => [];
}

/** станции и поезда метро */
export function setUpMetro() {
  metroModeState.metroStations = listMetroStations(tileStreamingState.city);
  for (const [stationName, longitude, latitude] of [
    ['Фрунзенская', 30.31748, 59.90628],
    ['Парк Победы', 30.32182, 59.86633],
  ]) {
    if (!metroModeState.metroStations.some((station) => station[0] == stationName)) {
      metroModeState.metroStations.push([stationName, ...projectLonLat(longitude, latitude)]);
    }
  }
  metroModeState.metro = createMetro({
    sharedUniforms,
    renderer,
    player,
    citySound,
    toast: showToast,
    makeUniform,
    findEntrance: (stationName) => metroModeState.metroStations.find((station) => station[0] == stationName),
    slow:
      mustCompileInSequence &&
      ((startCompile, onReady) => {
        const ticket = new ShaderTicket(['', '', ''], 0);
        ticket.createMaterial = startCompile;
        ticket.onReady = onReady;
        sequentialTickets.push(ticket);
        return ticket;
      }),
    fade: fadeThrough,
    out: () => leaveMetro(),
  });
}

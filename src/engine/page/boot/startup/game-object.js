import { tileIndexAt } from '../../../shared/city/grid.js';
import { pendingTileJobs } from '../../../shared/tiles/tile-streaming.js';
import {
  addressInFront,
  groundHeightAt,
  groundHeightState,
  isWaterAt,
  raisePalaceBridge,
  roadDeckHeightAt,
  streetNameAt,
} from '../../city/ground-height.js';
import { landmarkEntries, landmarkLodState } from '../../landmarks/landmark-lod.js';
import { sidewalkOffsetForDebug } from '../../people/sidewalks.js';
import { shownSitters } from '../../people/sitters.js';
import { walkers, walkersState } from '../../people/walkers/kit.js';
import {
  fireworksLeft,
  launchShip,
  playFireworks,
  riverFestivalState,
  startScarletSails,
  toggleFireworks,
} from '../../places/river-festival.js';
import { boatObstacles, enterBoat, findBoatSpot, pushBoatOffShips } from '../../player/boat-mode.js';
import { collideWithParkedCars, isInsideBuilding, isInsideLandmark, wallSegmentsOf } from '../../player/collision.js';
import { canOpenGlider, currentGlider, openGlider, startGlide, toggleGlider } from '../../player/glide-mode.js';
import { enterMetro, leaveMetro, metroModeState, rideToStation } from '../../player/metro-mode.js';
import { movePlayer, movementState } from '../../player/movement.js';
import {
  findClearSpot,
  goToBuilding,
  goToPlace,
  jumpWhenReady,
  placePlayer,
  placementState,
  player,
  setPlayerMode,
} from '../../player/placement.js';
import { startRide } from '../../player/ride-mode.js';
import { climbColonnade, climbRoof, leaveColonnade, moveOnColonnade, roofCatSpot, roofWalker } from '../../player/roof-mode.js';
import { citySound } from '../../player/surroundings.js';
import { boardTram, leaveTram, riddenTram, rideNearestTram, tramModeState } from '../../player/tram-mode.js';
import { canBoardCar, carState, fleet, isCarMarked, playerCar, startDriving } from '../../player/vehicle-modes.js';
import { propGeometries } from '../../props/prop-geometries.js';
import { batchState, drawPass, farShaderDistances, horizonOcclusion } from '../../render/draw-pass.js';
import { liteFragmentFor, materialBaker, shaderIdOf } from '../../render/materials.js';
import { meshes } from '../../render/mesh-registry.js';
import { postPipeline } from '../../render/post-processing.js';
import { camera, gpuProfiler, renderFrame, renderFrameState, waterProbe } from '../../render/render-frame.js';
import {
  compileScheduler,
  compilingCount,
  hintedCompilingCount,
  isWantedOrHinted,
  pendingTickets,
  sequentialJob,
  sequentialPriority,
  sequentialTickets,
  shaderRank,
  shaderTickets,
  urgentCompilingCount,
  urgentShadersLeft,
} from '../../render/shader-queue.js';
import { plainShadowMode } from '../../render/shadow-maps.js';
import { sharedUniforms } from '../../render/shared-uniforms.js';
import { streetLightsState } from '../../render/street-lights.js';
import { timeOfDayPresets } from '../../render/time-of-day.js';
import { isMobile, mustCompileInSequence, renderer, resizeRender } from '../../render/webgl-renderer.js';
import { isWallShaderFull, tileAssemblyState } from '../../tiles/tile-assembly.js';
import { areTilesReady, detailTiles, missingTileCount, tileStreamingState, tiles } from '../../tiles/tile-streaming.js';
import { leanMode, setLeanMode, visibilityState } from '../../tiles/visibility.js';
import {
  isRoadShut,
  movingCars,
  roadDirectionAt,
  standingCars,
  startMotorcade,
  streetTrafficState,
  updateRoadsNear,
} from '../../traffic/street-traffic.js';
import { mapPins, toggleCityMap } from '../../ui/city-map.js';
import { graphicsSettingDefs, gs, setSetting } from '../../ui/graphics-settings.js';
import { hudState, showToast, updateHud } from '../../ui/hud.js';
import { landmarkLabels } from '../../ui/landmark-labels.js';
import { searchPlaces } from '../../ui/place-search.js';
import { FLOOD_WATER_LEVEL, NORMAL_WATER_LEVEL, canBoatBeAt, floodState, toggleFlood } from '../../water/flood.js';
import { currentSky, dayStateState, setRain, setTimeOfDay, setWeather, weather } from '../../weather/day-state.js';
import { coverWithSnapshot, isVeilUp } from '../enter-city.js';
import {
  applyQuality,
  applySettingChange,
  chooseQuality,
  frameCounters,
  qualityLevel,
  qualityLevelState,
  requestedQuality,
  updateScheduler,
} from '../quality-level.js';
import { quality } from '../quality.js';

/** рисование, шейдеры, качество */
const describeRendering = () => ({
  compileScheduler,
  updateScheduler,
  quality,
  shaderTickets,
  shaderRank,
  pfOf: liteFragmentFor,
  gpuProfiler,
  farShaderDistances,
  leanMode,
  wkSet: setLeanMode,
  plainShadowMode,
  lmFull: (isFullDetail) => {
    landmarkLodState.isFullDetailForced = isFullDetail;
    visibilityState[3] = -1;
  },
  lmBad: (isCoarsest) => {
    landmarkLodState.isCoarsestForced = isCoarsest;
    visibilityState[3] = -1;
  },
  watch: (isWatching) => {
    qualityLevelState.isWatchingStats = isWatching;
    renderer.info.autoReset = !isWatching;
  },
  waterProbe,
  getLandmarkEntries: () => landmarkEntries,
  graphicsSettingDefs,
  frameCounters,
  timeOfDayPresets,
  get materialBaker() {
    return materialBaker;
  },
  postPipeline,
  sharedUniforms,
  applyQuality: (level) => {
    applyQuality(level);
    updateHud();
  },
  setG: (settingKey, settingValue) => {
    const result = setSetting(settingKey, settingValue, requestedQuality);
    applySettingChange(settingKey);
    return result;
  },
  get qualityLevel() {
    return requestedQuality;
  },
  hasUrgentShaders: () => urgentCompilingCount + hintedCompilingCount > 0 || pendingTickets.some(isWantedOrHinted),
  describeUrgentShaders: () => [
    urgentCompilingCount,
    hintedCompilingCount,
    compilingCount,
    pendingTickets.length,
    pendingTickets
      .filter(isWantedOrHinted)
      .map((ticket) => ticket.w + '/' + ticket.hintPriority + ' ' + shaderIdOf(ticket.a[1]) + '|' + ticket.a[2].slice(0, 40))
      .slice(0, 6)
      .join('; '),
  ],
  get sequentialShadersLeft() {
    const now = performance.now();
    return sequentialTickets.filter((ticket) => sequentialPriority(ticket, now) > 0).length + (sequentialJob ? 1 : 0);
  },
  get wantedSequentialShaders() {
    return sequentialTickets.filter((ticket) => ticket.w > 0).length;
  },
  get full() {
    return isWallShaderFull || (isMobile && !qualityLevel && !!tileAssemblyState.pendingWallUpgrade);
  },
  get qualityState() {
    return {
      qual: qualityLevel,
      economyLevel: qualityLevelState.economyLevel,
      scale: qualityLevelState.resolutionScale,
      hero: isVeilUp,
      ...qualityLevelState.frameGovernor.state,
    };
  },
  frameGovernor: qualityLevelState.frameGovernor,
  get graphicsPanel() {
    return qualityLevelState.graphicsPanel;
  },
  pickQ: chooseQuality,
  setEconomyLevel: (economyLevel) => {
    qualityLevelState.economyLevel = economyLevel;
    resizeRender();
  },
  drawM: () => drawPass('m', camera),
  camera,
  get horizonOcclusion() {
    return horizonOcclusion;
  },
  setResolutionScale: (scale) => {
    qualityLevelState.resolutionScale = scale;
    resizeRender();
  },
  renderer,
  batchStats: batchState,
  get left() {
    return missingTileCount + (mustCompileInSequence ? 0 : urgentShadersLeft());
  },
  get landmarkWorker() {
    return landmarkLodState.currentLandmarkWorker();
  },
  get all() {
    return [...meshes, ...[...tiles.values(), ...detailTiles.values()].flatMap((tile) => tile.meshes)];
  },
  rend: renderFrame,
});

/** город: плитки, дома, вода, поиск места */
const describeCity = (loading) => ({
  segs: wallSegmentsOf,
  tileOf: tileIndexAt,
  isInsideBuilding,
  inSol: isInsideLandmark,
  roads: updateRoadsNear,
  shut: isRoadShut,
  city: tileStreamingState.city,
  tiles,
  detailTiles,
  queue: loading.arrivedTiles,
  pend: pendingTileJobs,
  areTilesReady,
  get extraStreamCenters() {
    return tileStreamingState.extraStreamCenters;
  },
  get treeField() {
    return tileStreamingState.treeField;
  },
  propGeometries,
  isWaterBlocked: (x, y, margin) => floodState.isWaterBlocked(x, y, margin),
  freeAt: findClearSpot,
  wet: (x, y) => groundHeightState.isInsidePier(x, y),
  deck: roadDeckHeightAt,
  water: isWaterAt,
  ground: groundHeightAt,
  streetAt: streetNameAt,
  houseAt: addressInFront,
  onRd: (x, y) => roadDirectionAt(x, y),
  isNavigable: canBoatBeAt,
  get waterLevel() {
    return floodState.waterLevel;
  },
  setFloodInstantly: (level) => {
    floodState.isFlooding = level > 0;
    floodState.waterLevel = level > 0 ? FLOOD_WATER_LEVEL : NORMAL_WATER_LEVEL;
    sharedUniforms.uWl.value = floodState.waterLevel;
  },
  setFlood: toggleFlood,
  get flooded() {
    return floodState.isFlooding;
  },
  raiseBridge: raisePalaceBridge,
  get bridgeRaised() {
    return groundHeightState.isBridgeRaisedByPlayers;
  },
  bridge: (openness) => {
    groundHeightState.bridgeRaise = groundHeightState.bridgeRaiseGoal = openness;
  },
  landmarkLabels,
  search: searchPlaces,
  goHouse: goToBuilding,
  toggleMap: toggleCityMap,
  get mapPins() {
    return mapPins;
  },
  get room() {
    return sidewalkOffsetForDebug;
  },
  get waterEffects() {
    return renderFrameState.waterEffects;
  },
});

/** жизнь города: люди, машины, сценки, погода, огни */
const describeStreet = () => ({
  get crowd() {
    return walkersState.crowd;
  },
  people: walkers,
  sit: () => shownSitters,
  cars: movingCars,
  still: standingCars,
  get carTraffic() {
    return streetTrafficState.carTraffic;
  },
  get flow() {
    return [movingCars.length, streetTrafficState.carTraffic.want, walkers.length, walkers.want];
  },
  get trafficSignals() {
    return streetTrafficState.trafficSignals;
  },
  get convoy() {
    return streetTrafficState.motorcade;
  },
  convoyGo: startMotorcade,
  get trams() {
    return streetTrafficState.trams;
  },
  get tramPassengers() {
    return tramModeState.tramPassengers;
  },
  get ships() {
    return streetTrafficState.ships;
  },
  getParkAnimals: () => hudState.parkAnimals,
  get streetCats() {
    return hudState.streetCats;
  },
  get sceneManager() {
    return hudState.placeScenes;
  },
  getLocalDetails: () => hudState.localDetailsHud,
  meme: goToPlace,
  salute: toggleFireworks,
  playSalute: playFireworks,
  get saluteLeft() {
    return fireworksLeft();
  },
  sails: startScarletSails,
  sailsGo: launchShip,
  get ship() {
    return riverFestivalState.shipState;
  },
  get nightLights() {
    return streetLightsState.nightLights;
  },
  get newYearLights() {
    return streetLightsState.newYearLights;
  },
  weather,
  setWeather,
  setTime: setTimeOfDay,
  get daytime() {
    return dayStateState.timeOfDayKey;
  },
  setRain,
  get getConditions() {
    return currentSky;
  },
  get waterSpray() {
    return renderFrameState.waterSpray;
  },
});

/** игрок: режимы, перемещение, звук */
const describePlayer = () => ({
  graphicsSettings: gs,
  player,
  get mode() {
    return placementState.playerMode;
  },
  setMode: setPlayerMode,
  placePlayer,
  get keys() {
    return placementState.pressedKeys;
  },
  keys_: (keys) => {
    placementState.pressedKeys = keys;
  },
  move: movePlayer,
  step: (stepCount) => {
    for (let stepIndex = 0; stepIndex < stepCount; stepIndex++) {
      movePlayer(1 / 60);
    }
  },
  jump: jumpWhenReady,
  get JP() {
    return placementState.pendingJump;
  },
  cross: coverWithSnapshot,
  iceAt: (x, y) => (movementState.locomotion.ice ? movementState.locomotion.ice(x, y) : 0),
  get looseProps() {
    return movementState.looseProps;
  },
  get particles() {
    return movementState.effects;
  },
  get WK() {
    return movementState.locomotion;
  },
  roofWalker,
  roofIn: climbRoof,
  get cat() {
    return roofCatSpot;
  },
  topIn: climbColonnade,
  topOut: leaveColonnade,
  topMove: moveOnColonnade,
  get MT() {
    return metroModeState.metro;
  },
  subIn: enterMetro,
  subOut: leaveMetro,
  ST: metroModeState.metroStations,
  rideTo: rideToStation,
  ride: startRide,
  glideFrom: startGlide,
  openGlider,
  toggleGlider,
  get canOpenGlider() {
    return canOpenGlider();
  },
  get glider() {
    return currentGlider();
  },
  tramGo: rideNearestTram,
  tramIn: boardTram,
  tramOut: leaveTram,
  get rideT() {
    return riddenTram;
  },
  get nearT() {
    return tramModeState.tramNearby;
  },
  berth: findBoatSpot,
  board: enterBoat,
  bump: pushBoatOffShips,
  hulls: boatObstacles,
  carState,
  playerCar,
  fleet,
  say: showToast,
  driveIn: startDriving,
  canBoard: canBoardCar,
  get carMarked() {
    return isCarMarked();
  },
  carHit: (x, y, height) => playerCar.hit(x, y, height),
  collideWithParkedCars,
  citySound,
});

/** Объект игры: им движок отдаёт себя частям вокруг и тестам. Поля с get читают текущее состояние. */
export function createGameObject(loading) {
  const game = {};
  for (const part of [describeRendering(), describeCity(loading), describeStreet(), describePlayer()]) {
    Object.defineProperties(game, Object.getOwnPropertyDescriptors(part));
  }
  return game;
}

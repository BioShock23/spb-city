import { tileIndexAt } from '../../../shared/city/grid.js';
import { pendingTileJobs } from '../../../shared/tiles/tile-streaming.js';
import { photoLook } from '../../camera/film-look.js';
import { startTrailer, trailerSessionState, videoRecorder } from '../../cinema/trailer-session.js';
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
import { openPhotoMode, photoSessionState } from '../../photo/photo-session.js';
import { fireworksLeft, launchShip, playFireworks, riverFestivalState, startScarletSails, toggleFireworks } from '../../places/river-festival.js';
import { boatObstacles, enterBoat, findBoatSpot, pushBoatOffShips } from '../../player/boat-mode.js';
import { collideWithParkedCars, isInsideBuilding, isInsideLandmark, wallSegmentsOf } from '../../player/collision.js';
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
import { climbColonnade, climbRoof, leaveColonnade, moveOnColonnade, roofCatSpot, roofWalker } from '../../player/roof-mode.js';
import { citySound } from '../../player/surroundings.js';
import { boardTram, leaveTram, riddenTram, rideNearestTram, tramModeState } from '../../player/tram-mode.js';
import { carState, playerCar, startDriving, startParaglider, vehicleModesState } from '../../player/vehicle-modes.js';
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
import { cityTour, goToTourStop, placeTourCamera, showTourStop, toggleTour } from '../../tour/city-tour.js';
import { TOUR_STOPS } from '../../tour/facts.js';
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
import { hudState, updateHud } from '../../ui/hud.js';
import { landmarkLabels } from '../../ui/landmark-labels.js';
import { searchPlaces } from '../../ui/place-search.js';
import { FLOOD_WATER_LEVEL, NORMAL_WATER_LEVEL, canBoatBeAt, floodState, toggleFlood } from '../../water/flood.js';
import { currentSky, dayStateState, setRain, setTimeOfDay, setWeather, skyAtHour, weather } from '../../weather/day-state.js';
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
  WKQ: compileScheduler,
  PC: updateScheduler,
  CARE: quality,
  okS: shaderTickets,
  wkC: shaderRank,
  pfOf: liteFragmentFor,
  GT: gpuProfiler,
  FARZ: farShaderDistances,
  WGK: leanMode,
  wkSet: setLeanMode,
  SHOFF: plainShadowMode,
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
  MIR: waterProbe,
  LMC: () => landmarkEntries,
  GD: graphicsSettingDefs,
  STAT: frameCounters,
  PR: timeOfDayPresets,
  get MTL() {
    return materialBaker;
  },
  PP: postPipeline,
  G: sharedUniforms,
  setQ_: (level) => {
    applyQuality(level);
    updateHud();
  },
  setG: (settingKey, settingValue) => {
    const result = setSetting(settingKey, settingValue, requestedQuality);
    applySettingChange(settingKey);
    return result;
  },
  get lq() {
    return requestedQuality;
  },
  auq: () => urgentCompilingCount + hintedCompilingCount > 0 || pendingTickets.some(isWantedOrHinted),
  auL: () => [
    urgentCompilingCount,
    hintedCompilingCount,
    compilingCount,
    pendingTickets.length,
    pendingTickets
      .filter(isWantedOrHinted)
      .map((ticket) => ticket.w + '/' + ticket.h + ' ' + shaderIdOf(ticket.a[1]) + '|' + ticket.a[2].slice(0, 40))
      .slice(0, 6)
      .join('; '),
  ],
  get shq() {
    const now = performance.now();
    return sequentialTickets.filter((ticket) => sequentialPriority(ticket, now) > 0).length + (sequentialJob ? 1 : 0);
  },
  get shq_() {
    return sequentialTickets.filter((ticket) => ticket.w > 0).length;
  },
  get full() {
    return isWallShaderFull || (isMobile && !qualityLevel && !!tileAssemblyState.pendingWallUpgrade);
  },
  get fit() {
    return {
      qual: qualityLevel,
      eco: qualityLevelState.economyLevel,
      scale: qualityLevelState.resolutionScale,
      hero: isVeilUp,
      ...qualityLevelState.frameGovernor.state,
    };
  },
  AU: qualityLevelState.frameGovernor,
  get UI() {
    return qualityLevelState.graphicsPanel;
  },
  pickQ: chooseQuality,
  eco_: (economyLevel) => {
    qualityLevelState.economyLevel = economyLevel;
    resizeRender();
  },
  drawM: () => drawPass('m', camera),
  cam: camera,
  get OC() {
    return horizonOcclusion;
  },
  scale_: (scale) => {
    qualityLevelState.resolutionScale = scale;
    resizeRender();
  },
  renderer,
  PK: batchState,
  get left() {
    return missingTileCount + (mustCompileInSequence ? 0 : urgentShadersLeft());
  },
  get HW() {
    return landmarkLodState.currentLandmarkWorker();
  },
  get all() {
    return [...meshes, ...[...tiles.values(), ...detailTiles.values()].flatMap((tile) => tile.m)];
  },
  rend: renderFrame,
});

/** город: плитки, дома, вода, поиск места */
const describeCity = (loading) => ({
  segs: wallSegmentsOf,
  tileOf: tileIndexAt,
  inB: isInsideBuilding,
  inSol: isInsideLandmark,
  roads: updateRoadsNear,
  shut: isRoadShut,
  C: tileStreamingState.city,
  tiles,
  det: detailTiles,
  queue: loading.arrivedTiles,
  pend: pendingTileJobs,
  near_: areTilesReady,
  get FOC() {
    return tileStreamingState.extraStreamCenters;
  },
  get TRS() {
    return tileStreamingState.treeField;
  },
  P: propGeometries,
  blk: (x, y, margin) => floodState.isWaterBlocked(x, y, margin),
  freeAt: findClearSpot,
  wet: (x, y) => groundHeightState.isInsidePier(x, y),
  deck: roadDeckHeightAt,
  water: isWaterAt,
  ground: groundHeightAt,
  streetAt: streetNameAt,
  houseAt: addressInFront,
  onRd: (x, y) => roadDirectionAt(x, y),
  nav: canBoatBeAt,
  get wl() {
    return floodState.waterLevel;
  },
  wl_: (level) => {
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
  TAG: landmarkLabels,
  search: searchPlaces,
  goHouse: goToBuilding,
  toggleMap: toggleCityMap,
  get mks() {
    return mapPins;
  },
  get room() {
    return sidewalkOffsetForDebug;
  },
  get WT() {
    return renderFrameState.waterEffects;
  },
});

/** жизнь города: люди, машины, сценки, погода, огни */
const describeStreet = () => ({
  get CRW() {
    return walkersState.crowd;
  },
  men: walkers,
  sit: () => shownSitters,
  cars: movingCars,
  still: standingCars,
  get TF() {
    return streetTrafficState.carTraffic;
  },
  get flow() {
    return [movingCars.length, streetTrafficState.carTraffic.want, walkers.length, walkers.want];
  },
  get SG() {
    return streetTrafficState.trafficSignals;
  },
  get convoy() {
    return streetTrafficState.motorcade;
  },
  convoyGo: startMotorcade,
  get TR() {
    return streetTrafficState.trams;
  },
  get TC() {
    return tramModeState.tramPassengers;
  },
  get BT() {
    return streetTrafficState.ships;
  },
  CRT: () => hudState.parkAnimals,
  get CT() {
    return hudState.streetCats;
  },
  get SCN() {
    return hudState.placeScenes;
  },
  DNX: () => hudState.localDetailsHud,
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
  get NT() {
    return streetLightsState.nightLights;
  },
  get NY() {
    return streetLightsState.newYearLights;
  },
  WX: weather,
  setWeather,
  setTime: setTimeOfDay,
  get daytime() {
    return dayStateState.timeOfDayKey;
  },
  setRain,
  get cur() {
    return currentSky;
  },
  get FX() {
    return renderFrameState.waterSpray;
  },
});

/** игрок: режимы, перемещение, экскурсия, звук */
const describePlayer = () => ({
  gs,
  pl: player,
  get mode() {
    return placementState.playerMode;
  },
  setMode: setPlayerMode,
  tp: placePlayer,
  keys: placementState.pressedKeys,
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
  get TH() {
    return movementState.throwing;
  },
  get DB() {
    return movementState.effects;
  },
  get WK() {
    return movementState.locomotion;
  },
  RF: roofWalker,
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
  ride: rideToStation,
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
  drv: carState,
  CAR: playerCar,
  driveIn: startDriving,
  carHit: (x, y, height) => playerCar.hit(x, y, height),
  cars_: collideWithParkedCars,
  tourStart: toggleTour,
  tourGo: goToTourStop,
  TOURs: TOUR_STOPS,
  tourShow: showTourStop,
  tourCam: placeTourCamera,
  get TO() {
    return cityTour;
  },
  SN: citySound,
});

/** режимы съёмки и полёта: не видны при переборе полей */
const hiddenFields = () => ({
  CN: {
    get: () => trailerSessionState.trailer,
  },
  PH: {
    get: () => photoSessionState.photoMode,
  },
  PW: {
    get: () => vehicleModesState.paraglider,
  },
  SK: {
    get: () => vehicleModesState.skater,
  },
  RC: {
    get: () => videoRecorder,
  },
  CX: {
    value: photoLook,
  },
  cineGo: {
    value: startTrailer,
  },
  photoGo: {
    value: openPhotoMode,
  },
  wingGo: {
    value: startParaglider,
  },
  sunAt: {
    value: skyAtHour,
  },
});

/** Объект игры: им движок отдаёт себя частям вокруг и тестам. Поля с get читают текущее состояние. */
export function createGameObject(loading) {
  const game = {};
  for (const part of [describeRendering(), describeCity(loading), describeStreet(), describePlayer()]) {
    Object.defineProperties(game, Object.getOwnPropertyDescriptors(part));
  }
  return Object.defineProperties(game, hiddenFields());
}

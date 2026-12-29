import { hooks } from '../../../game.js';
import { tileIndexAt } from '../../shared/city/grid.js';
import { pendingTileJobs } from '../../shared/tiles/tile-streaming.js';
import { applyFilmLook, photoLook } from '../camera/film-look.js';
import { createTrailerSession, startTrailer, trailerSessionState, videoRecorder } from '../cinema/trailer-session.js';
import { addressInFront, groundHeightAt, groundHeightState, isWaterAt, roadDeckHeightAt, streetNameAt } from '../city/ground-height.js';
import { landmarkEntries, landmarkLodState } from '../landmarks/landmark-lod.js';
import { sidewalkOffsetForDebug } from '../people/sidewalks.js';
import { shownSitters } from '../people/sitters.js';
import { walkers, walkersState } from '../people/walkers/kit.js';
import { createPhotoSession, openPhotoMode, photoSessionState } from '../photo/photo-session.js';
import { launchShip, riverFestivalState, startScarletSails, toggleFireworks } from '../places/river-festival.js';
import { boatObstacles, enterBoat, findBoatSpot, pushBoatOffShips } from '../player/boat-mode.js';
import { collideWithParkedCars, isInsideBuilding, isInsideLandmark, wallSegmentsOf } from '../player/collision.js';
import { enterMetro, leaveMetro, metroModeState, rideToStation } from '../player/metro-mode.js';
import { movePlayer, movementState } from '../player/movement.js';
import {
  findClearSpot,
  goToBuilding,
  goToPlace,
  jumpWhenReady,
  placePlayer,
  placementState,
  player,
  setPlayerMode,
} from '../player/placement.js';
import { climbColonnade, climbRoof, leaveColonnade, moveOnColonnade, roofCatSpot, roofWalker } from '../player/roof-mode.js';
import { citySound } from '../player/surroundings.js';
import { boardTram, leaveTram, riddenTram, rideNearestTram, tramModeState } from '../player/tram-mode.js';
import { carState, playerCar, startDriving, startParaglider, vehicleModesState } from '../player/vehicle-modes.js';
import { buildPropCatalog } from '../props/prop-catalog.js';
import { buildPropGeometry, propGeometries } from '../props/prop-geometries.js';
import { addCatProto } from '../props/structures.js';
import { batchState, drawPass, farShaderDistances, horizonOcclusion } from '../render/draw-pass.js';
import { liteFragmentFor, materialBaker, shaderIdOf } from '../render/materials.js';
import { meshes } from '../render/mesh-registry.js';
import { postPipeline } from '../render/post-processing.js';
import { camera, gpuProfiler, renderFrame, renderFrameState, waterProbe } from '../render/render-frame.js';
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
} from '../render/shader-queue.js';
import { plainShadowMode } from '../render/shadow-maps.js';
import { sharedUniforms } from '../render/shared-uniforms.js';
import { streetLightsState } from '../render/street-lights.js';
import { timeOfDayPresets } from '../render/time-of-day.js';
import {
  crashCareLevel,
  isMobile,
  isSoftwareRendering,
  mustCompileInSequence,
  renderer,
  resizeRender,
  showNoGpuMessage,
} from '../render/webgl-renderer.js';
import { isWallShaderFull, tileAssemblyState } from '../tiles/tile-assembly.js';
import { areTilesReady, detailTiles, missingTileCount, tileStreamingState, tiles } from '../tiles/tile-streaming.js';
import { leanMode, setLeanMode, visibilityState } from '../tiles/visibility.js';
import { cityTour, cityTourState, goToTourStop, placeTourCamera, showTourStop, toggleTour } from '../tour/city-tour.js';
import { TOUR_STOPS } from '../tour/facts.js';
import { registerServiceCars } from '../traffic/car-models.js';
import { buildCarModels, refineCarModels } from '../traffic/car-paint.js';
import { registerShips } from '../traffic/ships.js';
import {
  isRoadShut,
  movingCars,
  roadDirectionAt,
  standingCars,
  startMotorcade,
  streetTrafficState,
  updateRoadsNear,
} from '../traffic/street-traffic.js';
import { createTrams } from '../traffic/trams.js';
import { registerTransit } from '../traffic/transit-models.js';
import { mapPins, toggleCityMap } from '../ui/city-map.js';
import { setupControls } from '../ui/controls.js';
import { graphicsSettingDefs, gs, setSetting } from '../ui/graphics-settings.js';
import { hudState, updateHud } from '../ui/hud.js';
import { landmarkLabels } from '../ui/landmark-labels.js';
import { searchPlaces } from '../ui/place-search.js';
import { FLOOD_WATER_LEVEL, NORMAL_WATER_LEVEL, canBoatBeAt, floodState, toggleFlood } from '../water/flood.js';
import { currentSky, setRain, setTimeOfDay, setWeather, skyAtHour, weather } from '../weather/day-state.js';
import { coverWithSnapshot, enterCityState, isVeilUp, showLoadingProgress } from './enter-city.js';
import { isFailed, showFailureScreen, showOutOfMemoryScreen } from './failure.js';
import { queryElement } from './page-context.js';
import { afterVisibleTime, waitUntilVisible } from './page-lifecycle.js';
import {
  applyQuality,
  applySettingChange,
  chooseQuality,
  frameCounters,
  qualityLevel,
  qualityLevelState,
  requestedQuality,
  updateScheduler,
} from './quality-level.js';
import { quality } from './quality.js';
import { openCity, unpackCity } from './startup/city-pack.js';
import { startDrawnTextures } from './startup/drawn-textures.js';
import { setUpFarGround } from './startup/far-ground.js';
import { waitForFirstFrame } from './startup/finish-loading.js';
import { createFrameLoop, createLoopState } from './startup/frame-loop.js';
import { createFramePacing, watchActivity } from './startup/frame-pacing.js';
import { requestNextShaders } from './startup/frame-shaders.js';
import { setUpFrameGovernor } from './startup/governor.js';
import { indexRoads, setUpRoadRules } from './startup/index-roads.js';
import { startLandmarks } from './startup/landmark-worker.js';
import { createLoading } from './startup/loading.js';
import { setUpLampMap, setUpLocalDetails, setUpNewYearLights, setUpNightLights } from './startup/night-lights.js';
import { requestPeopleShaders, setUpParaglider, setUpPlayerMovement, setUpSkater } from './startup/player-movement.js';
import { precompileShaders } from './startup/precompile-shaders.js';
import { setUpSky, setUpWater, setUpWaterSpray } from './startup/sky-and-water.js';
import { chooseStartCenter, enterStartPlace, showIntroPlace } from './startup/start-place.js';
import { setUpCrowd, setUpGrass, setUpGulls, setUpParkAnimals, setUpPlaceScenes, setUpStreetCats } from './startup/street-life.js';
import { pauseWorkersWhenHidden, releaseMemoryOnExit, startFirstTileWorkers } from './startup/tile-workers.js';
import { setUpCarTraffic, setUpMetro, setUpMotorcade, setUpShips, setUpTramPassengers } from './startup/traffic.js';
import { setUpBoat, setUpTramDrawing, setUpVehicleDrawing } from './startup/vehicle-drawing.js';
import { allowWallUpgrades } from './startup/wall-upgrade.js';
import { reportStage } from './telemetry.js';

const yieldToBrowser = () => new Promise((resolve) => setTimeout(resolve)).then(() => waitUntilVisible(isMobile));

/** запуск: порядок шагов задаёт порядок случайных чисел, менять его нельзя */
async function startGame() {
  showLoadingProgress(0.05, 'Распаковываю город');
  await new Promise((resolve) => setTimeout(resolve, 30));
  const { precompilePromise, isDirect3D } = precompileShaders();
  allowWallUpgrades();
  const { packedCity, workerUrl, cityBytes } = await unpackCity();
  reportStage('raw');
  showLoadingProgress(0.2);
  const loading = createLoading(packedCity, workerUrl, chooseStartCenter());
  startFirstTileWorkers(loading, cityBytes);
  releaseMemoryOnExit(loading);
  openCity(cityBytes);
  showLoadingProgress(0.3);
  startDrawnTextures(loading);
  startLandmarks(loading);
  reportStage('workers');
  if (isMobile) {
    pauseWorkersWhenHidden(loading);
  }
  await yieldToBrowser();
  setUpRoadRules();
  await yieldToBrowser();
  await indexRoads(yieldToBrowser);
  showLoadingProgress(0.4, 'Ставлю памятники');
  await yieldToBrowser();
  buildPropCatalog();
  await yieldToBrowser();
  await yieldToBrowser();
  setUpSky();
  await yieldToBrowser();
  setUpWater();
  setUpFarGround();
  await yieldToBrowser();
  addCatProto(propGeometries, buildPropGeometry);
  await yieldToBrowser();
  showLoadingProgress(0.45);
  buildCarModels(propGeometries, buildPropGeometry);
  await yieldToBrowser();
  registerServiceCars(propGeometries, buildPropGeometry);
  refineCarModels(propGeometries);
  registerTransit(propGeometries, buildPropGeometry);
  registerShips(propGeometries, buildPropGeometry);
  showLoadingProgress(0.5);
  await yieldToBrowser();
  setUpVehicleDrawing();
  setUpCrowd();
  setUpTramDrawing();
  setUpGulls();
  setUpGrass();
  streetTrafficState.trams = createTrams(tileStreamingState.city);
  setUpPlaceScenes();
  setUpParkAnimals();
  setUpStreetCats();
  setUpTramPassengers();
  setUpCarTraffic();
  setUpMotorcade();
  setUpShips();
  setUpMetro();
  setUpWaterSpray();
  setUpBoat();
  trailerSessionState.trailer = createTrailerSession();
  photoSessionState.photoMode = createPhotoSession();
  await yieldToBrowser();
  setUpPlayerMovement();
  await yieldToBrowser();
  setUpLampMap();
  setUpNightLights();
  setUpLocalDetails();
  setUpNewYearLights();
  setUpSkater();
  setUpParaglider();
  requestPeopleShaders();
  resizeRender();
  setupControls();
  updateHud();
  applyFilmLook(gs.film);
  showLoadingProgress(0.55, 'Строю кварталы');
  const loop = createLoopState();
  const pacing = createFramePacing();
  enterStartPlace();
  cityTourState.stepIntroCamera = () => {};
  showIntroPlace(loop.startSpot);
  requestNextShaders(loop, precompilePromise, isDirect3D);
  setUpFrameGovernor(pacing);
  const handleAnimationFrame = createFrameLoop(loading, loop, pacing);
  watchActivity(pacing);
  await waitForFirstFrame(loading, loop);
  reportStage('loop');
  requestAnimationFrame(handleAnimationFrame);
  window.__spb = {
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
    segs: wallSegmentsOf,
    tileOf: tileIndexAt,
    watch: (isWatching) => {
      qualityLevelState.isWatchingStats = isWatching;
      renderer.info.autoReset = !isWatching;
    },
    MIR: waterProbe,
    LMC: () => landmarkEntries,
    CRT: () => hudState.parkAnimals,
    DNX: () => hudState.localDetailsHud,
    iceAt: (x, y) => (movementState.locomotion.ice ? movementState.locomotion.ice(x, y) : 0),
    GD: graphicsSettingDefs,
    STAT: frameCounters,
    PR: timeOfDayPresets,
    get WT() {
      return renderFrameState.waterEffects;
    },
    get FX() {
      return renderFrameState.waterSpray;
    },
    get MTL() {
      return materialBaker;
    },
    gs,
    get TH() {
      return movementState.throwing;
    },
    get DB() {
      return movementState.effects;
    },
    get WK() {
      return movementState.locomotion;
    },
    move: movePlayer,
    get CRW() {
      return walkersState.crowd;
    },
    PP: postPipeline,
    get TRS() {
      return tileStreamingState.treeField;
    },
    WX: weather,
    G: sharedUniforms,
    setWeather,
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
    sit: () => shownSitters,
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
    inB: isInsideBuilding,
    toggleMap: toggleCityMap,
    get mks() {
      return mapPins;
    },
    get convoy() {
      return streetTrafficState.motorcade;
    },
    convoyGo: startMotorcade,
    still: standingCars,
    P: propGeometries,
    get cur() {
      return currentSky;
    },
    get TF() {
      return streetTrafficState.carTraffic;
    },
    roads: updateRoadsNear,
    shut: isRoadShut,
    get flow() {
      return [movingCars.length, streetTrafficState.carTraffic.want, walkers.length, walkers.want];
    },
    get full() {
      return isWallShaderFull || (isMobile && !qualityLevel && !!tileAssemblyState.pendingWallUpgrade);
    },
    meme: goToPlace,
    blk: (x, y, margin) => floodState.isWaterBlocked(x, y, margin),
    get room() {
      return sidewalkOffsetForDebug;
    },
    get CT() {
      return hudState.streetCats;
    },
    get SCN() {
      return hudState.placeScenes;
    },
    salute: toggleFireworks,
    get NT() {
      return streetLightsState.nightLights;
    },
    get NY() {
      return streetLightsState.newYearLights;
    },
    freeAt: findClearSpot,
    get FOC() {
      return tileStreamingState.extraStreamCenters;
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
    eco_: (economyLevel2) => {
      qualityLevelState.economyLevel = economyLevel2;
      resizeRender();
    },
    drawM: () => drawPass('m', camera),
    cam: camera,
    onRd: (x, y) => roadDirectionAt(x, y),
    get JP() {
      return placementState.pendingJump;
    },
    get OC() {
      return horizonOcclusion;
    },
    near_: areTilesReady,
    jump: jumpWhenReady,
    cross: coverWithSnapshot,
    scale_: (scale) => {
      qualityLevelState.resolutionScale = scale;
      resizeRender();
    },
    get SG() {
      return streetTrafficState.trafficSignals;
    },
    RF: roofWalker,
    roofIn: climbRoof,
    get cat() {
      return roofCatSpot;
    },
    get MT() {
      return metroModeState.metro;
    },
    subIn: enterMetro,
    subOut: leaveMetro,
    inSol: isInsideLandmark,
    wet: (x, y) => groundHeightState.isInsidePier(x, y),
    deck: roadDeckHeightAt,
    berth: findBoatSpot,
    board: enterBoat,
    topIn: climbColonnade,
    topOut: leaveColonnade,
    TAG: landmarkLabels,
    topMove: moveOnColonnade,
    tramGo: rideNearestTram,
    bump: pushBoatOffShips,
    hulls: boatObstacles,
    tramIn: boardTram,
    tramOut: leaveTram,
    get rideT() {
      return riddenTram;
    },
    get nearT() {
      return tramModeState.tramNearby;
    },
    sails: startScarletSails,
    sailsGo: launchShip,
    get ship() {
      return riverFestivalState.shipState;
    },
    setFlood: toggleFlood,
    nav: canBoatBeAt,
    get wl() {
      return floodState.waterLevel;
    },
    wl_: (floodState2) => {
      floodState.isFlooding = floodState2 > 0;
      floodState.waterLevel = floodState2 > 0 ? FLOOD_WATER_LEVEL : NORMAL_WATER_LEVEL;
      sharedUniforms.uWl.value = floodState.waterLevel;
    },
    get TR() {
      return streetTrafficState.trams;
    },
    get TC() {
      return tramModeState.tramPassengers;
    },
    get BT() {
      return streetTrafficState.ships;
    },
    ST: metroModeState.metroStations,
    ride: rideToStation,
    SN: citySound,
    pl: player,
    tp: placePlayer,
    setMode: setPlayerMode,
    setTime: setTimeOfDay,
    setRain,
    drv: carState,
    CAR: playerCar,
    driveIn: startDriving,
    keys_: (keys) => {
      placementState.pressedKeys = keys;
    },
    carHit: (x, y, height) => playerCar.hit(x, y, height),
    tourStart: toggleTour,
    cars_: collideWithParkedCars,
    tourGo: goToTourStop,
    TOURs: TOUR_STOPS,
    tourShow: showTourStop,
    tourCam: placeTourCamera,
    get TO() {
      return cityTour;
    },
    bridge: (openness) => {
      groundHeightState.bridgeRaise = groundHeightState.bridgeRaiseGoal = openness;
    },
    tiles,
    det: detailTiles,
    queue: loading.arrivedTiles,
    pend: pendingTileJobs,
    C: tileStreamingState.city,
    renderer,
    search: searchPlaces,
    goHouse: goToBuilding,
    PK: batchState,
    get left() {
      return missingTileCount + (mustCompileInSequence ? 0 : urgentShadersLeft());
    },
    get mode() {
      return placementState.playerMode;
    },
    cars: movingCars,
    men: walkers,
    water: isWaterAt,
    ground: groundHeightAt,
    streetAt: streetNameAt,
    houseAt: addressInFront,
    keys: placementState.pressedKeys,
    get HW() {
      return landmarkLodState.currentLandmarkWorker();
    },
    get all() {
      return [...meshes, ...[...tiles.values(), ...detailTiles.values()].flatMap((tile) => tile.m)];
    },
    rend: renderFrame,
    step: (stepCount) => {
      for (let stepIndex = 0; stepIndex < stepCount; stepIndex++) {
        movePlayer(1 / 60);
      }
    },
  };
  Object.defineProperties(window.__spb, {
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
  hooks.start(window.__spb);
}

export function launchGame() {
  isSoftwareRendering
    ? showNoGpuMessage()
    : crashCareLevel
      ? (startGame().catch((error) => {
          console.error(error);
          showFailureScreen('Город не запустился. Обнови страницу, а если не поможет, обнови браузер', error.message);
        }),
        afterVisibleTime(75000, () => {
          if (!(enterCityState.isWorldReady || isFailed())) {
            reportStage('slow');
            queryElement('#st').textContent += '. Дольше обычного: если так и стоит, обнови страницу';
          }
        }))
      : showOutOfMemoryScreen();
}

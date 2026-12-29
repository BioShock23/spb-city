import { hooks } from '../../../game.js';
import { tileIndexAt } from '../../shared/city/grid.js';
import { vectorLength } from '../../shared/math/vector-length.js';
import { pendingTileJobs } from '../../shared/tiles/tile-streaming.js';
import { applyFilmLook, photoLook } from '../camera/film-look.js';
import { createTrailerSession, startTrailer, trailerSessionState, videoRecorder } from '../cinema/trailer-session.js';
import { distanceOutsideCity } from '../city/bounds.js';
import {
  addressInFront,
  groundHeightAt,
  groundHeightState,
  isWaterAt,
  roadDeckHeightAt,
  stepPalaceBridge,
  streetNameAt,
} from '../city/ground-height.js';
import { buildQueue, landmarkEntries, landmarkLodState } from '../landmarks/landmark-lod.js';
import { sidewalkOffsetForDebug } from '../people/sidewalks.js';
import { shownSitters } from '../people/sitters.js';
import { walkers, walkersState } from '../people/walkers/kit.js';
import { createPhotoSession, openPhotoMode, photoSessionState, stepSnapshotShot } from '../photo/photo-session.js';
import { launchShip, riverFestivalState, startScarletSails, stepFestival, toggleFireworks } from '../places/river-festival.js';
import { boatObstacles, enterBoat, findBoatSpot, pushBoatOffShips, waterPlaceName } from '../player/boat-mode.js';
import { collideWithParkedCars, isInsideBuilding, isInsideLandmark, prepareWallSegments, wallSegmentsOf } from '../player/collision.js';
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
  stepJump,
} from '../player/placement.js';
import {
  climbColonnade,
  climbRoof,
  leaveColonnade,
  moveOnColonnade,
  refreshRoofCatSpot,
  roofCatSpot,
  roofWalker,
} from '../player/roof-mode.js';
import { citySound, stepSurroundings } from '../player/surroundings.js';
import { boardTram, leaveTram, riddenTram, rideNearestTram, tramModeState } from '../player/tram-mode.js';
import { carState, playerCar, startDriving, startParaglider, stepCar, vehicleModesState } from '../player/vehicle-modes.js';
import { buildPropCatalog } from '../props/prop-catalog.js';
import { buildPropGeometry, propGeometries, propGeometriesState, updateGrass } from '../props/prop-geometries.js';
import { addCatProto } from '../props/structures.js';
import { batchState, drawPass, farShaderDistances, horizonOcclusion } from '../render/draw-pass.js';
import { bakeQuietUntil, liteFragmentFor, materialBaker, shaderIdOf, stepMaterialBake } from '../render/materials.js';
import { dropMesh, meshes, uploadQueue } from '../render/mesh-registry.js';
import { postPipeline, postProcessingState } from '../render/post-processing.js';
import { camera, gpuProfiler, renderFrame, renderFrameState, waterProbe } from '../render/render-frame.js';
import {
  allMeshLists,
  calmFrames,
  compileQuietUntil,
  compileScheduler,
  compilingCount,
  hasSequentialWork,
  hintedCompilingCount,
  isWanted,
  isWantedOrHinted,
  pendingTickets,
  primeNextProgram,
  pumpSequentialQueue,
  pumpShaderQueue,
  sequentialJob,
  sequentialPriority,
  sequentialTickets,
  shaderQueueState,
  shaderRank,
  shaderRevealQueue,
  shaderTickets,
  shaderWarmupShaderQueue,
  shouldWaitForShaders,
  stepShaderReveal,
  urgentCompilingCount,
  urgentShadersLeft,
} from '../render/shader-queue.js';
import { plainShadowMode } from '../render/shadow-maps.js';
import { sharedUniforms } from '../render/shared-uniforms.js';
import { streetLightsState } from '../render/street-lights.js';
import { timeOfDayPresets } from '../render/time-of-day.js';
import {
  crashCareLevel,
  gl,
  inlineGrade,
  isMobile,
  isSoftwareRendering,
  mustCompileInSequence,
  renderHeight,
  renderWidth,
  renderer,
  resizeRender,
  showNoGpuMessage,
  windowHeight,
  windowWidth,
} from '../render/webgl-renderer.js';
import { isWallShaderFull, tileAssemblyState } from '../tiles/tile-assembly.js';
import { addDetailTile } from '../tiles/tile-assembly/add-detail-tile.js';
import { addTile } from '../tiles/tile-assembly/add-tile.js';
import {
  areTilesReady,
  detailTiles,
  isWeakAndLow,
  missingTileCount,
  streamTiles,
  tileStreamingState,
  tiles,
} from '../tiles/tile-streaming.js';
import { leanMode, setLeanMode, visibilityState } from '../tiles/visibility.js';
import { cityTour, cityTourState, goToTourStop, placeTourCamera, showTourStop, stepTour, toggleTour } from '../tour/city-tour.js';
import { TOUR_STOPS } from '../tour/facts.js';
import { VIEWPOINTS } from '../tour/viewpoints.js';
import { registerServiceCars } from '../traffic/car-models.js';
import { buildCarModels, refineCarModels } from '../traffic/car-paint.js';
import { registerShips } from '../traffic/ships.js';
import { trafficLightState } from '../traffic/signals.js';
import {
  isRoadShut,
  movingCars,
  roadDirectionAt,
  standingCars,
  startMotorcade,
  stepStreet,
  streetTrafficState,
  updateRoadsNear,
} from '../traffic/street-traffic.js';
import { createTrams } from '../traffic/trams.js';
import { registerTransit } from '../traffic/transit-models.js';
import { drawMinimap, isMapOpen, mapPins, toggleCityMap } from '../ui/city-map.js';
import { joystick, lookStick, setupControls } from '../ui/controls.js';
import { graphicsSettingDefs, gs, isUserChanged, setSetting } from '../ui/graphics-settings.js';
import { findScene, hudState, updateHud, updatePlaceNote } from '../ui/hud.js';
import { landmarkLabels, updateLandmarkLabels } from '../ui/landmark-labels.js';
import { searchPlaces } from '../ui/place-search.js';
import { FLOOD_WATER_LEVEL, NORMAL_WATER_LEVEL, canBoatBeAt, floodState, stepFlood, toggleFlood } from '../water/flood.js';
import { currentSky, dayStateState, setRain, setTimeOfDay, setWeather, skyAtHour, weather } from '../weather/day-state.js';
import { setWindStrength } from '../weather/wind.js';
import {
  coverBriefly,
  coverWithSnapshot,
  enterCityState,
  hiddenFrameSamples,
  isContextLost,
  isVeilUp,
  liftVeil,
  restoreAfterReload,
  sampleHiddenFrame,
  showLoadingProgress,
  stepSnapshot,
  updateLoadingProgress,
} from './enter-city.js';
import { isFailed, showFailureScreen, showOutOfMemoryScreen } from './failure.js';
import { createFrameGovernor, initialResolutionScale } from './frame-governor.js';
import { createWarmupRunner } from './frame-scheduler.js';
import { createGpuSync } from './gpu-profile.js';
import { queryElement, resumeState, urlParams } from './page-context.js';
import { afterVisibleTime, waitUntilVisible } from './page-lifecycle.js';
import {
  applyQuality,
  applySettingChange,
  chooseQuality,
  frameCounters,
  frameStats,
  gpuModel,
  gpuWeakness,
  isAutoQuality,
  qualityLevel,
  qualityLevelState,
  requestedQuality,
  updateScheduler,
} from './quality-level.js';
import { quality, sampleFrameForMidMode, sampleStartFrame } from './quality.js';
import { openCity, unpackCity } from './startup/city-pack.js';
import { startDrawnTextures } from './startup/drawn-textures.js';
import { setUpFarGround } from './startup/far-ground.js';
import { indexRoads, setUpRoadRules } from './startup/index-roads.js';
import { startLandmarks } from './startup/landmark-worker.js';
import { createLoading } from './startup/loading.js';
import { setUpLampMap, setUpLocalDetails, setUpNewYearLights, setUpNightLights } from './startup/night-lights.js';
import { requestPeopleShaders, setUpParaglider, setUpPlayerMovement, setUpSkater } from './startup/player-movement.js';
import { precompileShaders } from './startup/precompile-shaders.js';
import { requestDesktopShaders, requestFullShaders, requestLiteShaders } from './startup/shader-requests.js';
import { setUpSky, setUpWater, setUpWaterSpray } from './startup/sky-and-water.js';
import { chooseStartCenter } from './startup/start-place.js';
import { setUpCrowd, setUpGrass, setUpGulls, setUpParkAnimals, setUpPlaceScenes, setUpStreetCats } from './startup/street-life.js';
import { adjustTileWorkers, pauseWorkersWhenHidden, releaseMemoryOnExit, startFirstTileWorkers } from './startup/tile-workers.js';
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
  let areStartTilesReady = false;
  let isCanvasShown = false;
  let lastFrameAt = performance.now();
  const unusedZeroA = 0;
  const unusedZeroB = 0;
  let lastSlowTickAt = 0;
  let isCityReady = false;
  const startParameter = urlParams.get('at');
  if (startParameter) {
    const startCoordinates = startParameter.split(',').map(Number);
    placementState.hasEntered = true;
    queryElement('#start').classList.add('off');
    document.body.classList.add('play');
    placementState.playerMode = 'walk';
    placePlayer(startCoordinates[0], startCoordinates[1], startCoordinates[2] || 0, startCoordinates[3]);
    player.pitch = ((startCoordinates[4] || 0) * Math.PI) / 180;
    if (urlParams.get('m') == 'boat') {
      setPlayerMode('boat');
    }
  } else {
    placementState.playerMode = 'intro';
    const targetScene = urlParams.get('n') && findScene(urlParams.get('n'));
    if (targetScene) {
      setTimeout(() => goToPlace(targetScene.d), 50);
    }
  }
  if (urlParams.get('fl')) {
    floodState.isFlooding = true;
    floodState.waterLevel = FLOOD_WATER_LEVEL;
    sharedUniforms.uWl.value = floodState.waterLevel;
    dayStateState.isRaining = true;
    queryElement('#bfl').classList.add('on');
  }
  if (urlParams.get('b')) {
    groundHeightState.bridgeRaise = groundHeightState.bridgeRaiseGoal = 1;
  }
  cityTourState.stepIntroCamera = () => {};
  const runWarmup = createWarmupRunner([
    () => {
      if (tileStreamingState.city.tram.length) {
        streetTrafficState.trams.sg ??= streetTrafficState.trafficSignals.list;
        streetTrafficState.trams.gr ??= (signal) => trafficLightState(sharedUniforms.uTime.value, signal);
        streetTrafficState.trams.step(0.05, player, false, groundHeightAt, () => {});
      }
      stepStreet(0.05);
    },
    () => hudState.placeScenes.warm(),
    () => quality.weak || void movementState.throwing.step(0.05, 1),
    () => {
      streetTrafficState.ships.step(0.05, player);
    },
    () => renderFrameState.waterEffects.pre(),
    () => {
      drawMinimap();
      return true;
    },
    () => quality.weak || (hudState.streetCats.step(0.05), void hudState.parkAnimals.step(0.05)),
  ]);
  let wallWarmupStep = 0;
  let isTextWarm = 0;
  let veilFrameCount = 0;
  let androidVeilFrames = 0;
  const isAndroid = /Android/.test(navigator.userAgent);
  const startSpot = resumeState ? ['', resumeState.x, resumeState.y, resumeState.a] : VIEWPOINTS[0];
  if (placementState.playerMode == 'intro') {
    const introSpot = startSpot;
    if (resumeState) {
      queryElement('#start').classList.add('re');
    }
    player.x = introSpot[1];
    player.y = introSpot[2];
    player.yaw = (introSpot[3] * Math.PI) / 180;
    player.pitch = 0;
    player.ry = player.y3 = 1.8;
    tileStreamingState.extraStreamCenters = [
      [introSpot[1], introSpot[2], 1300, 720, 0],
      ...(enterCityState.savedPlace ? [[enterCityState.savedPlace.x, enterCityState.savedPlace.y, 1300, 720, 900]] : []),
    ];
  } else {
    liftVeil();
  }
  let areFirstShadersReady = false;
  if (precompilePromise) {
    precompilePromise.then(() => {
      areFirstShadersReady = true;
      if (shaderWarmupShaderQueue && !isDirect3D) {
        requestDesktopShaders();
      }
      if (compileScheduler) {
        requestLiteShaders();
      }
      reportStage('shaders');
    });
  }
  quality.onWeak.push(() => {
    if (!qualityLevel) {
      qualityLevelState.economyLevel = quality.weak ? 2 : 0;
      qualityLevelState.frameGovernor?.reset();
      qualityLevelState.resolutionScale = initialResolutionScale(isMobile, 0, gpuWeakness());
      visibilityState[3] = -1;
      resizeRender();
    }
  });
  qualityLevelState.frameGovernor = createFrameGovernor({
    R: renderer,
    MOB: isMobile,
    cad: (frameCadence) => reportStage('cad', frameCadence),
    np: mustCompileInSequence,
    wait: mustCompileInSequence && !isMobile ? null : createGpuSync(renderer),
    jump: () => (!postProcessingState.usesInlineGrade || quality.lv ? 0 : 1),
    load: () => missingTileCount > 0 || uploadQueue.length > 0,
    hz90: () => frameCount90Hz > 20 && frameCount90Hz > frameCountFaster * 4,
    weak: () => {
      if (!qualityLevel) {
        setLeanMode(true);
      }
    },
    calm: () => {
      const now = performance.now();
      const isCompileQuiet = !compilingCount && now > compileQuietUntil - 800;
      shaderQueueState.shaderPumpQuietUntil = now + (isCompileQuiet ? 1200 : 2500);
      return isCompileQuiet;
    },
    apple: !isMobile && /^Apple/.test(gpuModel),
    on: isAutoQuality,
    lq: () => requestedQuality,
    dpr: () => devicePixelRatio || 1,
    resOf: (level) => graphicsSettingDefs.find((settingDef) => settingDef[0] == 'res')[3][level],
    size: (scale) => {
      qualityLevelState.resolutionScale = scale;
      resizeRender();
    },
    eco: (economyLevel2) => {
      qualityLevelState.economyLevel = isWeakAndLow() ? 2 : economyLevel2;
      resizeRender();
    },
    slow: isWeakAndLow,
    low: () => !!gl.lowG,
    half: (isHalfRate) => {
      qualityLevelState.isHalfRateOn = isHalfRate;
    },
    prep: (shouldPrepareWalls) => {
      if (shouldPrepareWalls && tileAssemblyState.pendingWallUpgrade) {
        tileAssemblyState.pendingWallUpgrade();
      }
    },
    ready: () =>
      (mustCompileInSequence ? !!isWallShaderFull : !urgentCompilingCount && !pendingTickets.some(isWanted)) &&
      !placementState.pendingJump &&
      !cityTour,
    busy: () =>
      !!(
        placementState.pendingJump ||
        cityTour ||
        sequentialJob ||
        urgentCompilingCount ||
        pendingTickets.some(isWanted) ||
        placementState.playerMode == 'sub'
      ),
    build: () => missingTileCount > 0,
    queue: () =>
      (isMobile && !qualityLevel && (compilingCount > 0 || materialBaker.left > 0 || pendingTickets.some(isWanted))) ||
      (mustCompileInSequence
        ? hasSequentialWork()
        : urgentCompilingCount + hintedCompilingCount > 0 || pendingTickets.some(isWantedOrHinted)),
    level: (level, isQuiet, scale) => {
      if (!isQuiet && !joystick.t && !Object.values(placementState.pressedKeys).some(Boolean)) {
        coverBriefly();
      }
      applyQuality(level, scale);
    },
  });
  if (inlineGrade && gl.slowG) {
    setLeanMode(true);
    if (!isVeilUp) {
      qualityLevelState.frameGovernor.reset();
    }
  }
  if (quality.weak && !qualityLevel) {
    qualityLevelState.economyLevel = 2;
    qualityLevelState.resolutionScale = initialResolutionScale(isMobile, 0, gpuWeakness() || 1);
    qualityLevelState.frameGovernor.reset();
    resizeRender();
  }
  const reportedErrors = {};
  const runGuarded = (label, action) => {
    try {
      action();
    } catch (error) {
      if (!reportedErrors[label]) {
        reportedErrors[label] = 1;
        console.error(label, error);
      }
    }
  };
  const handleAnimationFrame = (now) => {
    if (frameStats) {
      frameStats.tick(now, placementState.hasEntered && placementState.playerMode != 'intro');
    }
    const workStart = performance.now();
    stepFrame(now);
    if (lastFrameAt == now) {
      const workTime = performance.now() - workStart;
      if (frameStats) {
        frameStats.end(workTime, updateScheduler.used);
      }
      qualityLevelState.frameGovernor.work(workTime);
      updateScheduler.work(workTime);
      if (compileScheduler) {
        compileScheduler.cpu(workTime);
      }
      if (isMobile && !isVeilUp && !placementState.pendingJump) {
        sampleStartFrame(workTime, now);
        sampleFrameForMidMode(workTime, now);
      }
    }
  };
  let lastPoseX = 0;
  let lastPoseY = 0;
  let lastActivityAt = 0;
  let isIdle = false;
  let isOnBattery = isMobile;
  if (!isMobile) {
    navigator.getBattery?.().then(
      (battery) => {
        const updateBattery = () => {
          isOnBattery = !battery.charging;
        };
        updateBattery();
        battery.onchargingchange = updateBattery;
      },
      () => {},
    );
  }
  for (const eventName of ['pointerdown', 'pointermove', 'keydown', 'wheel']) {
    addEventListener(
      eventName,
      () => {
        lastActivityAt = performance.now();
      },
      {
        passive: true,
        capture: true,
      },
    );
  }
  const minFrameInterval = (now) => {
    isIdle = false;
    if (
      !isCityReady ||
      isVeilUp ||
      placementState.pendingJump ||
      cityTour ||
      (trailerSessionState.trailer && trailerSessionState.trailer.on) ||
      (videoRecorder && videoRecorder.on) ||
      (photoSessionState.photoMode && photoSessionState.photoMode.on) ||
      qualityLevelState.isWatchingStats
    ) {
      return 0;
    }
    if (isMapOpen) {
      isIdle = true;
      return 180;
    }
    const poseX = player.x + player.y3 * 3 + player.yaw * 9;
    const poseY = player.y + player.pitch * 9;
    if (Math.abs(poseX - lastPoseX) + Math.abs(poseY - lastPoseY) > 0.02) {
      lastPoseX = poseX;
      lastPoseY = poseY;
      lastActivityAt = now;
    }
    if (isOnBattery && now - lastActivityAt > 20000) {
      isIdle = true;
      return 28;
    }
    return 0;
  };
  let previousCallAt = 0;
  let frameCount90Hz = 0;
  let frameCountFaster = 0;
  const stepFrame = (now) => {
    if (isContextLost) {
      return;
    }
    requestAnimationFrame(handleAnimationFrame);
    if (isMobile) {
      const callInterval = now - previousCallAt;
      previousCallAt = now;
      if (callInterval > 10 && callInterval < 12.5) {
        frameCount90Hz++;
      } else if (callInterval > 4 && callInterval <= 10) {
        frameCountFaster++;
      }
    }
    if (
      ((gs.fps < 2 || qualityLevelState.isHalfRateOn || isWeakAndLow()) &&
        now - lastFrameAt < (gs.fps && !qualityLevelState.isHalfRateOn && !isWeakAndLow() ? 9.5 : 28)) ||
      now - lastFrameAt < minFrameInterval(now)
    ) {
      return;
    }
    const dt = videoRecorder && videoRecorder.on && videoRecorder.fix ? videoRecorder.next() : Math.min(0.05, (now - lastFrameAt) / 1000);
    const elapsed = now - lastFrameAt;
    lastFrameAt = now;
    if (stepSnapshotShot) {
      return stepSnapshotShot();
    }
    if (
      mustCompileInSequence &&
      (sequentialJob ||
        (!areStartTilesReady &&
          (isCityReady || !areTilesReady(startSpot[1], startSpot[2], 900, qualityLevel < 1 ? 400 : 500)) &&
          (!isVeilUp || placementState.playerMode == 'intro')))
    ) {
      pumpSequentialQueue();
    }
    if (
      mustCompileInSequence
        ? !sequentialJob && now > bakeQuietUntil && (!materialBaker.tex || isVeilUp || !hasSequentialWork())
        : isCityReady &&
          (compileScheduler
            ? !compilingCount &&
              (isVeilUp ? !materialBaker.tex || !compileScheduler.need(pendingTickets) : compileScheduler.mat(pendingTickets))
            : materialBaker.left > (isMobile ? 4 : 11) || !materialBaker.tex || (!urgentShadersLeft() && !(isMobile && compilingCount)))
    ) {
      stepMaterialBake();
    }
    if (compileScheduler && isCityReady) {
      compileScheduler.frame(elapsed, compilingCount > 0);
    }
    if (
      !mustCompileInSequence &&
      (isCityReady
        ? performance.now() > shaderQueueState.shaderPumpQuietUntil || (compileScheduler && compileScheduler.holes(pendingTickets))
        : areFirstShadersReady)
    ) {
      pumpShaderQueue(isCityReady ? 0 : isVeilUp ? (isMobile ? 9 : 3.1) : 0.8);
    }
    if (!mustCompileInSequence && isCityReady && isVeilUp && placementState.playerMode == 'intro') {
      weather.step(dt, camera.position);
    }
    qualityLevelState.frameGovernor.step(
      elapsed,
      isCityReady &&
        !isVeilUp &&
        !placementState.pendingJump &&
        !(cityTour && cityTour.go != null) &&
        gs.fps > 0 &&
        !isMapOpen &&
        !isIdle &&
        !(trailerSessionState.trailer && trailerSessionState.trailer.on && missingTileCount > 0) &&
        !(videoRecorder && videoRecorder.on && videoRecorder.fix) &&
        !(photoSessionState.photoMode && photoSessionState.photoMode.on),
    );
    if (isCityReady && isVeilUp && !sequentialJob && qualityLevelState.frameGovernor.probe()) {
      qualityLevelState.frameGovernor.begin();
      renderFrame(0);
      qualityLevelState.frameGovernor.end();
    }
    frameCounters.n++;
    frameCounters.t += elapsed;
    if (frameCounters.t > 450) {
      if (innerWidth != windowWidth || innerHeight != windowHeight) {
        if (photoSessionState.photoMode) {
          photoSessionState.photoMode.resize();
        }
        resizeRender();
      }
      const governorState = qualityLevelState.frameGovernor.state;
      frameCounters.fps = Math.round((frameCounters.n * 1000) / frameCounters.t);
      frameCounters.ms = frameCounters.t / frameCounters.n;
      frameCounters.gpu = governorState.gpu;
      frameCounters.cpu = governorState.cpu;
      frameCounters.w = renderWidth;
      frameCounters.h = renderHeight;
      if (!qualityLevelState.isWatchingStats) {
        const renderInfo = renderer.info.render;
        frameCounters.tri = Math.max(0, (renderInfo.triangles - (frameCounters.t0 || 0)) / frameCounters.n);
        frameCounters.calls = Math.max(0, (renderInfo.calls - (frameCounters.c0 || 0)) / frameCounters.n);
        frameCounters.t0 = renderInfo.triangles;
        frameCounters.c0 = renderInfo.calls;
      }
      frameCounters.st =
        (isIdle ? 1 : 0) +
        (governorState.f30 ? 2 : 0) +
        (isWeakAndLow() ? 4 : 0) +
        (missingTileCount > 0 || loading.arrivedTiles.length || landmarkLodState.currentLandmarkWorker() ? 8 : 0) +
        (isMapOpen ? 16 : 0) +
        (placementState.playerMode == 'sub' ? 32 : 0) +
        (quality.mid ? 64 : 0) +
        128 *
          Math.min(
            31,
            pendingTickets.reduce((waitingCount, ticket) => waitingCount + (ticket.w > 0 || ticket.h > 0 ? 1 : 0), 0),
          );
      frameCounters.n = frameCounters.t = 0;
    }
    if (trailerSessionState.trailer && trailerSessionState.trailer.on) {
      trailerSessionState.trailer.step(dt);
    } else if (photoSessionState.photoMode && photoSessionState.photoMode.on) {
      photoSessionState.photoMode.step(dt);
    } else if (cityTour) {
      stepTour(dt);
    } else if (!(placementState.playerMode == 'intro')) {
      if (!isMapOpen && !placementState.pendingJump) {
        movePlayer(dt);
      }
    }
    updateScheduler.step(dt);
    if (isMobile && isVeilUp && isCityReady) {
      primeNextProgram();
    }
    if (
      isVeilUp &&
      isCityReady &&
      !placementState.pendingJump &&
      (veilFrameCount++,
      gl.hidG &&
        hiddenFrameSamples.length < 6 &&
        veilFrameCount > 4 &&
        veilFrameCount % 3 == 2 &&
        !qualityLevel &&
        !isUserChanged('res') &&
        sampleHiddenFrame(),
      compileScheduler && isAndroid && androidVeilFrames < 70 && veilFrameCount % 2 && !compileScheduler.tapped
        ? (androidVeilFrames++, renderFrame(0))
        : veilFrameCount % 6 == 5 && walkersState.crowd
          ? walkersState.crowd.warm()
          : veilFrameCount & 1 &&
            prepareWallSegments(
              tileIndexAt(startSpot[1] + (wallWarmupStep & 1 ? 40 : -40), startSpot[2] + (wallWarmupStep & 2 ? 40 : -40)),
              1.5,
            ) &&
            wallWarmupStep++,
      tileStreamingState.treeField.warm(),
      runWarmup(),
      !isTextWarm)
    ) {
      isTextWarm = 1;
      isInsideLandmark(startSpot[1], startSpot[2]);
      const textContext = document.createElement('canvas').getContext('2d');
      for (const fontWeight of [800, 700]) {
        textContext.font = fontWeight + ' 40px "Arial Narrow",Arial,sans-serif';
        textContext.fillText('Жщ «8»', 0, 40);
      }
    }
    {
      const wasJumpPending = placementState.pendingJump;
      stepJump(dt);
      if (wasJumpPending && !placementState.pendingJump && isCityReady) {
        return;
      }
    }
    for (
      const assemblyStart = performance.now(),
        assemblyBudget =
          isCityReady &&
          !placementState.pendingJump &&
          !(cityTour && cityTour.go != null) &&
          !(trailerSessionState.trailer && trailerSessionState.trailer.on && trailerSessionState.trailer.i < 0)
            ? 4
            : 14;
      loading.arrivedTiles.length &&
      !(sequentialJob && isCityReady && !sequentialJob.l) &&
      performance.now() - assemblyStart < assemblyBudget &&
      (placementState.pendingJump || isVeilUp || updateScheduler.job('tile'));
    ) {
      const arrivedTile = loading.arrivedTiles.shift();
      const tileStart = performance.now();
      pendingTileJobs.delete(arrivedTile.kind ? -arrivedTile.t - 1 : arrivedTile.t);
      runGuarded('плитка', () => (arrivedTile.kind ? addDetailTile(arrivedTile) : addTile(arrivedTile)));
      if (frameStats) {
        frameStats.m('p', performance.now() - tileStart);
      }
    }
    if (buildQueue.n) {
      const queueStart = performance.now();
      buildQueue.step(requestedQuality || !enterCityState.isWorldReady ? 6 : 1.2);
      if (frameStats) {
        frameStats.m('p', performance.now() - queueStart);
      }
    }
    streamTiles();
    adjustTileWorkers(loading, now, isCityReady);
    propGeometriesState.instanceOrigin = [player.x, player.y];
    if (
      placementState.playerMode != 'intro' &&
      (!sequentialJob || sequentialJob.l) &&
      !(isVeilUp && compileScheduler && isCityReady && compileScheduler.hold(pendingTickets, compilingCount > 0))
    ) {
      liftVeil();
    }
    if (
      mustCompileInSequence &&
      !isVeilUp &&
      !isCanvasShown &&
      (isCityReady ||
        (!sequentialJob && tiles.size > 3 && performance.now() - (shaderQueueState.wallUpgradeWaitStart ||= performance.now()) > 6000))
    ) {
      isCanvasShown = true;
      if (queryElement('#hero')) {
        shaderQueueState.nextSequentialCompileAt = 1 / 0;
      }
      queryElement('#c').style.display = '';
      queryElement('#c').focus();
    }
    if (photoSessionState.photoMode && photoSessionState.photoMode.ice) {
      if (!sequentialJob && !calmFrames) {
        renderFrame(dt || 0.016);
      }
      stepSnapshot();
    } else if (!isVeilUp) {
      runGuarded('мосты', () => stepPalaceBridge(dt));
      runGuarded('бриг', () => stepFestival(dt));
      if (placementState.playerMode != 'intro') {
        runGuarded('вода', () => stepFlood(dt));
      }
      if (player.y3 < (requestedQuality ? 70 : 25) && renderFrameState.framesSinceReset % 3 == 0) {
        prepareWallSegments(
          tileIndexAt(
            player.x + (renderFrameState.framesSinceReset % 2 ? 110 : -110),
            player.y + (renderFrameState.framesSinceReset % 4 < 2 ? 110 : -110),
          ),
          1.5,
        );
      }
      if (lookStick) {
        lookStick.step(dt);
      }
      runGuarded('движение', () => stepStreet(dt));
      runGuarded('жизнь', () => stepSurroundings(dt));
      if (placementState.playerMode != 'intro' && !placementState.pendingJump && !isWeakAndLow()) {
        runGuarded('предметы', () => {
          setWindStrength(currentSky.wet, floodState.waterLevel > NORMAL_WATER_LEVEL ? 1 : 0, weather.now == 'storm' ? 1 : 0);
          const looseDt = updateScheduler.go('th', dt);
          if (looseDt) {
            movementState.throwing.step(looseDt);
          }
          const effectsDt = updateScheduler.go('db', dt);
          if (effectsDt) {
            movementState.effects.step(effectsDt, renderHeight, camera.fov);
          }
        });
      }
      runGuarded('машина', () => stepCar(dt));
      runGuarded('кошка', () => refreshRoofCatSpot());
      if (placementState.playerMode != 'intro' && !placementState.pendingJump) {
        const animalsDt = updateScheduler.go('ct', dt);
        const isWeak = isWeakAndLow();
        if (animalsDt) {
          if (!isWeak) {
            runGuarded('коты', () => hudState.streetCats.step(animalsDt));
          }
          runGuarded('звери', () => hudState.parkAnimals.step(animalsDt, isWeak));
        }
      }
      if (placementState.playerMode != 'sub' && placementState.playerMode != 'intro' && !placementState.pendingJump) {
        const scenesDt = updateScheduler.go('scn', dt);
        if (scenesDt) {
          runGuarded('сцены', () => hudState.placeScenes.step(scenesDt, dropMesh));
        }
      }
      if (!isWeakAndLow()) {
        runGuarded('трава', updateGrass);
      }
      if (!sequentialJob && !calmFrames && !qualityLevelState.frameGovernor.skip) {
        if (qualityLevelState.isWatchingStats) {
          const renderInfo = renderer.info;
          frameCounters.tri = renderInfo.render.triangles;
          frameCounters.calls = renderInfo.render.calls;
          renderInfo.reset();
        }
        const isProfilingGpu = gpuProfiler && gpuProfiler.k;
        if (!isProfilingGpu) {
          qualityLevelState.frameGovernor.begin(qualityLevelState.isWatchingStats);
        }
        renderFrame(videoRecorder && videoRecorder.on && videoRecorder.fix ? dt : dt || 0.016);
        if (!isProfilingGpu) {
          qualityLevelState.frameGovernor.end();
        }
      }
      if (videoRecorder && videoRecorder.on) {
        videoRecorder.draw(trailerSessionState.trailer.tt, trailerSessionState.trailer.end());
      }
      runGuarded('подписи', updateLandmarkLabels);
      stepSnapshot();
    }
    if (shaderRevealQueue.length && shaderWarmupShaderQueue) {
      stepShaderReveal();
    }
    if (!isCityReady) {
      updateLoadingProgress();
      areStartTilesReady = areTilesReady(startSpot[1], startSpot[2], ...loading.readyRadii) || missingTileCount == 0;
      const areShadersWarm =
        !shaderWarmupShaderQueue ||
        !isVeilUp ||
        shaderWarmupShaderQueue.go(allMeshLists(), areStartTilesReady && !shouldWaitForShaders(performance.now()), () => {
          reportStage('near');
          renderFrameState.framesSinceReset = 0;
          renderFrame(0);
          renderFrameState.framesSinceReset = 0;
        });
      if (areStartTilesReady && !sequentialJob && areShadersWarm) {
        isCityReady = enterCityState.isWorldReady = true;
        if (shaderWarmupShaderQueue && isVeilUp) {
          reportStage('heat', shaderWarmupShaderQueue.say());
        } else {
          reportStage('near');
        }
        areStartTilesReady = false;
        if (isVeilUp && !shaderWarmupShaderQueue) {
          renderFrameState.framesSinceReset = 0;
          const savedYaw = player.yaw;
          for (let frameNumber = 0; frameNumber < (isMobile ? 1 : 2); frameNumber++) {
            renderFrame(0);
            player.yaw += 1.6;
          }
          player.yaw = savedYaw;
          renderFrameState.framesSinceReset = 0;
        }
        if (isMobile && !mustCompileInSequence) {
          requestFullShaders();
        }
        queryElement('#start').classList.add('ready');
        queryElement('#st').textContent = '';
        setTimeout(() => citySound.prep(), 150);
        if (resumeState) {
          restoreAfterReload();
        }
      }
    }
    if (
      now - lastSlowTickAt > 220 &&
      ((lastSlowTickAt = now),
      vectorLength(joystick.x, joystick.y) > 0.2 &&
        !(joystick.ok[placementState.playerMode] > 1.5) &&
        (joystick.ok[placementState.playerMode] = (joystick.ok[placementState.playerMode] || 0) + 0.22) > 1.5 &&
        (document.body.classList.add('fam'), updateHud()),
      (trailerSessionState.trailer && trailerSessionState.trailer.on) ||
        (photoSessionState.photoMode && photoSessionState.photoMode.on) ||
        (performance.now() > hudState.placeNoteHoldUntil && updatePlaceNote()),
      !((trailerSessionState.trailer && trailerSessionState.trailer.on) || (photoSessionState.photoMode && photoSessionState.photoMode.on)))
    ) {
      if (cityTour) {
        drawMinimap();
      } else if (placementState.hasEntered) {
        if (placementState.playerMode == 'sub' && hudState.wasInMetroTrain != !!metroModeState.metro.in) {
          hudState.wasInMetroTrain = !!metroModeState.metro.in;
          updateHud();
        }
        const metroLabel = placementState.playerMode == 'sub' && metroModeState.metro.label();
        const streetName = metroLabel
          ? metroLabel[0]
          : placementState.playerMode == 'roof'
            ? 'На крыше'
            : placementState.playerMode == 'top'
              ? 'Колоннада Исаакиевского собора'
              : placementState.playerMode == 'boat' && (floodState.waterLevel < 0.9 || isWaterAt(player.x, player.y))
                ? waterPlaceName()
                : streetNameAt(player.x, player.y) ||
                  VIEWPOINTS.find((viewpoint) => vectorLength(viewpoint[1] - player.x, viewpoint[2] - player.y) < 130)?.[0] ||
                  streetNameAt(player.x, player.y, 130);
        const addressParts = metroLabel
          ? ['', metroLabel[1]]
          : placementState.playerMode == 'roof'
            ? ((houseAddress) =>
                houseAddress
                  ? ['', [houseAddress[1], houseAddress[0] || streetNameAt(player.x, player.y)].filter(Boolean).join(' · ')]
                  : ['', streetNameAt(player.x, player.y) || ''])(addressInFront(player.x, player.y))
            : placementState.playerMode == 'walk' ||
                placementState.playerMode == 'tram' ||
                (placementState.playerMode == 'boat' && floodState.waterLevel > 0.9 && !isWaterAt(player.x, player.y))
              ? addressInFront(player.x, player.y)
              : placementState.playerMode == 'car'
                ? ['', '' && ' км/ч']
                : placementState.playerMode == 'skate'
                  ? ['', Math.round(vehicleModesState.skater.v * 3.6) + ' км/ч']
                  : placementState.playerMode == 'wing'
                    ? [
                        '',
                        (vehicleModesState.paraglider.vz > 0.15 ? 'вверх ' : vehicleModesState.paraglider.vz < -0.15 ? 'вниз ' : 'ровно ') +
                          Math.abs(vehicleModesState.paraglider.vz).toFixed(1).replace('.', ',') +
                          ' м/с · ' +
                          Math.round(vehicleModesState.paraglider.v * 3.6) +
                          ' км/ч',
                      ]
                    : '';
        queryElement('#street').textContent =
          (placementState.playerMode == 'fly' && player.y3 > 90) || placementState.playerMode == 'wing'
            ? Math.round(player.y3) + (distanceOutsideCity(player.x, player.y) > 0 ? ' м над полями' : ' м над городом')
            : streetName || (distanceOutsideCity(player.x, player.y) > 0 && !isWaterAt(player.x, player.y) ? 'За городом' : '');
        queryElement('#house').textContent = addressParts
          ? [
              streetName && addressParts[0].startsWith(streetName + ', ')
                ? 'дом ' + addressParts[0].slice(streetName.length + 2).replace(/ ?лит\.? ?/, ' лит. ')
                : addressParts[0],
              addressParts[1],
            ]
              .filter(Boolean)
              .join(' · ')
          : '';
        drawMinimap();
      }
    }
  };
  for (; !areFirstShadersReady || !loading.hasLandmarks || (!loading.treePixels && !isMobile);) {
    if (loading.startupError) {
      throw loading.startupError;
    }
    if (mustCompileInSequence) {
      pumpSequentialQueue();
      areFirstShadersReady = [...shaderTickets.values()].slice(0, 10).every((ticket) => ticket.r);
    }
    if (compileScheduler && areFirstShadersReady) {
      pumpShaderQueue(9, 1);
    }
    for (let tileNumber = 0; tileNumber < 3 && loading.arrivedTiles.length; tileNumber++) {
      const arrivedTile = loading.arrivedTiles.shift();
      pendingTileJobs.delete(arrivedTile.kind ? -arrivedTile.t - 1 : arrivedTile.t);
      if (arrivedTile.kind) {
        addDetailTile(arrivedTile);
      } else {
        addTile(arrivedTile);
      }
    }
    streamTiles();
    updateLoadingProgress();
    if (shaderWarmupShaderQueue) {
      shaderWarmupShaderQueue.step(allMeshLists());
    }
    await new Promise((resolve) => setTimeout(resolve, 16));
    await waitUntilVisible(isMobile);
  }
  loading.canApplyTreePixels = true;
  if (loading.treePixels) {
    tileStreamingState.treeField.tex(loading.treePixels);
    loading.treePixels = null;
  }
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

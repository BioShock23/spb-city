import { hooks } from '../../../game.js';
import * as THREE from 'three';
import {
  AdditiveBlending,
  BufferAttribute,
  BufferGeometry,
  Camera,
  CustomBlending,
  DataTexture,
  DynamicDrawUsage,
  GLSL3,
  InstancedBufferAttribute,
  InstancedBufferGeometry,
  InstancedInterleavedBuffer,
  InterleavedBufferAttribute,
  LessEqualDepth,
  LinearFilter,
  LinearMipmapLinearFilter,
  Mesh,
  OneFactor,
  OneMinusSrcAlphaFactor,
  PerspectiveCamera,
  Points,
  RGBAFormat,
  RawShaderMaterial,
  RedFormat,
  Scene,
  Vector3,
  Vector4,
  WebGLRenderTarget,
} from 'three';
import { vectorLength } from '../../shared/math/vector-length.js';
import { CITY_MIN_X, CITY_MIN_Y, TILE_COLUMNS, TILE_ROWS, TILE_SIZE, projectLonLat, tileIndexAt } from '../../shared/city/grid.js';
import { inflateRaw } from '../city/binary-format.js';
import { decodeCity } from '../../shared/city/decode.js';
import { trafficLightState } from '../traffic/signals.js';
import { buildTrafficSignals } from '../../shared/traffic/signals.js';
import { distanceOutsideCity } from '../city/bounds.js';
import { reportStage } from './telemetry.js';
import { quality, reportOpenDuration, sampleFrameForMidMode, sampleStartFrame } from './quality.js';
import { isFailed, showFailureScreen, showOutOfMemoryScreen } from './failure.js';
import { buildSeaMap } from '../water/waves.js';
import { shaderSources } from '../shaders/index.js';
import { timeOfDayPresets } from '../render/time-of-day.js';
import {
  basicDecalFragment,
  liteCorniceFragment,
  liteGenericFragment,
  liteInstancedFragment,
  litePeopleFragment,
  liteVehicleFragment,
  liteWaterFragment,
} from '../shaders/lite.js';
import { waterFragment, waterVertex } from '../water/shaders.js';
import { wallFragment, wallVertex } from '../shaders/wall.js';
import { genericFragment, genericVertex, instancedFragment, instancedSimpleFragment, instancedVertex } from '../shaders/main.js';
import { skyFragmentExport, skyVertex } from '../shaders/screen-quad.js';
import { farCityVertex, farGroundFragment } from '../shaders/far.js';
import { fireworkFragment, fireworkVertex } from '../shaders/fireworks.js';
import { releaseBuffer } from '../../shared/geometry/mesh-unpack.js';
import { addStaticMeshes } from '../render/landmark-streaming.js';
import { graphicsSettingDefs, gs, isUserChanged, setSetting } from '../ui/graphics-settings.js';
import { createFrameGovernor, initialResolutionScale } from './frame-governor.js';
import { applyFilmLook, photoLook } from '../camera/film-look.js';
import { createGpuSync } from './gpu-profile.js';
import { SUMMER_GARDEN_FOUNTAINS } from '../../shared/places/summer-garden.js';
import { patchDistrictBuilding } from '../../shared/city/district-data.js';
import { VIEWPOINTS } from '../tour/viewpoints.js';
import { createPierIndex } from '../city/bridge-piers.js';
import { TOUR_STOPS } from '../tour/facts.js';
import { createSkating, skaterVertex } from '../player/skating/create-skating.js';
import { getWakeHeight } from '../water/wake.js';
import { createParaglider, paragliderVertex } from '../player/paraglider.js';
import { personFragment, personVertex } from '../people/shader.js';
import { createSceneManager } from '../places/scene-engine.js';
import { createLooseProps } from '../props/loose-bodies/create-loose-props.js';
import { createPlayerMovement } from '../player/on-foot.js';
import { createParticles } from '../render/particles.js';
import { sampleWind, setWindStrength, windSample } from '../weather/wind.js';
import { createWaterEffects } from '../water/surface-effects.js';
import { createWaterSpray } from '../water/spray.js';
import { packedMetroData } from '../traffic/metro.js';
import { addCatProto } from '../props/structures.js';
import { createCarTraffic, nodeKey } from '../traffic/cars.js';
import { createMotorcade } from '../traffic/motorcade.js';
import { registerServiceCars } from '../traffic/car-models.js';
import { createTramPassengers } from '../people/tram-passengers.js';
import { addTramModels, registerTransit } from '../traffic/transit-models.js';
import { createCrowd, crowdFragment, crowdVertex } from '../people/crowd/create-crowd.js';
import { createShipTraffic, registerShips } from '../traffic/ships.js';
import { carFragment, carLightsFragment, carLightsVertex, carVertex } from '../traffic/car-rendering.js';
import { buildCarModels, refineCarModels } from '../traffic/car-paint.js';
import { attachCarInstanceBuffer, carLightsGeometry } from '../traffic/car-effects.js';
import { createVehicleRenderer } from '../traffic/vehicle-render.js';
import { buildGrassTuft, grassFragment, grassVertex } from '../props/grass.js';
import { treeFragment, treeImpostorFragment, treeImpostorVertex, treeVertex } from '../props/trees.js';
import { listMetroStations } from '../traffic/metro-data.js';
import { createMetro } from '../traffic/metro-ride.js';
import { allPlaces } from '../places/registry.js';
import { afterVisibleTime, suspendWhenHidden, waitUntilVisible } from './page-lifecycle.js';
import { createWarmupRunner } from './frame-scheduler.js';
import { createNightLights } from '../render/night-lights/create-night-lights.js';
import { createNewYearLights } from '../render/new-year-lights.js';
import { createStreetCats } from '../places/street-cats.js';
import { createParkAnimals } from '../places/park-animals/create-park-animals.js';
import { createLocalDetails, detailClearings } from '../landmarks/local-details.js';
import { extraJets, getFountains } from '../../shared/city/fountains.js';
import { fountainJets } from '../city/fountains.js';
import { createWaterObstacleTest } from '../city/water-obstacles.js';
import { flattenWrongBuildings } from '../../shared/city/flattened-buildings.js';
import { createTrams } from '../traffic/trams.js';
import { base64ToBytes, queryElement, resumeState, urlParams } from './page-context.js';
import { currentSky, dayStateState, setRain, setTimeOfDay, setWeather, skyAtHour, weather } from '../weather/day-state.js';
import { makeUniform, sharedUniforms } from '../render/shared-uniforms.js';
import {
  colorBufferType,
  crashCareLevel,
  createColorTarget,
  gl,
  inlineGrade,
  isAppleDesktop,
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
import {
  LITE_DEFINE,
  WET_GROUND_DEFINE,
  bakeQuietUntil,
  createMaterial,
  liteDecalShader,
  liteFragmentFor,
  liteFragments,
  materialBaker,
  shaderIdOf,
  stepMaterialBake,
  swapShaderDefines,
} from '../render/materials.js';
import {
  ShaderTicket,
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
  requestShader,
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
  snapshotCanvasOptions,
  stepSnapshot,
  updateLoadingProgress,
} from './enter-city.js';
import {
  applyQuality,
  applySettingChange,
  chooseQuality,
  frameCounters,
  frameStats,
  gpuModel,
  gpuString,
  gpuWeakness,
  isAutoQuality,
  isLightDesktop,
  qualityLevel,
  qualityLevelState,
  requestedQuality,
  updateScheduler,
} from './quality-level.js';
import { plainShadowMode } from '../render/shadow-maps.js';
import { addMesh, dropMesh, meshes, scene, uploadQueue } from '../render/mesh-registry.js';
import { addDetailTile } from '../tiles/tile-assembly/add-detail-tile.js';
import { addTile } from '../tiles/tile-assembly/add-tile.js';
import {
  isWallShaderFull,
  tileAssemblyState,
  tileMatrix,
  upgradeWalls,
  wallDefines,
  wallDefinesForQuality,
} from '../tiles/tile-assembly.js';
import { releaseAfterUpload } from '../tiles/tile-assembly/kit.js';
import {
  areTilesReady,
  detailTiles,
  idleWorkers,
  isWeakAndLow,
  missingTileCount,
  quickReadyRadii,
  streamTiles,
  tileStreamingState,
  tiles,
  tilesAround,
} from '../tiles/tile-streaming.js';
import { pendingTileJobs } from '../../shared/tiles/tile-streaming.js';
import { instancedGeometry, leanMode, setLeanMode, visibilityState } from '../tiles/visibility.js';
import {
  isOnTramRails,
  isRoadShut,
  movingCars,
  packColorAndWheelRoll,
  randomCarModel,
  roadDirectionAt,
  standingCars,
  startMotorcade,
  stepStreet,
  streetTrafficState,
  updateRoadsNear,
} from '../traffic/street-traffic.js';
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
  buildPropGeometry,
  grassField,
  placeInstances,
  propGeometries,
  propGeometriesState,
  updateGrass,
} from '../props/prop-geometries.js';
import { buildPropCatalog } from '../props/prop-catalog.js';
import {
  collideWithParkedCars,
  collideWithTrams,
  collisionState,
  isInsideBuilding,
  isInsideLandmark,
  prepareWallSegments,
  pushOutOfWalls,
  segmentBuilders,
  wallSegmentsByTile,
  wallSegmentsOf,
} from '../player/collision.js';
import {
  addressInFront,
  bridgeUndersideAt,
  elevatedRoadsByTile,
  groundHeightAt,
  groundHeightState,
  isWaterAt,
  roadDeckHeightAt,
  roadsByTile,
  roadsNear,
  stepPalaceBridge,
  streetNameAt,
} from '../city/ground-height.js';
import { FLOOD_WATER_LEVEL, NORMAL_WATER_LEVEL, canBoatBeAt, floodState, stepFlood, toggleFlood } from '../water/flood.js';
import { boatModeState, boatObstacles, enterBoat, findBoatSpot, pushBoatOffShips, waterPlaceName } from '../player/boat-mode.js';
import {
  climbColonnade,
  climbRoof,
  leaveColonnade,
  moveOnColonnade,
  refreshRoofCatSpot,
  roofCatSpot,
  roofWalker,
} from '../player/roof-mode.js';
import { carState, landParaglider, playerCar, startDriving, startParaglider, stepCar, vehicleModesState } from '../player/vehicle-modes.js';
import { movePlayer, movementState } from '../player/movement.js';
import { makeWayForPlayer } from '../people/walkers/step-walker.js';
import { walkers, walkersState } from '../people/walkers/kit.js';
import { findScene, hudState, showToast, updateHud, updatePlaceNote } from '../ui/hud.js';
import { sidewalkOffsetForDebug } from '../people/sidewalks.js';
import { shownSitters } from '../people/sitters.js';
import { citySound, soundPan, stepSurroundings, surroundingsState } from '../player/surroundings.js';
import { landmarkLabels, updateLandmarkLabels } from '../ui/landmark-labels.js';
import { boardTram, leaveTram, riddenTram, rideNearestTram, tramModeState } from '../player/tram-mode.js';
import { enterMetro, fadeThrough, leaveMetro, metroModeState, rideToStation } from '../player/metro-mode.js';
import { streetLightsState } from '../render/street-lights.js';
import { camera, gpuProfiler, renderFrame, renderFrameState, waterProbe } from '../render/render-frame.js';
import { createScreenMaterial, postPipeline, postProcessingState, runScreenPass } from '../render/post-processing.js';
import { batchState, drawPass, farShaderDistances, horizonOcclusion } from '../render/draw-pass.js';
import { joystick, lookStick, setupControls } from '../ui/controls.js';
import { drawMinimap, isMapOpen, mapPins, toggleCityMap } from '../ui/city-map.js';
import { searchPlaces } from '../ui/place-search.js';
import { createTrailerSession, startTrailer, trailerSessionState, videoRecorder } from '../cinema/trailer-session.js';
import { createPhotoSession, openPhotoMode, photoSessionState, stepSnapshotShot } from '../photo/photo-session.js';
import { cityTour, cityTourState, goToTourStop, placeTourCamera, showTourStop, stepTour, toggleTour } from '../tour/city-tour.js';
import {
  addLandmarks,
  buildQueue,
  collectLandmarkContext,
  landmarkEntries,
  landmarkLodState,
  landmarkStreamer,
} from '../landmarks/landmark-lod.js';
import { launchShip, riverFestivalState, startScarletSails, stepFestival, toggleFireworks } from '../places/river-festival.js';
import { clamp, lerp } from '../../shared/math/scalar.js';

/** запуск: шейдеры, распаковка города, воркеры, создание систем, цикл кадра */
async function startGame() {
  showLoadingProgress(0.05, 'Распаковываю город');
  await new Promise((resolve) => setTimeout(resolve, 30));
  const upgradeWallsWhenStill = (wallDefines2, attempt = 0, previousYaw = player.yaw) => {
    if (wallDefines2 != wallDefinesForQuality() || (isWallShaderFull && wallDefines == wallDefines2)) {
      return;
    }
    const isMoving = joystick.t || Object.values(placementState.pressedKeys).some(Boolean) || Math.abs(previousYaw - player.yaw) > 0.003;
    if (isMoving && attempt < 3) {
      setTimeout(() => upgradeWallsWhenStill(wallDefines2, attempt + 1, player.yaw), 300);
      return;
    }
    if (!isMoving && !isVeilUp && !placementState.pendingJump && !cityTour) {
      coverBriefly();
    }
    upgradeWalls();
  };
  const requestWallUpgrade = () => {
    const wallDefines = wallDefinesForQuality();
    const ticket = requestShader(wallVertex, wallFragment, wallDefines);
    ticket.h = 1.5;
    if (ticket.r) {
      upgradeWallsWhenStill(wallDefines);
    } else {
      ticket.f = () => upgradeWallsWhenStill(wallDefines);
    }
  };
  if (mustCompileInSequence) {
    const liteDefine = `#define LITE
`;
    const depthDefine = `#define DEPTH
`;
    for (const [vertexShader, fragmentShader, defines, priority] of [
      [wallVertex, wallFragment, liteDefine, 9],
      [genericVertex, genericFragment, WET_GROUND_DEFINE, 8.9],
      [skyVertex, skyFragmentExport, '', 8.8],
      [farCityVertex, farGroundFragment, '', 8.7],
      [
        genericVertex,
        liteGenericFragment,
        `#define LM
`,
        8.6,
      ],
      [genericVertex, liteGenericFragment, '', 8.6],
      [instancedVertex, liteInstancedFragment, '', 8.5],
      [treeVertex, liteFragments.get(treeFragment), '', 8.4],
      [crowdVertex, litePeopleFragment, '', 8.3],
      [carVertex, liteVehicleFragment, '', 8.2],
      [
        genericVertex,
        liteDecalShader,
        `#define DECAL
`,
        3.96,
      ],
      [
        wallVertex,
        liteCorniceFragment,
        `#define CORN
`,
        3.95,
      ],
      [waterVertex, liteWaterFragment, '', 3.97],
      [genericVertex, genericFragment, '', 3.7],
      [
        genericVertex,
        genericFragment,
        `#define LM
#define LMF
`,
        3.6,
      ],
      [waterVertex, waterFragment, '', 3.5],
      [genericVertex, genericFragment, depthDefine, 3.4],
      [
        genericVertex,
        genericFragment,
        `#define LM
` + depthDefine,
        3.4,
      ],
      [wallVertex, wallFragment, liteDefine + depthDefine, 3.4],
      [
        treeVertex,
        treeFragment,
        `#define BAKE
`,
        3.35,
      ],
      [treeImpostorVertex, treeImpostorFragment, '', 3.35],
      [instancedVertex, instancedFragment, '', 3.3],
      [crowdVertex, crowdFragment, '', 3.55],
      [treeVertex, treeFragment, '', 3.1],
      [treeVertex, treeFragment, depthDefine, 3.1],
      [instancedVertex, instancedFragment, depthDefine, 3.1],
      [crowdVertex, crowdFragment, depthDefine, 3.1],
      [carVertex, carFragment, liteDefine, 3],
      [carVertex, carFragment, liteDefine + depthDefine, 2.9],
    ]) {
      requestShader(vertexShader, fragmentShader, defines).want(priority);
    }
    pumpSequentialQueue();
  }
  const precompileScene = new Scene();
  const emptyGeometry = new BufferGeometry();
  const depthDefine = `#define DEPTH
`;
  const addPrecompileMeshes = (vertexShader, fragmentShader, defineVariants, withDepth) => {
    for (const defines of defineVariants) {
      for (const passDefine of withDepth ? ['', depthDefine] : ['']) {
        precompileScene.add(
          new Mesh(
            emptyGeometry,
            createMaterial(
              vertexShader,
              fragmentShader,
              {},
              {
                def: defines + passDefine,
              },
            ),
          ),
        );
      }
    }
  };
  const isDirect3D = /Direct3D/.test(gpuString);
  if (!mustCompileInSequence && (isMobile || !isDirect3D)) {
    addPrecompileMeshes(genericVertex, genericFragment, [
      `#define LM
`,
      WET_GROUND_DEFINE,
    ]);
    addPrecompileMeshes(wallVertex, wallFragment, [LITE_DEFINE]);
    addPrecompileMeshes(skyVertex, skyFragmentExport, ['']);
  } else if (!mustCompileInSequence) {
    addPrecompileMeshes(
      genericVertex,
      genericFragment,
      [
        '',
        WET_GROUND_DEFINE,
        `#define LM
`,
      ],
      1,
    );
    addPrecompileMeshes(
      wallVertex,
      wallFragment,
      [
        `#define LITE
`,
      ],
      1,
    );
    addPrecompileMeshes(skyVertex, skyFragmentExport, ['']);
    addPrecompileMeshes(waterVertex, waterFragment, ['']);
    addPrecompileMeshes(farCityVertex, farGroundFragment, ['']);
    addPrecompileMeshes(
      wallVertex,
      wallFragment,
      [
        `#define CORN
`,
      ],
      1,
    );
    addPrecompileMeshes(treeVertex, treeFragment, [''], 1);
    addPrecompileMeshes(treeVertex, treeFragment, [
      `#define BAKE
`,
    ]);
    addPrecompileMeshes(treeImpostorVertex, treeImpostorFragment, [''], 1);
    addPrecompileMeshes(instancedVertex, instancedFragment, [''], 1);
    addPrecompileMeshes(carVertex, carFragment, [LITE_DEFINE], 1);
    addPrecompileMeshes(fireworkVertex, fireworkFragment, ['']);
  }
  const precompilePromise = mustCompileInSequence ? null : renderer.compileAsync(precompileScene, new PerspectiveCamera());
  if (shaderWarmupShaderQueue) {
    for (const mesh of precompileScene.children) {
      shaderWarmupShaderQueue.own(mesh.material);
    }
  }
  const requestDesktopShaders = () => {
    const passDefine = depthDefine;
    const requestShaderBatch = (shaderSpecs, isGroup) => {
      const shaderGroup = isGroup && {
        n: 0,
        t: 0,
        o: [],
      };
      for (const [vertexShader, fragmentShader, defines, priority] of shaderSpecs) {
        const ticket = requestShader(vertexShader, fragmentShader, defines);
        ticket.want(priority);
        if (shaderGroup && !ticket.r && !ticket.g) {
          ticket.g = shaderGroup;
          shaderGroup.n++;
          shaderGroup.o.push(ticket);
        }
      }
      if (shaderGroup && shaderGroup.n) {
        shaderRevealQueue.push(shaderGroup);
        shaderQueueState.requestedShaderCount += shaderGroup.n;
      }
    };
    shaderQueueState.shaderRequestStart = performance.now();
    requestShaderBatch([
      [genericVertex, genericFragment, '', 3.6],
      [farCityVertex, farGroundFragment, '', 3.5],
    ]);
    requestShaderBatch(
      [
        [treeVertex, treeFragment, '', 3.4],
        [
          treeVertex,
          treeFragment,
          `#define BAKE
`,
          3.35,
        ],
        [treeImpostorVertex, treeImpostorFragment, '', 3.3],
      ],
      1,
    );
    requestShaderBatch(
      [
        [
          genericVertex,
          genericFragment,
          `#define LM
` + passDefine,
          3.2,
        ],
        [wallVertex, wallFragment, LITE_DEFINE + passDefine, 3.2],
        [genericVertex, genericFragment, passDefine, 3.2],
        [genericVertex, genericFragment, WET_GROUND_DEFINE + passDefine, 3.2],
        [
          wallVertex,
          wallFragment,
          `#define CORN
` + passDefine,
          3.15,
        ],
        [treeVertex, treeFragment, passDefine, 3.15],
        [treeImpostorVertex, treeImpostorFragment, passDefine, 3.15],
        [instancedVertex, instancedFragment, passDefine, 3.15],
      ],
      1,
    );
    requestShaderBatch([
      [crowdVertex, crowdFragment, '', 3],
      [crowdVertex, crowdFragment, passDefine, 3],
      [instancedVertex, instancedFragment, '', 2.99],
      [waterVertex, waterFragment, '', 2.98],
      [
        wallVertex,
        wallFragment,
        `#define CORN
`,
        2.9,
      ],
      [carVertex, carFragment, LITE_DEFINE, 2.8],
      [carVertex, carFragment, LITE_DEFINE + passDefine, 2.7],
      [fireworkVertex, fireworkFragment, '', 0.7],
    ]);
  };
  const requestLiteShaders = () => {
    for (const [vertexShader, fragmentShader, defines] of [
      [genericVertex, liteGenericFragment, ''],
      [
        genericVertex,
        basicDecalFragment,
        `#define DECAL
`,
      ],
      [carVertex, liteVehicleFragment, ''],
      [crowdVertex, litePeopleFragment, ''],
      [treeVertex, liteFragments.get(treeFragment), ''],
      [waterVertex, liteWaterFragment, ''],
      [instancedVertex, liteInstancedFragment, ''],
    ]) {
      requestShader(vertexShader, fragmentShader, defines).want(4);
    }
    requestShader(farCityVertex, farGroundFragment, '').want(3.5);
  };
  const requestFullShaders = () => {
    requestLiteShaders();
    for (const [vertexShader, fragmentShader, defines, priority] of [
      [genericVertex, genericFragment, '', 3.6],
      [farCityVertex, farGroundFragment, '', 3.5],
      [treeVertex, treeFragment, '', 3.4],
      [
        treeVertex,
        treeFragment,
        `#define BAKE
`,
        3.3,
      ],
      [treeImpostorVertex, treeImpostorFragment, '', 3.2],
      [crowdVertex, crowdFragment, '', 3.1],
      [waterVertex, waterFragment, '', 2.98],
      [
        genericVertex,
        genericFragment,
        `#define LM
` + depthDefine,
        2.96,
      ],
      [wallVertex, wallFragment, LITE_DEFINE + depthDefine, 2.95],
      [genericVertex, genericFragment, depthDefine, 2.94],
      [genericVertex, genericFragment, WET_GROUND_DEFINE + depthDefine, 2.93],
    ]) {
      requestShader(vertexShader, fragmentShader, defines).want(priority);
    }
    for (const [vertexShader, fragmentShader, defines, priority, withDepth] of [
      [treeVertex, treeFragment, '', 2.9, 1],
      [instancedVertex, instancedFragment, '', 2.8, 1],
      [
        wallVertex,
        wallFragment,
        `#define CORN
`,
        2.7,
        1,
      ],
      [carVertex, carFragment, LITE_DEFINE, 2.6, 1],
      [
        treeVertex,
        treeFragment,
        `#define BAKE
`,
        2.6,
      ],
      [treeImpostorVertex, treeImpostorFragment, '', 2.5, 1],
    ]) {
      requestShader(vertexShader, fragmentShader, defines).want(priority);
      if (withDepth) {
        requestShader(vertexShader, fragmentShader, defines + depthDefine).want(priority);
      }
    }
  };
  tileAssemblyState.onWallUpgradeDrawn = requestWallUpgrade;
  tileAssemblyState.pendingWallUpgrade = () => {
    tileAssemblyState.pendingWallUpgrade = null;
    swapShaderDefines(
      genericVertex,
      genericFragment,
      WET_GROUND_DEFINE,
      `#define WETR
`,
      0.9,
    );
    swapShaderDefines(carVertex, carFragment, LITE_DEFINE, '', 0.8);
    tileAssemblyState.onWallUpgradeDrawn();
  };
  shaderQueueState.isBootCompile = false;
  if (qualityLevel || (!mustCompileInSequence && !isMobile)) {
    tileAssemblyState.pendingWallUpgrade();
  }
  const embeddedPack = self.__pack;
  delete self.__pack;
  const packedWorker = embeddedPack ? embeddedPack.worker : base64ToBytes(queryElement('#worker').textContent.trim());
  const packedCity = embeddedPack ? embeddedPack.city : base64ToBytes(queryElement('#city').textContent.trim());
  for (const script of document.querySelectorAll('script')) {
    script.remove();
  }
  const [cityBytes, workerUrl] = await Promise.all([
    inflateRaw(packedCity),
    new Response(new Blob([packedWorker]).stream().pipeThrough(new DecompressionStream('deflate-raw'))).blob().then((workerBlob) =>
      URL.createObjectURL(
        new Blob([workerBlob], {
          type: 'text/javascript',
        }),
      ),
    ),
  ]);
  reportStage('raw');
  showLoadingProgress(0.2);
  const arrivedTiles = [];
  tileStreamingState.queuedPayloadCount = () => arrivedTiles.length + pendingTileJobs.size;
  tileStreamingState.queuedPayloadCount.n = () => arrivedTiles.length;
  const isUsualStart = !urlParams.get('at');
  if (isUsualStart) {
    const targetScene = hudState.placeScenes && urlParams.get('n') && findScene(urlParams.get('n'));
    const startPlace = resumeState
      ? ['', resumeState.x, resumeState.y]
      : targetScene
        ? ['', targetScene.d.x, targetScene.d.y]
        : VIEWPOINTS[0];
    player.x = startPlace[1];
    player.y = startPlace[2];
    tileStreamingState.extraStreamCenters = [[startPlace[1], startPlace[2], 1300, 720, 0]];
  } else {
    const startCoordinates = urlParams.get('at').split(',').map(Number);
    if (startCoordinates[0] * 0 + startCoordinates[1] * 0 === 0) {
      player.x = startCoordinates[0];
      player.y = startCoordinates[1];
    }
  }
  const yieldToBrowser = () => new Promise((resolve) => setTimeout(resolve)).then(() => waitUntilVisible(isMobile));
  const cpuCoreCount = navigator.hardwareConcurrency || 4;
  const startWorkerCount = isMobile
    ? navigator.deviceMemory > 4 && cpuCoreCount > 5 && !quality.weak
      ? 2
      : 1
    : clamp(cpuCoreCount - 2, 2, [2, 3, 4][qualityLevel]);
  const steadyWorkerCount = () =>
    qualityLevel < 1 || (isMobile && !(navigator.deviceMemory > 4)) ? 1 : cpuCoreCount > 11 && !isMobile ? 3 : 2;
  let liveWorkerCount = startWorkerCount;
  const readyRadii = quality.weak ? [380, 130] : isMobile ? quickReadyRadii : [900, qualityLevel < 1 ? 400 : 500];
  const firstTiles = isUsualStart ? tilesAround(player.x, player.y, ...readyRadii) : [];
  let landmarksStoppedAt = 0;
  let landmarkStartX = 0;
  let landmarkStartY = 0;
  const isMemoryTight = isMobile && isUsualStart && !quality.wait && !(navigator.deviceMemory > 4);
  const hasTileArrived = ([tileIndex, tileKind]) =>
    (tileKind ? detailTiles : tiles).has(tileIndex) ||
    arrivedTiles.some((arrivedTile) => arrivedTile.t == tileIndex && !arrivedTile.kind == !tileKind);
  let landmarkStage = isMemoryTight ? 0 : 3;
  const tileWorkers = new Set();
  const startTileWorker = (workerCityBytes) => {
    const worker = new Worker(workerUrl);
    worker.onerror = (errorEvent) => {
      console.error('worker', errorEvent.message);
      if (!enterCityState.isWorldReady) {
        showFailureScreen('Город не запустился. Обнови страницу, а если не поможет, обнови браузер', 'worker: ' + errorEvent.message);
      }
    };
    worker.onmessage = (messageEvent) => {
      const payload = messageEvent.data;
      if (payload.ready) {
        onWorkerReady?.();
      } else {
        if (payload.err) {
          pendingTileJobs.delete(payload.kind ? -payload.t - 1 : payload.t);
          console.error('tile', payload.t, payload.kind, payload.err);
          (payload.kind ? detailTiles : tiles).set(payload.t, {
            t: payload.t,
            ox: 0,
            oy: 0,
            m: [],
            lamps: [],
          });
        } else {
          arrivedTiles.push(payload);
        }
        worker.n--;
      }
      if (!worker.n && !landmarkStage && firstTiles.every(hasTileArrived)) {
        landmarkStage = 1;
        liveWorkerCount = 0;
        tileWorkers.delete(worker);
        worker.onmessage = worker.onerror = null;
        worker.terminate();
        landmarkLodState.requestLandmarks({}, textureRequest);
        return;
      }
      if (!worker.n) {
        idleWorkers.push(worker);
      }
      if (isUsualStart) {
        streamTiles();
      }
    };
    worker.n = 0;
    tileWorkers.add(worker);
    worker.postMessage(
      {
        raw: workerCityBytes.buffer,
        sub: packedMetroData,
        za: !isMobile,
        cap: (isMobile && /Android/.test(navigator.userAgent)) || urlParams.get('weak') == '1',
        sc: allPlaces
          .filter((place) => place.clear && !place.z)
          .map((place) => [place.x, place.y, place.clear])
          .concat(detailClearings),
        vw: allPlaces
          .filter((place) => !place.z && !place.roof)
          .map((place) => {
            const yaw = ((place.yaw || 0) * Math.PI) / 180;
            const viewSpot = place.from || [place.x + Math.sin(yaw) * (place.dist || 9), place.y + Math.cos(yaw) * (place.dist || 9)];
            return [place.x, place.y, viewSpot[0], viewSpot[1]];
          }),
      },
      [workerCityBytes.buffer],
    );
    return worker;
  };
  const firstWorkers = [];
  for (let workerIndex = 0; workerIndex < startWorkerCount; workerIndex++) {
    firstWorkers.push(startTileWorker(cityBytes.slice()));
  }
  enterCityState.startTileJobs = firstTiles;
  let farTileCounter = 0;
  let detailTileCounter = 0;
  firstTiles.forEach(([tileIndex, tileKind]) => {
    const worker =
      firstWorkers[
        tileKind ? startWorkerCount - 1 - (detailTileCounter++ % startWorkerCount) : farTileCounter++ % (isMobile ? 1 : startWorkerCount)
      ];
    worker.n++;
    pendingTileJobs.add(tileKind ? -tileIndex - 1 : tileIndex);
    worker.postMessage({
      t: tileIndex,
      kind: tileKind,
    });
  });
  if (isMobile && /Android/.test(navigator.userAgent) && (quality.weak || navigator.deviceMemory <= 4)) {
    addEventListener('pagehide', () => {
      document.addEventListener('webglcontextlost', (lostEvent) => lostEvent.stopPropagation(), true);
      for (const worker of tileWorkers) {
        worker.terminate();
      }
      gl.getExtension('WEBGL_lose_context')?.loseContext();
    });
    addEventListener('pageshow', (pageShowEvent) => pageShowEvent.persisted && location.reload());
  }
  {
    const decodeStart = performance.now();
    tileStreamingState.city = decodeCity(cityBytes, false);
    const decodeTime = performance.now() - decodeStart;
    reportOpenDuration(decodeTime);
    releaseBuffer(cityBytes.buffer);
    patchDistrictBuilding(tileStreamingState.city, tileIndexAt);
    flattenWrongBuildings(tileStreamingState.city, tileIndexAt);
    reportStage('open', 'd' + Math.round(decodeTime / 100));
  }
  showLoadingProgress(0.3);
  landmarkLodState.requestLandmarks = (landmarkRequest) =>
    new Promise((resolve, reject) => {
      const worker = new Worker(workerUrl);
      worker.onmessage = (messageEvent) => {
        worker.terminate();
        resolve(messageEvent.data);
      };
      worker.onerror = (errorEvent) => {
        worker.terminate();
        reject(new Error('памятники: ' + errorEvent.message));
      };
      worker.postMessage({
        lm: landmarkRequest,
      });
    });
  let landmarkRetryCount = 0;
  let treePixels = null;
  let canApplyTreePixels = false;
  let previewLandmarkMeshes = [];
  let hasLandmarks = false;
  let startupError;
  let landmarkWorker = null;
  let onWorkerReady = null;
  landmarkLodState.currentLandmarkWorker = () => landmarkWorker;
  const applyDrawnTextures = (messageEvent) => {
    const facadeTexture = new DataTexture(messageEvent.data[0], 1024, 1536, RGBAFormat);
    facadeTexture.magFilter = LinearFilter;
    facadeTexture.minFilter = LinearMipmapLinearFilter;
    facadeTexture.generateMipmaps = true;
    facadeTexture.needsUpdate = true;
    facadeTexture.onUpdate = () => {
      releaseBuffer(facadeTexture.image.data?.buffer);
      facadeTexture.image.data = null;
    };
    sharedUniforms.uFa.value?.dispose?.();
    sharedUniforms.uFa.value = facadeTexture;
    treePixels = messageEvent.data[1];
    reportStage('tex');
    if (isMobile && canApplyTreePixels) {
      tileStreamingState.treeField.tex(treePixels);
      treePixels = null;
    }
  };
  const textureRequest = {
    tx: isMobile || (qualityLevel < 1 && innerWidth < 900) ? 1024 : 2048,
    c2: snapshotCanvasOptions,
  };
  const markLandmarksReady = () => {
    if (!hasLandmarks) {
      hasLandmarks = true;
      enterCityState.hasLandmarkMarks = 1;
      reportStage('marks');
      if (quality.hold) {
        quality.hold = false;
        if (isUsualStart) {
          streamTiles();
        }
      }
    }
  };
  if (!isMobile) {
    const textureWorker = new Worker(workerUrl);
    textureWorker.onerror = (errorEvent) => {
      textureWorker.terminate();
      startupError = new Error('рисунки: ' + errorEvent.message);
    };
    textureWorker.onmessage = (messageEvent) => {
      textureWorker.terminate();
      applyDrawnTextures(messageEvent);
    };
    textureWorker.postMessage(textureRequest);
  }
  {
    const firstTextureRequest = isMobile ? textureRequest : 1;
    const startLandmarkWorker = (requestOptions, firstRequest) => {
      if (landmarkWorker || (!firstRequest && (!enterCityState.isWorldReady || landmarkStage < 3))) {
        return false;
      }
      if (
        isMemoryTight &&
        !firstRequest &&
        !missingTileCount &&
        !placementState.pendingJump &&
        !pendingTileJobs.size &&
        idleWorkers.length
      ) {
        for (const idleWorker of idleWorkers) {
          tileWorkers.delete(idleWorker);
          idleWorker.terminate();
        }
        idleWorkers.length = 0;
        liveWorkerCount = 0;
        landmarkStartX = player.x;
        landmarkStartY = player.y;
      }
      landmarksStoppedAt = performance.now();
      const worker = (landmarkWorker = new Worker(workerUrl));
      const handleFailure = (reason) => {
        worker.terminate();
        landmarkWorker = null;
        if (hasLandmarks) {
          console.error('памятники', reason);
          if (landmarkStreamer) {
            landmarkStreamer.fail();
          } else if (landmarkRetryCount++ < 2) {
            startLandmarkWorker({}, firstTextureRequest);
          }
        } else {
          startupError = new Error('памятники: ' + reason);
        }
      };
      worker.onerror = (errorEvent) => handleFailure(errorEvent.message);
      worker.onmessage = (messageEvent) => {
        const payload = messageEvent.data;
        if (payload.err) {
          handleFailure(payload.err);
        } else if (Array.isArray(payload)) {
          applyDrawnTextures(messageEvent);
        } else if (payload.near) {
          for (const previewMesh of previewLandmarkMeshes) {
            dropMesh(previewMesh);
          }
          previewLandmarkMeshes = [];
          markLandmarksReady();
        } else if (payload.q) {
          previewLandmarkMeshes = addStaticMeshes(THREE, payload.q, (geometry, origin) =>
            addMesh(
              geometry,
              genericVertex,
              genericFragment,
              {
                uO: makeUniform(origin),
                uMat: makeUniform(tileMatrix),
                uS: makeUniform(0.01),
              },
              `#define LM
`,
            ),
          );
          markLandmarksReady();
        } else if (payload.end) {
          worker.terminate();
          landmarkWorker = null;
          landmarksStoppedAt = performance.now();
          if (landmarkStreamer) {
            landmarkStreamer.end();
          }
          visibilityState[3] = -1;
          if (firstRequest) {
            reportStage('lmend');
          }
        } else if (payload.ship) {
          addLandmarks(payload);
        } else if (payload.cells) {
          collisionState.landmarkSegments = collisionState.landmarkSegments.concat(payload.sol);
          wallSegmentsByTile.clear();
          segmentBuilders.clear();
          landmarkStreamer.cells(payload.cells);
        } else {
          landmarkStreamer.on(payload);
        }
      };
      const postLandmarkRequest = (requestOptions) =>
        worker.postMessage({
          lm: {
            ...landmarkContext,
            at: [player.x, player.y],
            ...requestOptions,
          },
        });
      if (firstRequest && !quality.wait && !hasLandmarks) {
        postLandmarkRequest({
          q: 450,
        });
      }
      if (firstRequest && firstRequest !== 1) {
        worker.postMessage(firstRequest);
      }
      postLandmarkRequest(requestOptions);
      return true;
    };
    const landmarkContext = collectLandmarkContext();
    landmarkLodState.requestLandmarks = startLandmarkWorker;
    landmarkLodState.stopLandmarkWorker = () => {
      if (landmarkWorker) {
        landmarkWorker.onmessage = landmarkWorker.onerror = null;
        landmarkWorker.terminate();
        landmarkWorker = null;
        return true;
      }
      return false;
    };
    if (quality.wait) {
      onWorkerReady = () => {
        onWorkerReady = null;
        startLandmarkWorker({}, firstTextureRequest);
      };
    } else if (landmarkStage) {
      startLandmarkWorker({}, firstTextureRequest);
    }
  }
  reportStage('workers');
  let wasLandmarkWorkerStopped = false;
  let landmarksDoneAt = 0;
  if (isMobile) {
    suspendWhenHidden(
      () => {
        for (const worker of tileWorkers) {
          worker.onmessage = worker.onerror = null;
          worker.terminate();
        }
        tileWorkers.clear();
        idleWorkers.length = 0;
        pendingTileJobs.clear();
        for (const arrivedTile of arrivedTiles) {
          pendingTileJobs.add(arrivedTile.kind ? -arrivedTile.t - 1 : arrivedTile.t);
        }
        liveWorkerCount = 0;
        wasLandmarkWorkerStopped = !landmarkStreamer && landmarkLodState.stopLandmarkWorker();
        reportStage('hush');
      },
      () => {
        reportStage('wake');
        if (!enterCityState.isWorldReady && landmarkStage != 1) {
          for (; liveWorkerCount < startWorkerCount;) {
            liveWorkerCount++;
            inflateRaw(packedCity).then(
              (cityBytes) => startTileWorker(cityBytes.length < cityBytes.buffer.byteLength ? cityBytes.slice() : cityBytes),
              () => liveWorkerCount--,
            );
          }
        }
        if (wasLandmarkWorkerStopped) {
          landmarkLodState.requestLandmarks({}, textureRequest);
        }
        wasLandmarkWorkerStopped = false;
      },
    );
  }
  await yieldToBrowser();
  const indexRoadByTile = (roadsByTile, road) => {
    const tileIndexes = new Set();
    const points = road.p;
    for (let i = 0; i < points.length - 2; i += 2) {
      const stepCount = Math.ceil(vectorLength(points[i + 2] - points[i], points[i + 3] - points[i + 1]) / 100) || 1;
      for (let stepIndex = 0; stepIndex <= stepCount; stepIndex++) {
        const x = lerp(points[i], points[i + 2], stepIndex / stepCount);
        const y = lerp(points[i + 1], points[i + 3], stepIndex / stepCount);
        for (const [offsetX, offsetY] of [
          [0, 0],
          [20, 0],
          [-20, 0],
          [0, 20],
          [0, -20],
        ]) {
          tileIndexes.add(tileIndexAt(x + offsetX, y + offsetY));
        }
      }
    }
    for (const tileIndex of tileIndexes) {
      let tileRoads = roadsByTile.get(tileIndex);
      if (!tileRoads) {
        roadsByTile.set(tileIndex, (tileRoads = []));
      }
      tileRoads.push(road);
    }
  };
  streetTrafficState.trafficSignals = buildTrafficSignals(tileStreamingState.city);
  floodState.isWaterBlocked = createWaterObstacleTest({
    C: tileStreamingState.city,
    roads: (tileIndex) => roadsByTile.get(tileIndex),
    skip: new Set(['Дворцовый мост']),
    wet: isWaterAt,
  });
  await yieldToBrowser();
  streetTrafficState.roadsByNode = new Map();
  let roadCounter = 0;
  for (const road of tileStreamingState.city.R) {
    if (!(++roadCounter & 4095)) {
      await yieldToBrowser();
    }
    indexRoadByTile(roadsByTile, road);
    if (road.br || road.z) {
      indexRoadByTile(elevatedRoadsByTile, road);
    }
    if (road.c > 4) {
      continue;
    }
    const pointCount = road.p.length / 2;
    for (let pointIndex = 0; pointIndex < pointCount; pointIndex++) {
      const roadNodeKey = nodeKey(road.p[pointIndex * 2], road.p[pointIndex * 2 + 1]);
      let nodeRoads = streetTrafficState.roadsByNode.get(roadNodeKey);
      if (!nodeRoads) {
        streetTrafficState.roadsByNode.set(roadNodeKey, (nodeRoads = []));
      }
      nodeRoads.push([road, pointIndex]);
    }
  }
  showLoadingProgress(0.4, 'Ставлю памятники');
  await yieldToBrowser();
  buildPropCatalog();
  await yieldToBrowser();
  const createFullscreenTriangle = () =>
    new BufferGeometry().setAttribute('position', new BufferAttribute(new Float32Array([-1, -1, 0, 3, -1, 0, -1, 3, 0]), 3));
  await yieldToBrowser();
  renderFrameState.skyMesh = addMesh(createFullscreenTriangle(), skyVertex, skyFragmentExport, {}, '', {
    noShadow: true,
    ro: 1,
    depthWrite: false,
    depthFunc: LessEqualDepth,
  });
  renderFrameState.skyMesh.userData.sky = 1;
  renderFrameState.skyMesh.userData.on = true;
  await yieldToBrowser();
  renderFrameState.waterEffects = createWaterEffects({
    mob: isMobile,
    obl: isMobile || isAppleDesktop,
    rate: () => (waterProbe.vis ? (isLightDesktop() ? 14 : 9) : 40),
    renderer,
    G: sharedUniforms,
    C: tileStreamingState.city,
    u: makeUniform,
    mk: createColorTarget,
    fs: createScreenMaterial,
    pass: runScreenPass,
    pl: player,
    np: mustCompileInSequence,
    wet: (groundHeightState.isInsidePier = createPierIndex(tileStreamingState.city)),
    blk: floodState.isWaterBlocked,
    water: isWaterAt,
  });
  renderFrameState.waterMesh = addMesh(renderFrameState.waterEffects.geo, waterVertex, waterFragment, renderFrameState.waterEffects.U, '', {
    noShadow: true,
    ro: 0.5,
  });
  renderFrameState.waterMesh.userData.on = true;
  renderFrameState.waterMesh.userData.oq = waterProbe;
  renderFrameState.waterMesh.onBeforeRender = waterProbe.begin;
  {
    const maskWidth = TILE_COLUMNS * 20;
    const maskHeight = TILE_ROWS * 20;
    const maskCanvas = new OffscreenCanvas(maskWidth, maskHeight);
    const maskContext = maskCanvas.getContext('2d', {
      willReadFrequently: true,
    });
    maskContext.setTransform(0.04, 0, 0, -0.04, -CITY_MIN_X * 0.04, (CITY_MIN_Y + TILE_ROWS * TILE_SIZE) * 0.04);
    maskContext.fillStyle = '#f00';
    for (const waterShape of tileStreamingState.city.W.values()) {
      maskContext.beginPath();
      for (const waterRing of waterShape) {
        maskContext.moveTo(waterRing.p[0], waterRing.p[1]);
        for (let i = 2; i < waterRing.p.length; i += 2) {
          maskContext.lineTo(waterRing.p[i], waterRing.p[i + 1]);
        }
        maskContext.closePath();
      }
      maskContext.fill('evenodd');
    }
    const canvasPixels = maskContext.getImageData(0, 0, maskWidth, maskHeight).data;
    const waterMask = new Uint8Array(maskWidth * maskHeight);
    for (let pixelIndex = 0; pixelIndex < waterMask.length; pixelIndex++) {
      waterMask[pixelIndex] = canvasPixels[pixelIndex * 4];
    }
    releaseBuffer(canvasPixels.buffer);
    {
      const waterMaskCopy = waterMask.slice();
      streetLightsState.isWaterOnMask = (x, y) => {
        const maskX = ((x - CITY_MIN_X) * 0.04) | 0;
        const maskY = ((CITY_MIN_Y + TILE_ROWS * TILE_SIZE - y) * 0.04) | 0;
        for (const [offsetX, offsetY] of [
          [0, 0],
          [2, 0],
          [-2, 0],
          [0, 2],
          [0, -2],
        ]) {
          const sampleX = maskX + offsetX;
          const sampleY = maskY + offsetY;
          if (
            sampleX >= 0 &&
            sampleY >= 0 &&
            sampleX < maskWidth &&
            sampleY < maskHeight &&
            waterMaskCopy[sampleY * maskWidth + sampleX] > 127
          ) {
            return true;
          }
        }
        return x < -9000;
      };
    }
    {
      const seaTexture = new DataTexture(
        buildSeaMap(waterMask, maskWidth, maskHeight, tileStreamingState.city.WL),
        maskWidth / 2,
        maskHeight / 2,
      );
      seaTexture.magFilter = seaTexture.minFilter = LinearFilter;
      seaTexture.needsUpdate = true;
      sharedUniforms.uSea.value = seaTexture;
    }
    const maskTexture = new DataTexture(waterMask, maskWidth, maskHeight, RedFormat);
    maskTexture.unpackAlignment = 1;
    maskTexture.magFilter = maskTexture.minFilter = LinearFilter;
    maskTexture.needsUpdate = true;
    const groundHalfSize = 60000;
    const groundGeometry = new BufferGeometry().setAttribute(
      'position',
      new BufferAttribute(
        new Float32Array([
          -groundHalfSize,
          -0.4,
          -groundHalfSize,
          groundHalfSize,
          -0.4,
          -groundHalfSize,
          groundHalfSize,
          -0.4,
          groundHalfSize,
          -groundHalfSize,
          -0.4,
          groundHalfSize,
        ]),
        3,
      ),
    );
    groundGeometry.setIndex([0, 2, 1, 0, 3, 2]);
    const groundMesh = addMesh(
      groundGeometry,
      farCityVertex,
      farGroundFragment,
      {
        uMask: makeUniform(maskTexture),
        uMB: makeUniform(new Vector4(CITY_MIN_X, CITY_MIN_Y + TILE_ROWS * TILE_SIZE, TILE_COLUMNS * TILE_SIZE, TILE_ROWS * TILE_SIZE)),
      },
      '',
      {
        noShadow: true,
        refl: false,
      },
    );
    groundMesh.userData.on = true;
  }
  await yieldToBrowser();
  const addDynamicInstances = (geometry, capacity, defines) => {
    const originUniform = makeUniform(new Vector3());
    const meshGeometry = instancedGeometry(geometry, new Float32Array(capacity * 4), new Float32Array(capacity * 4).fill(1), 0);
    meshGeometry.attributes.iA.setUsage(DynamicDrawUsage);
    const mesh = addMesh(
      meshGeometry,
      instancedVertex,
      instancedFragment,
      {
        uO: originUniform,
      },
      defines,
      {},
    );
    mesh.userData.O = originUniform;
    mesh.userData.on = true;
    mesh.userData.sh = 1;
    return mesh;
  };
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
  const addVehicleInstances = (geometry, capacity, isInterleaved) => {
    const originUniform = makeUniform(new Vector3());
    const meshGeometry = instancedGeometry(geometry, new Float32Array(capacity * 4), new Float32Array(capacity * 4).fill(1), 0);
    meshGeometry.setAttribute(
      'iC',
      new InstancedBufferAttribute(
        new Float32Array(capacity * 4).map((unusedValue, componentIndex) => (componentIndex % 4 == 3 ? 1 : 0)),
        4,
      ),
    );
    for (const attributeName of ['iA', 'iB', 'iC']) {
      meshGeometry.attributes[attributeName].setUsage(DynamicDrawUsage);
    }
    if (isInterleaved) {
      attachCarInstanceBuffer(THREE, meshGeometry, new Float32Array(capacity * 12));
    }
    const mesh = addMesh(
      meshGeometry,
      carVertex,
      carFragment,
      {
        uO: originUniform,
      },
      LITE_DEFINE,
    );
    mesh.userData.O = originUniform;
    mesh.userData.on = true;
    mesh.userData.sh = 1;
    return mesh;
  };
  {
    const carLightsMesh = new Mesh(
      carLightsGeometry({
        InstancedBufferGeometry,
        BufferAttribute,
        InstancedInterleavedBuffer,
        InterleavedBufferAttribute,
        DynamicDrawUsage,
      }),
      createMaterial(
        carLightsVertex,
        carLightsFragment,
        {
          uO: makeUniform(new Vector3()),
          uFx: makeUniform(1),
        },
        {
          transparent: true,
          depthWrite: false,
          blending: CustomBlending,
          blendSrc: OneFactor,
          blendDst: OneMinusSrcAlphaFactor,
          polygonOffset: true,
          polygonOffsetFactor: -3,
          polygonOffsetUnits: -12,
        },
      ),
    );
    carLightsMesh.frustumCulled = false;
    carLightsMesh.material.fxc = 1;
    carLightsMesh.renderOrder = 4;
    scene.add(carLightsMesh);
    streetTrafficState.vehicleRenderer = createVehicleRenderer({
      P: propGeometries,
      far: true,
      weak: () => isWeakAndLow(),
      rows: isMobile ? 0 : () => renderHeight,
      dyn: (geometry, capacity) => addVehicleInstances(geometry, capacity, 1),
      fx: carLightsMesh,
      pl: player,
      onT: isOnTramRails,
      kind: randomCarModel,
      roll: packColorAndWheelRoll,
      winter: () => currentSky.win,
    });
  }
  streetTrafficState.vehicleMeshes = streetTrafficState.vehicleRenderer.M;
  walkersState.crowd = createCrowd({
    job: updateScheduler.job,
    add: addMesh,
    pl: player,
    time: () => sharedUniforms.uTime.value,
    winter: () => currentSky.win > 0.4,
    rain: () => sharedUniforms.uPour.value,
    night: () => currentSky.night,
    dodge: makeWayForPlayer,
    qual: () => (isLightDesktop() ? 0 : Math.max(qualityLevel, requestedQuality > 2 ? 3 : 0)),
    go: (...programArgs) => postPipeline.go(...programArgs),
  });
  addTramModels(propGeometries, buildPropGeometry);
  tramModeState.tramDoorMesh = addVehicleInstances(propGeometries.door, 64);
  tramModeState.tramSalonMesh = addDynamicInstances(propGeometries.salon, 1, '');
  tramModeState.tramSalonMesh.geometry.instanceCount = 1;
  tramModeState.tramSalonMesh.userData.on = false;
  surroundingsState.gullMesh = addDynamicInstances(propGeometries.gull, 12, '');
  {
    const grassBladeCount = isMobile ? 3600 : 14400;
    const originUniform = makeUniform(new Vector3());
    const grassGeometry = instancedGeometry(
      buildPropGeometry((shape) => buildGrassTuft(shape, isMobile)),
      new Float32Array(grassBladeCount * 4),
      new Float32Array(grassBladeCount * 4),
      0,
    );
    grassGeometry.attributes.iA.setUsage(DynamicDrawUsage);
    grassGeometry.attributes.iB.setUsage(DynamicDrawUsage);
    propGeometriesState.grassMesh = addMesh(
      grassGeometry,
      grassVertex,
      grassFragment,
      {
        uO: originUniform,
        uR: makeUniform(20),
      },
      '',
      {
        noShadow: true,
        refl: false,
      },
    );
    propGeometriesState.grassMesh.userData.O = originUniform;
    propGeometriesState.grassMesh.userData.on = false;
  }
  streetTrafficState.trams = createTrams(tileStreamingState.city);
  hudState.placeScenes = createSceneManager({
    lite: () => !requestedQuality,
    weak: isWeakAndLow,
    job: updateScheduler.job,
    fov: () => camera.fov,
    list: allPlaces,
    add: addMesh,
    proto: buildPropGeometry,
    P: propGeometries,
    pl: player,
    ground: groundHeightAt,
    time: () => dayStateState.timeOfDayKey,
    wx: () => weather.now,
    go: (...programArgs) => postPipeline.go(...programArgs),
  });
  hudState.parkAnimals = createParkAnimals({
    add: addMesh,
    proto: buildPropGeometry,
    pl: player,
    G: sharedUniforms,
    tiles,
    tileOf: tileIndexAt,
    ground: groundHeightAt,
    lawn: Object.assign((x, y) => grassField.lawn(x, y), {
      ready: (x, y) => detailTiles.has(tileIndexAt(x, y)),
    }),
    water: isWaterAt,
    inB: isInsideBuilding,
    inSol: isInsideLandmark,
    wl: () => floodState.waterLevel,
    win: () => currentSky.win,
    qual: () => qualityLevel,
    mode: () => placementState.playerMode,
    toast: showToast,
    num: (...programArgs) => postPipeline.go(...programArgs),
  });
  hudState.streetCats = createStreetCats({
    num: (...programArgs) => postPipeline.go(...programArgs),
    add: addMesh,
    proto: buildPropGeometry,
    pl: player,
    C: tileStreamingState.city,
    segs: wallSegmentsOf,
    segsUp: prepareWallSegments,
    inB: isInsideBuilding,
    inSol: isInsideLandmark,
    ground: groundHeightAt,
    roadsNear,
    det: detailTiles,
    tiles,
    SN: citySound,
    toast: showToast,
    mode: () => placementState.playerMode,
    qual: () => qualityLevel,
    roof: () => placementState.playerMode == 'roof' && roofCatSpot,
  });
  tramModeState.tramPassengers = createTramPassengers({
    TR: streetTrafficState.trams,
    pl: player,
    ground: groundHeightAt,
    inB: isInsideBuilding,
    ride: () => riddenTram,
    putDoor: (doorInstances) => placeInstances(tramModeState.tramDoorMesh, doorInstances.slice(0, 64)),
  });
  streetTrafficState.carTraffic = createCarTraffic({
    C: tileStreamingState.city,
    SG: streetTrafficState.trafficSignals,
    nodeIx: streetTrafficState.roadsByNode,
    cars: movingCars,
    men: walkers,
    still: standingCars,
    pl: player,
    TR: () => streetTrafficState.trams,
    TC: () => tramModeState.tramPassengers,
    cur: () => currentSky,
    time: () => sharedUniforms.uTime.value,
    walk: () => placementState.playerMode == 'walk',
    my: () => (placementState.playerMode == 'car' ? carState : null),
    shut: isRoadShut,
    k: () => (qualityLevelState.economyLevel ? 0.7 : quality.mid && !quality.weak ? 0.65 : 1) * gs.crowd * quality.cr,
    roads: updateRoadsNear,
    kind: randomCarModel,
    pre: (dt) => {
      streetTrafficState.motorcade.step(dt);
      streetTrafficState.motorcade.lights(sharedUniforms.uSir.value);
      hooks.police.lights(sharedUniforms.uSir.value);
    },
  });
  streetTrafficState.trams.blk = streetTrafficState.carTraffic.block;
  streetTrafficState.trams.free = streetTrafficState.carTraffic.free;
  streetTrafficState.motorcade = createMotorcade({
    F: streetTrafficState.carTraffic,
    C: tileStreamingState.city,
    cars: movingCars,
    pl: player,
    onT: isOnTramRails,
    shut: isRoadShut,
    roads: updateRoadsNear,
    ok: () =>
      (placementState.playerMode == 'walk' ||
        placementState.playerMode == 'fly' ||
        placementState.playerMode == 'roof' ||
        placementState.playerMode == 'top') &&
      !cityTour &&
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
        placementState.playerMode == 'sub' ? 1000000000 : vectorLength(groundDistance, player.y3 - 2),
        motorcadeCar ? soundPan(motorcadeCar.x, motorcadeCar.y) : 0,
      ),
  });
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
    G: sharedUniforms,
    renderer,
    pl: player,
    SN: citySound,
    toast: showToast,
    u: makeUniform,
    st: (stationName) => metroModeState.metroStations.find((station) => station[0] == stationName),
    slow:
      mustCompileInSequence &&
      ((startCompile, onReady) => {
        const ticket = new ShaderTicket(['', '', ''], 0);
        ticket.mk = startCompile;
        ticket.f = onReady;
        sequentialTickets.push(ticket);
        return ticket;
      }),
    fade: fadeThrough,
    out: () => leaveMetro(),
  });
  renderFrameState.waterSpray = createWaterSpray({
    FNT: [
      ...SUMMER_GARDEN_FOUNTAINS.map(([x, y, radius]) => ({
        x,
        y,
        r: radius,
        g: 1,
      })),
      ...getFountains(),
    ],
    jets: fountainJets,
    EXTRA: extraJets,
    sh: createMaterial,
    scene,
    dyn: addDynamicInstances,
    proto: buildPropGeometry,
    pl: player,
    G: sharedUniforms,
    WT: renderFrameState.waterEffects,
    segs: wallSegmentsOf,
    tileOf: tileIndexAt,
    inB: isInsideBuilding,
    nav: canBoatBeAt,
  });
  boatModeState.boatMesh = addDynamicInstances(propGeometries.boat, 1, '');
  boatModeState.boatMesh.geometry.instanceCount = 1;
  trailerSessionState.trailer = createTrailerSession();
  photoSessionState.photoMode = createPhotoSession();
  await yieldToBrowser();
  movementState.effects = createParticles({
    scene,
    sh: createMaterial,
    wl: () => floodState.waterLevel,
    floorY: () => (isWaterAt(player.x, player.y) || player.g < 0 ? floodState.waterLevel - 0.02 : 0.02),
  });
  {
    const worldContext = {
      job: updateScheduler.job,
      add: addMesh,
      scene,
      sh: createMaterial,
      proto: buildPropGeometry,
      P: propGeometries,
      C: tileStreamingState.city,
      pl: player,
      det: detailTiles,
      tiles,
      segs: wallSegmentsOf,
      segsUp: prepareWallSegments,
      water: isWaterAt,
      ground: groundHeightAt,
      deck: roadDeckHeightAt,
      roadsNear,
      tileOf: tileIndexAt,
      TILE: TILE_SIZE,
      X0: CITY_MIN_X,
      Y0: CITY_MIN_Y,
      GX: TILE_COLUMNS,
      cars: movingCars,
      still: standingCars,
      men: walkers,
      TR: () => streetTrafficState.trams,
      SN: citySound,
      cur: () => currentSky,
      wl: () => floodState.waterLevel,
      lq: () => gs.phys,
      mode: () => placementState.playerMode,
      inB: isInsideBuilding,
      fx: movementState.effects,
      toast: showToast,
      pan: soundPan,
      drv: () => (placementState.playerMode == 'car' ? carState : null),
      wind: (x, y) => sampleWind(x, y, sharedUniforms.uTime.value),
      W: windSample,
      time: () => sharedUniforms.uTime.value,
      push: pushOutOfWalls,
      cars_: collideWithParkedCars,
      trams_: collideWithTrams,
      scn: () => hudState.placeScenes,
      wet: (x, y) => groundHeightState.isInsidePier(x, y),
      things: () => movementState.throwing,
      hulls: boatObstacles,
    };
    movementState.locomotion = createPlayerMovement(worldContext);
    movementState.throwing = createLooseProps(worldContext);
    movementState.effects.ring = (x, y, strength) =>
      renderFrameState.waterEffects && renderFrameState.waterEffects.splash && renderFrameState.waterEffects.splash(x, y, strength);
  }
  await yieldToBrowser();
  streetLightsState.lampMapTarget = new WebGLRenderTarget(isMobile ? 1024 : 2048, isMobile ? 1024 : 2048, {
    depthBuffer: false,
    type: colorBufferType,
  });
  sharedUniforms.uLamp.value = streetLightsState.lampMapTarget.texture;
  streetLightsState.lampMapScene = new Scene();
  streetLightsState.lampMapCamera = new Camera();
  streetLightsState.lampMapPoints = new Points(
    new BufferGeometry(),
    new RawShaderMaterial({
      glslVersion: GLSL3,
      vertexShader:
        'precision highp float;in vec3 position;in float w;out float v;flat out vec3 r;void main(){v=position.z;float a=mod(w,8.)-3.14159;r=vec3(cos(a),sin(a),floor(w/8.)*.125);gl_Position=vec4(position.xy,0,1);gl_PointSize=(v<-8.5?92.:v<-.5?30.:v>.5&&v<2.?80.:74.)*' +
        (isMobile ? 1 : 2) +
        '.;}',
      fragmentShader:
        'precision highp float;in float v;flat in vec3 r;out vec4 O;void main(){vec2 c=gl_PointCoord-.5;float d=length(c)*2.;float a=.25/(1.+d*d*24.)-.01+1.*exp(-d*d*36.);if(v<-8.5){a=max(1.-d*d,0.);O=vec4(vec3(1.,.72,.43)*.15*r.z*a*a,1);return;}if(v<-.5){float k=floor(-v-.5);a=pow(max(1.-d,0.),k>6.5?1.5:2.3);if(r.z>0.){/* витрина: светлый прямоугольник на тротуаре, края мягче с расстоянием */c*=30.;float n=dot(c,r.xy)+1.6,t=abs(c.x*r.y-c.y*r.x),e=.25+max(n,0.)*.12;a=a*.4+2.4*smoothstep(r.z+e,r.z-e,t)*smoothstep(-1.2,0.,n)*smoothstep(4.6,1.4,n);}O=vec4((k<.5?vec3(1.,.72,.42)*.34:k<1.5?vec3(.1,.9,.3)*.4:k<2.5?vec3(1.,.12,.4)*.3:k<3.5?vec3(.15,.6,1.)*.26:k<4.5?vec3(1.,.4,.08)*.3:k<5.5?vec3(.55,.2,1.)*.3:k<6.5?vec3(.1,.9,.7)*.25:vec3(1.,.7,.4)*.55)*a,1);return;}O=vec4((v>.5&&v<2.?vec3(1.,.83,.6):vec3(1.,.6,.29))*max(a,0.)*.9*(v>2.?v-2.:1.),1);}',
      blending: AdditiveBlending,
      depthTest: false,
      transparent: true,
    }),
  );
  streetLightsState.lampMapScene.add(streetLightsState.lampMapPoints);
  streetLightsState.nightLights = createNightLights({
    C: tileStreamingState.city,
    G: sharedUniforms,
    sh: createMaterial,
    scene,
    renderer,
    wet: streetLightsState.isWaterOnMask,
    weak: isMobile && (() => isWeakAndLow()),
  });
  hudState.localDetailsHud = createLocalDetails({
    T: THREE,
    add: addMesh,
    drop: dropMesh,
    S: shaderSources,
    u: makeUniform,
    pl: player,
    ground: groundHeightAt,
    once: releaseAfterUpload,
  });
  streetLightsState.newYearLights = createNewYearLights({
    C: tileStreamingState.city,
    G: sharedUniforms,
    sh: createMaterial,
    scene,
    add: addMesh,
    inB: isInsideBuilding,
    inSol: isInsideLandmark,
    free: findClearSpot,
    S: shaderSources,
    u: makeUniform,
    trs: () => tileStreamingState.treeField,
  });
  vehicleModesState.skater = createSkating({
    vault: bridgeUndersideAt,
    wake: (x, y) => getWakeHeight(x, y),
    stroke: (x, y, strength) => {
      if (renderFrameState.waterEffects.splash) {
        renderFrameState.waterEffects.splash(x, y, strength * 0.5);
      }
      if (citySound && citySound.hit) {
        citySound.hit('splash', 0.14 + strength * 0.12);
      }
    },
    T: THREE,
    pl: player,
    add: addMesh,
    sh: createMaterial,
    fs: instancedFragment,
    scene,
    water: canBoatBeAt,
    wl: () => floodState.waterLevel,
    ac: () => citySound && citySound.ac,
    out: () => citySound && citySound.out,
    snd: () => citySound && citySound.on !== false,
    bump: (strength) => citySound && citySound.bump && citySound.bump(strength),
    say: showToast,
    own: (...programArgs) => postPipeline.own(...programArgs),
  });
  vehicleModesState.paraglider = createParaglider({
    T: THREE,
    pl: player,
    add: addMesh,
    sh: createMaterial,
    fs: instancedFragment,
    scene,
    water: isWaterAt,
    inB: isInsideBuilding,
    H: (x, y) => roofWalker.H(x, y, 1),
    sol: isInsideLandmark,
    ground: groundHeightAt,
    wl: () => floodState.waterLevel,
    ac: () => citySound && citySound.ac,
    out: () => citySound && citySound.out,
    snd: () => citySound && citySound.on !== false,
    bump: (strength) => citySound && citySound.bump && citySound.bump(strength),
    wind: () => [sharedUniforms.uWind.value.x * 0.55, sharedUniforms.uWind.value.y * 0.55],
    storm: () => (weather.now == 'storm' ? 1 : weather.now == 'rain' || weather.now == 'snow' ? 0.4 : 0),
    land: landParaglider,
    own: (...programArgs) => postPipeline.own(...programArgs),
  });
  if (!mustCompileInSequence) {
    for (const vertexShader of [skaterVertex, paragliderVertex]) {
      requestShader(vertexShader, instancedSimpleFragment, '').want(isMobile ? 2 : 3.5);
    }
  }
  if (!mustCompileInSequence) {
    requestShader(personVertex, personFragment, '').want(isMobile ? 2 : 2.5);
  }
  if (isMobile && !mustCompileInSequence) {
    requestShader(crowdVertex, crowdFragment, '').want(2.4);
  }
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
        (missingTileCount > 0 || arrivedTiles.length || landmarkLodState.currentLandmarkWorker() ? 8 : 0) +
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
      arrivedTiles.length &&
      !(sequentialJob && isCityReady && !sequentialJob.l) &&
      performance.now() - assemblyStart < assemblyBudget &&
      (placementState.pendingJump || isVeilUp || updateScheduler.job('tile'));
    ) {
      const arrivedTile = arrivedTiles.shift();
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
    if (
      isCityReady &&
      liveWorkerCount > steadyWorkerCount() &&
      idleWorkers.length &&
      (steadyWorkerCount() > 1 || (!missingTileCount && !arrivedTiles.length && idleWorkers.length > 1))
    ) {
      liveWorkerCount--;
      const spareWorker = idleWorkers.pop();
      tileWorkers.delete(spareWorker);
      spareWorker.terminate();
    } else if (
      isCityReady &&
      liveWorkerCount < steadyWorkerCount() &&
      (!isMemoryTight || landmarkStage == 1
        ? !landmarkWorker
        : (!liveWorkerCount &&
            (placementState.pendingJump || Math.abs(player.x - landmarkStartX) + Math.abs(player.y - landmarkStartY) > 90)) ||
          (!landmarkWorker && now - landmarksStoppedAt > 2500))
    ) {
      if (landmarkStage == 1) {
        landmarkStage = 2;
        landmarksDoneAt = now;
      }
      liveWorkerCount++;
      inflateRaw(packedCity).then(
        (cityBytes) => startTileWorker(cityBytes.length < cityBytes.buffer.byteLength ? cityBytes.slice() : cityBytes),
        () => liveWorkerCount--,
      );
    }
    if (landmarkStage == 2 && (now - landmarksDoneAt > 15000 || (liveWorkerCount && areTilesReady(player.x, player.y, 1100, 400)))) {
      landmarkStage = 3;
    }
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
      areStartTilesReady = areTilesReady(startSpot[1], startSpot[2], ...readyRadii) || missingTileCount == 0;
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
  for (; !areFirstShadersReady || !hasLandmarks || (!treePixels && !isMobile);) {
    if (startupError) {
      throw startupError;
    }
    if (mustCompileInSequence) {
      pumpSequentialQueue();
      areFirstShadersReady = [...shaderTickets.values()].slice(0, 10).every((ticket) => ticket.r);
    }
    if (compileScheduler && areFirstShadersReady) {
      pumpShaderQueue(9, 1);
    }
    for (let tileNumber = 0; tileNumber < 3 && arrivedTiles.length; tileNumber++) {
      const arrivedTile = arrivedTiles.shift();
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
  canApplyTreePixels = true;
  if (treePixels) {
    tileStreamingState.treeField.tex(treePixels);
    treePixels = null;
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
    queue: arrivedTiles,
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

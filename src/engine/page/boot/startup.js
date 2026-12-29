import { hooks } from '../../../game.js';
import { applyFilmLook } from '../camera/film-look.js';
import { createTrailerSession, trailerSessionState } from '../cinema/trailer-session.js';
import { createPhotoSession, photoSessionState } from '../photo/photo-session.js';
import { buildPropCatalog } from '../props/prop-catalog.js';
import { buildPropGeometry, propGeometries } from '../props/prop-geometries.js';
import { addCatProto } from '../props/structures.js';
import { crashCareLevel, isMobile, isSoftwareRendering, resizeRender, showNoGpuMessage } from '../render/webgl-renderer.js';
import { tileStreamingState } from '../tiles/tile-streaming.js';
import { cityTourState } from '../tour/city-tour.js';
import { registerServiceCars } from '../traffic/car-models.js';
import { buildCarModels, refineCarModels } from '../traffic/car-paint.js';
import { registerShips } from '../traffic/ships.js';
import { streetTrafficState } from '../traffic/street-traffic.js';
import { createTrams } from '../traffic/trams.js';
import { registerTransit } from '../traffic/transit-models.js';
import { setupControls } from '../ui/controls.js';
import { gs } from '../ui/graphics-settings.js';
import { updateHud } from '../ui/hud.js';
import { enterCityState, showLoadingProgress } from './enter-city.js';
import { isFailed, showFailureScreen, showOutOfMemoryScreen } from './failure.js';
import { queryElement } from './page-context.js';
import { afterVisibleTime, waitUntilVisible } from './page-lifecycle.js';
import { openCity, unpackCity } from './startup/city-pack.js';
import { startDrawnTextures } from './startup/drawn-textures.js';
import { setUpFarGround } from './startup/far-ground.js';
import { waitForFirstFrame } from './startup/finish-loading.js';
import { createFrameLoop, createLoopState } from './startup/frame-loop.js';
import { createFramePacing, watchActivity } from './startup/frame-pacing.js';
import { requestNextShaders } from './startup/frame-shaders.js';
import { createGameObject } from './startup/game-object.js';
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

/** распаковка города, первые воркеры, памятники и дороги */
async function loadCity() {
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
  return loading;
}

/** небо, вода, земля и модели машин */
async function setUpWorld() {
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
}

/** люди, транспорт и звери: каждая система берёт созданные до неё */
function setUpStreets() {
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
}

/** движение игрока, огни, скейт и параплан */
async function setUpPlayerAndLights() {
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
}

/** место старта, регулятор качества и цикл кадра */
async function startFrames(loading, { precompilePromise, isDirect3D }) {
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
}

/** Запуск игры. Порядок шагов задаёт порядок случайных чисел, менять его нельзя. */
async function startGame() {
  showLoadingProgress(0.05, 'Распаковываю город');
  await new Promise((resolve) => setTimeout(resolve, 30));
  const firstShaders = precompileShaders();
  allowWallUpgrades();
  const loading = await loadCity();
  await setUpWorld();
  setUpStreets();
  await setUpPlayerAndLights();
  resizeRender();
  setupControls();
  updateHud();
  applyFilmLook(gs.film);
  showLoadingProgress(0.55, 'Строю кварталы');
  await startFrames(loading, firstShaders);
  window.__spb = createGameObject(loading);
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

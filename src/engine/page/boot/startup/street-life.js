import { hooks } from '../../../../game.js';
import { DynamicDrawUsage, Vector3 } from 'three';
import { tileIndexAt } from '../../../shared/city/grid.js';
import { groundHeightAt, isWaterAt, roadsNear } from '../../city/ground-height.js';
import { createCrowd } from '../../people/crowd/create-crowd.js';
import { walkersState } from '../../people/walkers/kit.js';
import { makeWayForPlayer } from '../../people/walkers/step-walker.js';
import { createParkAnimals } from '../../places/park-animals/create-park-animals.js';
import { allPlaces } from '../../places/registry.js';
import { createSceneManager } from '../../places/scene-engine.js';
import { createStreetCats } from '../../places/street-cats.js';
import { isInsideBuilding, isInsideLandmark, prepareWallSegments, wallSegmentsOf } from '../../player/collision.js';
import { placementState, player } from '../../player/placement.js';
import { roofCatSpot } from '../../player/roof-mode.js';
import { citySound, surroundingsState } from '../../player/surroundings.js';
import { buildGrassTuft, grassFragment, grassVertex } from '../../props/grass.js';
import { buildPropGeometry, grassField, propGeometries, propGeometriesState } from '../../props/prop-geometries.js';
import { addMesh } from '../../render/mesh-registry.js';
import { postPipeline } from '../../render/post-processing.js';
import { camera } from '../../render/render-frame.js';
import { makeUniform, sharedUniforms } from '../../render/shared-uniforms.js';
import { isMobile } from '../../render/webgl-renderer.js';
import { detailTiles, isWeakAndLow, tileStreamingState, tiles } from '../../tiles/tile-streaming.js';
import { instancedGeometry } from '../../tiles/visibility.js';
import { hudState, showToast } from '../../ui/hud.js';
import { floodState } from '../../water/flood.js';
import { currentSky, dayStateState, weather } from '../../weather/day-state.js';
import { isLightDesktop, qualityLevel, requestedQuality, updateScheduler } from '../quality-level.js';
import { addDynamicInstances } from './instanced-meshes.js';

/** прохожие */
export function setUpCrowd() {
  walkersState.crowd = createCrowd({
    job: updateScheduler.job,
    add: addMesh,
    player,
    time: () => sharedUniforms.uTime.value,
    winter: () => currentSky.win > 0.4,
    rain: () => sharedUniforms.uPour.value,
    night: () => currentSky.night,
    dodge: makeWayForPlayer,
    qual: () => (isLightDesktop() ? 0 : Math.max(qualityLevel, requestedQuality > 2 ? 3 : 0)),
    go: (...programArgs) => postPipeline.go(...programArgs),
  });
}

/** чайки */
export function setUpGulls() {
  surroundingsState.gullMesh = addDynamicInstances(propGeometries.gull, 12, '');
}

/** трава вокруг игрока */
export function setUpGrass() {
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
  propGeometriesState.grassMesh.userData.originUniform = originUniform;
  propGeometriesState.grassMesh.userData.on = false;
}

/** сценки на улицах */
export function setUpPlaceScenes() {
  hudState.placeScenes = createSceneManager({
    lite: () => !requestedQuality,
    weak: isWeakAndLow,
    job: updateScheduler.job,
    fov: () => camera.fov,
    list: hooks.battle ? [] : allPlaces,
    add: addMesh,
    proto: buildPropGeometry,
    propGeometries,
    player,
    ground: groundHeightAt,
    time: () => dayStateState.timeOfDayKey,
    getWeather: () => weather.now,
    go: (...programArgs) => postPipeline.go(...programArgs),
  });
}

/** звери в парках */
export function setUpParkAnimals() {
  hudState.parkAnimals = createParkAnimals({
    add: addMesh,
    proto: buildPropGeometry,
    player,
    sharedUniforms,
    tiles,
    tileOf: tileIndexAt,
    ground: groundHeightAt,
    lawn: Object.assign((x, y) => grassField.lawn(x, y), {
      ready: (x, y) => detailTiles.has(tileIndexAt(x, y)),
    }),
    water: isWaterAt,
    isInsideBuilding,
    inSol: isInsideLandmark,
    waterLevel: () => floodState.waterLevel,
    win: () => currentSky.win,
    qual: () => qualityLevel,
    mode: () => placementState.playerMode,
    toast: showToast,
    trackMotion: (...programArgs) => postPipeline.go(...programArgs),
  });
}

/** коты во дворах и на крышах */
export function setUpStreetCats() {
  hudState.streetCats = createStreetCats({
    motionSlot: (...programArgs) => postPipeline.go(...programArgs),
    add: addMesh,
    proto: buildPropGeometry,
    player,
    city: tileStreamingState.city,
    segs: wallSegmentsOf,
    segsUp: prepareWallSegments,
    isInsideBuilding,
    inSol: isInsideLandmark,
    ground: groundHeightAt,
    roadsNear,
    detailTiles,
    tiles,
    citySound,
    toast: showToast,
    mode: () => placementState.playerMode,
    qual: () => qualityLevel,
    roof: () => placementState.playerMode == 'roof' && roofCatSpot,
  });
}

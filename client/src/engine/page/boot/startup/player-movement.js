import { CITY_MIN_X, CITY_MIN_Y, TILE_COLUMNS, TILE_SIZE, tileIndexAt } from '../../../shared/city/grid.js';
import { groundHeightAt, groundHeightState, isWaterAt, roadDeckHeightAt, roadsNear } from '../../city/ground-height.js';
import { crowdFragment, crowdVertex } from '../../people/crowd/create-crowd.js';
import { personFragment, personVertex } from '../../people/shader.js';
import { walkers } from '../../people/walkers/kit.js';
import { boatObstacles } from '../../player/boat-mode.js';
import {
  collideWithParkedCars,
  collideWithTrams,
  isInsideBuilding,
  prepareWallSegments,
  pushOutOfWalls,
  wallSegmentsOf,
} from '../../player/collision.js';
import { movementState } from '../../player/movement.js';
import { createPlayerMovement } from '../../player/on-foot.js';
import { placementState, player } from '../../player/placement.js';
import { citySound, soundPan } from '../../player/surroundings.js';
import { carState } from '../../player/vehicle-modes.js';
import { createLooseProps } from '../../props/loose-bodies/create-loose-props.js';
import { buildPropGeometry, propGeometries } from '../../props/prop-geometries.js';
import { createMaterial } from '../../render/materials.js';
import { addMesh, scene } from '../../render/mesh-registry.js';
import { createParticles } from '../../render/particles.js';
import { renderFrameState } from '../../render/render-frame.js';
import { requestShader } from '../../render/shader-queue.js';
import { sharedUniforms } from '../../render/shared-uniforms.js';
import { isMobile, mustCompileInSequence } from '../../render/webgl-renderer.js';
import { detailTiles, tileStreamingState, tiles } from '../../tiles/tile-streaming.js';
import { movingCars, standingCars, streetTrafficState } from '../../traffic/street-traffic.js';
import { gs } from '../../ui/graphics-settings.js';
import { hudState, showToast } from '../../ui/hud.js';
import { floodState } from '../../water/flood.js';
import { currentSky } from '../../weather/day-state.js';
import { sampleWind, windSample } from '../../weather/wind.js';
import { updateScheduler } from '../quality-level.js';

/** ходьба, свободные предметы и частицы вокруг игрока */
export function setUpPlayerMovement() {
  movementState.effects = createParticles({
    scene,
    createMaterial,
    getWaterLevel: () => floodState.waterLevel,
    floorY: () => (isWaterAt(player.x, player.y) || player.g < 0 ? floodState.waterLevel - 0.02 : 0.02),
  });
  const worldContext = {
    job: updateScheduler.job,
    add: addMesh,
    scene,
    createMaterial,
    proto: buildPropGeometry,
    propGeometries,
    city: tileStreamingState.city,
    player,
    detailTiles,
    tiles,
    segs: wallSegmentsOf,
    segsUp: prepareWallSegments,
    water: isWaterAt,
    ground: groundHeightAt,
    deck: roadDeckHeightAt,
    roadsNear,
    tileOf: tileIndexAt,
    tileSize: TILE_SIZE,
    cityMinX: CITY_MIN_X,
    cityMinY: CITY_MIN_Y,
    tileColumns: TILE_COLUMNS,
    cars: movingCars,
    still: standingCars,
    people: walkers,
    trams: () => streetTrafficState.trams,
    citySound,
    getConditions: () => currentSky,
    waterLevel: () => floodState.waterLevel,
    qualityLevel: () => gs.phys,
    mode: () => placementState.playerMode,
    isInsideBuilding,
    particles: movementState.effects,
    toast: showToast,
    pan: soundPan,
    carState: () => (placementState.playerMode == 'car' ? carState : null),
    wind: (x, y) => sampleWind(x, y, sharedUniforms.uTime.value),
    windSample,
    time: () => sharedUniforms.uTime.value,
    push: pushOutOfWalls,
    collideWithParkedCars,
    pushFromTrams: collideWithTrams,
    getScenes: () => hudState.placeScenes,
    wet: (x, y) => groundHeightState.isInsidePier(x, y),
    things: () => movementState.looseProps,
    hulls: boatObstacles,
  };
  movementState.locomotion = createPlayerMovement(worldContext);
  movementState.looseProps = createLooseProps(worldContext);
  movementState.effects.ring = (x, y, strength) =>
    renderFrameState.waterEffects && renderFrameState.waterEffects.splash && renderFrameState.waterEffects.splash(x, y, strength);
}

/** шейдеры людей, которых ещё не видно */
export function requestPeopleShaders() {
  if (!mustCompileInSequence) {
    requestShader(personVertex, personFragment, '').want(isMobile ? 2 : 2.5);
    if (isMobile) {
      requestShader(crowdVertex, crowdFragment, '').want(2.4);
    }
  }
}

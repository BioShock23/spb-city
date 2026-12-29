import * as THREE from 'three';
import { CITY_MIN_X, CITY_MIN_Y, TILE_COLUMNS, TILE_SIZE, tileIndexAt } from '../../../shared/city/grid.js';
import { bridgeUndersideAt, groundHeightAt, groundHeightState, isWaterAt, roadDeckHeightAt, roadsNear } from '../../city/ground-height.js';
import { crowdFragment, crowdVertex } from '../../people/crowd/create-crowd.js';
import { personFragment, personVertex } from '../../people/shader.js';
import { walkers } from '../../people/walkers/kit.js';
import { boatObstacles } from '../../player/boat-mode.js';
import {
  collideWithParkedCars,
  collideWithTrams,
  isInsideBuilding,
  isInsideLandmark,
  prepareWallSegments,
  pushOutOfWalls,
  wallSegmentsOf,
} from '../../player/collision.js';
import { movementState } from '../../player/movement.js';
import { createPlayerMovement } from '../../player/on-foot.js';
import { createParaglider, paragliderVertex } from '../../player/paraglider.js';
import { placementState, player } from '../../player/placement.js';
import { roofWalker } from '../../player/roof-mode.js';
import { createSkating, skaterVertex } from '../../player/skating/create-skating.js';
import { citySound, soundPan } from '../../player/surroundings.js';
import { carState, landParaglider, vehicleModesState } from '../../player/vehicle-modes.js';
import { createLooseProps } from '../../props/loose-bodies/create-loose-props.js';
import { buildPropGeometry, propGeometries } from '../../props/prop-geometries.js';
import { createMaterial } from '../../render/materials.js';
import { addMesh, scene } from '../../render/mesh-registry.js';
import { createParticles } from '../../render/particles.js';
import { postPipeline } from '../../render/post-processing.js';
import { renderFrameState } from '../../render/render-frame.js';
import { requestShader } from '../../render/shader-queue.js';
import { sharedUniforms } from '../../render/shared-uniforms.js';
import { isMobile, mustCompileInSequence } from '../../render/webgl-renderer.js';
import { instancedFragment, instancedSimpleFragment } from '../../shaders/main.js';
import { detailTiles, tileStreamingState, tiles } from '../../tiles/tile-streaming.js';
import { movingCars, standingCars, streetTrafficState } from '../../traffic/street-traffic.js';
import { gs } from '../../ui/graphics-settings.js';
import { hudState, showToast } from '../../ui/hud.js';
import { canBoatBeAt, floodState } from '../../water/flood.js';
import { getWakeHeight } from '../../water/wake.js';
import { currentSky, weather } from '../../weather/day-state.js';
import { sampleWind, windSample } from '../../weather/wind.js';
import { updateScheduler } from '../quality-level.js';

/** ходьба, броски предметов и частицы вокруг игрока */
export function setUpPlayerMovement() {
  movementState.effects = createParticles({
    scene,
    sh: createMaterial,
    wl: () => floodState.waterLevel,
    floorY: () => (isWaterAt(player.x, player.y) || player.g < 0 ? floodState.waterLevel - 0.02 : 0.02),
  });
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

/** скейт */
export function setUpSkater() {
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
}

/** параплан */
export function setUpParaglider() {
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
}

/** шейдеры людей, которых ещё не видно */
export function requestPeopleShaders() {
  if (!mustCompileInSequence) {
    for (const vertexShader of [skaterVertex, paragliderVertex]) {
      requestShader(vertexShader, instancedSimpleFragment, '').want(isMobile ? 2 : 3.5);
    }
    requestShader(personVertex, personFragment, '').want(isMobile ? 2 : 2.5);
    if (isMobile) {
      requestShader(crowdVertex, crowdFragment, '').want(2.4);
    }
  }
}

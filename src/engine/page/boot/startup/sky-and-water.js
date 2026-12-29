import { BufferAttribute, BufferGeometry, LessEqualDepth } from 'three';
import { extraJets, getFountains } from '../../../shared/city/fountains.js';
import { tileIndexAt } from '../../../shared/city/grid.js';
import { SUMMER_GARDEN_FOUNTAINS } from '../../../shared/places/summer-garden.js';
import { createPierIndex } from '../../city/bridge-piers.js';
import { fountainJets } from '../../city/fountains.js';
import { groundHeightState, isWaterAt } from '../../city/ground-height.js';
import { isInsideBuilding, wallSegmentsOf } from '../../player/collision.js';
import { player } from '../../player/placement.js';
import { buildPropGeometry } from '../../props/prop-geometries.js';
import { createMaterial } from '../../render/materials.js';
import { addMesh, scene } from '../../render/mesh-registry.js';
import { createScreenMaterial, runScreenPass } from '../../render/post-processing.js';
import { renderFrameState, waterProbe } from '../../render/render-frame.js';
import { makeUniform, sharedUniforms } from '../../render/shared-uniforms.js';
import { createColorTarget, isAppleDesktop, isMobile, mustCompileInSequence, renderer } from '../../render/webgl-renderer.js';
import { skyFragmentExport, skyVertex } from '../../shaders/screen-quad.js';
import { tileStreamingState } from '../../tiles/tile-streaming.js';
import { canBoatBeAt, floodState } from '../../water/flood.js';
import { waterFragment, waterVertex } from '../../water/shaders.js';
import { createWaterSpray } from '../../water/spray.js';
import { createWaterEffects } from '../../water/surface-effects.js';
import { isLightDesktop } from '../quality-level.js';
import { addDynamicInstances } from './instanced-meshes.js';

/** небо на весь экран */
export function setUpSky() {
  const fullscreenTriangle = new BufferGeometry().setAttribute(
    'position',
    new BufferAttribute(new Float32Array([-1, -1, 0, 3, -1, 0, -1, 3, 0]), 3),
  );
  renderFrameState.skyMesh = addMesh(fullscreenTriangle, skyVertex, skyFragmentExport, {}, '', {
    noShadow: true,
    renderOrder: 1,
    depthWrite: false,
    depthFunc: LessEqualDepth,
  });
  renderFrameState.skyMesh.userData.sky = 1;
  renderFrameState.skyMesh.userData.on = true;
}

/** поверхность воды и волны от лодок */
export function setUpWater() {
  renderFrameState.waterEffects = createWaterEffects({
    isMobile,
    useObliqueClip: isMobile || isAppleDesktop,
    rate: () => (waterProbe.isVisible ? (isLightDesktop() ? 14 : 9) : 40),
    renderer,
    sharedUniforms,
    city: tileStreamingState.city,
    makeUniform,
    createColorTarget,
    createScreenMaterial,
    pass: runScreenPass,
    player,
    mustCompileInSequence,
    wet: (groundHeightState.isInsidePier = createPierIndex(tileStreamingState.city)),
    isWaterBlocked: floodState.isWaterBlocked,
    water: isWaterAt,
  });
  renderFrameState.waterMesh = addMesh(
    renderFrameState.waterEffects.geometry,
    waterVertex,
    waterFragment,
    renderFrameState.waterEffects.uniforms,
    '',
    {
      noShadow: true,
      renderOrder: 0.5,
    },
  );
  renderFrameState.waterMesh.userData.on = true;
  renderFrameState.waterMesh.userData.occlusionProbe = waterProbe;
  renderFrameState.waterMesh.onBeforeRender = waterProbe.begin;
}

/** фонтаны и брызги */
export function setUpWaterSpray() {
  renderFrameState.waterSpray = createWaterSpray({
    fountains: [
      ...SUMMER_GARDEN_FOUNTAINS.map(([x, y, radius]) => ({
        x,
        y,
        r: radius,
        g: 1,
      })),
      ...getFountains(),
    ],
    jets: fountainJets,
    extraJets,
    createMaterial,
    scene,
    addDynamicInstances,
    proto: buildPropGeometry,
    player,
    sharedUniforms,
    waterEffects: renderFrameState.waterEffects,
    segs: wallSegmentsOf,
    tileOf: tileIndexAt,
    isInsideBuilding,
    isNavigable: canBoatBeAt,
  });
}

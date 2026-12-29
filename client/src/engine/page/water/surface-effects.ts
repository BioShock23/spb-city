// @ts-nocheck
import { BufferGeometry, Camera, Mesh, Scene } from 'three';
import { createPassMaterials } from './surface-effects/pass-materials.ts';
import { createWaterPanorama } from './surface-effects/panorama.ts';
import { makeByteTarget, makeRippleTarget } from './surface-effects/pass-targets.ts';
import { flowAt } from './surface-effects/river-flow.ts';
import { buildSeaGeometry } from './surface-effects/sea-geometry.ts';
import { createShipWakes } from './surface-effects/ship-wakes.ts';
import { createShoreMap } from './surface-effects/shore-map.ts';
import { createWaterUniforms } from './surface-effects/water-uniforms.ts';

/** берега, кильватер, рябь, панорама отражений, меш воды */
export function createWaterEffects({
  isMobile,
  useObliqueClip,
  rate: getPanoInterval,
  renderer,
  sharedUniforms: globalUniforms,
  city,
  makeUniform,
  createColorTarget: makeTarget,
  createScreenMaterial: makeScreenMaterial,
  pass: runPass,
  player,
  mustCompileInSequence: isSyncCompile,
  wet: waterObstacles,
  isWaterBlocked: floatingBoxes,
  water: isWater,
}) {
  const uniforms = createWaterUniforms(globalUniforms, makeUniform);
  const materials = createPassMaterials({ uniforms, globalUniforms, makeUniform, makeScreenMaterial });
  const { rippleBakeMaterial, shoreMaterial, wakeMaterial, blurMaterial } = materials;
  const passCamera = new Camera();
  const { pierWakes, updateShoreMap } = createShoreMap({
    city,
    player,
    renderer,
    uniforms,
    shoreMaterial,
    passCamera,
    waterObstacles,
    floatingBoxes,
  });
  const { trackShip, addSplashRing, renderWakes } = createShipWakes({ isMobile, player, renderer, uniforms, wakeMaterial, passCamera });
  let isReady = false;
  let rippleTarget = null;
  if (!isSyncCompile) {
    const warmupScene = new Scene();
    for (const material of [rippleBakeMaterial, shoreMaterial, wakeMaterial, blurMaterial]) {
      warmupScene.add(new Mesh(new BufferGeometry(), material));
    }
    renderer.compileAsync(warmupScene, passCamera).then(() => (isReady = true));
  }
  let geometryLevel = -1;
  const SEGMENTS_BY_LEVEL = [isMobile ? 52 : 72, 128, 220];
  const setGeometryLevel = (seaMesh, level: number) => {
    if (geometryLevel == level) {
      return;
    }
    geometryLevel = level;
    const geometry = buildSeaGeometry(SEGMENTS_BY_LEVEL[level]);
    const oldGeometry = seaMesh.geometry;
    seaMesh.geometry = geometry;
    oldGeometry.dispose();
  };
  const updatePanorama = createWaterPanorama({
    isMobile,
    useObliqueClip,
    getPanoInterval,
    renderer,
    globalUniforms,
    uniforms,
    makeTarget,
    runPass,
    blurMaterial,
    player,
    isWater,
  });
  let mirrorBlurTarget = null;
  const blurMirror = (source, width: number, height: number) => {
    const blurWidth = Math.max(2, width >> 2);
    const blurHeight = Math.max(2, height >> 2);
    if (!mirrorBlurTarget || mirrorBlurTarget.width != blurWidth || mirrorBlurTarget.height != blurHeight) {
      mirrorBlurTarget?.dispose();
      mirrorBlurTarget = makeTarget(blurWidth, blurHeight);
    }
    blurMaterial.uniforms.tA.value = source.texture;
    blurMaterial.uniforms.uS.value = 0.13;
    runPass(blurMaterial, mirrorBlurTarget);
    uniforms.uRefl.value = source.texture;
    uniforms.uReB.value = mirrorBlurTarget.texture;
  };
  return {
    uniforms,
    pierWakes,
    geometry: buildSeaGeometry(SEGMENTS_BY_LEVEL[0]),
    ship: trackShip,
    splash: addSplashRing,
    pano: updatePanorama,
    mirror: blurMirror,
    get isReady() {
      return isReady;
    },
    flowAt,
    makeByteTarget,
    prepareShore() {
      if (isReady) {
        updateShoreMap();
      }
      return isReady;
    },
    frame(seaMesh, level: number, isForced, fov: number, viewHeight: number, isLowDetail) {
      if (!isReady) {
        if (!isSyncCompile || !isForced) {
          return;
        }
        isReady = true;
      }
      setGeometryLevel(seaMesh, isLowDetail ? 0 : level);
      uniforms.uPx.value = (2 * Math.tan((fov * Math.PI) / 360)) / viewHeight;
      if (!rippleTarget) {
        rippleTarget = makeRippleTarget();
        runPass(rippleBakeMaterial, rippleTarget);
        uniforms.uRip.value = rippleTarget.texture;
        return;
      }
      updateShoreMap();
      renderWakes();
    },
  };
}

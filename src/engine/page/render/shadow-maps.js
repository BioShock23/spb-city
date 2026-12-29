import {
  DepthTexture,
  LessEqualCompare,
  LinearFilter,
  Matrix4,
  OrthographicCamera,
  RedFormat,
  UnsignedByteType,
  UnsignedIntType,
  UnsignedShortType,
  Vector3,
  WebGLRenderTarget,
} from 'three';
import { vectorLength } from '../../shared/math/vector-length.js';
import { quality } from '../boot/quality.js';
import { wallVertex } from '../shaders/wall.js';
import { genericVertex } from '../shaders/main.js';
import { gs } from '../ui/graphics-settings.js';
import { createShadowCascades } from './shadow-cascades/create-shadow-cascades.js';
import { createStreamingShadowCascades } from './shadow-cascades/create-streaming-shadow-cascades.js';
import { personVertex } from '../people/shader.js';
import { sharedUniforms } from './shared-uniforms.js';
import { gl, isMobile, mustCompileInSequence, renderer } from './webgl-renderer.js';
import { shaderIdOf, sharedMaterials } from './materials.js';
import { pendingTickets, requestShader, sequentialTickets } from './shader-queue.js';
import { isLightDesktop, qualityLevel, qualityLevelState, updateScheduler } from '../boot/quality-level.js';
import { detailTiles, tiles } from '../tiles/tile-streaming.js';
import { player } from '../player/placement.js';
import { renderFrameState, waterProbe } from './render-frame.js';
import { drawPass } from './draw-pass.js';
import { landmarkEntries, setLandmarkLevel } from '../landmarks/landmark-lod.js';

export const shadowMapsState = {
  hasSimpleShadowMaterials: 0,
};

export const simpleShadowDefine = `#define S1
`;

let startedWeakOnMobile;

export function readShadowMode() {
  startedWeakOnMobile = isMobile && quality.weak;
}

export const useSimpleShadows = () => (mustCompileInSequence || startedWeakOnMobile) && gs.shadow < 1.5 && gs.gi < 1.5;

/** переводит материалы на полные тени по мере готовности */
export const upgradeSimpleShadows = () => {
  shadowMapsState.hasSimpleShadowMaterials = 0;
  for (const ticket of mustCompileInSequence ? sequentialTickets : pendingTickets) {
    if (ticket.s1) {
      ticket.w = 0;
    }
  }
  for (const material of sharedMaterials.values()) {
    if (material.s1) {
      const ticket = requestShader(...material.s1);
      const upgradeMaterial = () => {
        if (material.s1) {
          material.s1 = null;
          material.fragmentShader = material.fragmentShader.replace(simpleShadowDefine, '');
          material.needsUpdate = true;
          material.ok_ = material.userData.ok = ticket;
        }
      };
      const previousCallback = ticket.f;
      ticket.want(material.ok_.r ? 1.2 : material.ok_.w);
      if (ticket.r || !material.ok_.r) {
        upgradeMaterial();
      } else {
        ticket.f = () => {
          if (previousCallback) {
            previousCallback();
          }
          upgradeMaterial();
        };
      }
    }
  }
};

let sharedShadowColor = null;

/** карта теней с камерой солнца */
export const createShadowMap = (size, cascadeIndex) => {
  const target = new WebGLRenderTarget(size, size, {
    depthBuffer: true,
    format: RedFormat,
    type: UnsignedByteType,
  });
  if (sharedShadowColor && sharedShadowColor.image.width == size) {
    target.texture = sharedShadowColor;
  } else {
    sharedShadowColor = target.texture;
  }
  target.depthTexture = new DepthTexture(size, size, cascadeIndex || size < 2048 || !isMobile ? UnsignedShortType : UnsignedIntType);
  target.depthTexture.compareFunction = LessEqualCompare;
  target.depthTexture.magFilter = target.depthTexture.minFilter = LinearFilter;
  return {
    r: target,
    n: size,
    c: new OrthographicCamera(),
  };
};

export const shadowMapSize = () => (qualityLevel || !isMobile ? 2048 : quality.sh);

export const updateShadowTexel = () => sharedUniforms.uTx.value.set(0.05, 0.18, 0.8).multiplyScalar(2048 / shadowMapSize());

export let shadowMaps;

export function startShadowMaps() {
  shadowMaps = [0, 1, 2].map((cascadeIndex) => createShadowMap(shadowMapSize(cascadeIndex), cascadeIndex));
  shadowMaps.forEach((shadowMap, cascadeIndex) => (sharedUniforms['uS' + cascadeIndex].value = shadowMap.r.depthTexture));
  updateShadowTexel();
}

let shadowBiasMatrix;

const shadowRefreshFrames = [
  [7, 150],
  [5, 45],
  [3, 9],
];

let areShadowsCleared = false;

export const plainShadowMode = {
  v: 0,
};

export const isMovingCaster = (mesh, meshInfo, isFromTile) => {
  if (isFromTile || meshInfo.lod || meshInfo.sh == 2) {
    return false;
  }
  if (meshInfo.dy === undefined) {
    const shaderId = +meshInfo.m.userData.q.split('|')[0];
    meshInfo.dy =
      shaderId == shaderIdOf(genericVertex) || shaderId == shaderIdOf(wallVertex) ? 0 : shaderId == shaderIdOf(personVertex) ? 2 : 1;
  }
  if (meshInfo.dy == 2) {
    const sphere = mesh.geometry.boundingSphere;
    return !!sphere && vectorLength(sphere.center.x - player.x, sphere.center.z + player.y) - sphere.radius < 16;
  }
  return meshInfo.dy == 1;
};

export let mobileShadowCascades;

export let streamingShadowCascades;

let cascadeCenters;

let shadowViewDirection;

export function startShadowCascades() {
  shadowBiasMatrix = new Matrix4().set(0.5, 0, 0, 0.5, 0, 0.5, 0, 0.5, 0, 0, 0.5, 0.5, 0, 0, 0, 1);
  mobileShadowCascades = createShadowCascades({
    SM: shadowMaps,
    mkSM: createShadowMap,
    G: sharedUniforms,
    R: renderer,
    draw: drawPass,
    lm: () => landmarkEntries,
    lmSet: (landmark, level) => setLandmarkLevel(landmark, level),
    bias: shadowBiasMatrix,
  });
  streamingShadowCascades = createStreamingShadowCascades({
    SM: shadowMaps,
    mkSM: createShadowMap,
    G: sharedUniforms,
    R: renderer,
    draw: drawPass,
    lm: () => landmarkEntries,
    lmSet: (landmark, level) => setLandmarkLevel(landmark, level),
    bias: shadowBiasMatrix,
  });
  cascadeCenters = [new Vector3(), new Vector3(), new Vector3()];
  shadowViewDirection = new Vector3();
}

const shadowSkipState = {
  sk: 0,
};

/** обновляет карты теней по качеству и движению */
export function drawShadows() {
  const level = isLightDesktop() ? 0 : qualityLevel;
  const sunDirection = sharedUniforms.uSun.value;
  const isLowMobile = isMobile && !qualityLevel;
  const cascadeSizes = player.y3 > (isLowMobile ? 45 : 150) ? [90, 420, isLowMobile ? 1800 : 2600] : [32, 150, isLowMobile ? 650 : 850];
  const viewDirection = new Vector3(-Math.sin(player.yaw) * -1, 0, -Math.cos(player.yaw));
  const tileVersion = tiles.size * 1000 + detailTiles.size;
  if (qualityLevelState.economyLevel > 1) {
    if (!areShadowsCleared) {
      areShadowsCleared = true;
      renderer.setClearColor(16777215, 1);
      for (const shadowMap of shadowMaps) {
        renderer.setRenderTarget(shadowMap.r);
        renderer.clear();
      }
    }
    return;
  }
  if (isMobile && !qualityLevel) {
    if (areShadowsCleared) {
      mobileShadowCascades.reset();
    }
    areShadowsCleared = false;
    return mobileShadowCascades.frame({
      S: sunDirection,
      q: cascadeSizes,
      n: tileVersion,
      fr: renderFrameState.framesSinceReset,
      rest: updateScheduler.now ? 4 : Math.max(1, updateScheduler.n - 1),
      fly: player.y3 > 45,
      ce: (unusedCascade, halfSize) =>
        new Vector3(player.x, Math.max(0, Math.min(player.y3, 40) * 0.3), -player.y).addScaledVector(viewDirection, halfSize * 0.62),
    });
  }
  mobileShadowCascades.free();
  if (!isMobile && !plainShadowMode.v) {
    if (areShadowsCleared) {
      streamingShadowCascades.reset();
    }
    areShadowsCleared = false;
    shadowViewDirection.copy(viewDirection);
    const isReflectionPending = waterProbe.vis && !waterProbe.drew;
    const skipState = shadowSkipState;
    const shouldSkipNear =
      !level &&
      renderFrameState.framesSinceReset > 9 &&
      (skipState.sk < Math.max(1, updateScheduler.n - 1) ||
        (updateScheduler.now && skipState.sk < 4) ||
        (streamingShadowCascades.job && skipState.sk < 2));
    if (shouldSkipNear) {
      skipState.sk++;
    } else {
      skipState.sk = 0;
    }
    return streamingShadowCascades.frame({
      S: sunDirection,
      q: cascadeSizes,
      n: tileVersion,
      fr: renderFrameState.framesSinceReset,
      lq: level,
      mv: [6, 4, 3][level],
      near: !shouldSkipNear,
      wait: isReflectionPending || (!level && !shouldSkipNear),
      ce: (cascadeIndex, halfSize) =>
        cascadeCenters[cascadeIndex]
          .set(player.x, Math.max(0, Math.min(player.y3, 40) * 0.3), -player.y)
          .addScaledVector(shadowViewDirection, halfSize * 0.62),
    });
  }
  streamingShadowCascades.free();
  areShadowsCleared = false;
  let isFarCascadeDrawn = false;
  for (const cascadeIndex of level ? [0, 1, 2] : [1, 2, 0]) {
    const { r: target, c: sunCamera } = shadowMaps[cascadeIndex];
    const shadowMap = shadowMaps[cascadeIndex];
    const halfSize = cascadeSizes[cascadeIndex];
    const texelSize = (2 * halfSize) / shadowMap.n;
    if (
      !cascadeIndex &&
      !level &&
      shadowMap.q == halfSize &&
      renderFrameState.framesSinceReset > 9 &&
      (shadowMap.sk < Math.max(1, updateScheduler.n - 1) ||
        (updateScheduler.now && shadowMap.sk < 4) ||
        (isFarCascadeDrawn && shadowMap.sk < 2))
    ) {
      shadowMap.sk++;
      continue;
    }
    if (!cascadeIndex) {
      shadowMap.q = halfSize;
      shadowMap.sk = 0;
    }
    const center = new Vector3(player.x, Math.max(0, Math.min(player.y3, 40) * 0.3), -player.y).addScaledVector(
      viewDirection,
      halfSize * 0.62,
    );
    if (cascadeIndex && renderFrameState.framesSinceReset > 9 && shadowMap.ce && shadowMap.q == halfSize) {
      const age = renderFrameState.framesSinceReset - shadowMap.f;
      const drift = shadowMap.ce.distanceTo(center) / halfSize;
      if (
        !(
          age > shadowRefreshFrames[level][cascadeIndex - 1] ||
          drift > 0.09 ||
          (shadowMap.n_ != tileVersion && age > 12) ||
          (shadowMap.s.dot(sunDirection) < 0.99999 && age > 3)
        ) ||
        ((isFarCascadeDrawn ||
          (qualityLevel && waterProbe.vis && !waterProbe.drew && age < shadowRefreshFrames[level][cascadeIndex - 1] + 3)) &&
          drift < 0.25 &&
          age < shadowRefreshFrames[level][cascadeIndex - 1] * 2)
      ) {
        continue;
      }
    }
    if (cascadeIndex) {
      isFarCascadeDrawn = true;
      shadowMap.ce = center.clone();
      shadowMap.f = renderFrameState.framesSinceReset;
      shadowMap.q = halfSize;
      shadowMap.n_ = tileVersion;
      shadowMap.s = sunDirection.clone();
    }
    sunCamera.left = sunCamera.bottom = -halfSize;
    sunCamera.right = sunCamera.top = halfSize;
    sunCamera.near = cascadeIndex ? 1 : 600;
    sunCamera.far = cascadeIndex ? 3200 : 1900;
    sunCamera.up.set(0, 1, 0);
    sunCamera.position.copy(sunDirection).multiplyScalar(1500);
    sunCamera.lookAt(0, 0, 0);
    sunCamera.updateMatrixWorld();
    const snappedCenter = center.clone().applyMatrix4(sunCamera.matrixWorldInverse.copy(sunCamera.matrixWorld).invert());
    snappedCenter.x = Math.round(snappedCenter.x / texelSize) * texelSize;
    snappedCenter.y = Math.round(snappedCenter.y / texelSize) * texelSize;
    snappedCenter.z = 0;
    snappedCenter.applyMatrix4(sunCamera.matrixWorld);
    sunCamera.position.copy(snappedCenter);
    sunCamera.position
      .addScaledVector(sunDirection, -sunDirection.dot(sunCamera.position))
      .addScaledVector(sunDirection, sunDirection.dot(center) + 1500);
    sunCamera.updateMatrixWorld();
    sunCamera.updateProjectionMatrix();
    sunCamera.matrixWorldInverse.copy(sunCamera.matrixWorld).invert();
    sharedUniforms.uVP.value.multiplyMatrices(sunCamera.projectionMatrix, sunCamera.matrixWorldInverse);
    sharedUniforms['uM' + cascadeIndex].value.multiplyMatrices(shadowBiasMatrix, sharedUniforms.uVP.value);
    if (cascadeIndex) {
      for (const landmark of landmarkEntries) {
        landmark.me.userData.hid = !setLandmarkLevel(landmark, Math.max(landmark.l, cascadeIndex + 1));
      }
    }
    renderer.setRenderTarget(target);
    renderer.clear();
    drawPass('d', sunCamera, cascadeIndex);
    gl.invalidateFramebuffer(gl.FRAMEBUFFER, [gl.COLOR_ATTACHMENT0]);
    for (const landmark of landmarkEntries) {
      landmark.me.userData.hid = false;
    }
  }
  for (const landmark of landmarkEntries) {
    setLandmarkLevel(landmark, landmark.l);
  }
}

import { Frustum, Mesh } from 'three';
import { vectorLength } from '../../shared/math/vector-length.js';
import { createHorizonOcclusion } from './occlusion.js';
import { wallFragment, wallVertex } from '../shaders/wall.js';
import { clipState } from './reflection.js';
import { createDrawBatcher } from './draw-batching.js';
import { sharedUniforms } from './shared-uniforms.js';
import { isAppleDesktop, isMobile, renderHeight, renderer } from './webgl-renderer.js';
import { activeMaterialOf, createMaterial, isCarShaderReady } from './materials.js';
import { drawGate, shaderWarmup } from './shader-queue.js';
import { isIntegratedGpu, isLightDesktop, qualityLevel, qualityLevelState } from '../boot/quality-level.js';
import { isMovingCaster, mobileShadowCascades, streamingShadowCascades } from './shadow-maps.js';
import { meshes, scene, uploadBatch } from './mesh-registry.js';
import { detailTiles, tileStreamingState, tiles } from '../tiles/tile-streaming.js';
import { leanMode } from '../tiles/visibility.js';
import { player } from '../player/placement.js';
import { camera, gpuProfiler, renderFrameState, waterProbe } from './render-frame.js';
import { postProcessingState } from './post-processing.js';
import { photoSessionState } from '../photo/photo-session.js';
import { landmarkEntries, setLandmarkLevel } from '../landmarks/landmark-lod.js';

let sceneChildren;

const frustum = new Frustum();

const blockBox = [0, 0, 0, 0];

/** оставляет видимые блоки плитки, сливая соседние куски */
const cullBlocks = (meshInfo, geometry, isBoxVisible) => {
  const groups = geometry.groups;
  let groupCount = 0;
  let visibleBlocks = 0;
  let previousEnd = -1;
  blockBox[1] = blockBox[3] = meshInfo.top / 2 + 1;
  for (let blockIndex = 0; blockIndex < 16; blockIndex++) {
    if (meshInfo.av[blockIndex]) {
      blockBox[0] = meshInfo.c[0] - 187.5 + (blockIndex % 4) * 125;
      blockBox[2] = -(meshInfo.c[1] + 187.5 - (blockIndex >> 2) * 125);
      if (isBoxVisible(blockBox, 68)) {
        visibleBlocks |= 1 << blockIndex;
      }
    }
  }
  for (let detailLayer = 0; detailLayer < 2; detailLayer++) {
    for (let blockIndex = 0; blockIndex < 16; blockIndex++) {
      if (meshInfo.av[blockIndex] > detailLayer && (visibleBlocks >> blockIndex) & 1) {
        const rangeStart = meshInfo.bl[detailLayer * 17 + blockIndex];
        const rangeEnd = meshInfo.bl[detailLayer * 17 + blockIndex + 1];
        if (rangeEnd == rangeStart) {
          continue;
        }
        if (rangeStart == previousEnd) {
          meshInfo.gp[groupCount - 1].count += rangeEnd - rangeStart;
        } else {
          const group = (groups[groupCount] = meshInfo.gp[groupCount++]);
          group.start = rangeStart;
          group.count = rangeEnd - rangeStart;
        }
        previousEnd = rangeEnd;
      }
    }
  }
  groups.length = groupCount;
  return groupCount;
};

export let horizonOcclusion = null;

let depthPrepassMaterial = null;

/** ставит ближние стены первыми только в глубину */
const addDepthPrepass = (drawList) => {
  if (
    !(horizonOcclusion.pre === 0 || postProcessingState.usesInlineGrade || isAppleDesktop) &&
    (depthPrepassMaterial ||
      (depthPrepassMaterial = createMaterial(
        wallVertex,
        wallFragment,
        {},
        {
          def: `#define LITE
#define DEPTH
`,
          colorWrite: false,
          polygonOffset: true,
          polygonOffsetFactor: 1,
          polygonOffsetUnits: 1,
        },
      )),
    depthPrepassMaterial.userData.ok.v)
  ) {
    for (const tile of tiles.values()) {
      const wallMesh = tile.w;
      if (
        !wallMesh ||
        !tile.s ||
        !tile.rdy ||
        tile.hd ||
        wallMesh.userData.z > (horizonOcclusion.pre ?? 500) ||
        !wallMesh.geometry.instanceCount
      ) {
        continue;
      }
      const prepassMesh = (wallMesh.userData.pre ||= Object.assign(new Mesh(wallMesh.geometry, depthPrepassMaterial), {
        frustumCulled: false,
        matrixAutoUpdate: false,
      }));
      const matrixElements = prepassMesh.matrixWorld.elements;
      const origin = wallMesh.userData.uO;
      matrixElements[12] = origin.x;
      matrixElements[13] = origin.y;
      matrixElements[14] = origin.z;
      drawList.push(prepassMesh);
    }
  }
};

let drawBatcher;

export let batchState;

let packDrawList;

export function startDrawPass() {
  sceneChildren = scene.children;
  drawBatcher = createDrawBatcher(renderer, sharedUniforms);
  batchState = drawBatcher.PK;
  packDrawList = drawBatcher.pack;
}

let currentTicket;

let shadowCasterFilter = 0;

const sortKeys = new Float64Array(8192);

const frustumPlanes = new Float64Array(24);

const drawnMeshes = [];

const drawList = [];

const packedList = [];

const savedDrawRanges = [];

/** отбирает и рисует меши прохода: тень d, отражение r, экран m */
export function drawPass(pass, passCamera, cascadeIndex = 0) {
  shadowCasterFilter = pass == 'd' ? streamingShadowCascades.p || mobileShadowCascades.p : 0;
  if (pass != 'd') {
    const mainPosition = pass == 'r' ? camera.position : passCamera.position;
    const cameraPosition = passCamera.position;
    (horizonOcclusion ||= createHorizonOcclusion(tileStreamingState.city)).eye(
      mainPosition.x,
      -mainPosition.z,
      mainPosition.y,
      !horizonOcclusion.off && Math.abs(mainPosition.x - cameraPosition.x) + Math.abs(mainPosition.z - cameraPosition.z) < 0.5,
    );
  }
  frustum.setFromProjectionMatrix(sharedUniforms.uVP.value);
  for (let planeIndex = 0; planeIndex < 6; planeIndex++) {
    const plane = frustum.planes[planeIndex];
    const planeNormal = plane.normal;
    const offset = planeIndex * 4;
    frustumPlanes[offset] = planeNormal.x;
    frustumPlanes[offset + 1] = planeNormal.y;
    frustumPlanes[offset + 2] = planeNormal.z;
    frustumPlanes[offset + 3] = plane.constant;
  }
  if (clipState.on) {
    frustumPlanes[16] = frustumPlanes[17] = frustumPlanes[18] = 0;
    frustumPlanes[19] = 1;
  }
  let drawnCount = 0;
  const minSizeRatio =
    pass == 'd'
      ? 0
      : (Math.tan((passCamera.fov * Math.PI) / 360) / renderHeight) *
        1.2 *
        (postProcessingState.usesInlineGrade ? (leanMode.on ? 9 : pass == 'r' ? 4 : player.y3 > 45 ? 2.4 : 1.4) : 1);
  const chosenMeshes = drawnMeshes;
  const isSphereVisible = (sphere) => {
    const center = sphere.center;
    const minDistance = -sphere.radius;
    for (let i = 0; i < 24; i += 4) {
      if (
        frustumPlanes[i] * center.x + frustumPlanes[i + 1] * center.y + frustumPlanes[i + 2] * center.z + frustumPlanes[i + 3] <
        minDistance
      ) {
        return false;
      }
    }
    return true;
  };
  const isBoxVisible = (box, halfSize) => {
    for (let i = 0; i < 24; i += 4) {
      if (
        frustumPlanes[i] * box[0] +
          frustumPlanes[i + 1] * box[1] +
          frustumPlanes[i + 2] * box[2] +
          frustumPlanes[i + 3] +
          (Math.abs(frustumPlanes[i]) + Math.abs(frustumPlanes[i + 2])) * halfSize +
          Math.abs(frustumPlanes[i + 1]) * box[3] <
        0
      ) {
        return false;
      }
    }
    return true;
  };
  let isTileCenterVisible = 0;
  const isLight = isLightDesktop();
  const simplifyDistance = (isLight ? (player.y3 > 30 ? 320 : 190) : 600) * Math.max(1, Math.min(renderHeight / 900, 2));
  const addMeshes = (candidates, isFromTile) => {
    for (const mesh of candidates) {
      const meshInfo = mesh.userData;
      const geometry = mesh.geometry;
      if (
        !meshInfo.on ||
        meshInfo.up === 0 ||
        (meshInfo.cut && !meshInfo.cut(pass, cascadeIndex, frustumPlanes)) ||
        (meshInfo.ig && (geometry.instanceCount === 0 || (isFromTile && !isTileCenterVisible && meshInfo.ia))) ||
        !(currentTicket = ((pass == 'd' && meshInfo.d) || activeMaterialOf(meshInfo)).ok_)
      ) {
        continue;
      }
      if (pass == 'd') {
        if (
          !meshInfo.d ||
          meshInfo.sky ||
          meshInfo.hid ||
          cascadeIndex > (meshInfo.sh ?? 2) ||
          (shadowCasterFilter && isMovingCaster(mesh, meshInfo, isFromTile) != (shadowCasterFilter == 2)) ||
          ((cascadeIndex || leanMode.on) &&
            isMobile &&
            !qualityLevel &&
            ((cascadeIndex > 1 && meshInfo.nl !== undefined) || isMovingCaster(mesh, meshInfo, isFromTile)))
        ) {
          continue;
        }
      } else if (
        pass == 'r' &&
        (!meshInfo.refl || mesh === renderFrameState.waterMesh || meshInfo.z > meshInfo.rl || (isLight && meshInfo.nr && meshInfo.z > 40))
      ) {
        continue;
      }
      if (!isFromTile) {
        const meshSphere = geometry.boundingSphere;
        if (
          meshSphere &&
          (!isSphereVisible(meshSphere) ||
            meshSphere.radius <
              minSizeRatio * vectorLength(meshSphere.center.x - player.x, meshSphere.center.y - player.ry, meshSphere.center.z + player.y))
        ) {
          continue;
        }
      }
      if (
        pass != 'd' &&
        meshInfo.bx &&
        horizonOcclusion.hid(meshInfo.bx[0], -meshInfo.bx[5], meshInfo.bx[1], -meshInfo.bx[4], meshInfo.bx[3] + 1)
      ) {
        continue;
      }
      if (meshInfo.nl !== undefined) {
        const shouldUseCompact =
          postProcessingState.usesInlineGrade &&
          leanMode.on &&
          pass == 'm' &&
          meshInfo.cp &&
          meshInfo.fr &&
          meshInfo.fr.userData.ok.r &&
          meshInfo.z > (player.y3 > 30 ? 250 : 90);
        const rangeEnd = shouldUseCompact
          ? meshInfo.cp[2]
          : meshInfo.mg && pass != 'd' && pass != 'r'
            ? meshInfo.cp
              ? meshInfo.cp[1]
              : 1 / 0
            : meshInfo.nl;
        if (!rangeEnd) {
          continue;
        }
        const rangeStart = isMobile
          ? shouldUseCompact
            ? meshInfo.cp[0]
            : postProcessingState.usesInlineGrade && leanMode.on && pass == 'm'
              ? meshInfo.z > 60
                ? meshInfo.nt
                : player.y3 > 30
                  ? meshInfo.ns
                  : 0
              : postProcessingState.usesInlineGrade && (pass == 'd' ? cascadeIndex : pass == 'r' || meshInfo.z > 520)
                ? meshInfo.z > 900 || (pass == 'd' && cascadeIndex)
                  ? meshInfo.nt
                  : meshInfo.ns
                : 0
          : pass == 'd'
            ? cascadeIndex > 1 && !meshInfo.mg
              ? meshInfo.nt
              : 0
            : pass == 'r' || meshInfo.z > simplifyDistance
              ? meshInfo.z > simplifyDistance * 1.5 || pass == 'r'
                ? meshInfo.nt
                : meshInfo.ns
              : 0;
        if (rangeEnd <= rangeStart) {
          continue;
        }
        geometry.drawRange.start = rangeStart;
        geometry.drawRange.count = rangeEnd - rangeStart;
      }
      const origin = meshInfo.uO;
      if (origin) {
        const matrixElements = mesh.matrixWorld.elements;
        matrixElements[12] = origin.x;
        matrixElements[13] = origin.y;
        matrixElements[14] = origin.z;
      }
      if (meshInfo.bl && !cullBlocks(meshInfo, geometry, isBoxVisible)) {
        continue;
      }
      let material = pass == 'd' ? meshInfo.d : activeMaterialOf(meshInfo);
      if (
        (postProcessingState.usesInlineGrade || (isIntegratedGpu && qualityLevel < 2)) &&
        pass == 'm' &&
        meshInfo.fr &&
        meshInfo.z >
          (meshInfo.gr && (postProcessingState.usesInlineGrade || qualityLevelState.economyLevel)
            ? farShaderDistances.g
            : farShaderDistances.v)
      ) {
        const farTicket = meshInfo.fr.userData.ok;
        if (farTicket.r) {
          material = meshInfo.fr;
        } else {
          farTicket.want(1);
        }
      }
      if (pass == 'r' && meshInfo.m2 && meshInfo.s !== meshInfo.m2 && !waterProbe.off) {
        const alternateMaterial = meshInfo.mg ? meshInfo.m : meshInfo.m2;
        if (alternateMaterial.userData.ok.r) {
          material = alternateMaterial;
        }
      }
      if (pass == 'r' && drawGate && drawGate.q) {
        if (!(material = drawGate.pick(meshInfo))) {
          continue;
        }
      } else if (pass == 'd' && !activeMaterialOf(meshInfo).ok_.r && !(meshInfo.s && meshInfo.s.ok_.r)) {
        continue;
      }
      if (!currentTicket.r && !(pass == 'r' && drawGate && drawGate.q)) {
        if (!(meshInfo.rr && meshInfo.z > 90)) {
          currentTicket.see(meshInfo.s ? 3 : 2);
        }
        if (meshInfo.s && !meshInfo.s.ok_.r) {
          meshInfo.s.ok_.see(4);
        }
        if (pass == 'd' || !meshInfo.s || !meshInfo.s.ok_.r) {
          continue;
        }
        material = meshInfo.s;
      }
      mesh.material = meshInfo.bl || meshInfo.mr ? (material.userData.one ||= [material]) : material;
      sortKeys[drawnCount] = (pass == 'd' ? material.id : meshInfo.rk + Math.min(900000, ((meshInfo.z || 0) * 50) | 0)) * 8192 + drawnCount;
      chosenMeshes[drawnCount++] = mesh;
    }
  };
  addMeshes(meshes, 0);
  if (shadowCasterFilter != 2) {
    for (const tileMap of [tiles, detailTiles]) {
      for (const tile of tileMap.values()) {
        if (
          tile.s &&
          tile.rdy &&
          isBoxVisible(tile.s, 312) &&
          !(
            pass != 'd' &&
            (tileMap === tiles
              ? (tile.hd = horizonOcclusion.hid(tile.ox - 6, tile.oy - 6, tile.ox + 506, tile.oy + 506, Math.max(tile.top || 0, 26) + 8))
              : (tiles.get(tile.t) || tile).hd)
          )
        ) {
          isTileCenterVisible = isBoxVisible(tile.s, 264);
          addMeshes(tile.m, 1);
        }
      }
    }
  }
  const savedRanges = savedDrawRanges;
  savedRanges.length = 0;
  chosenMeshes.length = drawnCount;
  if (pass == 'm') {
    for (const mesh of uploadBatch) {
      if (!hasSameGeometry(chosenMeshes, mesh)) {
        const drawRange = mesh.geometry.drawRange;
        savedRanges.push([drawRange, drawRange.count]);
        drawRange.count = 0;
        {
          const meshInfo = mesh.userData;
          mesh.material = meshInfo.m.userData.ok.r || !meshInfo.s ? meshInfo.m : meshInfo.s;
        }
        sortKeys[drawnCount] = 9000000 * 8192 + drawnCount;
        chosenMeshes.push(mesh);
        drawnCount++;
      }
    }
  }
  const orderedKeys = sortKeys.subarray(0, drawnCount).sort();
  const packedMeshes = packedList;
  const orderedMeshes = drawList;
  packedMeshes.length = orderedMeshes.length = 0;
  if (pass == 'm') {
    addDepthPrepass(orderedMeshes);
  }
  for (let i = 0; i < drawnCount; i++) {
    orderedMeshes.push(chosenMeshes[orderedKeys[i] % 8192]);
  }
  if (mobileShadowCascades.on) {
    mobileShadowCascades.cut(orderedMeshes);
  } else if (streamingShadowCascades.on) {
    streamingShadowCascades.cut(orderedMeshes);
  }
  if (batchState.log) {
    batchState.log(pass, cascadeIndex, orderedMeshes);
  }
  if (pass != 'd') {
    for (const sceneChild of sceneChildren) {
      const geometry = sceneChild.geometry;
      if (
        sceneChild.visible &&
        geometry.instanceCount !== 0 &&
        geometry.drawRange.count &&
        (!sceneChild.material.fxc || isCarShaderReady()) &&
        sceneChild.material.userData.ok.v
      ) {
        orderedMeshes.push(sceneChild);
      }
    }
  }
  if (gpuProfiler && gpuProfiler.only) {
    gpuProfiler.cut(orderedMeshes);
  }
  if (shaderWarmup && shaderWarmup.q) {
    shaderWarmup.cut(orderedMeshes);
  }
  packDrawList(packedMeshes, orderedMeshes);
  scene.children = packedMeshes;
  renderer.sortObjects = false;
  renderer.render(scene, passCamera);
  renderer.sortObjects = true;
  scene.children = sceneChildren;
  for (const [drawRange, savedCount] of savedRanges) {
    drawRange.count = savedCount;
  }
}

export const drawMobilePanorama = (pass, passCamera) => {
  if (
    !drawGate ||
    qualityLevel ||
    (!postProcessingState.usesInlineGrade && !(photoSessionState.photoMode && photoSessionState.photoMode.on))
  ) {
    return drawPass(pass, passCamera);
  }
  drawGate.begin();
  drawPanorama(pass, passCamera);
  return drawGate.end();
};

export const drawPanorama = (pass, passCamera) => {
  for (const landmark of landmarkEntries) {
    if (!setLandmarkLevel(landmark, Math.max(landmark.l, 2))) {
      setLandmarkLevel(landmark, landmark.l);
    }
  }
  drawPass(pass, passCamera);
  for (const landmark of landmarkEntries) {
    setLandmarkLevel(landmark, landmark.l);
  }
};

const hasSameGeometry = (meshList, mesh) => {
  for (let i = 0; i < meshList.length; i++) {
    if (meshList[i].geometry === mesh.geometry) {
      return true;
    }
  }
  return false;
};

export const farShaderDistances = {
  v: 260,
  g: -1,
};

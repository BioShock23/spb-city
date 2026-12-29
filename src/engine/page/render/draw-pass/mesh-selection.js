import { vectorLength } from '../../../shared/math/vector-length.js';
import { isMobile, renderHeight } from '../webgl-renderer.js';
import { activeMaterialOf } from '../materials.js';
import { drawGate } from '../shader-queue.js';
import { isIntegratedGpu, isLightDesktop, qualityLevel, qualityLevelState } from '../../boot/quality-level.js';
import { isMovingCaster } from '../shadow-maps.js';
import { meshes } from '../mesh-registry.js';
import { detailTiles, tiles } from '../../tiles/tile-streaming.js';
import { leanMode } from '../../tiles/visibility.js';
import { player } from '../../player/placement.js';
import { renderFrameState, waterProbe } from '../render-frame.js';
import { postProcessingState } from '../post-processing.js';
import { isSphereVisible, isBoxVisible, frustumPlanes } from './view-frustum.js';
import { cullBlocks } from './tile-blocks.js';
import { horizonOcclusion, farShaderDistances } from '../draw-pass.js';

/** что отбирает текущий проход: d тень, r отражение, m экран */
export const selection = {
  pass: 'm',
  cascadeIndex: 0,
  shadowCasterFilter: 0,
  minSizeRatio: 0,
  isLight: false,
  simplifyDistance: 0,
  isTileCenterVisible: 0,
  drawnCount: 0,
};

let currentTicket;

export const sortKeys = new Float64Array(8192);

export const drawnMeshes = [];

/** нужен ли меш проходу: включён, отбрасывает тень или отражается, виден и не закрыт домами */
const isMeshNeeded = (mesh, meshInfo, geometry, isFromTile) => {
  if (
    !meshInfo.on ||
    meshInfo.up === 0 ||
    (meshInfo.cut && !meshInfo.cut(selection.pass, selection.cascadeIndex, frustumPlanes)) ||
    (meshInfo.ig && (geometry.instanceCount === 0 || (isFromTile && !selection.isTileCenterVisible && meshInfo.ia))) ||
    !(currentTicket = ((selection.pass == 'd' && meshInfo.d) || activeMaterialOf(meshInfo)).ok_)
  ) {
    return false;
  }
  if (selection.pass == 'd') {
    if (
      !meshInfo.d ||
      meshInfo.sky ||
      meshInfo.hid ||
      selection.cascadeIndex > (meshInfo.sh ?? 2) ||
      (selection.shadowCasterFilter && isMovingCaster(mesh, meshInfo, isFromTile) != (selection.shadowCasterFilter == 2)) ||
      ((selection.cascadeIndex || leanMode.on) &&
        isMobile &&
        !qualityLevel &&
        ((selection.cascadeIndex > 1 && meshInfo.nl !== undefined) || isMovingCaster(mesh, meshInfo, isFromTile)))
    ) {
      return false;
    }
  } else if (
    selection.pass == 'r' &&
    (!meshInfo.refl ||
      mesh === renderFrameState.waterMesh ||
      meshInfo.z > meshInfo.rl ||
      (selection.isLight && meshInfo.nr && meshInfo.z > 40))
  ) {
    return false;
  }
  if (!isFromTile) {
    const meshSphere = geometry.boundingSphere;
    if (
      meshSphere &&
      (!isSphereVisible(meshSphere) ||
        meshSphere.radius <
          selection.minSizeRatio *
            vectorLength(meshSphere.center.x - player.x, meshSphere.center.y - player.ry, meshSphere.center.z + player.y))
    ) {
      return false;
    }
  }
  if (
    selection.pass != 'd' &&
    meshInfo.bx &&
    horizonOcclusion.hid(meshInfo.bx[0], -meshInfo.bx[5], meshInfo.bx[1], -meshInfo.bx[4], meshInfo.bx[3] + 1)
  ) {
    return false;
  }
  return true;
};

/** выбирает участок геометрии по расстоянию и проходу, false: рисовать нечего */
const chooseDrawRange = (meshInfo, geometry) => {
  const shouldUseCompact =
    postProcessingState.usesInlineGrade &&
    leanMode.on &&
    selection.pass == 'm' &&
    meshInfo.cp &&
    meshInfo.fr &&
    meshInfo.fr.userData.ok.r &&
    meshInfo.z > (player.y3 > 30 ? 250 : 90);
  const rangeEnd = shouldUseCompact
    ? meshInfo.cp[2]
    : meshInfo.mg && selection.pass != 'd' && selection.pass != 'r'
      ? meshInfo.cp
        ? meshInfo.cp[1]
        : 1 / 0
      : meshInfo.nl;
  if (!rangeEnd) {
    return false;
  }
  const rangeStart = isMobile
    ? shouldUseCompact
      ? meshInfo.cp[0]
      : postProcessingState.usesInlineGrade && leanMode.on && selection.pass == 'm'
        ? meshInfo.z > 60
          ? meshInfo.nt
          : player.y3 > 30
            ? meshInfo.ns
            : 0
        : postProcessingState.usesInlineGrade &&
            (selection.pass == 'd' ? selection.cascadeIndex : selection.pass == 'r' || meshInfo.z > 520)
          ? meshInfo.z > 900 || (selection.pass == 'd' && selection.cascadeIndex)
            ? meshInfo.nt
            : meshInfo.ns
          : 0
    : selection.pass == 'd'
      ? selection.cascadeIndex > 1 && !meshInfo.mg
        ? meshInfo.nt
        : 0
      : selection.pass == 'r' || meshInfo.z > selection.simplifyDistance
        ? meshInfo.z > selection.simplifyDistance * 1.5 || selection.pass == 'r'
          ? meshInfo.nt
          : meshInfo.ns
        : 0;
  if (rangeEnd <= rangeStart) {
    return false;
  }
  geometry.drawRange.start = rangeStart;
  geometry.drawRange.count = rangeEnd - rangeStart;
  return true;
};

/** выбирает материал: полный, дальний, запасной, null: рисовать ещё нечем */
const chooseMaterial = (meshInfo) => {
  let material = selection.pass == 'd' ? meshInfo.d : activeMaterialOf(meshInfo);
  if (
    (postProcessingState.usesInlineGrade || (isIntegratedGpu && qualityLevel < 2)) &&
    selection.pass == 'm' &&
    meshInfo.fr &&
    meshInfo.z >
      (meshInfo.gr && (postProcessingState.usesInlineGrade || qualityLevelState.economyLevel) ? farShaderDistances.g : farShaderDistances.v)
  ) {
    const farTicket = meshInfo.fr.userData.ok;
    if (farTicket.r) {
      material = meshInfo.fr;
    } else {
      farTicket.want(1);
    }
  }
  if (selection.pass == 'r' && meshInfo.m2 && meshInfo.s !== meshInfo.m2 && !waterProbe.off) {
    const alternateMaterial = meshInfo.mg ? meshInfo.m : meshInfo.m2;
    if (alternateMaterial.userData.ok.r) {
      material = alternateMaterial;
    }
  }
  if (selection.pass == 'r' && drawGate && drawGate.q) {
    if (!(material = drawGate.pick(meshInfo))) {
      return null;
    }
  } else if (selection.pass == 'd' && !activeMaterialOf(meshInfo).ok_.r && !(meshInfo.s && meshInfo.s.ok_.r)) {
    return null;
  }
  if (!currentTicket.r && !(selection.pass == 'r' && drawGate && drawGate.q)) {
    if (!(meshInfo.rr && meshInfo.z > 90)) {
      currentTicket.see(meshInfo.s ? 3 : 2);
    }
    if (meshInfo.s && !meshInfo.s.ok_.r) {
      meshInfo.s.ok_.see(4);
    }
    if (selection.pass == 'd' || !meshInfo.s || !meshInfo.s.ok_.r) {
      return null;
    }
    material = meshInfo.s;
  }
  return material;
};

const addMeshes = (candidates, isFromTile) => {
  for (const mesh of candidates) {
    const meshInfo = mesh.userData;
    const geometry = mesh.geometry;
    if (!isMeshNeeded(mesh, meshInfo, geometry, isFromTile) || (meshInfo.nl !== undefined && !chooseDrawRange(meshInfo, geometry))) {
      continue;
    }
    const origin = meshInfo.uO;
    if (origin) {
      const matrixElements = mesh.matrixWorld.elements;
      matrixElements[12] = origin.x;
      matrixElements[13] = origin.y;
      matrixElements[14] = origin.z;
    }
    if (meshInfo.bl && !cullBlocks(meshInfo, geometry)) {
      continue;
    }
    const material = chooseMaterial(meshInfo);
    if (!material) {
      continue;
    }
    mesh.material = meshInfo.bl || meshInfo.mr ? (material.userData.one ||= [material]) : material;
    sortKeys[selection.drawnCount] =
      (selection.pass == 'd' ? material.id : meshInfo.rk + Math.min(900000, ((meshInfo.z || 0) * 50) | 0)) * 8192 + selection.drawnCount;
    drawnMeshes[selection.drawnCount++] = mesh;
  }
};

/** отбирает меши сцены и плиток для прохода с уже прочитанными плоскостями обзора */
export function selectMeshes(pass, passCamera, cascadeIndex, shadowCasterFilter) {
  selection.pass = pass;
  selection.cascadeIndex = cascadeIndex;
  selection.shadowCasterFilter = shadowCasterFilter;
  selection.drawnCount = 0;
  selection.minSizeRatio =
    pass == 'd'
      ? 0
      : (Math.tan((passCamera.fov * Math.PI) / 360) / renderHeight) *
        1.2 *
        (postProcessingState.usesInlineGrade ? (leanMode.on ? 9 : pass == 'r' ? 4 : player.y3 > 45 ? 2.4 : 1.4) : 1);
  selection.isTileCenterVisible = 0;
  selection.isLight = isLightDesktop();
  selection.simplifyDistance = (selection.isLight ? (player.y3 > 30 ? 320 : 190) : 600) * Math.max(1, Math.min(renderHeight / 900, 2));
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
          selection.isTileCenterVisible = isBoxVisible(tile.s, 264);
          addMeshes(tile.m, 1);
        }
      }
    }
  }
  drawnMeshes.length = selection.drawnCount;
}

import { DynamicDrawUsage, InstancedBufferAttribute, InstancedBufferGeometry } from 'three';
import { vectorLength } from '../../shared/math/vector-length.js';
import { quality } from '../boot/quality.js';
import { instancedFragment, instancedVertex } from '../shaders/main.js';
import { gs } from '../ui/graphics-settings.js';
import { updateNearCornices } from '../render/near-cornices.js';
import { currentSky } from '../weather/day-state.js';
import { sharedUniforms } from '../render/shared-uniforms.js';
import { isMobile } from '../render/webgl-renderer.js';
import { isVeilUp } from '../boot/enter-city.js';
import { frameStats, isLightDesktop, qualityLevel, requestedQuality } from '../boot/quality-level.js';
import { addMesh, dropMesh, meshes, withBoundingSphere } from '../render/mesh-registry.js';
import { isWallShaderFull } from './tile-assembly.js';
import { releaseAfterUpload } from './tile-assembly/kit.js';
import { detailTiles, isWeakAndLow, tiles } from './tile-streaming.js';
import { placementState, player } from '../player/placement.js';
import { walkersState } from '../people/walkers/kit.js';
import { hudState } from '../ui/hud.js';
import { farShaderDistances } from '../render/draw-pass.js';
import { stepTowerLods, updateLandmarkLevels } from '../landmarks/landmark-lod.js';
import { clamp } from '../../shared/math/scalar.js';

export const visibilityStateVisibility = {
  sceneVersion: 0,
};

export const instancedGeometry = (baseGeometry, placements, parameters, instanceCount, releaseMemory) => {
  const geometry = new InstancedBufferGeometry();
  for (const attributeName in baseGeometry.attributes) {
    geometry.setAttribute(attributeName, baseGeometry.attributes[attributeName]);
  }
  geometry.setIndex(baseGeometry.index);
  for (const [instanceAttributeName, contents] of [
    ['iA', placements],
    ['iB', parameters],
  ]) {
    const attribute = new InstancedBufferAttribute(contents, 4);
    geometry.setAttribute(instanceAttributeName, releaseMemory ? releaseAfterUpload(attribute) : attribute);
  }
  geometry.instanceCount = instanceCount;
  return geometry;
};

export function addLodInstances(tile, levels, placements, parameters, originUniform, defines, options = {}) {
  (tile.li || (tile.li = [])).push({
    L: levels,
    m: levels.map(() => null),
    A: placements,
    B: parameters,
    n: placements.length / 4,
    o: originUniform,
    def: defines,
    opt: options,
    ox: tile.ox,
    oy: tile.oy,
    x: 1000000000,
    y: 0,
    z: 0,
    k: -9,
  });
}

/** меш уровня детализации, создаёт при первом обращении */
const ensureLodMesh = (tile, lodGroup, level) => {
  if (lodGroup.m[level]) {
    return lodGroup.m[level];
  }
  const meshCount = meshes.length;
  const geometry = instancedGeometry(lodGroup.L[level][0], new Float32Array(lodGroup.n * 4), new Float32Array(lodGroup.n * 4), 0);
  geometry.attributes.iA.setUsage(DynamicDrawUsage);
  geometry.attributes.iB.setUsage(DynamicDrawUsage);
  const mesh = addMesh(
    withBoundingSphere(geometry, tile.ox + 250, 8, -tile.oy - 250, 380),
    instancedVertex,
    instancedFragment,
    {
      uO: lodGroup.o,
    },
    lodGroup.def,
    lodGroup.opt,
  );
  meshes.length = meshCount;
  mesh.userData.lod = 1;
  mesh.userData.sh = lodGroup.L[level][2];
  mesh.userData.z = Math.max(0, vectorLength(tile.ox + 250 - player.x, tile.oy + 250 - player.y) - 250);
  tile.m.push(mesh);
  return (lodGroup.m[level] = mesh);
};

const dropLodMesh = (tile, lodGroup, level) => {
  const mesh = lodGroup.m[level];
  if (mesh) {
    lodGroup.m[level] = null;
    tile.m.splice(tile.m.indexOf(mesh), 1);
    dropMesh(mesh);
  }
};

/** раскладывает предметы плитки по уровням от расстояния */
function updateTileLods(tile) {
  for (const lodGroup of tile.li) {
    const rangeScale = leanMode.l * (isWeakAndLow() ? (lodGroup.lp ? 0.6 : 0.35) : 1);
    const altitude = Math.max(0, player.y3 - 14);
    const dx = Math.abs(lodGroup.ox + 250 - player.x);
    const dy = Math.abs(lodGroup.oy + 250 - player.y);
    const nearestDistance = vectorLength(Math.max(0, dx - 250), Math.max(0, dy - 250), altitude);
    const farthestDistance = vectorLength(dx + 250, dy + 250, altitude);
    const levelCount = lodGroup.L.length;
    let nearestLevel = 0;
    for (; nearestLevel < levelCount && nearestDistance > lodGroup.L[nearestLevel][1][qualityLevel] * rangeScale;) {
      nearestLevel++;
    }
    let farthestLevel = nearestLevel;
    for (; farthestLevel < levelCount && farthestDistance > lodGroup.L[farthestLevel][1][qualityLevel] * rangeScale;) {
      farthestLevel++;
    }
    if (nearestLevel == farthestLevel) {
      const lodKey = nearestLevel + qualityLevel * 10;
      if (lodGroup.k == lodKey) {
        continue;
      }
      lodGroup.k = lodKey;
      for (let level = 0; level < levelCount; level++) {
        if (level == nearestLevel) {
          fillInstances(ensureLodMesh(tile, lodGroup, level).geometry, lodGroup.A, lodGroup.B, lodGroup.n);
          lodGroup.m[level].userData.on = true;
        } else {
          dropLodMesh(tile, lodGroup, level);
        }
      }
      continue;
    }
    if (
      lodGroup.k == 100 + qualityLevel &&
      vectorLength(player.x - lodGroup.x, player.y - lodGroup.y, player.y3 - lodGroup.z) < (altitude > 40 ? 18 : 5)
    ) {
      continue;
    }
    lodGroup.k = 100 + qualityLevel;
    lodGroup.x = player.x;
    lodGroup.y = player.y;
    lodGroup.z = player.y3;
    const counts = lodGroup.m.map(() => 0);
    const squaredRanges = lodGroup.L.map((levelSpec) => (levelSpec[1][qualityLevel] * rangeScale) ** 2);
    const playerLocalX = player.x - lodGroup.ox;
    const playerLocalZ = lodGroup.oy - player.y;
    const squaredAltitude = altitude * altitude;
    for (let i = 0; i < lodGroup.n; i++) {
      const offset = i * 4;
      const dx = lodGroup.A[offset] - playerLocalX;
      const dz = lodGroup.A[offset + 2] - playerLocalZ;
      const squaredDistance = dx * dx + dz * dz + squaredAltitude;
      let level = 0;
      for (; level < levelCount && squaredDistance > squaredRanges[level];) {
        level++;
      }
      if (level == levelCount) {
        continue;
      }
      const attributes = ensureLodMesh(tile, lodGroup, level).geometry.attributes;
      const levelPlacements = attributes.iA.array;
      const levelParameters = attributes.iB.array;
      const targetOffset = counts[level]++ * 4;
      for (let component = 0; component < 4; component++) {
        levelPlacements[targetOffset + component] = lodGroup.A[offset + component];
        levelParameters[targetOffset + component] = lodGroup.B[offset + component];
      }
    }
    lodGroup.m.forEach((mesh, level) => {
      if (mesh) {
        mesh.userData.on = counts[level] > 0;
        setInstanceCount(mesh.geometry, counts[level]);
      }
    });
  }
}

const setInstanceCount = (geometry, count) => {
  geometry.instanceCount = count;
  if (count) {
    for (const attributeName of ['iA', 'iB']) {
      const attribute = geometry.attributes[attributeName];
      attribute.clearUpdateRanges();
      attribute.addUpdateRange(0, count * 4);
      attribute.needsUpdate = true;
    }
  }
};

const fillInstances = (geometry, placements, parameters, count) => {
  geometry.attributes.iA.array.set(placements);
  geometry.attributes.iB.array.set(parameters);
  setInstanceCount(geometry, count);
};

export const leanMode = {
  on: false,
  l: 1,
};

export const setLeanMode = (isOn) => {
  if (leanMode.on != isOn) {
    if (frameStats) {
      frameStats.note('k1');
    }
    leanMode.on = isOn;
    leanMode.l = isOn ? 0.5 : 1;
    farShaderDistances.v = isOn ? -1 : 260;
    for (const tileMap of [tiles, detailTiles]) {
      for (const tile of tileMap.values()) {
        if (tile.li) {
          for (const lodGroup of tile.li) {
            lodGroup.k = -9;
          }
        }
      }
    }
    visibilityStateVisibility.sceneVersion++;
    if (walkersState.crowd) {
      walkersState.crowd.lean = isOn;
    }
    if (hudState.placeScenes) {
      hudState.placeScenes.lean = isOn;
    }
  }
};

const farWallDistances = [0, 350, 600, 1100];

let visibilityUpdatedAt = 0;

export let visibilityState = [1000000000, 0, 0, 0, 0];

/** включает и упрощает меши плиток по расстоянию */
export function updateVisibility() {
  const isLight = isLightDesktop();
  sharedUniforms.uSsr.value = gs.refl > 1 ? 1 : 0;
  sharedUniforms.uPud.value = Math.max(currentSky.wet, 0.1 + (sharedUniforms.uPud.value - 0.1) * 0.9998) * (1 - currentSky.win);
  const isWet = sharedUniforms.uWet.value > 0.004;
  if (!(
    Math.abs(player.x - visibilityState[0]) + Math.abs(player.y - visibilityState[1]) + Math.abs(player.y3 - visibilityState[2]) <
      clamp(player.y3 * (requestedQuality ? 0.04 : 0.12), 0.7, 12) &&
    visibilityState[3] == visibilityStateVisibility.sceneVersion &&
    visibilityState[4] == qualityLevel + isLight * 4 &&
    visibilityState[5] == isWet
  )) {
    {
      const now = performance.now();
      if (
        quality.mid &&
        !isVeilUp &&
        !placementState.pendingJump &&
        now - visibilityUpdatedAt < 120 &&
        visibilityState[3] >= 0 &&
        visibilityState[4] == qualityLevel + isLight * 4 &&
        Math.abs(player.x - visibilityState[0]) + Math.abs(player.y - visibilityState[1]) + Math.abs(player.y3 - visibilityState[2]) < 6
      ) {
        return;
      }
      visibilityUpdatedAt = now;
    }
    visibilityState = [player.x, player.y, player.y3, visibilityStateVisibility.sceneVersion, qualityLevel + isLight * 4, isWet];
    for (const tile of tiles.values()) {
      const distance = vectorLength(
        Math.max(0, Math.abs(tile.ox + 250 - player.x) - 250),
        Math.max(0, Math.abs(tile.oy + 250 - player.y) - 250),
        Math.max(0, player.y3 - 30) * 0.8,
      );
      const hasDetails = detailTiles.has(tile.t) && detailTiles.get(tile.t).rdy;
      for (const mesh of tile.m) {
        mesh.userData.z = distance;
        if (!mesh.userData.lod) {
          mesh.userData.on = true;
        }
      }
      if (isLight) {
        for (const mesh of [tile.corn, tile.ch]) {
          if (mesh) {
            mesh.userData.nr = 1;
          }
        }
      }
      if (tile.cr) {
        updateNearCornices(
          tile.cr,
          player.x - tile.ox,
          tile.oy - player.y,
          Math.max(0, player.y3 - 20),
          isLight ? 140 : leanMode.on ? 75 : [190, 350, 500][qualityLevel],
        );
      } else if (tile.corn) {
        tile.corn.userData.on = distance < [260, 500, 700][qualityLevel];
      }
      if (tile.w && isWallShaderFull) {
        const wallInfo = tile.w.userData;
        const shouldUseFar = qualityLevel
          ? distance > farWallDistances[requestedQuality]
          : isMobile || distance > (player.y3 > 60 ? 160 : 260);
        if (wallInfo.m2 && !!wallInfo.mg != shouldUseFar) {
          wallInfo.mg = shouldUseFar;
          [wallInfo.m, wallInfo.m2] = [wallInfo.m2, wallInfo.m];
        }
      }
      if (tile.land) {
        const shouldShowLand = !hasDetails || !detailTiles.get(tile.t).m.length;
        const roofInfo = tile.roof && tile.roof.userData;
        const isLandMerged = shouldShowLand && roofInfo && roofInfo.m2 && distance > 200 && !isWet;
        tile.land.userData.on = shouldShowLand && !isLandMerged;
        if (roofInfo && roofInfo.m2 && !!roofInfo.mg != !!isLandMerged) {
          roofInfo.mg = isLandMerged;
          [roofInfo.m, roofInfo.m2] = [roofInfo.m2, roofInfo.m];
        }
      }
      if (tile.li) {
        updateTileLods(tile);
      }
      if (tile.lm) {
        for (const lampMesh of tile.lm) {
          lampMesh.userData.on = distance < (isLight ? 180 : [260, 900, 900][qualityLevel]);
        }
      }
      if (tile.ch) {
        tile.ch.userData.on = distance < (isLight ? 380 : [650, 1300, 2600][qualityLevel]);
      }
    }
    for (const detailTile of detailTiles.values()) {
      if (detailTile.li) {
        updateTileLods(detailTile);
      }
      const distance = vectorLength(
        Math.max(0, Math.abs(detailTile.ox + 250 - player.x) - 250),
        Math.max(0, Math.abs(detailTile.oy + 250 - player.y) - 250),
      );
      for (const mesh of detailTile.m) {
        mesh.userData.z = distance + 1;
        const distanceLimit = (mesh.userData.lim || 0) * (leanMode.on && !qualityLevel ? 0.16 : isLight ? 0.28 : qualityLevel ? 1 : 0.4);
        if (mesh.userData.bl) {
          const meshInfo = mesh.userData;
          const heightGap = Math.max(0, player.y3 - 30);
          const blockLimit = qualityLevel && !isLight ? distanceLimit : leanMode.on && !qualityLevel ? 70 : isLight ? 95 : 150;
          meshInfo.sh = qualityLevel ? 0 : -1;
          let visibleBlockCount = 0;
          for (let blockIndex = 0; blockIndex < 16; blockIndex++) {
            const distance = vectorLength(
              Math.max(0, Math.abs(meshInfo.c[0] - 187.5 + (blockIndex % 4) * 125 - player.x) - 62.5),
              Math.max(0, Math.abs(meshInfo.c[1] + 187.5 - (blockIndex >> 2) * 125 - player.y) - 62.5),
              heightGap,
            );
            visibleBlockCount += meshInfo.av[blockIndex] =
              distance > blockLimit ? 0 : qualityLevel && distance < (isLight ? 40 : 90) ? 2 : 1;
          }
          meshInfo.on = visibleBlockCount > 0;
        } else if (distanceLimit) {
          const center = mesh.userData.c;
          mesh.userData.on =
            vectorLength(
              Math.max(0, Math.abs(center[0] - player.x) - 250),
              Math.max(0, Math.abs(center[1] - player.y) - 250),
              Math.max(0, player.y3 - 30),
            ) < distanceLimit &&
            (!mesh.userData.snow || currentSky.win > 0.4);
        }
      }
    }
    updateLandmarkLevels();
    stepTowerLods();
  }
}

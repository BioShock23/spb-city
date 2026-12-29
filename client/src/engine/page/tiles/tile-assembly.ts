// @ts-nocheck
import { frameStats, qualityLevel } from '../boot/quality-level.ts';
import { tiles } from './tile-streaming.ts';
import { acquireMaterial } from '../render/materials.ts';
import { wallFragment, wallVertex } from '../shaders/wall.ts';
import { visibilityStateVisibility } from './visibility.ts';
import { gl } from '../render/webgl-renderer.ts';
import { makeUniform } from '../render/shared-uniforms.ts';
import { BufferAttribute, Matrix4 } from 'three';
import { dropMesh, freeTexture } from '../render/mesh-registry.ts';

export const tileAssemblyState = {
  pendingWallUpgrade: null,
  onWallUpgradeDrawn: null,
};

export let tileMatrixUniform;

export let tileScaleUniform;

export let isWallShaderFull = false;

export let wallDefines = '';

export const wallDefinesForQuality = () =>
  qualityLevel
    ? ''
    : `#define FAST
`;

export const upgradeWalls = () => {
  isWallShaderFull = true;
  wallDefines = wallDefinesForQuality();
  for (const tile of tiles.values()) {
    if (tile.w) {
      const drawState = tile.w.userData;
      drawState.alternateMaterial = drawState.mainMaterial;
      drawState.mainMaterial = acquireMaterial(
        wallVertex,
        wallFragment,
        {},
        {
          defines: wallDefines,
        },
      );
      drawState.isMaterialSwapped = false;
    }
  }
  visibilityStateVisibility.sceneVersion++;
};

export let tileMatrix;

/** читает крышу плитки обратно из видеокарты */
export const readRoofGeometry = (tile) => {
  if (tile.roofGeometry || !tile.roofReadback) {
    return tile.roofGeometry;
  }
  const buffers = tile.roofReadback;
  const roofArrays = {};
  const geometry = tile.roof.geometry;
  for (const [key, attribute] of [
    ['positions', geometry.attributes.aP],
    ['normals', geometry.attributes.aN],
    ['indices', geometry.index],
  ]) {
    const glBuffer = buffers[key];
    if (!glBuffer) {
      roofArrays[key] = key == 'indices' ? attribute.array.subarray(buffers.roofIndexStart) : attribute.array;
      continue;
    }
    const elementCount = key == 'indices' ? Math.min(buffers.roofIndexCount, glBuffer[2] - buffers.roofIndexStart) : glBuffer[2];
    const contents = (roofArrays[key] = new glBuffer[1](elementCount));
    gl.bindBuffer(36662, glBuffer[0]);
    gl.getBufferSubData(36662, key == 'indices' ? buffers.roofIndexStart * contents.BYTES_PER_ELEMENT : 0, contents);
    gl.bindBuffer(36662, null);
  }
  roofArrays.indices = roofArrays.indices.subarray(0, buffers.roofIndexCount);
  return (tile.roofGeometry = roofArrays);
};

export let corniceIndex;

export function startTileAssembly() {
  tileMatrixUniform = makeUniform(new Matrix4());
  tileScaleUniform = makeUniform(0.05);
  tileMatrix = tileMatrixUniform.value;
  corniceIndex = (() => {
    const indices = [];
    for (let i = 0; i < 7; i++) {
      indices.push(i * 2, i * 2 + 1, i * 2 + 3, i * 2, i * 2 + 3, i * 2 + 2);
    }
    for (let i = 8; i < 11; i++) {
      indices.push(i * 2, i * 2 + 1, i * 2 + 3, i * 2, i * 2 + 3, i * 2 + 2);
    }
    return new BufferAttribute(new Uint16Array(indices), 1);
  })();
}

export const dropTile = (tileMap, tileIndex) => {
  const tile = tileMap.get(tileIndex);
  if (!tile) {
    return;
  }
  const startedAt = performance.now();
  visibilityStateVisibility.sceneVersion++;
  tile.meshes.forEach(dropMesh);
  freeTexture(tile.groundTexture);
  freeTexture(tile.tex2);
  tileMap.delete(tileIndex);
  if (frameStats) {
    frameStats.addTime('d', performance.now() - startedAt);
  }
};

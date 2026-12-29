import { frameStats, qualityLevel } from '../boot/quality-level.js';
import { tiles } from './tile-streaming.js';
import { acquireMaterial } from '../render/materials.js';
import { wallFragment, wallVertex } from '../shaders/wall.js';
import { visibilityStateVisibility } from './visibility.js';
import { gl } from '../render/webgl-renderer.js';
import { makeUniform } from '../render/shared-uniforms.js';
import { BufferAttribute, Matrix4 } from 'three';
import { dropMesh, freeTexture } from '../render/mesh-registry.js';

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
      drawState.m2 = drawState.m;
      drawState.m = acquireMaterial(
        wallVertex,
        wallFragment,
        {},
        {
          def: wallDefines,
        },
      );
      drawState.mg = false;
    }
  }
  visibilityStateVisibility.sceneVersion++;
};

export let tileMatrix;

/** читает крышу плитки обратно из видеокарты */
export const readRoofGeometry = (tile) => {
  if (tile.rd || !tile.rb) {
    return tile.rd;
  }
  const buffers = tile.rb;
  const roofArrays = {};
  const geometry = tile.roof.geometry;
  for (const [key, attribute] of [
    ['p', geometry.attributes.aP],
    ['n', geometry.attributes.aN],
    ['i', geometry.index],
  ]) {
    const glBuffer = buffers[key];
    if (!glBuffer) {
      roofArrays[key] = key == 'i' ? attribute.array.subarray(buffers.n0) : attribute.array;
      continue;
    }
    const elementCount = key == 'i' ? Math.min(buffers.nr, glBuffer[2] - buffers.n0) : glBuffer[2];
    const contents = (roofArrays[key] = new glBuffer[1](elementCount));
    gl.bindBuffer(36662, glBuffer[0]);
    gl.getBufferSubData(36662, key == 'i' ? buffers.n0 * contents.BYTES_PER_ELEMENT : 0, contents);
    gl.bindBuffer(36662, null);
  }
  roofArrays.i = roofArrays.i.subarray(0, buffers.nr);
  return (tile.rd = roofArrays);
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
  tile.m.forEach(dropMesh);
  freeTexture(tile.tex);
  freeTexture(tile.tex2);
  tileMap.delete(tileIndex);
  if (frameStats) {
    frameStats.m('d', performance.now() - startedAt);
  }
};

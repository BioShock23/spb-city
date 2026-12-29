import { meshes, tilesAwaitingUpload, withBoundingSphere } from '../../render/mesh-registry.js';
import { releaseBuffer } from '../../../shared/geometry/mesh-unpack.js';
import {
  BufferAttribute,
  BufferGeometry,
  DataTexture,
  LinearFilter,
  LinearMipmapLinearFilter,
  RGBAFormat,
  UnsignedByteType,
  UnsignedShort5551Type,
} from 'three';

export const finishTile = (tile, firstMeshIndex) => {
  meshes.length = firstMeshIndex;
  tilesAwaitingUpload.push(tile);
  if (!tile.m.length && !tile.li) {
    return;
  }
  const halfHeight = Math.max(tile.top || 0, 90) / 2 + 10;
  tile.s = [tile.ox + 250, halfHeight - 15, -tile.oy - 250, halfHeight + 15];
};

export const releaseAfterUpload = (attribute) => {
  attribute.own = 1;
  attribute.onUpload(function () {
    const buffer = this.array.buffer;
    this.array = new this.array.constructor(0);
    releaseBuffer(buffer);
  });
  return attribute;
};

export const tileGeometry = (meshData, originX, originY, height) => {
  const managed = releaseAfterUpload;
  const geometry = new BufferGeometry();
  geometry.setAttribute('aP', managed(new BufferAttribute(meshData.p, 4)));
  geometry.setAttribute('aN', managed(new BufferAttribute(meshData.n, 4)));
  geometry.setAttribute('aK', managed(new BufferAttribute(meshData.k, 4)));
  geometry.setAttribute('aT', managed(new BufferAttribute(meshData.t, 2)));
  geometry.setIndex(managed(new BufferAttribute(meshData.i, 1)));
  return withBoundingSphere(geometry, originX + 250, height / 2, -originY - 250, 420 + height / 2);
};

export const tileTexture = (pixels, size) => {
  const texture = new DataTexture(pixels, size, size, RGBAFormat, pixels instanceof Uint16Array ? UnsignedShort5551Type : UnsignedByteType);
  texture.magFilter = LinearFilter;
  texture.minFilter = LinearMipmapLinearFilter;
  texture.generateMipmaps = true;
  texture.anisotropy = 8;
  texture.needsUpdate = true;
  texture.onUpdate = () => {
    releaseBuffer(texture.image.data?.buffer);
    texture.image.data = null;
  };
  return texture;
};

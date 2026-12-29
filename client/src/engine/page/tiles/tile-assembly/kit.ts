// @ts-nocheck
import { meshes, tilesAwaitingUpload, withBoundingSphere } from '../../render/mesh-registry.ts';
import { releaseBuffer } from '../../../shared/geometry/mesh-unpack.ts';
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

export const finishTile = (tile, firstMeshIndex: number) => {
  meshes.length = firstMeshIndex;
  tilesAwaitingUpload.push(tile);
  if (!tile.meshes.length && !tile.lodGroups) {
    return;
  }
  const halfHeight = Math.max(tile.top || 0, 90) / 2 + 10;
  tile.cullBox = [tile.originX + 250, halfHeight - 15, -tile.originY - 250, halfHeight + 15];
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

export const tileGeometry = (meshData, originX: number, originY: number, height: number) => {
  const managed = releaseAfterUpload;
  const geometry = new BufferGeometry();
  geometry.setAttribute('aP', managed(new BufferAttribute(meshData.positions, 4)));
  geometry.setAttribute('aN', managed(new BufferAttribute(meshData.normals, 4)));
  geometry.setAttribute('aK', managed(new BufferAttribute(meshData.colors, 4)));
  geometry.setAttribute('aT', managed(new BufferAttribute(meshData.uvs, 2)));
  geometry.setIndex(managed(new BufferAttribute(meshData.indices, 1)));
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

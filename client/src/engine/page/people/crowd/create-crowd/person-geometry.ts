import { BufferAttribute, DynamicDrawUsage, InstancedBufferGeometry, InstancedInterleavedBuffer, InterleavedBufferAttribute } from 'three';
import type { SkinMeshBuilder } from '../../mesh-builder.ts';

const instanceAttributeNames = ['iA', 'iB', 'iC', 'iD', 'iE'];

/** упаковывает модель человека: место под capacity людей, по 20 чисел на каждого */
export const makePersonGeometry = (model: SkinMeshBuilder, capacity: number) => {
  const geometry = new InstancedBufferGeometry();
  const vertexCount = model.positions.length / 3;
  const partData = new Uint8Array(vertexCount * 4);
  const boneData = new Uint8Array(vertexCount * 4);
  const normals = new Int8Array(vertexCount * 4);
  for (let i = 0; i < vertexCount; i++) {
    partData[i * 4] = model.paint[i * 4];
    partData[i * 4 + 1] = model.paint[i * 4 + 1];
    partData[i * 4 + 2] = model.paint[i * 4 + 2] * 255;
    partData[i * 4 + 3] = model.paint[i * 4 + 3];
    boneData[i * 4] = model.b[i * 3];
    boneData[i * 4 + 1] = model.b[i * 3 + 1];
    boneData[i * 4 + 2] = model.b[i * 3 + 2] * 255;
    boneData[i * 4 + 3] =
      model.kid && (model.b[i * 3] == 2 || (model.b[i * 3 + 1] == 2 && model.b[i * 3 + 2] > 0.5)) && model.positions[i * 3 + 1] > 1.5
        ? 1
        : 0;
    for (let k = 0; k < 3; k++) {
      normals[i * 4 + k] = model.normals[i * 3 + k] * 127;
    }
  }
  geometry.setAttribute('position', new BufferAttribute(new Float32Array(model.positions), 3));
  geometry.setAttribute('normal', new BufferAttribute(normals, 4, true));
  geometry.setAttribute('aH', new BufferAttribute(partData, 4));
  geometry.setAttribute('aB', new BufferAttribute(boneData, 4));
  geometry.setIndex(new BufferAttribute(new Uint16Array(model.indices), 1));
  {
    const instanceBuffer = new InstancedInterleavedBuffer(new Float32Array(capacity * 20), 20, 1);
    instanceBuffer.setUsage(DynamicDrawUsage);
    instanceAttributeNames.forEach((attributeName, index) =>
      geometry.setAttribute(attributeName, new InterleavedBufferAttribute(instanceBuffer, 4, index * 4)),
    );
  }
  geometry.instanceCount = 0;
  return geometry;
};

import type { BufferGeometry, InterleavedBufferAttribute } from 'three';

/** отправляет на видеокарту только изменившийся кусок буфера копий */
export const markUpload = (geometry: BufferGeometry, from: number, to: number) => {
  const buffer = (geometry.attributes.iA as InterleavedBufferAttribute).data;
  buffer.clearUpdateRanges();
  if (to > from) {
    buffer.addUpdateRange(from * 12, (to - from) * 12);
    buffer.needsUpdate = true;
  }
};

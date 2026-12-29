// @ts-nocheck
/** отправляет на видеокарту только изменившийся кусок буфера копий */
export const markUpload = (geometry, from: number, to: number) => {
  const buffer = geometry.attributes.iA.data;
  buffer.clearUpdateRanges();
  if (to > from) {
    buffer.addUpdateRange(from * 12, (to - from) * 12);
    buffer.needsUpdate = true;
  }
};

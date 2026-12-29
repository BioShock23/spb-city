// @ts-nocheck
import { vectorLength } from '../../shared/math/vector-length.ts';

export const quayLampPoints = [
  [-1524, -1136.6, -1415.4, -1187.4],
  [-1415.4, -1187.4, -1387.4, -1196.6],
  [-1387.4, -1196.6, -1264.8, -1215.4],
].flatMap(([startX, startY, endX, endY]) => {
  const segmentLength = vectorLength(endX - startX, endY - startY);
  const count = Math.round(segmentLength / 9);
  return [...Array(count)].map((unused, i) => [
    startX + ((endX - startX) * (i + 0.5)) / count + ((endY - startY) / segmentLength) * 8,
    startY + ((endY - startY) * (i + 0.5)) / count - ((endX - startX) / segmentLength) * 8,
  ]);
});

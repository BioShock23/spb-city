import { isBoxVisible } from './view-frustum.ts';
import type { BatchState } from '../draw-batching/batch-state.ts';
import type { EngineGeometry } from '../draw-batching.ts';

const blockBox = [0, 0, 0, 0];

/** оставляет видимые блоки плитки, сливая соседние куски */
export const cullBlocks = (meshInfo: BatchState, geometry: EngineGeometry) => {
  const groups = geometry.groups;
  let groupCount = 0;
  let visibleBlocks = 0;
  let previousEnd = -1;
  blockBox[1] = blockBox[3] = meshInfo.top / 2 + 1;
  for (let blockIndex = 0; blockIndex < 16; blockIndex++) {
    if (meshInfo.blockDetails[blockIndex]) {
      blockBox[0] = meshInfo.center[0] - 187.5 + (blockIndex % 4) * 125;
      blockBox[2] = -(meshInfo.center[1] + 187.5 - (blockIndex >> 2) * 125);
      if (isBoxVisible(blockBox, 68)) {
        visibleBlocks |= 1 << blockIndex;
      }
    }
  }
  for (let detailLayer = 0; detailLayer < 2; detailLayer++) {
    for (let blockIndex = 0; blockIndex < 16; blockIndex++) {
      if (meshInfo.blockDetails[blockIndex] > detailLayer && (visibleBlocks >> blockIndex) & 1) {
        const rangeStart = meshInfo.blockStarts![detailLayer * 17 + blockIndex];
        const rangeEnd = meshInfo.blockStarts![detailLayer * 17 + blockIndex + 1];
        if (rangeEnd == rangeStart) {
          continue;
        }
        if (rangeStart == previousEnd) {
          meshInfo.groupPool[groupCount - 1].count += rangeEnd - rangeStart;
        } else {
          const group = (groups[groupCount] = meshInfo.groupPool[groupCount++]);
          group.start = rangeStart;
          group.count = rangeEnd - rangeStart;
        }
        previousEnd = rangeEnd;
      }
    }
  }
  groups.length = groupCount;
  return groupCount;
};

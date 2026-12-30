import { isInGarlandZone } from './garland-zones.ts';
import type { BufferAttribute } from 'three';
import type { Tile } from '../../tiles/tile-assembly/kit.ts';
import type { TreePoints } from './light-points.ts';

/** развешивает гирлянды по деревьям рядом с точкой; возвращает клетки, которые они освещают */
export function placeTreeGarlands(treePoints: TreePoints[], tiles: Map<number, Tile>, x: number, y: number) {
  const treeCounts = [0, 0, 0, 0, 0];
  const litCells = new Map<number, number[]>();
  for (const tile of tiles.values()) {
    const treeArray = tile.treePlacements;
    const treeInfo = tile.treeParameters!;
    if (!(!treeArray || Math.abs(tile.originX + 250 - x) > 950 || Math.abs(tile.originY + 250 - y) > 950)) {
      for (let i = 0; i < treeArray.length; i += 4) {
        const x2 = treeArray[i] + tile.originX;
        const y2 = tile.originY - treeArray[i + 2];
        const species = treeInfo[i + 2];
        if (
          species < 5 &&
          treeInfo[i] > 3 &&
          treeCounts[species] < 500 &&
          (x2 - x) ** 2 + (y2 - y) ** 2 < 490000 &&
          isInGarlandZone(x2, y2)
        ) {
          const attributes = treePoints[species].geometry.attributes;
          const slot = treeCounts[species]++;
          (attributes.iT as BufferAttribute).setXYZW(slot, x2, 0.02, -y2, treeArray[i + 3]);
          (attributes.iH as BufferAttribute).setXY(slot, treeInfo[i], treeInfo[i + 3]);
          if (Math.abs(x2 - x) < 520 && Math.abs(y2 - y) < 520) {
            litCells.set(((x2 / 8) | 0) * 8192 + ((y2 / 8) | 0), [x2, y2]);
          }
        }
      }
    }
  }
  treePoints.forEach((points, species: number) => {
    const geometry = points.geometry;
    geometry.instanceCount = treeCounts[species];
    for (const attributeName of ['iT', 'iH']) {
      const attribute = geometry.attributes[attributeName] as BufferAttribute;
      attribute.clearUpdateRanges();
      attribute.addUpdateRange(0, treeCounts[species] * attribute.itemSize);
      attribute.needsUpdate = true;
    }
    points.visible = treeCounts[species] > 0;
  });
  return [...litCells.values()];
}

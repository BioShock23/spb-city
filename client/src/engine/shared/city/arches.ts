import { vectorLength } from '../math/vector-length.ts';
import type { City } from './decode.ts';
import type { Arch, ArchSpot, Buildings } from './decode/buildings.ts';

/** объединяет арки на соседних гранях угла дома */
export function mergeCornerArches(buildings: Buildings) {
  const px = buildings.pointX;
  const py = buildings.pointY;
  for (const [building, arches] of buildings.arch) {
    let edgeBase = 0;
    for (let ringIndex = buildings.firstRing[building]; ringIndex < buildings.firstRing[building + 1]; ringIndex++) {
      const ringStart = buildings.ring[ringIndex];
      const ringSize = buildings.ring[ringIndex + 1] - ringStart;
      for (let i = 0; i < arches.length; i++) {
        const arch = arches[i];
        if (!arch || arch[0] < edgeBase || arch[0] >= edgeBase + ringSize) {
          continue;
        }
        const nextSlot = arches.findIndex(
          (nextEdgeTest: number[]) => nextEdgeTest && nextEdgeTest != arch && nextEdgeTest[0] == edgeBase + ((arch[0] - edgeBase + 1) % ringSize),
        );
        if (nextSlot < 0) {
          continue;
        }
        const nextArch = arches[nextSlot];
        const startIndex = ringStart + arch[0] - edgeBase;
        const cornerIndex = ringStart + nextArch[0] - edgeBase;
        const endIndex = ringStart + ((nextArch[0] - edgeBase + 1) % ringSize);
        const firstLength = vectorLength(px[cornerIndex] - px[startIndex], py[cornerIndex] - py[startIndex]);
        const secondLength = vectorLength(px[endIndex] - px[cornerIndex], py[endIndex] - py[cornerIndex]);
        if (firstLength - arch[1] > 2.6 || nextArch[1] > 2.6 || endIndex == startIndex) {
          continue;
        }
        const chord = vectorLength(px[endIndex] - px[startIndex], py[endIndex] - py[startIndex]);
        const ux = (px[endIndex] - px[startIndex]) / chord;
        const uy = (py[endIndex] - py[startIndex]) / chord;
        const along = (px[cornerIndex] - px[startIndex]) * ux + (py[cornerIndex] - py[startIndex]) * uy;
        const across = Math.abs((px[cornerIndex] - px[startIndex]) * uy - (py[cornerIndex] - py[startIndex]) * ux);
        const isNarrow = arch[2] && nextArch[2] && chord < 5 ? 1 : 0;
        const halfSpan = isNarrow ? 1.5 : 2.1;
        if (across < 0.6 && along > 0 && along < chord && chord > 2 * halfSpan + 0.4) {
          const position = Math.min(chord - halfSpan - 0.2, Math.max(halfSpan + 0.2, along));
          const movedPosition = position + halfSpan < chord - 0.6 ? position + halfSpan : position - halfSpan;
          px[cornerIndex] = px[startIndex] + ux * movedPosition;
          py[cornerIndex] = py[startIndex] + uy * movedPosition;
          if (movedPosition > position) {
            arch[1] = position;
            arch[2] = isNarrow;
            (arches as (Arch | 0)[])[nextSlot] = 0;
          } else {
            nextArch[1] = position - movedPosition;
            nextArch[2] = isNarrow;
            (arches as (Arch | 0)[])[i] = 0;
          }
        } else if (firstLength > secondLength) {
          (arches as (Arch | 0)[])[nextSlot] = 0;
        } else {
          (arches as (Arch | 0)[])[i] = 0;
        }
      }
      edgeBase += ringSize;
    }
    const keptArches = arches.filter(Boolean);
    arches.length = 0;
    arches.push(...keptArches);
  }
}

/** добавляет вершины между арками на одной грани */
export function splitEdgesBetweenArches(buildings: Buildings) {
  const inserts: [after: number, x: number, y: number, ring: number][] = [];
  for (const [building, arches] of buildings.arch) {
    let edgeBase = 0;
    let addedEdges = 0;
    const remapped: Arch[] = [];
    for (let ringIndex = buildings.firstRing[building]; ringIndex < buildings.firstRing[building + 1]; ringIndex++) {
      const ringStart = buildings.ring[ringIndex];
      const ringSize = buildings.ring[ringIndex + 1] - ringStart;
      for (let i = 0; i < ringSize; i++) {
        const onEdge = arches.filter((arch: number[]) => arch[0] == edgeBase + i).sort((a: number[], b: number[]) => a[1] - b[1]);
        const j = (i + 1) % ringSize;
        const x = buildings.pointX[ringStart + i];
        const y = buildings.pointY[ringStart + i];
        const dx = buildings.pointX[ringStart + j] - x;
        const dy = buildings.pointY[ringStart + j] - y;
        const edgeLength = vectorLength(dx, dy) || 1;
        let cutDistance = 0;
        onEdge.forEach((arch, k: number) => {
          remapped.push([edgeBase + i + addedEdges, arch[1] - cutDistance, arch[2]]);
          const following = onEdge[k + 1];
          if (following) {
            cutDistance = (arch[1] + following[1]) / 2;
            addedEdges++;
            inserts.push([ringStart + i, x + (dx * cutDistance) / edgeLength, y + (dy * cutDistance) / edgeLength, ringIndex]);
          }
        });
      }
      edgeBase += ringSize;
    }
    arches.length = 0;
    arches.push(...remapped);
  }
  inserts.sort((a, b) => a[0] - b[0]);
  const totalPoints = buildings.pointX.length + inserts.length;
  const newPx = new Float32Array(totalPoints);
  const newPy = new Float32Array(totalPoints);
  const addedPerRing = new Uint32Array(buildings.ring.length + 1);
  let copiedFrom = 0;
  inserts.forEach(([after, x, y, ringIndex], k) => {
    newPx.set(buildings.pointX.subarray(copiedFrom, after + 1), copiedFrom + k);
    newPy.set(buildings.pointY.subarray(copiedFrom, after + 1), copiedFrom + k);
    copiedFrom = after + 1;
    newPx[copiedFrom + k] = x;
    newPy[copiedFrom + k] = y;
    addedPerRing[ringIndex + 1]++;
  });
  newPx.set(buildings.pointX.subarray(copiedFrom), copiedFrom + inserts.length);
  newPy.set(buildings.pointY.subarray(copiedFrom), copiedFrom + inserts.length);
  buildings.pointX = newPx;
  buildings.pointY = newPy;
  for (let i = 0, shift = 0; i < buildings.ring.length; i++) {
    shift += addedPerRing[i];
    buildings.ring[i] += shift;
  }
}

/** поиск арки по месту и направлению, привязка проходов */
export function indexArches(city: City) {
  const buildings = city.buildings;
  const grid = new Map<number, ArchSpot[]>();
  const gridKey = (x: number, y: number) => Math.floor(x / 4) * 100000 + Math.floor(y / 4);
  for (const [building, arches] of buildings.arch) {
    let edgeBase = 0;
    for (let ringIndex = buildings.firstRing[building]; ringIndex < buildings.firstRing[building + 1]; ringIndex++) {
      const ringStart = buildings.ring[ringIndex];
      const ringSize = buildings.ring[ringIndex + 1] - ringStart;
      for (const arch of arches) {
        if (arch[0] < edgeBase || arch[0] >= edgeBase + ringSize) {
          continue;
        }
        const startIndex = ringStart + arch[0] - edgeBase;
        const endIndex = ringStart + ((arch[0] - edgeBase + 1) % ringSize);
        const x = buildings.pointX[startIndex];
        const y = buildings.pointY[startIndex];
        const edgeLength = vectorLength(buildings.pointX[endIndex] - x, buildings.pointY[endIndex] - y) || 1;
        const ux = (buildings.pointX[endIndex] - x) / edgeLength;
        const uy = (buildings.pointY[endIndex] - y) / edgeLength;
        const archX = x + ux * arch[1];
        const archY = y + uy * arch[1];
        const key = gridKey(archX, archY);
        const entry: ArchSpot = [building, ux, uy, archX, archY];
        const cell = grid.get(key);
        if (cell) {
          cell.push(entry);
        } else {
          grid.set(key, [entry]);
        }
      }
      edgeBase += ringSize;
    }
  }
  const findArch = (city.archAt = (x: number, y: number, dirX: number, dirY: number) => {
    let best: ArchSpot | undefined;
    let bestScore = 3.8;
    for (let k = 0; k < 9; k++) {
      for (const entry of grid.get(gridKey(x + ((k % 3) - 1) * 4, y + (((k / 3) | 0) - 1) * 4)) || []) {
        const dx = entry[3] - x;
        const dy = entry[4] - y;
        const cross = Math.abs(entry[1] * dirY - entry[2] * dirX);
        const score = vectorLength(dx, dy) + (cross < 0.3 ? 1.6 : 0);
        if (score < bestScore && (cross < 0.3 || Math.abs(dx * dirX + dy * dirY) < 2.2)) {
          bestScore = score;
          best = entry;
        }
      }
    }
    return best;
  });
  for (const passage of city.passages) {
    const points = passage.path;
    const size = points.length;
    passage.g = [
      [0, 2],
      [size - 2, size - 4],
    ].map(([endIndex, innerIndex]) => {
      const dx = points[endIndex] - points[innerIndex];
      const dy = points[endIndex + 1] - points[innerIndex + 1];
      const segmentLength = vectorLength(dx, dy) || 1;
      return findArch(points[endIndex], points[endIndex + 1], dx / segmentLength, dy / segmentLength);
    });
    passage.g.forEach((arch, side: number) => {
      const offset = side * (size - 2);
      if (
        arch &&
        Math.abs(
          arch[1] * (points[offset + 1] - points[offset ? offset - 1 : 3]) - arch[2] * (points[offset] - points[offset ? offset - 2 : 2]),
        ) >
          0.3 * vectorLength(points[offset] - points[offset ? offset - 2 : 2], points[offset + 1] - points[offset ? offset - 1 : 3])
      ) {
        points[offset] = arch[3];
        points[offset + 1] = arch[4];
      }
    });
  }
}

import { vectorLength } from '../math/vector-length.ts';
import { packedRoadProfilesPacked } from './road-profiles.data.ts';
import type { City } from './decode.ts';

const packedRoadProfiles = packedRoadProfilesPacked;

const buildingHeightFixes = [
  714, 51, 55, 720, 51, 55, 2106, 18, 31, 7221, 18, 31, 16667, 0, 13, 18253, 18, 31, 33001, 18, 21, 33520, 0, 14, 34309, 18, 21, 34337, 18,
  21, 38586, 0, 26, 42628, 18, 31, 44212, 18, 21, 49103, 18, 34, 55968, 18, 34, 87970, 0, 22, 87972, 0, 17, 92579, 0, 0, 92581, 0, 0, 92585,
  0, 0, 95486, 23, 26, 95487, 20, 23, 108288, 0, 14, 115731, 18, 21,
];

const hiddenRoadIds = [383, 394, 416, 419, 459, 2222, 3762];

const extraLinkRoads = [
  [0, 6, 4164.5, -1602.2, 5.32, 4104, -1627.2, 1.66, 4066, -1643, 0.15],
  [0, 6, 7402, -6960.5, 0, 7439, -6942.3, 1.32, 7476, -6924, 3.65],
  [
    1, 6, 7476, -6924, 3.65, 7504.5, -6910, 5.32, 7511.7, -6906.5, 5.57, 7590.2, -6868, 5.59, 7647.2, -6840, 6.94, 7682.9, -6822.4, 6.36,
    7711.4, -6808.4, 5.6, 7804.2, -6762.9, 5.54, 7825.6, -6752.4, 4.35,
  ],
  [0, 6, 7825.6, -6752.4, 4.35, 7903.9, -6712.4, 0.04, 7911, -6708.8, 0],
];

/** распаковывает высоты дорог и правит дома */
export function applyRoadProfiles(city: City) {
  if (globalThis.NOCLEAR) {
    return;
  }
  const buildings = city.buildings;
  let cursor = 0;
  let roadIndex = 0;
  const readUnsigned = () => {
    let result = 0;
    let shift = 0;
    let code;
    do {
      code = packedRoadProfiles.charCodeAt(cursor++);
      code = code > 96 ? code - 71 : code > 64 ? code - 65 : code > 47 ? code + 4 : code == 43 ? 62 : 63;
      result |= (code & 31) << shift;
      shift += 5;
    } while (code & 32);
    return result;
  };
  const readSigned = () => {
    const raw = readUnsigned();
    return raw & 1 ? -(raw + 1) / 2 : raw / 2;
  };
  for (; cursor < packedRoadProfiles.length;) {
    const road = city.roads[(roadIndex += readUnsigned())];
    const keys: number[][] = [];
    for (let remaining = readUnsigned(), station = 0, height = 0; remaining--;) {
      station += readUnsigned();
      height += readSigned();
      keys.push([station, height]);
    }
    const points = road.points;
    const count = points.length / 2;
    const densePoints: number[] = [];
    const heights: number[] = [];
    let walked = 0;
    let keyIndex = 0;
    let peak = 0;
    const heightAt = (distance: number) => {
      let i = 1;
      for (; i < keys.length - 1 && keys[i][0] < distance;) {
        i++;
      }
      const before = keys[i - 1];
      const after = keys[i];
      return (before[1] + (after[1] - before[1]) * Math.max(0, Math.min(1, (distance - before[0]) / (after[0] - before[0] || 1)))) / 10;
    };
    const addPoint = (x: number, y: number, distance: number) => {
      const z = heightAt(distance);
      densePoints.push(x, y);
      heights.push(z);
      if (z > peak) {
        peak = z;
      }
    };
    for (let i = 0; i < count; i++) {
      const x = points[i * 2];
      const y = points[i * 2 + 1];
      addPoint(x, y, walked);
      if (i == count - 1) {
        break;
      }
      const dx = points[i * 2 + 2] - x;
      const dy = points[i * 2 + 3] - y;
      const segmentLength = vectorLength(dx, dy);
      for (; keyIndex < keys.length && keys[keyIndex][0] <= walked + 1.5;) {
        keyIndex++;
      }
      for (; keyIndex < keys.length && keys[keyIndex][0] < walked + segmentLength - 1.5; keyIndex++) {
        const t = (keys[keyIndex][0] - walked) / segmentLength;
        addPoint(x + dx * t, y + dy * t, keys[keyIndex][0]);
      }
      walked += segmentLength;
    }
    road.points = new Float32Array(densePoints);
    road.z = new Float32Array(heights);
    if (road.isBridge) {
      road.peakHeight = Math.max(road.peakHeight || 0, peak);
    }
  }
  for (let i = 0; i < buildingHeightFixes.length; i += 3) {
    buildings.baseHeightQuarters[buildingHeightFixes[i]] = buildingHeightFixes[i + 1];
    buildings.heightQuarters[buildingHeightFixes[i]] = buildingHeightFixes[i + 2];
  }
  for (const buildingId of [85191, 86735, 86736]) {
    buildings.heightQuarters[buildingId] = 12;
  }
  for (const roadId of hiddenRoadIds) {
    city.roads[roadId].own = 1;
  }
  for (const [isBridge, width, ...coords] of extraLinkRoads) {
    const points: number[] = [];
    const heights: number[] = [];
    for (let i = 0; i < coords.length; i += 3) {
      points.push(coords[i], coords[i + 1]);
      heights.push(coords[i + 2]);
    }
    city.roads.push({
      roadClass: 5,
      trackLift: 0.05,
      isBridge: !!isBridge,
      isOneWay: false,
      isOverWater: false,
      w: width,
      laneCount: 0,
      nameIndex: 0,
      points: new Float32Array(points),
      z: new Float32Array(heights),
      index: city.roads.length,
    });
  }
}

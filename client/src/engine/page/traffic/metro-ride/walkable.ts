import { vectorLength } from '../../../shared/math/vector-length.ts';
import { metroStationStyles } from '../metro-art.ts';
import { ESCALATOR_SPACING } from '../metro-station/build-metro-station.ts';
import type { StationStyle } from '../metro-art.ts';
import type { MetroPlace } from '../metro-ride.ts';
import type { MetroTrain } from './trains.ts';

const TRACK_X = 11.35;

const carDoorOffsets = [-7.05, -2.35, 2.35, 7.05];

/** расстояние вдоль поезда до ближайшей двери */
export const distanceToDoor = (alongZ: number) => {
  let nearestDoor = 9;
  for (let carNumber = 0; carNumber < 6; carNumber++) {
    for (const doorOffset of carDoorOffsets) {
      nearestDoor = Math.min(nearestDoor, Math.abs(alongZ - (carNumber - 2.5) * 19.6 - doorOffset));
    }
  }
  return nearestDoor;
};

/** можно ли стоять в вагоне: проход, площадки у дверей, узкие переходы между вагонами */
export const canStandInTrain = (x: number, z: number, train: Pick<MetroTrain, 'phase' | 'doorOpenness'>) => {
  if (Math.abs(z) > 56.3) {
    return false;
  }
  const doorDistance = distanceToDoor(z);
  const isDoorOpen = train.phase == 'open' && train.doorOpenness > 0.65;
  let aisleHalf = doorDistance < 0.72 ? 0.98 : 0.56;
  const carPhase = (((z / 19.6) % 1) + 1) % 1;
  if (Math.min(carPhase, 1 - carPhase) * 19.6 < 0.55) {
    aisleHalf = 0.34;
  }
  const fromAxis = x - TRACK_X;
  return (fromAxis <= aisleHalf && fromAxis >= -aisleHalf) || (fromAxis < 0 && isDoorOpen && doorDistance < 0.42 && x > 9.4);
};

/** где кончается платформа и начинается поезд */
export const platformEdge = (metro: Pick<MetroPlace, 'trackShift'>) => 9.15 - metro.trackShift - (metro.trackShift ? 0.25 : 0);

const hitsMonument = (style: StationStyle, absX: number, z: number) =>
  (style.statue && absX < 1.15 && z < -57.4) ||
  (style.torch && vectorLength(absX - 3.86, z + 51 - Math.min(9, Math.max(0, Math.round((z + 51) / 12))) * 12) < 0.5);

const hitsColumn = (layout: string, absX: number, z: number) => {
  const columnIndex = Math.round((z + 57) / 6);
  const columnDelta = Math.abs(z + 57 - columnIndex * 6);
  return (
    columnIndex >= 0 &&
    columnIndex < 20 &&
    ((layout == 'col' && vectorLength(absX - 5, columnDelta) < 0.98) ||
      (layout == 'gnd' && vectorLength(absX - 5, columnDelta) < 0.5) ||
      (layout == 'pyl' && absX > 3.92 && absX < 6.7 && columnDelta > -1 && columnDelta < 1.98))
  );
};

const hitsBench = (layout: string, absX: number, z: number) => {
  const benchOrigin = layout == 'pyl' ? 57 : 48;
  const benchIndex = Math.round((z + benchOrigin) / 12);
  return (
    benchIndex >= 0 &&
    benchIndex < 9 &&
    Math.abs(absX - (layout == 'pyl' ? 3.86 : layout == 'lift' ? 0.32 : 4.9)) < 0.5 &&
    Math.abs(z + benchOrigin - benchIndex * 12) < 1.55
  );
};

/** можно ли стоять на станции: зал, платформы и три ленты эскалатора */
export const canStandOnStation = (metro: Pick<MetroPlace, 'out' | 'trackShift' | 'name' | 'layout'>, x: number, z: number) => {
  const absX = Math.abs(x);
  if (metro.out && z > 59.2) {
    return false;
  }
  if (z > 62.2) {
    return [-ESCALATOR_SPACING, 0, ESCALATOR_SPACING].some((lane) => Math.abs(x - lane) < 0.36) && z < 150;
  }
  if ((z > 59.4 && absX > 4.1) || z < -59.5 || absX > platformEdge(metro)) {
    return false;
  }
  const style = metroStationStyles[metro.name];
  return !((style && hitsMonument(style, absX, z)) || hitsColumn(metro.layout, absX, z) || hitsBench(metro.layout, absX, z));
};

export const isInsidePylon = (x: number, z: number) => {
  const absX = Math.abs(x);
  const pylonIndex = Math.round((z + 57) / 6);
  return pylonIndex >= 0 && pylonIndex < 20 && absX > 4.1 && absX < 6.5 && Math.abs(z + 57 - pylonIndex * 6) < 1.85;
};

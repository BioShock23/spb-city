import { buildingOverrides, paintedBuildings, roofBaseBuildings } from '../binary-format.ts';
import type { City } from '../decode.ts';
import type { BuildingOverride } from '../binary-format.ts';
import type { Buildings } from './buildings.ts';

const PLACES_WITHOUT_SHOPS = [
  [1860.6, 1045.2],
  [-226.4, 1591.4],
];

const PLACES_WITH_STYLE = [
  [1860.6, 1045.2, 4],
  [3874.8, -1601.2, 4],
  [302, 1390.6, 11],
  [332.6, 1300.4, 11],
  [315.2, 1385.2, 11],
  [322.4, 1467.4, 11],
  [-132.8, 1513.8, 11],
  [-71.8, 1559.4, 11],
  [-2666.6, 4558.8, 6],
];

const AVENUES_WITH_OLD_HOUSES: [street: string, minX: number, minY: number, maxX: number, maxY: number, minHeight: number][] = [
  ['Московский проспект', 30, -10100, 420, -3400, 14],
  ['проспект Стачек', -3450, -8200, -2900, -6900, 14],
  ['Ивановская улица', 6500, -7520, 7300, -7000, 14],
  ['Среднеохтинский проспект', 5350, 500, 5600, 2300, 14],
];

/** зовёт apply для домов, чей контур начинается в этой точке */
const forBuildingAt = (buildings: Buildings, x: number, y: number, apply: (building: number) => void) => {
  for (let building = 0; building < buildings.count; building++) {
    const firstPoint = buildings.ring[buildings.firstRing[building]];
    if (Math.abs(buildings.pointX[firstPoint] - x) < 0.3 && Math.abs(buildings.pointY[firstPoint] - y) < 0.3) {
      apply(building);
    }
  }
};

/** дома без стен: верх опущен до основания */
export const flattenRoofBases = (buildings: Buildings) => {
  const roofBaseMask = new Uint8Array(4096);

  for (const spot of roofBaseBuildings) {
    roofBaseMask[Math.floor(spot[1] - 0.3) & 4095] = roofBaseMask[Math.floor(spot[1] + 0.3) & 4095] = 1;
  }
  for (let building = 0; building < buildings.count; building++) {
    const firstPoint = buildings.ring[buildings.firstRing[building]];
    const x = buildings.pointX[firstPoint];
    const y = buildings.pointY[firstPoint];
    if (
      roofBaseMask[Math.floor(y) & 4095] &&
      roofBaseBuildings.some(
        (spot) =>
          Math.abs(spot[0] - x) < 0.3 && Math.abs(spot[1] - y) < 0.3 && (spot[2] && (buildings.baseHeightQuarters[building] = spot[2]), 1),
      )
    ) {
      buildings.heightQuarters[building] = buildings.baseHeightQuarters[building];
    }
  }
};

/** дома без магазинов и дома с заданным видом фасада */
export const fixShopsAndStyles = (buildings: Buildings) => {
  buildings.noShops = new Uint8Array(buildings.count);
  for (const [x, y] of [...paintedBuildings[0].slice(1), ...PLACES_WITHOUT_SHOPS]) {
    forBuildingAt(buildings, x, y, (building: number) => (buildings.noShops[building] = 1));
  }
  for (const [x, y, style] of PLACES_WITH_STYLE) {
    forBuildingAt(buildings, x, y, (building: number) => (buildings.style[building] = style));
  }
};

/** дома, покрашенные в свой цвет: цвет добавляется в палитру */
export const paintBuildings = ({ buildings, palette }: Pick<City, 'buildings' | 'palette'>) => {
  for (const [color, ...spots] of paintedBuildings) {
    palette.push(color);
    for (const [x, y] of spots) {
      forBuildingAt(buildings, x, y, (building: number) => (buildings.wallColorIndex[building] = palette.length));
    }
  }
};

/** правит один дом по записи: цвет, высота, вид, крыша */
const applyOverride = ({ buildings, palette }: Pick<City, 'buildings' | 'palette'>, building: number, override: BuildingOverride) => {
  const [, , wallColor, heightFix, style, roofColor, isFlatRoof, hasNoRoofDetails] = override;
  const paletteIndex = (color: number[]) => {
    const found = palette.findIndex((entry) => entry[0] == color[0] && entry[1] == color[1] && entry[2] == color[2]);
    return found < 0 ? palette.push(color) : found + 1;
  };
  if (wallColor) {
    buildings.wallColorIndex[building] = paletteIndex(wallColor);
  }
  if (roofColor) {
    buildings.roofColorIndex[building] = paletteIndex(roofColor);
  }
  if (heightFix) {
    buildings.heightQuarters[building] = heightFix < 0 ? buildings.baseHeightQuarters[building] : heightFix * 4;
  }
  if (style! >= 0) {
    buildings.style[building] = style!;
  }
  if (style == 6) {
    buildings.noShops[building] = 1;
  }
  if (hasNoRoofDetails) {
    buildings.flags[building] |= buildings.noShops[building] = 1;
  }
  if (isFlatRoof) {
    buildings.roofShape[building] = buildings.roofHeightQuarters[building] = 0;
  }
};

/** ручные правки отдельных домов */
export const applyBuildingOverrides = (city: City) => {
  const { buildings } = city;
  const overrides = new Map<number, BuildingOverride>();
  const xMask = new Uint8Array(4096);
  const spotKey = (x: number, y: number) => Math.round(x * 5) * 65536 + Math.round(y * 5);
  for (const override of buildingOverrides) {
    overrides.set(spotKey(override[0], override[1]), override);
    xMask[Math.round(override[0] * 5) & 4095] = 1;
  }
  for (let building = 0; building < buildings.count; building++) {
    const firstPoint = buildings.ring[buildings.firstRing[building]];
    const x = buildings.pointX[firstPoint];
    if (!xMask[Math.round(x * 5) & 4095]) {
      continue;
    }
    const override = overrides.get(spotKey(x, buildings.pointY[firstPoint]));
    if (!override) {
      continue;
    }
    applyOverride(city, building, override);
  }
};

/** высокие дома вдоль этих проспектов получают вид фасада старых домов */
export const restyleAvenueHouses = ({ buildings, names }: Pick<City, 'buildings' | 'names'>) => {
  for (const [streetName, minX, minY, maxX, maxY, minHeight] of AVENUES_WITH_OLD_HOUSES) {
    const streetId = names.indexOf(streetName) + 1;
    for (let building = 0; building < buildings.count; building++) {
      if (
        streetId &&
        buildings.street[building] == streetId &&
        buildings.style[building] == 2 &&
        buildings.heightQuarters[building] >= minHeight * 4 &&
        buildings.heightQuarters[building] < 120
      ) {
        const firstPoint = buildings.ring[buildings.firstRing[building]];
        const x = buildings.pointX[firstPoint];
        const y = buildings.pointY[firstPoint];
        if (x > minX && x < maxX && y > minY && y < maxY) {
          buildings.style[building] = 1;
        }
      }
    }
  }
};

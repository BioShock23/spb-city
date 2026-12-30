import { getHills, heightOfLevel, hillAt, levelFor } from '../../shared/city/hills.ts';
import { workerCityState } from '../tiles/worker-city.ts';

/** Дом стоит ровно: вся его геометрия поднимается на одну ступень, а не идёт по склону. */

let standing = 0;

/** Ступень дома: высота земли, средняя по углам. */
const levelOf = (building: number) => {
  const { firstRing, ring, pointX, pointY } = workerCityState.workerCity.buildings;
  const from = ring[firstRing[building]!]!;
  const to = ring[firstRing[building]! + 1]!;
  let sum = 0;
  for (let i = from; i < to; i++) sum += hillAt(pointX[i]!, pointY[i]!);
  return levelFor(sum / (to - from));
};

/** Дальше строится этот дом; null: снова то, что идёт по земле. */
export const standOn = (building: number | null) => {
  standing = building === null || !getHills() ? 0 : levelOf(building);
};

/** Дальше строится дом, ступень которого уже известна. */
export const standOnLevel = (level: number) => {
  standing = level;
};

export const currentLevel = () => standing;

/** Насколько поднять предмет на доме, если шейдер поставит его на землю под ним. */
export const liftOnHouse = (x: number, y: number) => (standing ? heightOfLevel(standing) - hillAt(x, y) : 0);

/** Номер дома в стене. С рельефом старший байт занят ступенью. */
export const wallNumber = (building: number) => (standing ? standing * 256 + (building & 255) : building & 65535);

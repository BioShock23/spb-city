import { clamp } from '../../../shared/math/scalar.ts';
import type { Space } from '../space.ts';

const SILENT_HEIGHT = 250;
/** даже вдали от дорог слышно, что вокруг город, а на площади кто-то гуляет */
const FAR_CITY = 0.22;
const STROLLERS = 0.4;

/**
 * Какой фон слышен в этом месте, громкость каждой записи от 0 до 1.
 * water, green, road: сколько вокруг воды, деревьев и дороги; speed: своя скорость в полёте и на катере, м/с; space: на что похоже место, см. space.ts.
 */
/** что вокруг игрока: доли воды, зелени и дорог, погода, высота и скорость */
export interface SoundPlace {
  water?: number;
  green?: number;
  road?: number;
  rain?: number;
  winter?: boolean;
  night?: boolean;
  height?: number;
  speed?: number;
  space: Space;
}

export const bedLevels = ({ water = 0, green = 0, road = 0, rain = 0, winter = false, night = false, height = 0, speed = 0, space }: SoundPlace) => {
  const low = 1 - clamp(height / SILENT_HEIGHT, 0, 1);
  const enclosed = space.yard;
  const busy = road * (1 - 0.85 * enclosed) * (night ? 0.35 : 1);
  const asleep = winter || night || rain > 0.4;
  return {
    avenue: low * Math.max(busy, FAR_CITY * (1 - enclosed)) * (winter ? 0.75 : 1),
    people: asleep ? 0 : low * (1 - water * 0.7) * Math.max(busy * (0.35 + 0.65 * space.street), STROLLERS * (1 - enclosed) * (1 - green)),
    yard: night || rain > 0.4 ? 0 : low * enclosed * (winter ? 0.4 : 1),
    quay: winter ? 0 : low * clamp(water * 1.4 - 0.2, 0, 1),
    park: asleep ? 0 : low * clamp(green * 1.5 - 0.3, 0, 1) * (1 - 0.6 * road),
    rain: rain * (0.35 + 0.65 * low) * (space.hall ? 0 : 1),
    wind: space.hall ? 0 : clamp(Math.max(height / 90, rain * 0.35, winter ? 0.3 * space.open : 0.12 * water, speed / 45), 0, 1),
    night: night ? low * (1 - 0.6 * busy) * (winter ? 0.6 : 1) : 0,
  };
};

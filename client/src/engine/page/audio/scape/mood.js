import { clamp } from '../../../shared/math/scalar.js';

const SILENT_HEIGHT = 250;

/**
 * Какой фон слышен в этом месте, громкость каждой записи от 0 до 1.
 * water, green, road: сколько вокруг воды, деревьев и дороги; space: на что похоже место, см. space.js.
 */
export const bedLevels = ({ water = 0, green = 0, road = 0, rain = 0, winter = false, night = false, height = 0, space }) => {
  const low = 1 - clamp(height / SILENT_HEIGHT, 0, 1);
  const enclosed = space.yard;
  const busy = road * (1 - 0.85 * enclosed) * (night ? 0.35 : 1);
  const asleep = winter || night || rain > 0.4;
  return {
    avenue: low * busy * (winter ? 0.75 : 1),
    people: asleep ? 0 : low * busy * (1 - water * 0.7) * (0.35 + 0.65 * space.street),
    yard: night || rain > 0.4 ? 0 : low * enclosed * (winter ? 0.4 : 1),
    quay: winter ? 0 : low * clamp(water * 1.4 - 0.2, 0, 1),
    park: asleep ? 0 : low * clamp(green * 1.5 - 0.3, 0, 1) * (1 - 0.6 * road),
    night: night ? low * (1 - 0.6 * busy) * (winter ? 0.6 : 1) : 0,
  };
};

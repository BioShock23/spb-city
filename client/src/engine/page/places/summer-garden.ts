import { vectorLength } from '../../shared/math/vector-length.ts';
import { SUMMER_GARDEN_TRELLIS_DATA, decodeDeltaPaths } from '../../shared/places/summer-garden.ts';

const SUMMER_GARDEN_TRELLISES = decodeDeltaPaths(SUMMER_GARDEN_TRELLIS_DATA);

export function forEachTrellisSection(emit: (x: number, y: number, angle: number, height: number) => void) {
  for (const path of SUMMER_GARDEN_TRELLISES) {
    for (let i = 0; i < path.length - 2; i += 2) {
      const dx = path[i + 2] - path[i];
      const dy = path[i + 3] - path[i + 1];
      const lengthM = vectorLength(dx, dy);
      if (lengthM < 0.3) {
        continue;
      }
      const sections = Math.max(1, Math.round(lengthM / 1.2));
      const angle = Math.atan2(dy, dx);
      const height = (path[i + 1] + path[i + 3]) / 2 > 640 ? 2.25 : 1.05;
      for (let j = 0; j < sections; j++) {
        const t = (j + 0.5) / sections;
        emit(path[i] + dx * t, path[i + 1] + dy * t, angle, height);
      }
    }
  }
}

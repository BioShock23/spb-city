import { createLiveCat } from './population.ts';
import type { LiveCats } from './population.ts';

/** кот на крыше: сидит там, где игрок вышел наверх */
export function placeRoofCat(liveCats: LiveCats, roofSpot: number[] | null | false) {
  const roofCat = liveCats.get('roof');
  if (roofSpot) {
    if (!roofCat || roofCat.x != roofSpot[0] || roofCat.y != roofSpot[1]) {
      liveCats.set(
        'roof',
        createLiveCat({
          x: roofSpot[0],
          y: roofSpot[1],
          z: roofSpot[2] - 0.02,
          yaw: roofSpot[0] % 6,
          kind: 'sit',
          coat: [1, 0, 2, 4, 3, 5][Math.abs((roofSpot[0] + roofSpot[1]) | 0) % 6],
          seed: 0.4,
          scale: 1.2,
        }),
      );
    }
  } else if (roofCat) {
    liveCats.delete('roof');
  }
}

import { vectorLength } from '../../shared/math/vector-length.ts';
import type { Fountain } from '../../shared/city/fountains.ts';

const RADIANS_PER_DEGREE = Math.PI / 180;

/** точки струй одного фонтана: место, размер, вид */
export const fountainJets = (fountain: Fountain) => {
  if (fountain.w) {
    const jets = [];
    const jetsPerRow = Math.round(fountain.basinLength! / (fountain.w > 1 ? 3 : 4));
    for (let row = 0; row < fountain.w; row++) {
      for (let i = 0; i < jetsPerRow; i++) {
        const along = ((i + 0.5) / jetsPerRow - 0.5) * (fountain.basinLength! - 3);
        const across = fountain.w > 1 ? (row - 0.5) * (fountain.basinWidth! - 6) : 0;
        jets.push([
          fountain.x + along * fountain.cosYaw! - across * fountain.sinYaw!,
          fountain.y + along * fountain.sinYaw! + across * fountain.cosYaw!,
          fountain.w > 1 ? 4 : 2.4,
          1,
        ]);
      }
    }
    return jets;
  }
  if (fountain.g) {
    return [[fountain.x, fountain.y, fountain.r, 0]];
  }
  if (!fountain.outline) {
    return fountain.r > 1.6 ? [[fountain.x, fountain.y, fountain.r, 0]] : [[fountain.x, fountain.y, -2, 1]];
  }
  const { outline, r: radius } = fountain;
  const innerJets = [];
  const spacing = Math.max(1.5, radius * 0.42);
  const isLarge = radius > 12;
  for (let dx = -radius; dx <= radius; dx += spacing) {
    for (let dy = -radius; dy <= radius; dy += spacing) {
      let isInside = false;
      let edgeDistance = 9;
      for (let i = 0, j = outline.length - 1; i < outline.length; j = i++) {
        const [cornerX, cornerY] = outline[i];
        const [otherX, otherY] = outline[j];
        if (cornerY > dy != otherY > dy && dx < ((otherX - cornerX) * (dy - cornerY)) / (otherY - cornerY) + cornerX) {
          isInside = !isInside;
        }
        const t = Math.min(
          1,
          Math.max(
            0,
            ((dx - cornerX) * (otherX - cornerX) + (dy - cornerY) * (otherY - cornerY)) /
              ((otherX - cornerX) ** 2 + (otherY - cornerY) ** 2 || 1),
          ),
        );
        edgeDistance = Math.min(edgeDistance, vectorLength(cornerX + (otherX - cornerX) * t - dx, cornerY + (otherY - cornerY) * t - dy));
      }
      if (isInside && edgeDistance > 0.55) {
        innerJets.push([fountain.x + dx, fountain.y + dy, isLarge ? 1 : 2.4, 1]);
      }
    }
  }
  return innerJets.length ? innerJets : [[fountain.x, fountain.y, 0, 1]];
};

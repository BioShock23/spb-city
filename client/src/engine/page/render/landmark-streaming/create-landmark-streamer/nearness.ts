import { vectorLength } from '../../../../shared/math/vector-length.ts';
import type { LandmarkEntry } from '../create-landmark-streamer.ts';
import type { Player } from '../../../player/placement.ts';

export const groundDistanceToBox = (box: number[], x: number, y: number) => vectorLength(Math.max(0, box[0] - x, x - box[1]), Math.max(0, box[4] + y, -y - box[5]));

/** расстояние до прямоугольника из списка дальних кварталов */
export const distanceToRect = (rect: number[], x: number, y: number) => vectorLength(Math.max(0, rect[0] - x, x - rect[1]), Math.max(0, rect[2] + y, -y - rect[3]));

/** круг, в который попадают все памятники запроса, с запасом 250 метров */
export const boundingCircle = (batch: LandmarkEntry[]) => {
  let minX = 1000000000;
  let maxX = -1000000000;
  let minY = 1000000000;
  let maxY = -1000000000;
  for (const { b: box } of batch) {
    minX = Math.min(minX, box[0]);
    maxX = Math.max(maxX, box[1]);
    minY = Math.min(minY, -box[5]);
    maxY = Math.max(maxY, -box[4]);
  }
  return [(minX + maxX) / 2, (minY + maxY) / 2, vectorLength(maxX - minX, maxY - minY) / 2 + 250];
};

/** близость памятников к игроку или к месту, куда он сейчас переместится */
export type Nearness = ReturnType<typeof createNearness>;

export function createNearness({ player }: { player: Player }) {
  /** место будущего перемещения: x, y, радиус подробных моделей */
  const aim = { point: null as number[] | null };
  const distanceTo = (entry: LandmarkEntry) => {
    const box = entry.b;
    const distance = vectorLength(
      Math.max(0, box[0] - player.x, player.x - box[1]),
      Math.max(0, box[2] - player.eyeHeight, player.eyeHeight - box[3]),
      Math.max(0, box[4] + player.y, -player.y - box[5]),
    );
    return aim.point ? Math.min(distance, groundDistanceToBox(box, aim.point[0], aim.point[1])) : distance;
  };
  const behindPenalty = (entry: LandmarkEntry) => {
    if (aim.point) {
      return 0;
    }
    const box = entry.b;
    const dx = (box[0] + box[1]) / 2 - player.x;
    const dy = -(box[4] + box[5]) / 2 - player.y;
    return dx * Math.sin(player.yaw) + dy * Math.cos(player.yaw) < -20 ? 150 : 0;
  };
  const isRectNear = (rect: number[], radius: number) =>
    distanceToRect(rect, player.x, player.y) < radius || (aim.point && distanceToRect(rect, aim.point[0], aim.point[1]) < radius);
  let lastPose: number[] | null = null;
  let velocityX = 0;
  let velocityY = 0;
  /** расстояние через 4 секунды при нынешней скорости или сейчас, если оно меньше */
  const soonDistance = (entry: LandmarkEntry) =>
    Math.min(distanceTo(entry), groundDistanceToBox(entry.b, player.x + velocityX * 4, player.y + velocityY * 4));
  const trackVelocity = (now: number) => {
    if (!(lastPose && now - lastPose[2] < 150)) {
      if (lastPose) {
        const seconds = (now - lastPose[2]) / 1000;
        const dx = player.x - lastPose[0];
        const dy = player.y - lastPose[1];
        const hasJumped = vectorLength(dx, dy) > 120 * Math.max(1, seconds);
        velocityX = hasJumped || seconds > 3 ? 0 : dx / seconds;
        velocityY = hasJumped || seconds > 3 ? 0 : dy / seconds;
      }
      lastPose = [player.x, player.y, now];
    }
  };
  return { aim, distanceTo, behindPenalty, isRectNear, soonDistance, trackVelocity };
}

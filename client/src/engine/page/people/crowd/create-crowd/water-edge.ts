import { pickAt } from '../../../../shared/people/crowd.ts';
import { pedestrianTypeByName } from '../kit.ts';
import type { IsWalkable, Walker } from '../../walkers/kit.ts';

/** ставит человека у воды: рыбак или зевака, 1: встал */
export function placeAtWaterEdge(person: Walker, dirX: number, dirY: number, isWater: IsWalkable, random: () => number) {
  if (random() > 0.3) {
    return;
  }
  let distance = 0.6;
  for (; distance < 5.5 && !isWater(person.x + dirX * distance, person.y + dirY * distance);) {
    distance += 0.3;
  }
  if (distance >= 5.5) {
    return;
  }
  const heading = Math.atan2(dirX, dirY);
  const advance = Math.max(0, distance - 1.35);
  const isFisher = random() < 0.4;
  person.x += dirX * advance;
  person.y += dirY * advance;
  person.yaw = heading + (random() - 0.5) * 0.5;
  person.speed = person.walkSpeed = 0;
  person.isSpeedScaled = 1;
  person.isStationary = 1;
  if (isFisher) {
    person.typeIndex = pedestrianTypeByName.fisher;
  } else {
    person.typeIndex = pickAt(
      [
        pedestrianTypeByName.tourist,
        pedestrianTypeByName.student,
        pedestrianTypeByName.guy,
        pedestrianTypeByName.lady,
        pedestrianTypeByName.dress,
      ],
      random(),
    );
  }
  person.act = {
    clip: isFisher ? 'fish' : pickAt(['photo', 's', 'sPhone', 'up'], random()),
    endsAt: 1000000000,
  };
  return 1;
}

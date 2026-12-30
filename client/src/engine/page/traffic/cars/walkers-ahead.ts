import { createCrosswalkIndex } from './crosswalks.ts';
import type { TrafficWorld } from '../cars.ts';

const { sin, cos } = Math;

/** пятое число записи: кто это. У идущего по дороге его нет */
const PLAYER_WALKER = 1;

export const WAITING_WALKER = 2;

export const BYSTANDER = 3;

/** собирает людей, которых машине нельзя задеть: x, y, скорость по осям, высота, кто это */
export function createWalkerCollector(world: TrafficWorld) {
  const { player } = world;
  const isNearCrosswalk = createCrosswalkIndex(world.city);
  return (walkers: number[][], bystanders: number[][]) => {
    for (const man of world.people) {
      if (man.isOnRoad) {
        const record = man.walkerRecord || (man.walkerRecord = [0, 0, 0, 0, 0]);
        record[0] = man.x;
        record[1] = man.y;
        record[2] = sin(man.yaw || 0) * man.speed;
        record[3] = cos(man.yaw || 0) * man.speed;
        record[4] = man.z || 0;
        walkers.push(record);
      } else if (man.waitTime! > 0.5) {
        const hx = sin(man.yaw || 0);
        const hy = cos(man.yaw || 0);
        if (man.crosswalkCheckX !== man.x) {
          man.crosswalkCheckX = man.x;
          man.isNearCrosswalk = isNearCrosswalk(man.x + hx * 4, man.y + hy * 4);
        }
        if (man.isNearCrosswalk) {
          for (const distance of [2.4, 4.8, 7.2]) {
            walkers.push([man.x + hx * distance, man.y + hy * distance, 0, 0, man.z || 0, WAITING_WALKER]);
          }
        }
      } else {
        const record = man.bystanderRecord || (man.bystanderRecord = [0, 0, 0, 0, 0, BYSTANDER]);
        record[0] = man.x;
        record[1] = man.y;
        record[6] = man.z || 0;
        bystanders.push(record);
      }
    }
    const crowd = world.tramPassengers();
    if (crowd) {
      for (const person of crowd.people) {
        if (person.tripState == 'go' || person.tripState == 'off') {
          walkers.push([person.x, person.y, 0, 0, person.z || 0]);
        }
      }
    }
    if (world.isPlayerWalking()) {
      walkers.push([player.x, player.y, 0, 0, (player.g || 0) - 0.15, PLAYER_WALKER]);
    }
  };
}

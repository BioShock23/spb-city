import { createCrosswalkIndex } from './crosswalks.js';

const { sin, cos } = Math;

/** пятое число записи: кто это. У идущего по дороге его нет */
export const PLAYER_WALKER = 1;

export const WAITING_WALKER = 2;

export const BYSTANDER = 3;

/** собирает людей, которых машине нельзя задеть: x, y, скорость по осям, высота, кто это */
export function createWalkerCollector(world) {
  const { player } = world;
  const isNearCrosswalk = createCrosswalkIndex(world.city);
  return (walkers, bystanders) => {
    for (const man of world.people) {
      if (man.or) {
        const record = man.pr_ || (man.pr_ = [0, 0, 0, 0, 0]);
        record[0] = man.x;
        record[1] = man.y;
        record[2] = sin(man.yaw || 0) * man.v;
        record[3] = cos(man.yaw || 0) * man.v;
        record[4] = man.z || 0;
        walkers.push(record);
      } else if (man.wt > 0.5) {
        const hx = sin(man.yaw || 0);
        const hy = cos(man.yaw || 0);
        if (man.zx !== man.x) {
          man.zx = man.x;
          man.zz = isNearCrosswalk(man.x + hx * 4, man.y + hy * 4);
        }
        if (man.zz) {
          for (const distance of [2.4, 4.8, 7.2]) {
            walkers.push([man.x + hx * distance, man.y + hy * distance, 0, 0, man.z || 0, WAITING_WALKER]);
          }
        }
      } else {
        const record = man.pq_ || (man.pq_ = [0, 0, 0, 0, 0, BYSTANDER]);
        record[0] = man.x;
        record[1] = man.y;
        record[6] = man.z || 0;
        bystanders.push(record);
      }
    }
    const crowd = world.tramPassengers();
    if (crowd) {
      for (const person of crowd.TP) {
        if (person.st == 'go' || person.st == 'off') {
          walkers.push([person.x, person.y, 0, 0, person.z || 0]);
        }
      }
    }
    if (world.isPlayerWalking()) {
      walkers.push([player.x, player.y, 0, 0, (player.g || 0) - 0.15, PLAYER_WALKER]);
    }
  };
}

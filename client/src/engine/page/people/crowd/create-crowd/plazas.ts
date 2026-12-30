import { vectorLength } from '../../../../shared/math/vector-length.ts';
import { lerp } from '../../../../shared/math/scalar.ts';
import { pedestrianTypeByName } from '../kit.ts';
import { followLeader, makeCompanions } from './companions.ts';
import { wrapAngle } from './reactions.ts';
import type { Flag } from '../../../../shared/math/scalar.ts';
import type { CrowdPerson, IsWalkable, Walker } from '../../walkers/kit.ts';
import type { CrowdViewer, Dodge } from './reactions.ts';

/** площадь: углы, число людей и сами гуляющие */
type PlazaArea = number[] & { residents: Residents };

type Residents = Walker[] & { warm?: Flag };

interface PlazaTools {
  player: CrowdViewer;
  getTime: () => number;
  dodge?: Dodge;
  updatePerson: (person: CrowdPerson, dt: number) => void;
  random: () => number;
}

/** гуляющие по площадям: Дворцовая и ещё две */
export function createPlazas({ player, getTime, dodge, updatePerson, random }: PlazaTools) {
  /** углы площади и сколько на ней людей */
  const plazaAreas = [
    [-75, -100, 125, 80, 40],
    [490, -520, 560, -478, 9],
    [-478, 488, -418, 560, 12],
  ] as unknown[] as PlazaArea[];
  const pickSpot = (area: PlazaArea, isWalkable: IsWalkable) => {
    const isNearPlayer = random() < 0.6;
    for (let i = 0; i < 9; i++) {
      let x = lerp(area[0], area[2], random());
      let y = lerp(area[1], area[3], random());
      if (isNearPlayer) {
        const distance = 8 + random() * 42;
        const angle = (random() - 0.5) * 1.5;
        const heading = player.yaw + angle;
        if (
          (distance < 27 && Math.abs(angle) < 0.24) ||
          ((x = player.x + Math.sin(heading) * distance),
          (y = player.y + Math.cos(heading) * distance),
          x < area[0] || x > area[2] || y < area[1] || y > area[3])
        ) {
          continue;
        }
      }
      if (isWalkable(x, y)) {
        return [x, y];
      }
    }
  };
  /** приводит новых людей, чаще туда, где игрок их увидит, но не прямо перед ним */
  const fillPlaza = (area: PlazaArea, density: number, isWalkable: IsWalkable) => {
    const { residents } = area;
    const wanted = Math.round(area[4] * Math.min(2, density));
    for (let attempts = residents.warm ? 1 : 2; residents.length < wanted && attempts--;) {
      const spot = pickSpot(area, isWalkable);
      if (
        !spot ||
        (!residents.warm &&
          vectorLength(spot[0] - player.x, spot[1] - player.y) < 27 &&
          Math.abs(wrapAngle(Math.atan2(spot[0] - player.x, spot[1] - player.y) - player.yaw)) < 0.24) ||
        vectorLength(spot[0] - player.x, spot[1] - player.y) <
          (residents.warm ? ((spot[0] - player.x) * Math.sin(player.yaw) + (spot[1] - player.y) * Math.cos(player.yaw) < 0 ? 14 : 75) : 4)
      ) {
        continue;
      }
      const walker = ({
        x: spot[0],
        y: spot[1],
        z: 0,
        seed: random(),
        heightScale: 0.92 + random() * 0.14,
        speed: 0,
        yaw: random() * 6.28,
        r: 0,
      } as unknown) as Walker;
      walker.walkSpeed = 0.8 + random() * 0.5;
      if (random() < 0.3) {
        walker.typeIndex = pedestrianTypeByName.tourist;
      }
      residents.push(walker, ...makeCompanions(walker, random));
    }
    if (residents.length >= wanted) {
      residents.warm = 1;
    }
    if (residents.length > wanted + 4) {
      residents[0].isRemoved = 1;
      residents.shift();
    }
  };
  const chooseTarget = (walker: Walker, area: PlazaArea, cx: number, cy: number, isWalkable: IsWalkable) => {
    const spot = pickSpot(area, isWalkable);
    if (spot) {
      walker.targetX = spot[0];
      walker.targetY = spot[1];
      walker.no = 0;
      if (random() < 0.35 && !walker.act) {
        walker.act = {
          clip: random() < 0.5 ? 'photo' : 'up',
          endsAt: getTime() + 3 + random() * 6,
          yaw: Math.atan2(cx - walker.x, cy - walker.y),
        };
      }
    }
  };
  const walkToTarget = (walker: Walker, dt: number, isWalkable: IsWalkable) => {
    let heading = Math.atan2(walker.targetX! - walker.x, walker.targetY! - walker.y);
    if (walker.act) {
      if (walker.act.yaw !== undefined) {
        walker.yaw += wrapAngle(walker.act.yaw - walker.yaw) * Math.min(1, dt * 4);
      }
    } else {
      const dx = walker.x - player.x;
      const dy = walker.y - player.y;
      const distance = vectorLength(dx, dy);
      if (distance < 2.2 && distance > 0.01 && player.eyeHeight < 6) {
        heading += 0.9 * Math.sign(Math.sin(Math.atan2(dx, dy) - heading) || 1);
      }
      walker.yaw += wrapAngle(heading - walker.yaw) * Math.min(1, dt * 2.5);
      const nextX = walker.x + Math.sin(walker.yaw) * walker.walkSpeed * dt;
      const nextY = walker.y + Math.cos(walker.yaw) * walker.walkSpeed * dt;
      if (isWalkable(nextX, nextY)) {
        walker.x = nextX;
        walker.y = nextY;
        walker.no = Math.max(0, (walker.no || 0) - dt * 0.5);
      } else {
        walker.no = (walker.no || 0) + dt;
        walker.yaw += dt * 1.6;
      }
    }
    if (walker.shoveX && isWalkable(walker.x + walker.shoveStepX!, walker.y + walker.shoveStepY!)) {
      walker.x += walker.shoveStepX!;
      walker.y += walker.shoveStepY!;
    }
  };
  const reactAndDodge = (walker: Walker, dt: number) => {
    updatePerson(walker, dt);
    if (dodge) {
      dodge(walker, 0, dt);
    }
  };
  const moveResidents = (area: PlazaArea, cx: number, cy: number, dt: number, isWalkable: IsWalkable) => {
    const { residents } = area;
    for (let i = residents.length - 1; i >= 0; i--) {
      const walker = residents[i];
      if (walker.leader) {
        if (walker.leader.isRemoved) {
          residents.splice(i, 1);
        } else {
          followLeader(walker, dt, isWalkable);
          reactAndDodge(walker, dt);
        }
        continue;
      }
      reactAndDodge(walker, dt);
      if (!walker.targetX || vectorLength(walker.targetX - walker.x, walker.targetY! - walker.y) < 1.5 || walker.no! > 1.2) {
        chooseTarget(walker, area, cx, cy, isWalkable);
      } else {
        walkToTarget(walker, dt, isWalkable);
      }
    }
  };
  return function populatePlazas(dt: number, density: number, isWalkable: IsWalkable) {
    const visible = [];
    for (const area of plazaAreas) {
      const cx = (area[0] + area[2]) / 2;
      const cy = (area[1] + area[3]) / 2;
      const residents = area.residents || (area.residents = []);
      const areaRadius = vectorLength(area[2] - area[0], area[3] - area[1]) / 2;
      if (vectorLength(player.x - cx, player.y - cy) > areaRadius + 110 || player.eyeHeight > 90) {
        residents.length = 0;
        continue;
      }
      fillPlaza(area, density, isWalkable);
      moveResidents(area, cx, cy, dt, isWalkable);
      visible.push(...residents);
    }
    return visible;
  };
}

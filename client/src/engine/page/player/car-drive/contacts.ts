import { clamp } from '../../../shared/math/scalar.ts';

const MAX_WALLS = 900;
const MAX_OBSTACLES = 220;
export const MAX_SOLID_DOTS = 1500;

/** в кого упёрлись: стоящая или едущая машина, место на стоянке */
export interface ObstacleOwner {
  x?: number;
  speed?: number;
  isJolted?: number;
  cell?: unknown;
  body?: unknown;
}

export type Contacts = ReturnType<typeof createContacts>;

/** препятствия вокруг машины и итог последнего выталкивания; массивы общие на все кадры */
export const createContacts = () => ({
  // стена: x1, y1, x2, y2
  wallSegments: new Float64Array(4 * MAX_WALLS),
  // препятствие: x, y, sin и cos курса, полудлина, полуширина (0 у круглого), вид
  obstacles: new Float64Array(8 * MAX_OBSTACLES),
  obstacleOwners: Array(MAX_OBSTACLES).fill(null) as (ObstacleOwner | null)[],
  solidDots: new Float64Array(2 * MAX_SOLID_DOTS),
  wallCount: 0,
  obstacleCount: 0,
  dotCount: 0,
  pushX: -0,
  pushY: -0,
  // 0 свободно, 1 неподвижное, 2 машина
  hitKind: 0,
  hitOwner: null as ObstacleOwner | null,
});

export const areWallsFull = (contacts: Contacts) => contacts.wallCount >= MAX_WALLS;

export function addWall(contacts: Contacts, wall: number[]) {
  const offset = contacts.wallCount++ * 4;
  contacts.wallSegments[offset] = wall[0];
  contacts.wallSegments[offset + 1] = wall[1];
  contacts.wallSegments[offset + 2] = wall[2];
  contacts.wallSegments[offset + 3] = wall[3];
}

export function addObstacle(contacts: Contacts, x: number, y: number, heading: number, halfLength: number, halfWidth: number, obstacleKind: number, owner: ObstacleOwner | null = null) {
  if (contacts.obstacleCount >= MAX_OBSTACLES) {
    return;
  }
  const offset = contacts.obstacleCount++ * 8;
  contacts.obstacles[offset] = x;
  contacts.obstacles[offset + 1] = y;
  contacts.obstacles[offset + 2] = Math.sin(heading);
  contacts.obstacles[offset + 3] = Math.cos(heading);
  contacts.obstacles[offset + 4] = halfLength;
  contacts.obstacles[offset + 5] = halfWidth;
  contacts.obstacles[offset + 6] = obstacleKind;
  contacts.obstacleOwners[contacts.obstacleCount - 1] = owner;
}

/** выталкивает круг из стен, точек и препятствий в два прохода; сдвиг остаётся в contacts */
export function pushCircleOut(contacts: Contacts, x: number, y: number, radius: number) {
  const { wallSegments, obstacles, obstacleOwners, solidDots, wallCount, obstacleCount, dotCount } = contacts;
  const startX = x;
  const startY = y;
  contacts.hitKind = 0;
  for (let pass = 0; pass < 2; pass++) {
    let isPushed = false;
    for (let i = 0; i < wallCount; i++) {
      const offset = i * 4;
      const ax = wallSegments[offset];
      const ay = wallSegments[offset + 1];
      const dx = wallSegments[offset + 2] - ax;
      const dy = wallSegments[offset + 3] - ay;
      const t = clamp(((x - ax) * dx + (y - ay) * dy) / (dx * dx + dy * dy + 1e-9), 0, 1);
      const awayX = x - ax - dx * t;
      const awayY = y - ay - dy * t;
      const distance = Math.sqrt(awayX * awayX + awayY * awayY);
      if (distance < radius && distance > 0.000001) {
        x += (awayX / distance) * (radius - distance);
        y += (awayY / distance) * (radius - distance);
        isPushed = true;
        contacts.hitKind = 1;
      }
    }
    {
      const dotReach = radius + 0.1;
      for (let n = 0, offset = 0; n < dotCount; n++, offset += 2) {
        const dx = x - solidDots[offset];
        const dy = y - solidDots[offset + 1];
        if (dx > dotReach || dx < -dotReach || dy > dotReach || dy < -dotReach) {
          continue;
        }
        const distance = Math.sqrt(dx * dx + dy * dy);
        if (distance < dotReach && distance > 0.000001) {
          x += (dx / distance) * (dotReach - distance);
          y += (dy / distance) * (dotReach - distance);
          isPushed = true;
          contacts.hitKind = 1;
        }
      }
    }
    for (let i = 0; i < obstacleCount; i++) {
      const offset = i * 8;
      const dx = x - obstacles[offset];
      const dy = y - obstacles[offset + 1];
      const halfLength = obstacles[offset + 4];
      const halfWidth = obstacles[offset + 5];
      if (Math.abs(dx) > halfLength + halfWidth + radius || Math.abs(dy) > halfLength + halfWidth + radius) {
        continue;
      }
      if (!halfWidth) {
        const distance = Math.sqrt(dx * dx + dy * dy);
        if (distance < radius + halfLength && distance > 0.000001) {
          x += (dx / distance) * (radius + halfLength - distance);
          y += (dy / distance) * (radius + halfLength - distance);
          isPushed = true;
          contacts.hitKind = 1;
        }
        continue;
      }
      const sinHeading = obstacles[offset + 2];
      const cosHeading = obstacles[offset + 3];
      const along = dx * sinHeading + dy * cosHeading;
      const across = dx * cosHeading - dy * sinHeading;
      const nearAlong = clamp(along, -halfLength, halfLength);
      const nearAcross = clamp(across, -halfWidth, halfWidth);
      let awayX = along - nearAlong;
      let awayY = across - nearAcross;
      const distance = Math.sqrt(awayX * awayX + awayY * awayY);
      if (!(distance >= radius)) {
        if (distance > 0.000001) {
          awayX *= (radius - distance) / distance;
          awayY *= (radius - distance) / distance;
        } else if (halfWidth - Math.abs(across) < halfLength - Math.abs(along)) {
          awayX = 0;
          awayY = (across < 0 ? -1 : 1) * (halfWidth - Math.abs(across) + radius);
        } else {
          awayY = 0;
          awayX = (along < 0 ? -1 : 1) * (halfLength - Math.abs(along) + radius);
        }
        x += awayX * sinHeading + awayY * cosHeading;
        y += awayX * cosHeading - awayY * sinHeading;
        isPushed = true;
        contacts.hitKind = obstacles[offset + 6];
        contacts.hitOwner = obstacleOwners[i];
      }
    }
    if (!isPushed) {
      break;
    }
  }
  contacts.pushX = x - startX;
  contacts.pushY = y - startY;
  return contacts.hitKind;
}

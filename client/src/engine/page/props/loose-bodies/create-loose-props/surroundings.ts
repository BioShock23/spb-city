import { clamp } from '../../../../shared/math/scalar.ts';
import { iceCoverAt } from '../../../water/waves.ts';
import type { RigidBody } from '../../../math/rigid-body/rigid-body.ts';
import type { WorldContext } from '../../../player/on-foot.ts';

const MAX_BODY_PARAPETS = 6;

const iceAmountAt = (x: number, y: number) => (iceCoverAt ? iceCoverAt(x, y) : 1);

interface SurroundingParts {
  context: WorldContext;
  /** false: стены плитки ещё не готовы */
  collectWalls: (body: RigidBody) => boolean;
  isWinter: () => boolean;
}

/** что окружает тело: стены, парапеты, высота опоры, поребрик и вода */
export function createSurroundings({ context, collectWalls, isWinter }: SurroundingParts) {
  const { tiles, tileOf, water: isWater, deck: deckHeightAt, roadsNear } = context;
  const collectParapets = (body: RigidBody) => {
    const x = body.x;
    const y = -body.z;
    const reach = body.bodyType.boundingRadius + 0.7;
    let count = 0;
    const tile = tiles.get(tileOf(x, y));
    const parapets = tile && tile.parapets;
    if (parapets) {
      for (let i = 0; i < parapets.length && count < MAX_BODY_PARAPETS; i += 8) {
        if (
          Math.min(parapets[i], parapets[i + 2]) > x + reach ||
          Math.max(parapets[i], parapets[i + 2]) < x - reach ||
          Math.min(parapets[i + 1], parapets[i + 3]) > y + reach ||
          Math.max(parapets[i + 1], parapets[i + 3]) < y - reach
        ) {
          continue;
        }
        const segmentLength = parapets[i + 4];
        const offset = count * 6;
        const halfLength = segmentLength / 2;
        body.parapets[offset] = parapets[i] - parapets[i + 6] * halfLength;
        body.parapets[offset + 1] = -(parapets[i + 1] - parapets[i + 7] * halfLength);
        body.parapets[offset + 2] = parapets[i + 2] - parapets[i + 6] * halfLength;
        body.parapets[offset + 3] = -(parapets[i + 3] - parapets[i + 7] * halfLength);
        body.parapets[offset + 4] = segmentLength;
        body.parapets[offset + 5] = parapets[i + 5];
        count++;
      }
    }
    body.parapetCount = count;
  };
  const findRoadEdge = (body: RigidBody, x: number, y: number) => {
    let nearestEdge = 1000000000;
    for (const road of roadsNear(x, y, 0)) {
      if (road.roadClass > 3 || (road.z && road.isBridge)) {
        continue;
      }
      const points = road.points;
      const halfWidth = road.w / 2;
      for (let i = 0; i < points.length - 2; i += 2) {
        const ax = points[i];
        const ay = points[i + 1];
        const dx = points[i + 2] - ax;
        const dy = points[i + 3] - ay;
        if (
          Math.min(ax, ax + dx) > x + halfWidth + 3 ||
          Math.max(ax, ax + dx) < x - halfWidth - 3 ||
          Math.min(ay, ay + dy) > y + halfWidth + 3 ||
          Math.max(ay, ay + dy) < y - halfWidth - 3
        ) {
          continue;
        }
        const t = clamp(((x - ax) * dx + (y - ay) * dy) / (dx * dx + dy * dy + 1e-9), 0, 1);
        const offX = x - ax - dx * t;
        const offY = y - ay - dy * t;
        const distance = Math.sqrt(offX * offX + offY * offY);
        const edgeDistance = distance - halfWidth;
        if (edgeDistance < nearestEdge) {
          nearestEdge = edgeDistance;
          if (distance > 0.05) {
            body.curbNormalX = offX / distance;
            body.curbNormalZ = -offY / distance;
            body.curbOffset = (ax + dx * t) * body.curbNormalX - (ay + dy * t) * body.curbNormalZ + halfWidth;
          }
        }
      }
    }
    return nearestEdge;
  };
  const findSupport = (body: RigidBody) => {
    const x = body.x;
    const y = -body.z;
    const waterLevel = context.waterLevel();
    body.curbDistance = 9;
    const deckHeight = deckHeightAt(x, y, body.y + 0.4);
    if (deckHeight > -9 && deckHeight < body.y + 1.2) {
      body.groundHeight = deckHeight;
      body.isOverWater = false;
      return;
    }
    if (isWater(x, y)) {
      if (isWinter() && waterLevel < -1 && iceAmountAt(x, y) > 0.45) {
        body.isOverWater = false;
        body.groundHeight = waterLevel + 0.05;
        body.ice = 1;
      } else {
        body.isOverWater = true;
        body.groundHeight = -9;
      }
      return;
    }
    body.isOverWater = waterLevel > -0.1 && !isWinter();
    const nearestEdge = findRoadEdge(body, x, y);
    if (nearestEdge > 1.5) {
      body.groundHeight = 0.15;
    } else if (nearestEdge < -1.5) {
      body.groundHeight = 0.03;
    } else {
      body.curbDistance = 1;
      body.groundHeight = 0.03;
      body.sidewalkHeight = 0.15;
    }
  };
  const isOnRoad = (x: number, y: number) => {
    for (const road of roadsNear(x, y, 0)) {
      if (road.roadClass > 3) {
        continue;
      }
      const points = road.points;
      for (let i = 0; i < points.length - 2; i += 2) {
        const dx = points[i + 2] - points[i];
        const dy = points[i + 3] - points[i + 1];
        const t = clamp(((x - points[i]) * dx + (y - points[i + 1]) * dy) / (dx * dx + dy * dy + 1e-9), 0, 1);
        const offX = x - points[i] - dx * t;
        const offY = y - points[i + 1] - dy * t;
        if (offX * offX + offY * offY < (road.w * road.w) / 4) {
          return true;
        }
      }
    }
    return false;
  };
  const collectSurroundings = (body: RigidBody) => {
    if (collectWalls(body)) {
      collectParapets(body);
      findSupport(body);
    }
  };
  return { collectSurroundings, isOnRoad };
}

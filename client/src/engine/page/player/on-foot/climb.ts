import { lerp } from '../../../shared/math/scalar.ts';
import type { BodyState, WorldContext } from '../on-foot.ts';

export type Climbing = ReturnType<typeof createClimbing>;

/** подъём из воды и со льда: поиск спуска или стенки, плавный перенос игрока наверх */
export function createClimbing({ context, body }: { context: WorldContext; body: BodyState }) {
  const { player, tiles, tileOf, water: isWater, isInsideBuilding: isInBuilding, ground: groundAt } = context;
  const findStairs = (x: number, y: number, maxDistance: number) => {
    let best: number[] | null = null;
    let bestDistanceSq = maxDistance * maxDistance;
    for (const [offsetX, offsetY] of [
      [0, 0],
      [40, 0],
      [-40, 0],
      [0, 40],
      [0, -40],
    ]) {
      const tile = tiles.get(tileOf(x + offsetX, y + offsetY));
      const stairs = tile && tile.waterStairs;
      if (stairs) {
        for (let i = 0; i < stairs.length; i += 4) {
          const distanceSq = (stairs[i] - x) ** 2 + (stairs[i + 1] - y) ** 2;
          if (distanceSq < bestDistanceSq) {
            bestDistanceSq = distanceSq;
            best = [stairs[i] - stairs[i + 2] * 3.2, stairs[i + 1] - stairs[i + 3] * 3.2, Math.sqrt(distanceSq), stairs[i], stairs[i + 1]];
          }
        }
      }
    }
    return best;
  };
  const findClimbSpot = (x: number, y: number) => {
    for (let radius = 1; radius < 4.4; radius += 0.6) {
      for (let i = 0; i < 16; i++) {
        const angle = i * 0.3927;
        const edgeX = x + Math.sin(angle) * radius;
        const edgeY = y + Math.cos(angle) * radius;
        if (!isWater(edgeX, edgeY)) {
          for (const step of [1.5, 1.1, 0.7]) {
            const landX = edgeX + Math.sin(angle) * step;
            const landY = edgeY + Math.cos(angle) * step;
            if (!isWater(landX, landY) && !isInBuilding(landX, landY) && groundAt(landX, landY, 1) !== null) {
              return [landX, landY];
            }
          }
        }
      }
    }
    return null;
  };
  const startClimb = (target: number[], duration: number, targetGround?: number) => {
    const ground = targetGround ?? groundAt(target[0], target[1], 30) ?? 0.15;
    body.climbTween = {
      progress: 0,
      duration,
      startX: player.x,
      startY: player.y,
      startZ: player.eyeHeight,
      x: target[0],
      y: target[1],
      z: ground + 1.72,
    };
    player.swim = 0;
    body.velocityX = body.velocityY = 0;
  };
  const stepClimb = (dt: number) => {
    body.climbTween!.progress += dt / body.climbTween!.duration;
    const t = Math.min(1, body.climbTween!.progress);
    const eased = t * t * (3 - 2 * t);
    const riseShare = Math.min(1, t * 1.5);
    player.x = lerp(body.climbTween!.startX, body.climbTween!.x, Math.max(0, (t - 0.3) / 0.7) ** 1.4);
    player.y = lerp(body.climbTween!.startY, body.climbTween!.y, Math.max(0, (t - 0.3) / 0.7) ** 1.4);
    player.eyeHeight =
      lerp(body.climbTween!.startZ, body.climbTween!.z, riseShare * riseShare * (3 - 2 * riseShare)) + Math.sin(t * Math.PI) * 0.14;
    player.g = player.eyeHeight - 1.72;
    player.cameraHeight = player.eyeHeight;
    player.roll = Math.sin(t * 9) * 0.018 * (1 - t);
    player.pitchOffset = -0.12 * Math.sin(eased * Math.PI);
    if (t >= 1) {
      body.climbTween = null;
      player.verticalSpeed = 0;
      player.air = false;
      body.bounceVelocity = -1;
    }
    body.lastX = player.x;
    body.lastY = player.y;
    player.velocityX = player.velocityY = 0;
  };
  return { findStairs, findClimbSpot, startClimb, stepClimb };
}

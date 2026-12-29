import { lerp } from '../../../shared/math/scalar.js';

/** подъём из воды и со льда: поиск спуска или стенки, плавный перенос игрока наверх */
export function createClimbing({ context, body }) {
  const { pl: player, tiles, tileOf, water: isWater, inB: isInBuilding, ground: groundAt } = context;
  const findStairs = (x, y, maxDistance) => {
    let best = null;
    let bestDistanceSq = maxDistance * maxDistance;
    for (const [offsetX, offsetY] of [
      [0, 0],
      [40, 0],
      [-40, 0],
      [0, 40],
      [0, -40],
    ]) {
      const tile = tiles.get(tileOf(x + offsetX, y + offsetY));
      const stairs = tile && tile.sta;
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
  const findClimbSpot = (x, y) => {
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
  const startClimb = (target, duration, targetGround) => {
    const ground = targetGround ?? groundAt(target[0], target[1], 30) ?? 0.15;
    body.climbTween = {
      t: 0,
      s: duration,
      x0: player.x,
      y0: player.y,
      z0: player.y3,
      x: target[0],
      y: target[1],
      z: ground + 1.72,
    };
    player.swim = 0;
    body.velocityX = body.velocityY = 0;
  };
  const stepClimb = (dt) => {
    body.climbTween.t += dt / body.climbTween.s;
    const t = Math.min(1, body.climbTween.t);
    const eased = t * t * (3 - 2 * t);
    const riseShare = Math.min(1, t * 1.5);
    player.x = lerp(body.climbTween.x0, body.climbTween.x, Math.max(0, (t - 0.3) / 0.7) ** 1.4);
    player.y = lerp(body.climbTween.y0, body.climbTween.y, Math.max(0, (t - 0.3) / 0.7) ** 1.4);
    player.y3 = lerp(body.climbTween.z0, body.climbTween.z, riseShare * riseShare * (3 - 2 * riseShare)) + Math.sin(t * Math.PI) * 0.14;
    player.g = player.y3 - 1.72;
    player.ry = player.y3;
    player.roll = Math.sin(t * 9) * 0.018 * (1 - t);
    player.dpt = -0.12 * Math.sin(eased * Math.PI);
    if (t >= 1) {
      body.climbTween = null;
      player.vy = 0;
      player.air = false;
      body.bounceVelocity = -1;
    }
    body.lastX = player.x;
    body.lastY = player.y;
    player.vx = player.vy_ = 0;
  };
  return { findStairs, findClimbSpot, startClimb, stepClimb };
}

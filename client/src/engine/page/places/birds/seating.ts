import type { Bird, Flock } from './create-birds.ts';
import type { WorldContext } from '../../player/on-foot.ts';
/** рассаживает птиц: на карнизе и парапете в ряд, на земле кружком */
export function createSeating({ groundAt }: { groundAt: WorldContext['ground'] }) {
  const settleBird = (bird: Bird, flock: Flock, index: number, count: number) => {
    bird.on = true;
    bird.isFlying = 0;
    bird.vx = bird.vy = bird.vz = 0;
    bird.roll = 0;
    bird.pitch = 0;
    bird.wingOpen = 0;
    if (flock.g || flock.perch) {
      const ledge = flock.ledge!;
      const along =
        ((index + 0.5 + (bird.seed - 0.5) * 0.6) / count) * Math.min(ledge[4], flock.g ? 8 : count * 0.75) +
        (flock.g ? flock.ledgeOffset : Math.max(0, ledge[4] - count * 0.75) * 0.4);
      bird.x = ledge[0] + ledge[2] * along;
      bird.z = ledge[1] + ledge[3] * along;
      bird.y = ledge[5];
      bird.a = Math.atan2(ledge[6], ledge[7]) + (bird.seed - 0.5);
    } else {
      const angle = (bird.seed * 37) % 6.283;
      const radius = 0.4 + Math.sqrt(bird.seed) * 2.6;
      bird.x = flock.x + Math.sin(angle) * radius;
      bird.z = flock.y + Math.cos(angle) * radius;
      bird.y = groundAt(bird.x, bird.z, 1) ?? 0.15;
      bird.a = (bird.seed * 91) % 6.283;
    }
  };
  /** ставит птице место посадки, сама она остаётся в полёте */
  const aimAtSeat = (bird: Bird, flock: Flock, index: number, count: number) => {
    const x = bird.x;
    const z = bird.z;
    const y = bird.y;
    const vx = bird.vx;
    const vy = bird.vy;
    const vz = bird.vz;
    const state = bird.isFlying;
    settleBird(bird, flock, index, count);
    bird.targetX = bird.x;
    bird.targetZ = bird.z;
    bird.targetY = bird.y;
    bird.targetHeading = bird.a;
    bird.x = x;
    bird.z = z;
    bird.y = y;
    bird.vx = vx;
    bird.vy = vy;
    bird.vz = vz;
    bird.isFlying = state || 1;
    bird.go = 1;
    bird.takeoffDelay = 0;
    bird.flightTime = Math.max(bird.flightTime, 1);
  };
  return { settleBird, aimAtSeat };
}

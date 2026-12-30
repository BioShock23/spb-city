import { clamp } from '../../../shared/math/scalar.ts';
import { TRAM_DOOR_Z } from '../../people/tram-passengers.ts';
import { player } from '../placement.ts';
import { leaveTram, riddenTram, salonPosition } from '../tram-mode.ts';
import type { Flag } from '../../../shared/math/scalar.ts';

/** кадр в салоне трамвая; шаг в открытую дверь выводит на улицу */
export function walkInTram(dt: number, forward: number, sideways: number, isFast: Flag) {
  const lookAngle = player.yaw - (player.lastTramYaw ?? player.yaw);
  const step = (isFast ? 3 : 1.5) * dt;
  salonPosition[1] = clamp(salonPosition[1] + (Math.cos(lookAngle) * forward - Math.sin(lookAngle) * sideways) * step, -5.6, 5.15);
  const isAtOpenDoor = riddenTram?.doorOpenness! > 0.7 && TRAM_DOOR_Z.some((doorZ) => Math.abs(salonPosition[1] - doorZ) < 0.5);
  salonPosition[0] = clamp(
    salonPosition[0] + (Math.sin(lookAngle) * forward + Math.cos(lookAngle) * sideways) * step,
    -0.38,
    isAtOpenDoor ? 1.4 : Math.max(0.38, salonPosition[0] - dt * 2),
  );
  if (salonPosition[0] > 1.2) {
    salonPosition[0] = 0.38;
    leaveTram();
  }
}

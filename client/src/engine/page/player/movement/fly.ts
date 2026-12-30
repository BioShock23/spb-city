import { clamp } from '../../../shared/math/scalar.ts';
import { Vector3 } from 'three';
import { isWaterAt } from '../../city/ground-height.ts';
import { floodState } from '../../water/flood.ts';
import { flyVelocity, placementState, player } from '../placement.ts';
import type { Flag } from '../../../shared/math/scalar.ts';

/** кадр свободного полёта: чем выше, тем быстрее */
export function flyPlayer(dt: number, forward: number, sideways: number, isFast: Flag) {
  const yawCos = Math.cos(player.yaw);
  const yawSin = Math.sin(player.yaw);
  const flySpeed = (isFast ? 4 : 1) * clamp(player.eyeHeight * 0.55, 14, 260);
  const pitchCos = Math.cos(player.pitch);
  const climb =
    (placementState.pressedKeys.Space ? 1 : 0) -
    (placementState.pressedKeys.KeyC || placementState.pressedKeys.ControlLeft || placementState.pressedKeys.Down ? 1 : 0);
  const targetVelocity = new Vector3(
    (yawSin * forward * pitchCos + yawCos * sideways) * flySpeed,
    (Math.sin(player.pitch) * forward + climb * 0.7) * flySpeed,
    (yawCos * forward * pitchCos - yawSin * sideways) * flySpeed,
  );
  flyVelocity.lerp(targetVelocity, Math.min(1, dt * 3.5));
  player.x += flyVelocity.x * dt;
  player.y += flyVelocity.z * dt;
  player.eyeHeight += flyVelocity.y * dt;
  const minHeight = Math.max(floodState.waterLevel + 1.2, isWaterAt(player.x, player.y) ? -1 : 1.7);
  player.eyeHeight = clamp(player.eyeHeight, minHeight, 3500);
  player.cameraHeight = player.eyeHeight;
}

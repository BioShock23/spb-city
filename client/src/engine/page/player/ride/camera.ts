/** Место в городе: height это ноги, в метрах. */
export interface BodySpot {
  x: number;
  y: number;
  height: number;
}

export type IsSolid = (x: number, y: number, height: number) => boolean;

const STEP = 0.4;
const NEAREST = 1;
const GAP = 0.35;

/** точка камеры позади места: взгляд yaw и pitch, отход distance, подъём up */
export function cameraBehind({ x, y, height }: BodySpot, yaw: number, pitch: number, distance: number, up: number) {
  const flat = Math.cos(pitch) * distance;
  return {
    x: x - Math.sin(yaw) * flat,
    y: y - Math.cos(yaw) * flat,
    height: height + up - Math.sin(pitch) * distance,
  };
}

/** какая доля пути от головы до камеры свободна; стена вокруг самой головы (арка, навес) не считается */
export function clearShare(head: BodySpot, camera: BodySpot, isSolid: IsSolid) {
  const [dx, dy, dz] = [camera.x - head.x, camera.y - head.y, camera.height - head.height];
  const length = Math.sqrt(dx * dx + dy * dy + dz * dz);
  if (length <= NEAREST) {
    return 1;
  }
  let hasBeenFree = false;
  for (let passed = 0; passed < length + STEP; passed += STEP) {
    const share = Math.min(1, passed / length);
    if (!isSolid(head.x + dx * share, head.y + dy * share, head.height + dz * share)) {
      hasBeenFree = true;
    } else if (hasBeenFree) {
      return Math.max(NEAREST, passed - STEP - GAP) / length;
    }
  }
  return hasBeenFree ? 1 : NEAREST / length;
}

import { clamp } from '../../shared/math.ts';
import type { FlightState } from '../../engine/page/player/glide/flight.ts';
import type { Point } from '../bots/ground.ts';

/** каким сделать звук; flap: хлопки ткани */
export interface AirMix {
  level: number;
  tone: number;
  pan?: number;
  flap?: number;
}

const NEAR = 60;
const HEARD = 1100;
const LOUDEST = 0.2;

/** Мотор самолёта: громкость, глухость и сторона по месту слушателя. */
export const hearPlane = (plane: Point & { height: number }, { x, y, height, yaw }: Point & { height: number; yaw: number }) => {
  const [dx, dy] = [plane.x - x, plane.y - y];
  const distance = Math.hypot(dx, dy, plane.height - height);
  const share = clamp(1 - distance / HEARD, 0, 1);
  return {
    level: (LOUDEST * share * NEAR) / (NEAR + Math.max(0, distance - 20)),
    tone: 260 + 900 * share ** 3,
    pan: clamp((dx * Math.cos(yaw) - dy * Math.sin(yaw)) / Math.max(NEAR, distance), -0.7, 0.7),
  };
};

/** Ветер в ушах в полёте: чем быстрее, тем громче и выше. Ткань хлопает, пока купол раскрывается или складывается. */
export const hearWind = ({ speed = 0, sink = 0, canopy = 1 }: Partial<Pick<FlightState, 'speed' | 'sink' | 'canopy'>>) => {
  const share = clamp(Math.hypot(speed, sink) / 22, 0, 1.3);
  return { level: 0.05 + 0.24 * share ** 1.6, tone: 260 + 620 * share, flap: 0.88 * clamp(canopy, 0, 1) * (1 - clamp(canopy, 0, 1)) };
};

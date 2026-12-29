// @ts-nocheck
import { clamp } from '../shared/math.ts';
import { approach } from '../shared/smoothing.ts';

const VIEWS = [
  { inside: true, distance: 5.6, height: 1.2 },
  { inside: false, distance: 5.6, height: 1.2 },
  { inside: false, distance: 8.4, height: 1.5 },
];

const { abs, cos, hypot, max, min, sin } = Math;

export const createCarCamera = (game) => {
  let view = 0;
  let { distance, height } = VIEWS[view];

  const reachBeforeWall = (car, s: number, c: number, level: number) => {
    for (let step = 1; step < distance + 0.5; step += 0.5)
      if (game.isInsideBuilding(car.x - s * step * level, car.y - c * step * level)) return max(1.2, step - 0.9);
    return distance;
  };

  return {
    get inside() {
      return VIEWS[view].inside;
    },
    chase: () => { view = 1; },
    nextView: () => (view = (view + 1) % VIEWS.length),
    heading: (car, drift: number) => clamp(drift * (VIEWS[view].inside ? 0.45 : 0.72), -0.6, 0.6) * (abs(car.speed) > 3 ? 1 : 0),
    put(car, place, player, dt: number) {
      const target = VIEWS[view];
      distance += ((target.distance + (car.vehicleProfile?.tail ?? 2.09) - 2.09) * (1 + min(0.16, hypot(car.speed, car.sideSpeed) * 0.004)) - distance) * approach(dt, 6);
      height += (target.height - height) * approach(dt, 6);
      const [s, c] = [sin(player.yaw), cos(player.yaw)];
      const level = cos(player.pitch);
      const reach = reachBeforeWall(car, s, c, level);
      place.x = car.x - s * reach * level;
      place.z = -(car.y - c * reach * level);
      place.y = max(car.g + 0.35, car.g + height + car.heave * 0.4 - sin(player.pitch) * reach);
    },
  };
};

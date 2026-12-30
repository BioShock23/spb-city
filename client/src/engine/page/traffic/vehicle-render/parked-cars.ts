import type { ParkedTile, VehicleContext, VehicleFrame } from '../vehicle-render.ts';
import type { Lamps } from './lamps.ts';
import type { PushVehicle } from './vehicle-pools.ts';

const { sin, cos, abs } = Math;

/** рисует стоящие у тротуаров машины вокруг игрока, кроме тех, что далеко за спиной */
export const createParkedCarDrawing = ({ context, frame, pushVehicle, lamps }: { context: VehicleContext; frame: VehicleFrame; pushVehicle: PushVehicle; lamps: Lamps }) => {
  const { player } = context;

  /** вид, рост и поворот колёс выводятся из одного числа, целая его часть значит, что машина стоит на тротуаре */
  const pushParkedCar = (x: number, y: number, turn: number, code: number, distanceSq: number) => {
    const seed = code % 1;
    const kind = context.kind(seed);
    const scale = 0.97 + ((seed * 61.7) % 1) * 0.06;
    const steer = (((seed * 913) % 1) - 0.5) * ((seed * 77) % 1 > 0.6 ? 0.7 : 0.1);
    const height = code >= 1 ? 0.17 : 0.03;
    const yaw = Math.PI - turn;
    pushVehicle(kind, x, height, y, yaw, scale, scale, scale, seed, steer, 0, 0, frame.isWinter ? 18 : 0, distanceSq, frame.nearDistanceSq);
    if (distanceSq < 6400 && lamps.count < 150) {
      lamps.pushLights(kind, x, height, y, yaw, scale, scale, 0, 0, seed);
    }
  };

  return function pushParkedCars(parkedTiles: Iterable<ParkedTile>, quality: number) {
    const range = frame.isWeak ? 130 : [300, 650, 1100][quality];
    const rangeSq = range * range;
    const sinView = sin(player.yaw);
    const cosView = cos(player.yaw);
    for (const [tileX, tileY, parked] of parkedTiles) {
      if (abs(tileX + 250 - player.x) > range + 250 || abs(tileY + 250 - player.y) > range + 250) {
        continue;
      }
      for (let i = 0; i < parked.length; i += 4) {
        const x = tileX + parked[i];
        const y = tileY - parked[i + 1];
        const offsetX = x - player.x;
        const offsetY = y - player.y;
        const distanceSq = offsetX * offsetX + offsetY * offsetY + frame.altitudePenaltySq;
        if (distanceSq > rangeSq) {
          continue;
        }
        const ahead = offsetX * sinView + offsetY * cosView;
        const aside = abs(offsetX * cosView - offsetY * sinView);
        if (distanceSq > 3600 && ahead < aside * 0.35 - 25) {
          continue;
        }
        pushParkedCar(x, y, parked[i + 2], parked[i + 3], distanceSq);
      }
    }
  };
};

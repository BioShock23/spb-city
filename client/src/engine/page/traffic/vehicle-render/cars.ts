import { clamp } from '../../../shared/math/scalar.ts';
import type { Flag } from '../../../shared/math/scalar.ts';
import type { TrafficCar } from '../cars/car-record.ts';
import type { VehicleContext, VehicleFrame } from '../vehicle-render.ts';
import type { createBusDrawing } from './buses.ts';
import type { Lamps } from './lamps.ts';
import type { PushVehicle } from './vehicle-pools.ts';

/** машина глазами отрисовки: едущая, брошенная, чужая или своя; чего нет, то не рисуется */
export type DrawnCar = Partial<TrafficCar> & {
  x: number;
  y: number;
  yaw: number;
  colorSeed: number;
  /** 0: не рисовать */
  on?: Flag;
  /** огни стоящей машины битами, 0: погашены */
  lit?: number;
  isBodyHidden?: Flag;
  sparkAge?: number;
  /** сколько метров до следующей искры */
  sparkDistance?: number;
  /** штанги троллейбуса: вбок, вдоль, вверх */
  trolleyPoles?: number[][];
};

/** биты огней едущей машины: габариты, стопы, поворотник и ближний свет */
export const lightFlags = (car: DrawnCar) => 2 + (car.brakeLight! > 0.08 ? 1 : 0) + (car.turnSignal || 0) + 8;

interface CarDrawingParts {
  context: VehicleContext;
  frame: VehicleFrame;
  pushVehicle: PushVehicle;
  lamps: Lamps;
  pushBus: ReturnType<typeof createBusDrawing>;
}

/** рисует машину с её огнями: едущую или брошенную */
export const createCarDrawing = ({ context, frame, pushVehicle, lamps, pushBus }: CarDrawingParts) => {
  const { player } = context;

  return function pushCar(car: DrawnCar, isDriving: Flag) {
    const x = car.x;
    const y = car.y;
    const toX = x - player.x;
    const toY = y - player.y;
    const distanceSq = toX * toX + toY * toY + frame.altitudePenaltySq;
    const lights = isDriving ? lightFlags(car) : car.lit ? car.lit + 9 : 0;
    if (car.bus) {
      pushBus(car, lights, distanceSq);
      return;
    }
    if (car.kind === undefined) {
      car.kind = context.kind(car.colorSeed);
    }
    const sway = car.bodySway;
    const scale = (0.97 + ((car.colorSeed * 61.7) % 1) * 0.06) * (car.big || 1);
    const height = (car.z || 0) + 0.05;
    if (!car.isBodyHidden) {
      pushVehicle(
        car.kind,
        x,
        height + (sway ? clamp(sway[4], -0.05, 0.04) : 0),
        y,
        car.yaw,
        scale * (car.wide || 1),
        scale,
        scale * (car.long || 1),
        context.roll(car),
        isDriving ? -(car.steerAngle || 0) : 0,
        (sway ? sway[0] : 0) - (car.pitch || 0),
        sway ? -sway[2] : 0,
        isDriving || car.lit ? lights : frame.isWinter ? 18 : 0,
        distanceSq,
        frame.nearDistanceSq,
      );
    }
    lamps.pushLights(
      car.kind,
      x,
      height,
      y,
      car.yaw,
      scale * (car.wide || 1),
      scale * (car.long || 1),
      lights,
      car.speed || 0,
      car.colorSeed,
    );
  };
};

import { clamp } from '../../../shared/math/scalar.ts';
import { isWideRoad, overheadWireAnchor } from '../transit-models.ts';
import type { VehicleContext, VehicleFrame } from '../vehicle-render.ts';
import type { DrawnCar } from './cars.ts';
import type { Lamps } from './lamps.ts';
import type { PushVehicle } from './vehicle-pools.ts';

const { sin, cos, hypot } = Math;

const TROLLEY_POLE_KIND = 18;

/** рисует автобусы и троллейбусы, у которых штанги ловят провода и искрят */
export const createBusDrawing = ({ context, frame, pushVehicle, lamps }: { context: VehicleContext; frame: VehicleFrame; pushVehicle: PushVehicle; lamps: Lamps }) => {
  const wirePoint = [0, 0, 0, 0, 0];

  const throwSparks = (bus: DrawnCar, hasWire: number[] | null, tipX: number, tipHeight: number, tipY: number, dt: number) => {
    if (hasWire && bus.speed! > 1) {
      bus.sparkDistance = (bus.sparkDistance ?? 12) - bus.speed! * dt;
      if (bus.sparkDistance < 0) {
        bus.sparkDistance = 14 + Math.random() * 46;
        bus.sparkAge = 0;
      }
    }
    if (bus.sparkAge! < 1) {
      bus.sparkAge! += dt * 2.1;
      lamps.pushSpark(tipX, tipHeight, tipY, bus.sparkAge!, bus.id || 1);
    }
  };

  const pushTrolleyPoles = (bus: DrawnCar, busHeight: number, distanceSq: number, dt: number) => {
    const sinYaw = sin(bus.yaw);
    const cosYaw = cos(bus.yaw);
    const rightX = -cosYaw;
    const rightY = sinYaw;
    const baseX = bus.x - sinYaw * 0.6;
    const baseY = bus.y - cosYaw * 0.6;
    const baseHeight = busHeight + 3.42;
    const wire = overheadWireAnchor(bus.r, baseX - sinYaw * 5.2, baseY - cosYaw * 5.2, bus.yaw, wirePoint);
    const poles =
      bus.trolleyPoles ||
      (bus.trolleyPoles = [
        [0.3, -5.2, 0.35],
        [-0.3, -5.2, 0.35],
      ]);
    const blend = 1 - Math.exp(-dt * (wire ? 9 : 4));
    for (let poleIndex = 0; poleIndex < 2; poleIndex++) {
      const poleSide = poleIndex ? -1 : 1;
      const pole = poles[poleIndex];
      let sideOffset = poleSide * 0.32;
      let alongOffset = -5.2;
      let rise = 0.3;
      if (wire) {
        const wireSide = wire[3] * rightX + wire[4] * rightY > 0 ? poleSide : -poleSide;
        const dx = wire[0] + wire[3] * wireSide - baseX;
        const dy = wire[1] + wire[4] * wireSide - baseY;
        sideOffset = dx * rightX + dy * rightY;
        alongOffset = dx * sinYaw + dy * cosYaw;
        rise = wire[2] - baseHeight;
      }
      pole[0] += (sideOffset - pole[0]) * blend;
      pole[1] += (alongOffset - pole[1]) * blend;
      pole[2] += (rise - pole[2]) * blend;
      const footX = baseX + rightX * poleSide * 0.3;
      const footY = baseY + rightY * poleSide * 0.3;
      const tipX = baseX + rightX * pole[0] + sinYaw * pole[1];
      const tipY = baseY + rightY * pole[0] + cosYaw * pole[1];
      const span = hypot(tipX - footX, tipY - footY);
      const poleYaw = Math.atan2(tipX - footX, tipY - footY);
      pushVehicle(TROLLEY_POLE_KIND, footX, baseHeight, footY, poleYaw, 1, pole[2], span, bus.colorSeed % 1, 0, 0, 0, 2, distanceSq, 1600);
      if (poleIndex == 0) {
        throwSparks(bus, wire, tipX, baseHeight + pole[2], tipY, dt);
      }
    }
  };

  return function pushBus(bus: DrawnCar, lights: number, distanceSq: number) {
    if (bus.isTrolleybus === undefined) {
      bus.isTrolleybus = isWideRoad(bus.r) && bus.colorSeed < 0.5 ? 1 : 0;
    }
    const sway = bus.bodySway;
    const kind = 14 + (bus.isTrolleybus as number);
    const height = (bus.z || 0) + 0.05;
    pushVehicle(
      kind,
      bus.x,
      height + (sway ? clamp(sway[4], -0.04, 0.03) : 0),
      bus.y,
      bus.yaw,
      1,
      1,
      1,
      context.roll(bus),
      -(bus.steerAngle || 0),
      (sway ? sway[0] : 0) - (bus.pitch || 0),
      sway ? -sway[2] : 0,
      lights,
      distanceSq,
      frame.nearDistanceSq * 4,
    );
    lamps.pushLights(kind, bus.x, height, bus.y, bus.yaw, 1, 1, lights, bus.speed!, bus.colorSeed);
    if (bus.isTrolleybus && !(distanceSq > 40000)) {
      pushTrolleyPoles(bus, height, distanceSq, frame.dt);
    }
  };
};

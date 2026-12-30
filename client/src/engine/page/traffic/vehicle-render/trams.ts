import { clamp } from '../../../shared/math/scalar.ts';
import type { Player } from '../../player/placement.ts';
import type { StreetTram } from '../trams.ts';
import type { VehicleFrame } from '../vehicle-render.ts';
import type { Lamps } from './lamps.ts';
import type { PushVehicle } from './vehicle-pools.ts';

const { sin, cos } = Math;

const FRONT_SECTION_KIND = 16;

const isOnChizhikLine = (tram: StreetTram) => tram.x > 5300 && tram.y > -2600 && tram.y < 4600 && tram.colorSeed < 0.6;

const smoothAcceleration = (tram: StreetTram, speed: number, dt: number) => {
  if (dt > 0) {
    tram.acceleration =
      (tram.acceleration || 0) + ((speed - (tram.previousSpeed ?? speed)) / dt - (tram.acceleration || 0)) * Math.min(1, dt * 6);
    tram.previousSpeed = speed;
  }
};

/** рисует обе секции трамваев, их огни и искры от токоприёмника */
export const createTramDrawing = ({ player, frame, pushVehicle, lamps }: { player: Player; frame: VehicleFrame; pushVehicle: PushVehicle; lamps: Lamps }) => {
  const throwSparks = (tram: StreetTram, speed: number, sectionX: number, sectionY: number, sectionYaw: number) => {
    if (speed > 1) {
      tram.stopSideDistance = (tram.stopSideDistance ?? 20) - speed * frame.dt;
      if (tram.stopSideDistance < 0) {
        tram.stopSideDistance = 25 + Math.random() * 70;
        tram.sparkAge = 0;
      }
    }
    if (tram.sparkAge! < 1) {
      tram.sparkAge! += frame.dt * 2.1;
      lamps.pushSpark(
        sectionX - sin(sectionYaw) * 0.2,
        tram.z + 5.68,
        sectionY - cos(sectionYaw) * 0.2,
        tram.sparkAge!,
        tram.colorSeed * 50 + 1,
      );
    }
  };

  const pushSection = (tram: StreetTram, section: number, speed: number, lights: number, isHidden: boolean) => {
    const [x, y, yaw] = tram.sections![section];
    const dx = x - player.x;
    const dy = y - player.y;
    const distanceSq = dx * dx + dy * dy + frame.altitudePenaltySq;
    const kind = FRONT_SECTION_KIND + section;
    const height = tram.z + 0.06;
    const rocking = sin(tram.pathDistance * 0.9 + section * 2) * 0.006 * Math.min(1, speed / 5);
    if (!isHidden) {
      pushVehicle(
        kind,
        x,
        height,
        y,
        yaw,
        tram.isChizhik ? 1.002 : 1,
        1,
        1,
        tram.colorSeed,
        0,
        clamp(-(tram.acceleration || 0) * 0.004, -0.01, 0.015),
        rocking,
        lights,
        distanceSq,
        frame.nearDistanceSq * 4,
      );
    }
    lamps.pushLights(kind, x, height, y, yaw, 1, 1, lights, speed, tram.colorSeed);
    if (section == 0 && distanceSq < 60000) {
      throwSparks(tram, speed, x, y, yaw);
    }
  };

  /** первую секцию трамвая, в котором едет игрок, рисует сам режим поездки */
  return function pushTrams(trams: Iterable<StreetTram>, riddenTram: StreetTram | null) {
    for (const tram of trams) {
      if (!tram.sections) {
        continue;
      }
      tram.isChizhik ??= isOnChizhikLine(tram);
      const speed = tram.speed || 0;
      smoothAcceleration(tram, speed, frame.dt);
      const lights = 10 + (tram.acceleration! < -0.4 || speed < 0.2 ? 1 : 0);
      for (let section = 0; section < 2; section++) {
        pushSection(tram, section, speed, lights, section == 0 && tram === riddenTram);
      }
    }
  };
};

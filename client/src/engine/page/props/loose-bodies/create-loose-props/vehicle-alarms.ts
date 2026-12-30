import type { PhysicsWorld } from '../../../math/rigid-body/create-physics-world.ts';
import type { WorldContext } from '../../../player/on-foot.ts';

/** Машина с сигналом: место, поворот, сколько раз пропищала и когда снова. */
interface CarAlarm {
  x: number;
  y: number;
  z: number;
  sinYaw: number;
  cosYaw: number;
  signalCount: number;
  signalTimer: number;
}

/** сигнализация припаркованных машин, в которые что-то прилетело */
export function createVehicleAlarms({ context, physics }: { context: WorldContext; physics: PhysicsWorld }) {
  const { player, citySound: sound, particles, toast } = context;
  const alarms: CarAlarm[] = [];
  let alarmCount = 0;
  const findVehicleAt = (x: number, z: number) => {
    for (let i = 0; i < physics.vehicles.count; i++) {
      const vehicle = physics.vehicles[i];
      const dx = x - vehicle.x;
      const dz = z - vehicle.z;
      const lateral = dx * vehicle.sinYaw - dz * vehicle.cosYaw;
      const along = dx * vehicle.cosYaw + dz * vehicle.sinYaw;
      if (Math.abs(lateral) <= vehicle.halfLength + 0.4 && Math.abs(along) <= vehicle.halfWidth + 0.4) {
        return vehicle;
      }
    }
    return null;
  };
  const disturbVehicle = (x: number, z: number) => {
    const vehicle = findVehicleAt(x, z);
    if (!vehicle || vehicle.owner?.route || vehicle.owner?.lit || vehicle.big || vehicle.vx || vehicle.vz) {
      return;
    }
    if (alarms.some((alarm) => Math.abs(alarm.x - vehicle.x) + Math.abs(alarm.z - vehicle.z) < 1)) {
      return;
    }
    if (alarms.length < 4) {
      const { x, y, z, sinYaw, cosYaw } = vehicle;
      alarms.push({ x, y, z, sinYaw, cosYaw, signalCount: 0, signalTimer: 0 });
    }
    if (!alarmCount++) {
      toast('Сработала сигнализация');
    }
  };
  const updateAlarms = (dt: number) => {
    for (let i = alarms.length - 1; i >= 0; i--) {
      const alarm = alarms[i];
      if ((alarm.signalTimer -= dt) > 0) {
        continue;
      }
      alarm.signalTimer = 0.42;
      if (++alarm.signalCount > 16) {
        alarms.splice(i, 1);
        continue;
      }
      const dx = alarm.x - player.x;
      const dz = alarm.z + player.y;
      const distanceSq = dx * dx + dz * dz;
      if (
        !(distanceSq > 6400) &&
        (sound.hit && sound.hit('alarm' + (alarm.signalCount & 1), 0.8 / (1 + distanceSq / 120), context.pan(alarm.x, -alarm.z)),
        alarm.signalCount & 1)
      ) {
        for (let i = 0; i < 4; i++) {
          const along = i & 1 ? 1.93 : -1.9;
          const lateral = i & 2 ? 0.72 : -0.72;
          for (const size of [0.1, 0.24]) {
            particles.emit(
              1,
              alarm.x + alarm.sinYaw * along + alarm.cosYaw * lateral,
              alarm.y + 0.68,
              alarm.z - alarm.cosYaw * along + alarm.sinYaw * lateral,
              0,
              0,
              0,
              0,
              size,
              0.3,
              0,
              4,
              1.6,
              0.15,
              size > 0.2 ? 0.13 : 0.95,
            );
          }
        }
      }
    }
  };
  return { disturbVehicle, updateAlarms };
}

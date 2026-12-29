/** сигнализация припаркованных машин и гудки занятых, в которые что-то прилетело */
export function createVehicleAlarms({ context, physics }) {
  const { player, citySound: sound, particles, toast } = context;
  const alarms = [];
  let alarmCount = 0;
  const findVehicleAt = (x, z) => {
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
  const addAlarm = (vehicle, extra) =>
    alarms.push({ x: vehicle.x, z: vehicle.z, y: vehicle.y, sinYaw: vehicle.sinYaw, cosYaw: vehicle.cosYaw, signalCount: 0, ...extra });
  const disturbVehicle = (x, z, isThrown) => {
    const vehicle = findVehicleAt(x, z);
    if (vehicle) {
      const owner = vehicle.owner;
      if (owner && (owner.route || owner.lit)) {
        if (!isThrown || owner.hornReadyAt > physics.time) {
          return;
        }
        owner.hornReadyAt = physics.time + 3;
        if (owner.route) {
          owner.forcedBrakeTime = 1.7;
        }
        addAlarm(vehicle, {
          signalTimer: 0.25,
          owner,
          halfLength: vehicle.halfLength,
          halfWidth: vehicle.halfWidth,
          hasQuackHorn: owner.convoyPlace !== undefined || owner.lit || (owner.kind > 4 && owner.kind < 8),
        });
        return;
      }
      if (vehicle.big || vehicle.vx || vehicle.vz) {
        return;
      }
      for (const alarm of alarms) {
        if (Math.abs(alarm.x - vehicle.x) + Math.abs(alarm.z - vehicle.z) < 1) {
          return;
        }
      }
      if (alarms.length < 4) {
        addAlarm(vehicle, { signalTimer: 0 });
      }
      if (!alarmCount++) {
        toast('Сработала сигнализация');
      }
      return;
    }
  };
  const flashHorn = (alarm) => {
    const car = alarm.owner;
    const sinYaw = (alarm.sinYaw = Math.sin(car.yaw));
    const cosYaw = (alarm.cosYaw = Math.cos(car.yaw));
    const speed = car.speed || 0;
    const x = car.x;
    const z = -car.y;
    alarm.signalTimer = 0.17;
    if (++alarm.signalCount > 8 || car.gone) {
      return 0;
    }
    const distanceSq = (x - player.x) ** 2 + (z + player.y) ** 2;
    if ((alarm.signalCount == 1 || alarm.signalCount == 4) && sound.hit) {
      sound.hit(alarm.hasQuackHorn ? 'quack' : 'horn', 0.9 / (1 + distanceSq / 160), context.pan(x, -z));
    }
    if (alarm.signalCount % 3 != 0) {
      for (const side of [-1, 1]) {
        for (const size of [0.13, 0.34]) {
          particles.emit(
            1,
            x + sinYaw * (alarm.halfLength - 0.1) + cosYaw * side * alarm.halfWidth * 0.72,
            (car.z || 0) + 0.72,
            z - cosYaw * (alarm.halfLength - 0.1) + sinYaw * side * alarm.halfWidth * 0.72,
            sinYaw * speed,
            0,
            -cosYaw * speed,
            0,
            size,
            0.2,
            0,
            5,
            4.6,
            3.7,
            size > 0.2 ? 0.13 : 0.95,
          );
        }
      }
    }
    return 1;
  };
  const updateAlarms = (dt) => {
    for (let i = alarms.length - 1; i >= 0; i--) {
      const alarm = alarms[i];
      if ((alarm.signalTimer -= dt) > 0) {
        continue;
      }
      if (alarm.owner) {
        if (!flashHorn(alarm)) {
          alarms.splice(i, 1);
        }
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
  return { findVehicleAt, disturbVehicle, updateAlarms };
}

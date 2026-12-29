/** сигнализация припаркованных машин и гудки занятых, в которые что-то прилетело */
export function createVehicleAlarms({ context, physics }) {
  const { pl: player, SN: sound, fx: particles, toast } = context;
  const alarms = [];
  let alarmCount = 0;
  const findVehicleAt = (x, z) => {
    for (let i = 0; i < physics.kin.n; i++) {
      const vehicle = physics.kin[i];
      const dx = x - vehicle.x;
      const dz = z - vehicle.z;
      const lateral = dx * vehicle.s - dz * vehicle.c;
      const along = dx * vehicle.c + dz * vehicle.s;
      if (Math.abs(lateral) <= vehicle.hu + 0.4 && Math.abs(along) <= vehicle.hv + 0.4) {
        return vehicle;
      }
    }
    return null;
  };
  const addAlarm = (vehicle, extra) =>
    alarms.push({ x: vehicle.x, z: vehicle.z, y: vehicle.y, s: vehicle.s, c: vehicle.c, n: 0, ...extra });
  const disturbVehicle = (x, z, isThrown) => {
    const vehicle = findVehicleAt(x, z);
    if (vehicle) {
      const owner = vehicle.o;
      if (owner && (owner.rt || owner.lit)) {
        if (!isThrown || owner.hk > physics.t) {
          return;
        }
        owner.hk = physics.t + 3;
        if (owner.rt) {
          owner.mel = 1.7;
        }
        addAlarm(vehicle, {
          t: 0.25,
          o: owner,
          hu: vehicle.hu,
          hv: vehicle.hv,
          pd: owner.cv !== undefined || owner.lit || (owner.k > 4 && owner.k < 8),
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
        addAlarm(vehicle, { t: 0 });
      }
      if (!alarmCount++) {
        toast('Сработала сигнализация');
      }
      return;
    }
  };
  const flashHorn = (alarm) => {
    const car = alarm.o;
    const sinYaw = (alarm.s = Math.sin(car.yaw));
    const cosYaw = (alarm.c = Math.cos(car.yaw));
    const speed = car.v || 0;
    const x = car.x;
    const z = -car.y;
    alarm.t = 0.17;
    if (++alarm.n > 8 || car.gone) {
      return 0;
    }
    const distanceSq = (x - player.x) ** 2 + (z + player.y) ** 2;
    if ((alarm.n == 1 || alarm.n == 4) && sound.hit) {
      sound.hit(alarm.pd ? 'quack' : 'horn', 0.9 / (1 + distanceSq / 160), context.pan(x, -z));
    }
    if (alarm.n % 3 != 0) {
      for (const side of [-1, 1]) {
        for (const size of [0.13, 0.34]) {
          particles.emit(
            1,
            x + sinYaw * (alarm.hu - 0.1) + cosYaw * side * alarm.hv * 0.72,
            (car.z || 0) + 0.72,
            z - cosYaw * (alarm.hu - 0.1) + sinYaw * side * alarm.hv * 0.72,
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
      if ((alarm.t -= dt) > 0) {
        continue;
      }
      if (alarm.o) {
        if (!flashHorn(alarm)) {
          alarms.splice(i, 1);
        }
        continue;
      }
      alarm.t = 0.42;
      if (++alarm.n > 16) {
        alarms.splice(i, 1);
        continue;
      }
      const dx = alarm.x - player.x;
      const dz = alarm.z + player.y;
      const distanceSq = dx * dx + dz * dz;
      if (
        !(distanceSq > 6400) &&
        (sound.hit && sound.hit('alarm' + (alarm.n & 1), 0.8 / (1 + distanceSq / 120), context.pan(alarm.x, -alarm.z)), alarm.n & 1)
      ) {
        for (let i = 0; i < 4; i++) {
          const along = i & 1 ? 1.93 : -1.9;
          const lateral = i & 2 ? 0.72 : -0.72;
          for (const size of [0.1, 0.24]) {
            particles.emit(
              1,
              alarm.x + alarm.s * along + alarm.c * lateral,
              alarm.y + 0.68,
              alarm.z - alarm.c * along + alarm.s * lateral,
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

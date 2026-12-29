import { vectorLength } from '../../../../shared/math/vector-length.js';
import { MELON_SPLAT_COUNT } from './splat-shapes.js';
import { fitSplatToCar } from './fit-splat-to-car.js';

/** пятна арбуза на машинах: едут вместе с машиной, через 45 секунд исчезают */
export function createMelonSplats({ context, findVehicleAt, firstMelonSplatSlot, setSlotTransform, hideSlot }) {
  const { pl: player, P: protos } = context;
  let melonSplatCursor = 0;
  const melonSplats = Array.from(
    {
      length: MELON_SPLAT_COUNT,
    },
    () => ({
      t: -1,
      o: null,
      u: 0,
      v: 0,
      h: 0,
      nu: 0,
      nv: 0,
      nh: 0,
      X: 0,
      Z: 0,
      Y: 0,
      s: 0,
      c: 1,
      k: 1,
      r: 0,
    }),
  );
  const basis = new Float64Array(9);
  const addMelonSplat = (x, y, z, nx, ny, nz) => {
    const vehicle = findVehicleAt(x, z);
    if (!vehicle || (!vehicle.o && (vehicle.vx || vehicle.vz))) {
      return;
    }
    const dx = x - vehicle.x;
    const dz = z - vehicle.z;
    const splat = melonSplats[(melonSplatCursor = (melonSplatCursor + 1) % MELON_SPLAT_COUNT)];
    splat.o = vehicle.o;
    splat.X = vehicle.x;
    splat.Z = vehicle.z;
    splat.Y = vehicle.y;
    splat.s = vehicle.s;
    splat.c = vehicle.c;
    splat.u = dx * vehicle.s - dz * vehicle.c;
    splat.v = dx * vehicle.c + dz * vehicle.s;
    splat.h = Math.min(y - vehicle.y, vehicle.big ? 9 : 1.15);
    splat.nu = nx * vehicle.s - nz * vehicle.c;
    splat.nv = nx * vehicle.c + nz * vehicle.s;
    splat.nh = ny;
    if (!vehicle.big && Math.abs(ny) < 0.6) {
      fitSplatToCar(splat, protos.kinds && (protos.kinds[vehicle.o ? vehicle.o.k | 0 : 0] || protos.kinds[0]));
    }
    splat.t = 0;
    splat.k = 1 + Math.random() * 0.5;
    splat.r = (Math.random() - 0.5) * 0.5;
  };
  const poseSplat = (splat, slot) => {
    const car = splat.o;
    if (car) {
      splat.X = car.x;
      splat.Z = -car.y;
      splat.Y = car.z || 0;
      splat.s = Math.sin(car.yaw);
      splat.c = Math.cos(car.yaw);
    }
    const sinYaw = splat.s;
    const cosYaw = splat.c;
    const x = splat.X + sinYaw * splat.u + cosYaw * splat.v;
    const z = splat.Z - cosYaw * splat.u + sinYaw * splat.v;
    const size = splat.k * (splat.t < 0.06 ? 0.5 + splat.t * 8 : 1) * (splat.t > 41 ? Math.max(0.01, (45 - splat.t) / 4) : 1);
    let nx = sinYaw * splat.nu + cosYaw * splat.nv;
    let ny = splat.nh;
    let nz = -cosYaw * splat.nu + sinYaw * splat.nv;
    let normalLength = vectorLength(nx, ny, nz) || 1;
    nx /= normalLength;
    ny /= normalLength;
    nz /= normalLength;
    let ux = 0;
    let uy = 1;
    let uz = 0;
    if (Math.abs(ny) > 0.8) {
      ux = sinYaw;
      uy = 0;
      uz = -cosYaw;
    }
    const dot = ux * nx + uy * ny + uz * nz;
    ux -= nx * dot;
    uy -= ny * dot;
    uz -= nz * dot;
    normalLength = vectorLength(ux, uy, uz) || 1;
    ux /= normalLength;
    uy /= normalLength;
    uz /= normalLength;
    basis[0] = uy * nz - uz * ny;
    basis[3] = uz * nx - ux * nz;
    basis[6] = ux * ny - uy * nx;
    basis[1] = ux;
    basis[4] = uy;
    basis[7] = uz;
    basis[2] = nx;
    basis[5] = ny;
    basis[8] = nz;
    setSlotTransform(slot, basis, x + nx * 0.015, splat.Y + splat.h + ny * 0.015, z + nz * 0.015, size);
  };
  const updateMelonSplats = (dt) => {
    for (let i = 0; i < MELON_SPLAT_COUNT; i++) {
      const splat = melonSplats[i];
      const slot = firstMelonSplatSlot + i;
      if (splat.t < 0) {
        hideSlot(slot);
        continue;
      }
      const car = splat.o;
      splat.t += dt;
      if (splat.t > 45 || (car && (car.gone || Math.abs(car.x - player.x) + Math.abs(car.y - player.y) > 160))) {
        splat.t = -1;
        continue;
      }
      poseSplat(splat, slot);
    }
  };
  return { addMelonSplat, updateMelonSplats };
}

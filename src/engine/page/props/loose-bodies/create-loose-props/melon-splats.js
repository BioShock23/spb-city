import { vectorLength } from '../../../../shared/math/vector-length.js';
import { MELON_SPLAT_COUNT } from './splat-shapes.js';
import { fitSplatToCar } from './fit-splat-to-car.js';

/** пятна арбуза на машинах: едут вместе с машиной, через 45 секунд исчезают */
export function createMelonSplats({ context, findVehicleAt, firstMelonSplatSlot, setSlotTransform, hideSlot }) {
  const { player, propGeometries: protos } = context;
  let melonSplatCursor = 0;
  const melonSplats = Array.from(
    {
      length: MELON_SPLAT_COUNT,
    },
    () => ({
      age: -1,
      owner: null,
      forwardOffset: 0,
      sideOffset: 0,
      heightOffset: 0,
      forwardNormal: 0,
      sideNormal: 0,
      upNormal: 0,
      carX: 0,
      carZ: 0,
      carY: 0,
      sinYaw: 0,
      cosYaw: 1,
      scale: 1,
      r: 0,
    }),
  );
  const basis = new Float64Array(9);
  const addMelonSplat = (x, y, z, nx, ny, nz) => {
    const vehicle = findVehicleAt(x, z);
    if (!vehicle || (!vehicle.owner && (vehicle.vx || vehicle.vz))) {
      return;
    }
    const dx = x - vehicle.x;
    const dz = z - vehicle.z;
    const splat = melonSplats[(melonSplatCursor = (melonSplatCursor + 1) % MELON_SPLAT_COUNT)];
    splat.owner = vehicle.owner;
    splat.carX = vehicle.x;
    splat.carZ = vehicle.z;
    splat.carY = vehicle.y;
    splat.sinYaw = vehicle.sinYaw;
    splat.cosYaw = vehicle.cosYaw;
    splat.forwardOffset = dx * vehicle.sinYaw - dz * vehicle.cosYaw;
    splat.sideOffset = dx * vehicle.cosYaw + dz * vehicle.sinYaw;
    splat.heightOffset = Math.min(y - vehicle.y, vehicle.big ? 9 : 1.15);
    splat.forwardNormal = nx * vehicle.sinYaw - nz * vehicle.cosYaw;
    splat.sideNormal = nx * vehicle.cosYaw + nz * vehicle.sinYaw;
    splat.upNormal = ny;
    if (!vehicle.big && Math.abs(ny) < 0.6) {
      fitSplatToCar(splat, protos.kinds && (protos.kinds[vehicle.owner ? vehicle.owner.kind | 0 : 0] || protos.kinds[0]));
    }
    splat.age = 0;
    splat.scale = 1 + Math.random() * 0.5;
    splat.r = (Math.random() - 0.5) * 0.5;
  };
  const poseSplat = (splat, slot) => {
    const car = splat.owner;
    if (car) {
      splat.carX = car.x;
      splat.carZ = -car.y;
      splat.carY = car.z || 0;
      splat.sinYaw = Math.sin(car.yaw);
      splat.cosYaw = Math.cos(car.yaw);
    }
    const sinYaw = splat.sinYaw;
    const cosYaw = splat.cosYaw;
    const x = splat.carX + sinYaw * splat.forwardOffset + cosYaw * splat.sideOffset;
    const z = splat.carZ - cosYaw * splat.forwardOffset + sinYaw * splat.sideOffset;
    const size = splat.scale * (splat.age < 0.06 ? 0.5 + splat.age * 8 : 1) * (splat.age > 41 ? Math.max(0.01, (45 - splat.age) / 4) : 1);
    let nx = sinYaw * splat.forwardNormal + cosYaw * splat.sideNormal;
    let ny = splat.upNormal;
    let nz = -cosYaw * splat.forwardNormal + sinYaw * splat.sideNormal;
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
    setSlotTransform(slot, basis, x + nx * 0.015, splat.carY + splat.heightOffset + ny * 0.015, z + nz * 0.015, size);
  };
  const updateMelonSplats = (dt) => {
    for (let i = 0; i < MELON_SPLAT_COUNT; i++) {
      const splat = melonSplats[i];
      const slot = firstMelonSplatSlot + i;
      if (splat.age < 0) {
        hideSlot(slot);
        continue;
      }
      const car = splat.owner;
      splat.age += dt;
      if (splat.age > 45 || (car && (car.gone || Math.abs(car.x - player.x) + Math.abs(car.y - player.y) > 160))) {
        splat.age = -1;
        continue;
      }
      poseSplat(splat, slot);
    }
  };
  return { addMelonSplat, updateMelonSplats };
}

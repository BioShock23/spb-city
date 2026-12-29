import { vectorLength } from '../../../../shared/math/vector-length.js';
import { SNOW_SPLAT_COUNT } from './splat-shapes.js';

/** пятна снега на стенах и земле: держатся 50 секунд и только зимой */
export function createSnowSplats({ isWinter, firstSnowSplatSlot, setSlotTransform, hideSlot }) {
  let snowSplatCursor = 0;
  const snowSplats = Array.from(
    {
      length: SNOW_SPLAT_COUNT,
    },
    () => ({
      age: -1,
      x: 0,
      y: 0,
      z: 0,
      nx: 0,
      nz: 0,
      ny: 0,
      scale: 1,
    }),
  );
  const basis = new Float64Array(9);
  const addSnowSplat = (x, y, z, nx, ny, nz) => {
    const splat = snowSplats[(snowSplatCursor = (snowSplatCursor + 1) % SNOW_SPLAT_COUNT)];
    splat.age = 0;
    splat.x = x + nx * 0.012;
    splat.y = y;
    splat.z = z + nz * 0.012;
    splat.nx = nx;
    splat.ny = ny;
    splat.nz = nz;
    splat.scale = 0.9 + Math.random() * 0.6;
  };
  const updateSnowSplats = (dt) => {
    for (let i = 0; i < SNOW_SPLAT_COUNT; i++) {
      const splat = snowSplats[i];
      const slot = firstSnowSplatSlot + i;
      if (splat.age < 0) {
        hideSlot(slot);
        continue;
      }
      const previousAge = splat.age;
      splat.age += dt;
      if (splat.age > 50 || !isWinter()) {
        splat.age = -1;
        continue;
      }
      if (previousAge > 0 && previousAge < 44) {
        continue;
      }
      const size = splat.scale * (splat.age < 0.05 ? 0.6 + splat.age * 8 : 1) * (splat.age > 45 ? Math.max(0.01, (50 - splat.age) / 5) : 1);
      const isFlat = Math.abs(splat.ny) > 0.7 ? 1 : 0;
      const isWall = 1 - isFlat;
      const dot = isFlat * splat.nx + isWall * splat.ny;
      let ux = isFlat - splat.nx * dot;
      let uy = isWall - splat.ny * dot;
      let uz = -splat.nz * dot;
      const normalLength = vectorLength(ux, uy, uz) || 1;
      ux /= normalLength;
      uy /= normalLength;
      uz /= normalLength;
      const vx = uy * splat.nz - uz * splat.ny;
      const vy = uz * splat.nx - ux * splat.nz;
      const vz = ux * splat.ny - uy * splat.nx;
      basis[0] = vx;
      basis[3] = vy;
      basis[6] = vz;
      basis[1] = ux;
      basis[4] = uy;
      basis[7] = uz;
      basis[2] = splat.nx;
      basis[5] = splat.ny;
      basis[8] = splat.nz;
      setSlotTransform(slot, basis, splat.x, splat.y, splat.z, size);
    }
  };
  return { addSnowSplat, updateSnowSplats };
}

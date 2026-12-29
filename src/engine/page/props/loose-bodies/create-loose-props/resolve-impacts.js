/** разбирает накопленные удары: арбуз раскалывается, снежок рассыпается и оставляет пятно */
export function createImpactResolver({ context, impacts, releaseUnit, spawnBody, playImpact, addMelonSplat, addSnowSplat }) {
  const { citySound: sound, particles } = context;
  const splitMelon = (body, x, y, z, nx, ny, nz) => {
    releaseUnit(body.unit);
    for (const side of [1, -1]) {
      const half = spawnBody(
        -4,
        body.x + side * 0.07,
        body.y + 0.02,
        body.z,
        body.vx * 0.45 + nx * 1.4 + side * 1.6 * nz,
        1.7 + Math.random(),
        body.vz * 0.45 + nz * 1.4 - side * 1.6 * nx,
      );
      half.yaw(Math.random() * 6, side * 1.3, 0.4);
      half.spinX = side * 6;
      half.spinZ = -side * 5;
    }
    particles.emit(26, x, y + 0.05, z, nx * 2.4, 2.2, nz * 2.4, 2.6, 0.035, 0.8, 9.8, 0.75, 0.04, 0.03, 1);
    particles.emit(8, x, y + 0.05, z, nx * 2, 2, nz * 2, 2, 0.03, 0.8, 9.8, 0.1, 0.28, 0.05, 1);
    if (sound.hit) {
      sound.hit('melon', 0.8, context.pan(x, -z));
    }
    addMelonSplat(x, y, z, nx, ny, nz);
  };
  const burstSnow = (body, x, y, z, nx, ny, nz) => {
    const unit = body.unit;
    const tile = unit.tile;
    const spotIndex = unit.spotIndex;
    releaseUnit(unit);
    if (tile && tile.spotUnits) {
      tile.spotUnits[spotIndex] = -2;
    }
    particles.emit(
      20,
      x,
      y,
      z,
      nx * 1.8 + body.vx * 0.06,
      ny * 1.8 + 0.8,
      nz * 1.8 + body.vz * 0.06,
      1.7,
      0.045,
      0.65,
      6,
      0.86,
      0.89,
      0.95,
      1,
    );
    particles.emit(7, x, y, z, nx * 0.6, 0.2, nz * 0.6, 0.7, 0.24, 0.8, 0.6, 0.86, 0.89, 0.95, 0.35);
    playImpact('snow', 7, x, z);
  };
  const resolveImpacts = () => {
    for (let i = 0; i < impacts.length; i += 8) {
      const body = impacts[i];
      const x = impacts[i + 1];
      const y = impacts[i + 2];
      const z = impacts[i + 3];
      const nx = impacts[i + 4];
      const ny = impacts[i + 5];
      const nz = impacts[i + 6];
      const effect = impacts[i + 7];
      if (body.on) {
        if (effect == 2) {
          splitMelon(body, x, y, z, nx, ny, nz);
          continue;
        }
        burstSnow(body, x, y, z, nx, ny, nz);
        if (effect == 1) {
          addSnowSplat(x, y, z, nx, ny, nz);
        }
      }
    }
    impacts.length = 0;
  };
  return resolveImpacts;
}

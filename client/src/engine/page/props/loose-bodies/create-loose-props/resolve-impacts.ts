// @ts-nocheck
/** разбирает накопленные удары: ком снега рассыпается */
export function createImpactResolver({ context, impacts, releaseUnit, playImpact }) {
  const { particles } = context;
  const burstSnow = (body, x, y, z, nx: number, ny: number, nz: number) => {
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
    for (let i = 0; i < impacts.length; i += 7) {
      const body = impacts[i];
      const x = impacts[i + 1];
      const y = impacts[i + 2];
      const z = impacts[i + 3];
      const nx = impacts[i + 4];
      const ny = impacts[i + 5];
      const nz = impacts[i + 6];
      if (body.on) {
        burstSnow(body, x, y, z, nx, ny, nz);
      }
    }
    impacts.length = 0;
  };
  return resolveImpacts;
}

import { vectorLength } from '../../../shared/math/vector-length.js';

const BANNER_SCAN_RADIUS = 72;

const laundryKinds = ['shirt', 'jeans', 'towel', 'sock'];

const layoutSheet = (sheet, x, y, z, ux, uy, uz, width, vx, vy, vz, height) => {
  sheet.rx = width / (sheet.nx - 1);
  sheet.ry = height / (sheet.ny - 1);
  for (let j = 0; j < sheet.ny; j++) {
    for (let i = 0; i < sheet.nx; i++) {
      const i3 = (j * sheet.nx + i) * 3;
      const alongU = sheet.rx * i;
      const alongV = sheet.ry * j;
      sheet.X[i3] = sheet.L[i3] = sheet.P[i3] = x + ux * alongU + vx * alongV;
      sheet.X[i3 + 1] = sheet.L[i3 + 1] = sheet.P[i3 + 1] = y + uy * alongU + vy * alongV;
      sheet.X[i3 + 2] = sheet.L[i3 + 2] = sheet.P[i3 + 2] = z + uz * alongU + vz * alongV;
    }
  }
  sheet.pin.fill(0);
};

/** бельевые верёвки и растяжки: занимают места на загруженных тайлах рядом с игроком и освобождают дальние */
export function createInstallationRefresh({ context, installations, view, setSheetArt, findMount }) {
  const { pl: player, det: detailTiles, cur: getConditions } = context;
  const hangLaundry = (clothSheets, mount) => {
    const [x, y, heading] = mount;
    const sinH = Math.sin(heading);
    const cosH = Math.cos(heading);
    let offset = -2.15;
    clothSheets.forEach((sheet, i) => {
      const width = [1.25, 0.72, 0.5, 0.5, 0.44][i];
      const height = [1.2, 0.72, 0.95, 0.8, 0.42][i];
      layoutSheet(sheet, x + sinH * offset, 1.95, -(y + cosH * offset), sinH, 0, -cosH, width, 0, -1, 0, height);
      for (let i2 = 0; i2 < sheet.nx; i2++) {
        sheet.pin[i2] = i == 1 || i == 4 || i2 == 0 || i2 == sheet.nx - 1 || (i == 0 && i2 % 2 == 0) ? 1 : 0;
      }
      offset += width + 0.2;
      setSheetArt(sheet, i ? laundryKinds[i - 1] : 'sheet');
    });
  };
  const hangBanner = (installation, mount, seed) => {
    const sheet = installation.s[0];
    const [x0, y0, x1, y1, hangHeight] = mount;
    const span = vectorLength(x1 - x0, y1 - y0);
    const bannerWidth = Math.min(9.5, span - 3.2);
    const dirX = (x1 - x0) / span;
    const dirY = (y1 - y0) / span;
    const margin = (span - bannerWidth) / 2;
    layoutSheet(sheet, x0 + dirX * margin, hangHeight, -(y0 + dirY * margin), dirX, 0, -dirY, bannerWidth, 0, -1, 0, bannerWidth * 0.109);
    const columns = sheet.nx;
    const rows = sheet.ny;
    for (let i = 0; i < columns; i++) {
      sheet.pin[i] = 1;
    }
    sheet.pin[(rows - 1) * columns] = sheet.pin[rows * columns - 1] = 2;
    installation.art = getConditions().win > 0.5 ? 'b0' : (seed * 53) % 1 < 0.5 ? 'b1' : 'b2';
    installation.sd = 2;
  };
  function activateInstallation(installation, mount, seed) {
    const clothSheets = installation.s;
    installation.m = mount;
    for (const sheet of clothSheets) {
      sheet.on = true;
    }
    for (const rod of installation.r) {
      rod.on = true;
      rod.h = installation.k == 12;
    }
    view.needsReindex = true;
    if (installation.k == 11) {
      hangLaundry(clothSheets, mount);
    } else {
      hangBanner(installation, mount, seed);
    }
  }
  const releaseInstallation = (installation) => {
    installation.e = null;
    for (const sheet of installation.s) {
      sheet.on = false;
    }
    for (const rod of installation.r) {
      rod.on = false;
    }
    view.needsReindex = true;
  };
  const releaseDistant = (isRich, isWinter, wasWinter) => {
    for (const installation of installations) {
      if (installation.e) {
        const dx = installation.x - player.x;
        const dy = installation.y - player.y;
        if (
          dx * dx + dy * dy > (installation.k == 12 ? 12000 : 7200) ||
          detailTiles.get(installation.e.t) !== installation.e ||
          (!isRich && !installation.lite) ||
          isWinter != wasWinter ||
          (installation.k == 11 && isWinter)
        ) {
          releaseInstallation(installation);
        }
      }
    }
  };
  const occupySpot = (tile, i, isRich) => {
    const spots = tile.loose;
    const kind = spots[i];
    const x = spots[i + 1];
    const y = spots[i + 2];
    const slot = installations.find((slot) => slot.k == kind && !slot.e && (isRich || slot.lite));
    if (!slot) {
      return;
    }
    const mounts = tile.mnt || (tile.mnt = new Map());
    let mount = mounts.get(i);
    if (mount === undefined) {
      mount = findMount(kind, x, y, spots[i + 3]);
      mounts.set(i, mount);
    }
    if (mount) {
      slot.e = tile;
      slot.i = i;
      slot.x = x;
      slot.y = y;
      activateInstallation(slot, mount, spots[i + 4]);
    }
  };
  const refreshInstallations = (isRich, isWinter, wasWinter) => {
    releaseDistant(isRich, isWinter, wasWinter);
    for (const scanRadius of [38, BANNER_SCAN_RADIUS]) {
      for (const tile of detailTiles.values()) {
        const spots = tile.loose;
        if (!(!spots || Math.abs(tile.ox + 250 - player.x) > 340 || Math.abs(tile.oy + 250 - player.y) > 340)) {
          for (let i = 0; i < spots.length; i += 5) {
            const kind = spots[i];
            if (kind < 11 || (kind == 11 && isWinter)) {
              continue;
            }
            const x = spots[i + 1];
            const y = spots[i + 2];
            const reach = kind == 12 ? scanRadius * 1.4 : scanRadius;
            if (
              (x - player.x) ** 2 + (y - player.y) ** 2 > reach * reach ||
              installations.some((other) => other.e === tile && other.i == i)
            ) {
              continue;
            }
            occupySpot(tile, i, isRich);
          }
        }
      }
    }
  };
  return refreshInstallations;
}

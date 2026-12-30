import { vectorLength } from '../../../shared/math/vector-length.ts';
import type { Flag } from '../../../shared/math/scalar.ts';
import type { DetailTile } from '../../tiles/tile-assembly/kit.ts';
import type { ClothContext } from '../cloth.ts';
import type { ClothView, SetSheetArt } from './cloth-mesh.ts';
import type { createMountSearch } from './mounts.ts';
import type { ClothInstallation, ClothSheet } from './parts.ts';

const BANNER_SCAN_RADIUS = 72;

const laundryKinds = ['shirt', 'jeans', 'towel', 'sock'];

const layoutSheet = (sheet: ClothSheet, x: number, y: number, z: number, ux: number, uy: number, uz: number, width: number, vx: number, vy: number, vz: number, height: number) => {
  sheet.columnSpacing = width / (sheet.columns - 1);
  sheet.rowSpacing = height / (sheet.rows - 1);
  for (let j = 0; j < sheet.rows; j++) {
    for (let i = 0; i < sheet.columns; i++) {
      const i3 = (j * sheet.columns + i) * 3;
      const alongU = sheet.columnSpacing * i;
      const alongV = sheet.rowSpacing * j;
      sheet.positions[i3] = sheet.previousPositions[i3] = sheet.restPositions[i3] = x + ux * alongU + vx * alongV;
      sheet.positions[i3 + 1] = sheet.previousPositions[i3 + 1] = sheet.restPositions[i3 + 1] = y + uy * alongU + vy * alongV;
      sheet.positions[i3 + 2] = sheet.previousPositions[i3 + 2] = sheet.restPositions[i3 + 2] = z + uz * alongU + vz * alongV;
    }
  }
  sheet.pin.fill(0);
};

interface InstallationParts {
  context: ClothContext;
  installations: ClothInstallation[];
  view: ClothView;
  setSheetArt: SetSheetArt;
  findMount: ReturnType<typeof createMountSearch>;
}

/** бельевые верёвки и растяжки: занимают места на загруженных тайлах рядом с игроком и освобождают дальние */
export function createInstallationRefresh({ context, installations, view, setSheetArt, findMount }: InstallationParts) {
  const { player, detailTiles, getConditions } = context;
  const hangLaundry = (clothSheets: ClothSheet[], mount: number[]) => {
    const [x, y, heading] = mount;
    const sinH = Math.sin(heading);
    const cosH = Math.cos(heading);
    let offset = -2.15;
    clothSheets.forEach((sheet, i) => {
      const width = [1.25, 0.72, 0.5, 0.5, 0.44][i];
      const height = [1.2, 0.72, 0.95, 0.8, 0.42][i];
      layoutSheet(sheet, x + sinH * offset, 1.95, -(y + cosH * offset), sinH, 0, -cosH, width, 0, -1, 0, height);
      for (let i2 = 0; i2 < sheet.columns; i2++) {
        sheet.pin[i2] = i == 1 || i == 4 || i2 == 0 || i2 == sheet.columns - 1 || (i == 0 && i2 % 2 == 0) ? 1 : 0;
      }
      offset += width + 0.2;
      setSheetArt(sheet, i ? laundryKinds[i - 1] : 'sheet');
    });
  };
  const hangBanner = (installation: ClothInstallation, mount: number[], seed: number) => {
    const sheet = installation.sheets[0];
    const [x0, y0, x1, y1, hangHeight] = mount;
    const span = vectorLength(x1 - x0, y1 - y0);
    const bannerWidth = Math.min(9.5, span - 3.2);
    const dirX = (x1 - x0) / span;
    const dirY = (y1 - y0) / span;
    const margin = (span - bannerWidth) / 2;
    layoutSheet(sheet, x0 + dirX * margin, hangHeight, -(y0 + dirY * margin), dirX, 0, -dirY, bannerWidth, 0, -1, 0, bannerWidth * 0.109);
    const columns = sheet.columns;
    const rows = sheet.rows;
    for (let i = 0; i < columns; i++) {
      sheet.pin[i] = 1;
    }
    sheet.pin[(rows - 1) * columns] = sheet.pin[rows * columns - 1] = 2;
    installation.bannerArt = getConditions().win > 0.5 ? 'newYearBanner' : (seed * 53) % 1 < 0.5 ? 'whiteNightsBanner' : 'windBanner';
    installation.facingSide = 2;
  };
  function activateInstallation(installation: ClothInstallation, mount: number[], seed: number) {
    const clothSheets = installation.sheets;
    installation.mount = mount;
    for (const sheet of clothSheets) {
      sheet.on = true;
    }
    for (const rod of installation.r) {
      rod.on = true;
      rod.isHorizontal = installation.kind == 12;
    }
    view.needsReindex = true;
    if (installation.kind == 11) {
      hangLaundry(clothSheets, mount);
    } else {
      hangBanner(installation, mount, seed);
    }
  }
  const releaseInstallation = (installation: ClothInstallation) => {
    installation.tile = null;
    for (const sheet of installation.sheets) {
      sheet.on = false;
    }
    for (const rod of installation.r) {
      rod.on = false;
    }
    view.needsReindex = true;
  };
  const releaseDistant = (isRich: Flag, isWinter: number, wasWinter: number) => {
    for (const installation of installations) {
      if (installation.tile) {
        const dx = installation.x! - player.x;
        const dy = installation.y! - player.y;
        if (
          dx * dx + dy * dy > (installation.kind == 12 ? 12000 : 7200) ||
          detailTiles.get(installation.tile.tileIndex) !== installation.tile ||
          (!isRich && !installation.lite) ||
          isWinter != wasWinter ||
          (installation.kind == 11 && isWinter)
        ) {
          releaseInstallation(installation);
        }
      }
    }
  };
  const occupySpot = (tile: DetailTile, i: number, isRich: Flag) => {
    const spots = tile.loose;
    const kind = spots[i];
    const x = spots[i + 1];
    const y = spots[i + 2];
    const slot = installations.find((slot) => slot.kind == kind && !slot.tile && (isRich || slot.lite));
    if (!slot) {
      return;
    }
    const mounts = tile.clothMounts || (tile.clothMounts = new Map());
    let mount = mounts.get(i);
    if (mount === undefined) {
      mount = findMount(kind, x, y, spots[i + 3]);
      mounts.set(i, mount);
    }
    if (mount) {
      slot.tile = tile;
      slot.spotOffset = i;
      slot.x = x;
      slot.y = y;
      activateInstallation(slot, mount, spots[i + 4]);
    }
  };
  const refreshInstallations = (isRich: Flag, isWinter: number, wasWinter: number) => {
    releaseDistant(isRich, isWinter, wasWinter);
    for (const scanRadius of [38, BANNER_SCAN_RADIUS]) {
      for (const tile of detailTiles.values()) {
        const spots = tile.loose;
        if (!(!spots || Math.abs(tile.originX + 250 - player.x) > 340 || Math.abs(tile.originY + 250 - player.y) > 340)) {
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
              installations.some((other) => other.tile === tile && other.spotOffset == i)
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

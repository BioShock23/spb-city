import type { decodeDistrictSync } from '../../tiles/district-helpers.ts';
import { MeshBuilder } from '../../../shared/geometry/mesh-builder.ts';
import { addStrokeText } from './kit.ts';
import { vectorLength } from '../../../shared/math/vector-length.ts';

const stationConcrete = [172, 170, 164];

const stationFrameColor = [52, 54, 58];

const stationWallColor = [200, 186, 150];

const stationGlass = [44, 56, 68];

const signWhite = [232, 232, 228];

const mastGrey = [120, 124, 128];

/** вагон метро с окнами, дверями и крышей */
const addMetroCar = (mesh: MeshBuilder, x: number, y: number, heading: number, hasEndWindows: number) => {
  const carBlue = [30, 70, 150];
  const carSilver = [206, 212, 218];
  mesh
    .at(x, y, heading)
    .box(0, 1, 0, 19.2, 1.1, 2.7, 9, carBlue)
    .box(0, 2.1, 0, 19.2, 0.95, 2.68, 9, carSilver)
    .box(0, 3.05, 0, 19.2, 0.45, 2.7, 9, carBlue);
  for (const side of [1, -1]) {
    mesh.face(
      [
        [-19.2 / 2, 3.5, side * 1.35],
        [19.2 / 2, 3.5, side * 1.35],
        [19.2 / 2, 3.9, side * 0.5],
        [-19.2 / 2, 3.9, side * 0.5],
      ],
      [0, 1, side],
      9,
      [130, 134, 138],
    );
    for (let door = 0; door < 4; door++) {
      mesh
        .box((door - 1.5) * 4.7, 1.05, side * 1.36, 1.35, 2.25, 0.05, 9, [60, 104, 180])
        .box((door - 1.5) * 4.7, 2.15, side * 1.38, 1, 0.85, 0.05, 18, stationGlass);
    }
    for (let windowIndex = 0; windowIndex < 3; windowIndex++) {
      mesh.box((windowIndex - 1) * 4.7, 2.15, side * 1.35, 2.6, 0.8, 0.05, 18, stationGlass);
    }
  }
  mesh.face(
    [
      [-19.2 / 2, 3.9, -0.5],
      [19.2 / 2, 3.9, -0.5],
      [19.2 / 2, 3.9, 0.5],
      [-19.2 / 2, 3.9, 0.5],
    ],
    [0, 1, 0],
    9,
    [130, 134, 138],
  );
  for (const end of [1, -1]) {
    mesh.box(end * 6.4, 0.3, 0, 2.6, 0.7, 2, 9, [36, 38, 42]);
    if (hasEndWindows) {
      mesh.box((end * 19.2) / 2, 2.1, 0, 0.06, 0.95, 2.2, 18, stationGlass);
    }
  }
};

/** станция Девяткино, стройки, вывески МЕГА и красные будки */
export function buildOutskirtsSites(city: ReturnType<typeof decodeDistrictSync>) {
  const mesh = new MeshBuilder();
  {
    const placeStation = () => mesh.at(7034, 12317, 71.34);
    placeStation();
    mesh
      .box(85, 1, 15, 250, 6.6, 31, 15, stationWallColor)
      .box(85, 1, 15, 250.3, 0.9, 31.3, 15, [126, 122, 114])
      .box(85, 7.6, 15, 256, 1.5, 50.4, 15, stationConcrete)
      .box(85, 9.1, 15, 214, 1.7, 15, 15, [150, 150, 148]);
    for (let i = 0; i < 14; i++) {
      mesh.box(-15 + i * 15.4, 10.8, 15, 7, 0.5, 9, 18, [70, 84, 96]);
    }
    for (let i = 0; i <= 40; i++) {
      for (const z of [-5.6, 35.6]) {
        mesh.box(-37 + i * 6.1, 7.05, z, 0.5, 0.6, 8.6, 15, [150, 148, 142]);
      }
    }
    for (let i = 0; i <= 20; i++) {
      for (const z of [-7.6, 37.6]) {
        mesh.box(-37 + i * 12.2, 1, z, 0.7, 6.2, 0.7, 15, stationConcrete);
      }
    }
    for (let i = 0; i <= 20; i++) {
      for (const side of [-1, 1]) {
        const x = -37 + i * 12.2;
        const z = 15 + side * 15.6;
        if (i % 5 == 2) {
          mesh
            .box(x, 1, z, 4.6, 2.7, 0.14, 18, stationGlass)
            .box(x, 3.8, z, 5, 0.4, 0.5, 15, stationFrameColor)
            .box(x, 1, z + side * 0.05, 0.12, 2.7, 0.14, 15, stationFrameColor);
        } else {
          mesh.box(x, 3.1, z, 7.4, 2.3, 0.12, 18, stationGlass).box(x, 2.9, z, 7.7, 0.16, 0.3, 15, stationConcrete);
        }
      }
    }
    for (const side of [-1, 1]) {
      mesh
        .box(85, 0, 15 + side * 20.6, 250, 1.12, 9.4, 15, [146, 144, 138])
        .box(85, 1.12, 15 + side * 24.7, 250, 0.02, 0.35, 15, [226, 196, 60])
        .box(85, 7.7, 15 + side * 25.3, 30, 2.2, 0.3, 15, [24, 46, 104]);
      for (const x of [-10, 180]) {
        mesh.box(x, 7.7, 15 + side * 25.3, 22, 1.8, 0.3, 15, [24, 46, 104]);
      }
      for (let i = 0; i < 9; i++) {
        mesh.box(-20 + i * 25, 1.12, 15 + side * 18.6, 2.2, 0.45, 0.5, 15, [96, 66, 42]);
      }
      addStrokeText(mesh, 'ДЕВЯТКИНО', 85, 8, 15 + side * 25.55, 1.7, 2.6, 0.13, 19, [236, 232, 220], side);
      for (const x of [-10, 180]) {
        addStrokeText(mesh, 'ДЕВЯТКИНО', x, 8.05, 15 + side * 25.55, 1.2, 1.9, 0.09, 19, [236, 232, 220], side);
      }
    }
    for (const side of [-1, 1]) {
      const endX = 85 + side * 125;
      mesh
        .box(endX + side * 0.2, 1, 15, 0.2, 3.2, 24, 18, stationGlass)
        .box(endX + side * 2.2, 4.4, 15, 4.4, 0.35, 26, 15, stationFrameColor);
      for (let i = 0; i <= 8; i++) {
        mesh.box(endX + side * 0.35, 1, 3 + i * 3, 0.16, 3.2, 0.16, 15, stationFrameColor);
      }
      for (let step = 0; step < 4; step++) {
        mesh.box(endX + side * (4.6 - step * 0.4), 0, 15, 1.2 + 0.8 * step, 0.25 * (step + 1), 26, 2, [150, 146, 140]);
      }
      const signSpot = mesh.w(endX + side * 0.5, 15);
      mesh.at(signSpot[0], -signSpot[1], 71.34 + (side > 0 ? 90 : -90));
      addStrokeText(mesh, 'ДЕВЯТКИНО', 2, 5.2, 0, 1.7, 1.65, 0.12, 19, [236, 232, 220], 1);
      addStrokeText(mesh, 'М', -8.4, 5.1, 0, 2, 1.5, 0.17, 19, [60, 120, 255], 1);
      placeStation();
    }
    mesh.solid(85, 15, 250, 50);
    for (let i = -1; i < 6; i++) {
      const x = i * 48;
      for (const z of [-19.4, 55]) {
        mesh.box(x, 0, z, 0.35, 8.8, 0.35, 15, mastGrey);
      }
      mesh.box(x, 8.3, -16, 0.16, 0.16, 7, 15, mastGrey).box(x, 8.3, 49.5, 0.16, 0.16, 11.4, 15, mastGrey);
    }
  }
  city.metroCars.forEach(([trainX, trainY, trainAngle], trainIndex) => addMetroCar(mesh, trainX, trainY, (trainAngle * 180) / Math.PI, 1));
  city.constructionSites.forEach(([siteX, siteY, siteAngle, houseLength, floors], siteIndex: number) => {
    if (!floors) {
      return;
    }
    const siteRandom = (salt: number) => {
      const noise = Math.sin(siteIndex * 12.9898 + salt * 78.233) * 43758.5453;
      return noise - Math.floor(noise);
    };
    const cladFloors = Math.floor(floors * siteRandom(2) * 0.7);
    const houseDepth = 15;
    const bays = Math.round(houseLength / 6.2);
    const wallColor = [
      [150, 96, 76],
      [196, 190, 176],
      [178, 176, 170],
      [186, 166, 128],
    ][siteIndex % 4];
    const concreteColor = [150, 148, 142];
    mesh.at(siteX, siteY, (siteAngle * 180) / Math.PI);
    for (let floor = 0; floor <= floors; floor++) {
      const floorY = floor * 3.05;
      mesh.box(0, floorY, 0, houseLength, 0.24, houseDepth, 9, concreteColor);
      if (floor == floors) {
        break;
      }
      if (floor < cladFloors) {
        mesh.box(0, floorY + 0.24, 0, houseLength - 0.5, 2.81, houseDepth - 0.5, 9, wallColor);
      } else {
        for (let column = 0; column <= bays; column++) {
          for (const z of [-houseDepth / 2 + 0.5, 0, houseDepth / 2 - 0.5]) {
            mesh.box((column / bays - 0.5) * (houseLength - 1), floorY + 0.24, z, 0.45, 2.81, 0.45, 9, concreteColor);
          }
        }
      }
      if (floor < cladFloors) {
        for (let windowIndex = 0; windowIndex < bays; windowIndex++) {
          for (const side of [1, -1]) {
            mesh.box(
              (windowIndex + 0.5 - bays / 2) * (houseLength / bays),
              floorY + 1,
              side * (houseDepth / 2 - 0.22),
              1.7,
              1.5,
              0.1,
              18,
              [26, 30, 34],
            );
          }
        }
      }
    }
    for (const coreOffset of [-0.28, 0.28]) {
      mesh.box(houseLength * coreOffset, 0, 0, 5, floors * 3.05 + 3.4, 6, 9, [162, 160, 154]);
    }
    for (let i = 0; i <= bays * 2; i++) {
      if (siteRandom(9 + i) > 0.35) {
        mesh.bar(
          (i / bays / 2 - 0.5) * (houseLength - 1),
          floors * 3.05,
          ((i % 3) - 1) * 6,
          (i / bays / 2 - 0.5) * (houseLength - 1),
          floors * 3.05 + 1.3,
          ((i % 3) - 1) * 6,
          0.05,
          23,
          [120, 70, 50],
        );
      }
    }
    mesh
      .box(
        houseLength / 2 + 1,
        0,
        -houseDepth / 2 - 6,
        6,
        2.6,
        2.4,
        9,
        [
          [70, 110, 170],
          [210, 210, 204],
          [190, 120, 50],
        ][siteIndex % 3],
      )
      .box(houseLength / 2 + 1, 2.6, -houseDepth / 2 - 6, 6, 2.6, 2.4, 9, [210, 210, 204]);
    mesh.box(-houseLength / 2 + 6, 0, -houseDepth / 2 - 6, 5, 1.1, 1.2, 9, [188, 176, 150]).solid(0, 0, houseLength, houseDepth);
  });
  city.footprints.forEach((area, areaIndex: number) => {
    if (
      area.kind != 2 ||
      !city.constructionSites.some((site: number[]) => site[4] && vectorLength(site[0] - area.x, site[1] - area.y) < Math.max(area.lotLength, area.w))
    ) {
      return;
    }
    const ring = area.outline;
    const fenceColor = [
      [44, 92, 150],
      [96, 120, 104],
      [196, 198, 196],
    ][areaIndex % 3];
    for (let i = 0; i < ring.length; i += 2) {
      const next = (i + 2) % ring.length;
      const dx = ring[next] - ring[i];
      const dy = ring[next + 1] - ring[i + 1];
      const sideLength = vectorLength(dx, dy);
      if (sideLength < 6) {
        continue;
      }
      const panels = Math.max(1, Math.round(sideLength / 40));
      for (let k = 0; k < panels; k++) {
        if (panels > 1 && k == areaIndex % panels && i == 0) {
          continue;
        }
        const t = (k + 0.5) / panels;
        mesh
          .at(ring[i] + dx * t, ring[i + 1] + dy * t, (Math.atan2(dy, dx) * 180) / Math.PI)
          .box(0, 0, 0, sideLength / panels - 0.1, 2.2, 0.08, 9, fenceColor);
      }
    }
  });
  for (const [signX, signY, signHeading] of [
    [10880, -4972, 154],
    [11236, -4778, 26],
    [10823, -5215, -97],
  ]) {
    mesh.at(signX, signY, signHeading);
    addStrokeText(mesh, 'МЕГА', 0, 13.6, 0, 6, 6.2, 0.45, 19, [238, 238, 232]);
    mesh.box(0, 13, -0.6, 27, 0.3, 0.3, 23, stationFrameColor);
  }
  {
    mesh
      .at(10770, -4962, 40)
      .box(0, 0, 0, 3.4, 26, 1.2, 15, [228, 228, 224])
      .box(0, 17, 0, 7.6, 8, 1.5, 15, [190, 30, 44])
      .solid(0, 0, 4, 2);
    for (const face of [1, -1]) {
      addStrokeText(mesh, 'МЕГА', 0, 19.4, face * 0.85, 2.8, 1.72, 0.17, 19, signWhite, face);
    }
  }
  for (const [boothX, boothY, boothHeading] of [
    [11236, -4012, 0],
    [11238.4, -4012, 0],
    [11330, -4012, 0],
  ]) {
    mesh
      .at(boothX, boothY, boothHeading)
      .box(0, 0, 0, 0.95, 0.2, 0.95, 15, [120, 16, 20])
      .box(0, 2.25, 0, 0.98, 0.35, 0.98, 15, [170, 20, 26])
      .dome(0, 2.6, 0, 0.5, 0.18, 15, [170, 20, 26], {
        segments: 12,
      });
    for (const cornerX of [-1, 1]) {
      for (const cornerZ of [-1, 1]) {
        mesh.box(cornerX * 0.42, 0.2, cornerZ * 0.42, 0.12, 2.05, 0.12, 15, [170, 20, 26]);
      }
    }
    mesh.box(0, 0.35, 0, 0.8, 1.9, 0.8, 18, [90, 104, 112]);
    for (let i = 1; i < 6; i++) {
      mesh.box(0, 0.2 + i * 0.34, 0, 0.86, 0.04, 0.86, 15, [170, 20, 26]);
    }
    mesh.solid(0, 0, 1, 1);
  }
  return mesh;
}

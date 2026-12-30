import { addPediment, addWindow, archOutline } from '../../facade-kit/kit.ts';
import { addUrn } from '../../facade-kit/build-winter-palace-facades.ts';
import { addFlatPolygon, addWallSlab } from '../../../../shared/geometry/relief-primitives.ts';
import { addCapital } from '../../../../shared/landmarks/statues.ts';
import { addMosaicIcon, gildedColor } from '../kit.ts';
import { addWingedOrnament, white } from './kit.ts';
import type { MeshBuilder } from '../../../../shared/geometry/mesh-builder.ts';
import type { QuadCorners } from '../../../tiles/tile-geometry.ts';

/** пилястры и карнизы */
const addPilasters = (builder: MeshBuilder) => {
  for (const x of [-12.2, -8.6, -4.6, 4.6, 8.6, 12.2]) {
    addWallSlab(builder, x, 1, 1.3, 18, 8, 8 + 0.45, white);
    addWallSlab(builder, x, 18.35, 1.75, 0.6, 8, 8 + 0.62, white);
    addCapital(builder, x, 16.7, 8 + 0.12, 0.62, 1.7, 15, white, 1);
    addWallSlab(builder, x, 1, 1.6, 0.55, 8, 8 + 0.6, white);
    addWallSlab(builder, x, 1.55, 1.45, 0.25, 8, 8 + 0.53, white);
  }
  addWallSlab(builder, 0, 0, 26.4, 1, 8 - 0.1, 8 + 0.6, [176, 166, 150], 2);
  addWallSlab(builder, 0, 10.6, 26.4, 0.5, 8, 8 + 0.4, white);
  addWallSlab(builder, 0, 11.1, 26.6, 0.18, 8, 8 + 0.55, white);
  addWallSlab(builder, 0, 18.95, 26.6, 0.35, 8, 8 + 0.62, white);
  addWallSlab(builder, 0, 19.3, 26.4, 0.7, 8, 8 + 0.5, white);
  for (let i = 0; i < 44; i++) {
    addWallSlab(builder, (i - 21.5) * 0.6, 19.72, 0.3, 0.28, 8 + 0.4, 8 + 0.75, white);
  }
  addWallSlab(builder, 0, 20.02, 27.4, 0.3, 8 - 0.2, 8 + 1.05, white);
  addWallSlab(builder, 0, 20.32, 27.8, 0.4, 8 - 0.2, 8 + 1.25, white);
};

/** окна и мозаика над входом */
const addWindowsAndMosaic = (builder: MeshBuilder) => {
  for (const x of [-10.4, 10.4, -6.6, 6.6]) {
    addWindow(builder, x, 3, 1.5, 5, 8, {
      r: 0.75,
      frameColor: white,
      uv: [2, 5],
      segments: 10,
      sill: 1,
    });
    addWingedOrnament(builder, x, 8.95, 8 + 0.12, 1, white);
    addWindow(builder, x, 12.4, 1.5, 3.6, 8, {
      frameColor: white,
      uv: [2, 4],
      sill: 1,
    });
    addPediment(builder, x, 16.45, 2.5, 0.55, 8, 8 + 0.5, white, Math.abs(x) > 8);
  }
  addFlatPolygon(builder, archOutline(0, 11.4, 5.6, 6.6, 2.8, 14), 8 + 0.14, white);
  addFlatPolygon(builder, archOutline(0, 11.65, 5.1, 6.1, 2.55, 14), 8 + 0.2, [70, 100, 150], 36);
  for (const [x, halfSpan] of [
    [0, 3.7],
    [-1.35, 3],
    [1.35, 3],
  ]) {
    addMosaicIcon(
      builder,
      x,
      11.75,
      halfSpan * 0.42,
      halfSpan * 1.25,
      8 + 0.26,
      x ? (x < 0 ? [60, 100, 70] : [150, 60, 50]) : [60, 90, 170],
    );
  }
  addWingedOrnament(builder, 0, 18.5, 8 + 0.5, 1.3, white);
};

/** филёнчатая дверь в арке */
const addDoor = (builder: MeshBuilder) => {
  addFlatPolygon(builder, archOutline(0, 0.4, 3.6, 6.6, 1.8, 14), 8 + 0.3, white);
  addFlatPolygon(builder, archOutline(0, 0.4, 2.8, 6, 1.4, 14), 8 + 0.35, [74, 50, 34]);
  for (const side of [1, -1]) {
    for (const [y, panelHeight] of [
      [0.7, 1.1],
      [2, 1.5],
      [3.7, 1],
    ]) {
      for (const [inset, depth] of [
        [0, 0.44],
        [0.12, 0.5],
      ]) {
        addWallSlab(
          builder,
          side * 0.68,
          y + inset,
          1.05 - inset * 2,
          panelHeight - inset * 2,
          8 + 0.34,
          8 + depth,
          inset ? [96, 66, 44] : [112, 78, 52],
        );
      }
    }
    builder.ball(side * 0.12, 2.9, 8 + 0.5, 0.07, 0.1, 0.08, 11, gildedColor, 7);
  }
  addWallSlab(builder, 0, 4.95, 2.8, 0.16, 8 + 0.34, 8 + 0.55, [112, 78, 52]);
  addWingedOrnament(builder, 0, 5.7, 8 + 0.45, 0.95, gildedColor, 11);
};

/** крыльцо: колонны и фронтон */
const addPorch = (builder: MeshBuilder) => {
  for (const side of [1, -1]) {
    for (const x of [2.5, 3.5]) {
      builder.col(side * x, 0.4, 8 + 1.3, 0.32, 7.2, 15, white);
    }
  }
  addWallSlab(builder, 0, 7.6, 8.4, 0.5, 8, 8 + 1.9, white);
  addWallSlab(builder, 0, 8.1, 8.7, 0.2, 8, 8 + 2.1, white);
  addWallSlab(builder, 0, 8.3, 9, 0.14, 8, 8 + 2.3, white);
  addPediment(builder, 0, 8.42, 9, 1.75, 8, 8 + 2.05, white);
  for (const side of [1, -1]) {
    const pedimentVertex = (vx: number, vy: number, vz: number) => builder.addVertex(vx * side, vy, 8 + vz, 0.35 * side, 0.9, 0, 15, white, vx, vz);
    const slopeQuad: QuadCorners = [
      pedimentVertex(4.6, 8.42, 2.35),
      pedimentVertex(4.6, 8.42, 0),
      pedimentVertex(0, 10.35, 0),
      pedimentVertex(0, 10.35, 2.35),
    ];
    const faceVertex = (fx: number, fy: number) => builder.addVertex(fx * side, fy, 8 + 2.35, 0, 0, 1, 15, white, fx, fy);
    const faceQuad: QuadCorners = [faceVertex(4.6, 8.42), faceVertex(0, 10.35), faceVertex(0, 10.05), faceVertex(3.9, 8.42)];
    if (side > 0) {
      builder.addQuad(...slopeQuad);
      builder.addQuad(...faceQuad);
    } else {
      builder.addQuad(slopeQuad[1], slopeQuad[0], slopeQuad[3], slopeQuad[2]);
      builder.addQuad(faceQuad[1], faceQuad[0], faceQuad[3], faceQuad[2]);
    }
  }
  addWingedOrnament(builder, 0, 9.1, 8 + 2.1, 1.1, white);
};

/** волюты с вазами по бокам от башни */
const addVolutes = (builder: MeshBuilder) => {
  for (const side of [1, -1]) {
    const profile = [];
    for (let i = 0; i <= 8; i++) {
      const t = i / 8;
      profile.push([side * (6.5 + 6 * (1 - Math.sin(t * 1.5708))), 21 + 10 * (1 - Math.cos(t * 1.5708))]);
    }
    for (const wallZ of [7.4]) {
      const scrollVertex = (point: number[], vz: number, normalX: number, normalY: number, normalZ: number) =>
        builder.addVertex(point[0], point[1], vz, normalX, normalY, normalZ, 15, white, point[0], point[1]);
      for (let i = 0; i < 8; i++) {
        const start = profile[i];
        const end = profile[i + 1];
        const innerStart = [side * 6.4, start[1]];
        const innerEnd = [side * 6.4, end[1]];
        const front: QuadCorners = [
          scrollVertex(innerStart, wallZ, 0, 0, 1),
          scrollVertex(start, wallZ, 0, 0, 1),
          scrollVertex(end, wallZ, 0, 0, 1),
          scrollVertex(innerEnd, wallZ, 0, 0, 1),
        ];
        const back: QuadCorners = [
          scrollVertex(innerStart, wallZ - 3, 0, 0, -1),
          scrollVertex(start, wallZ - 3, 0, 0, -1),
          scrollVertex(end, wallZ - 3, 0, 0, -1),
          scrollVertex(innerEnd, wallZ - 3, 0, 0, -1),
        ];
        const edge: QuadCorners = [
          scrollVertex(start, wallZ, side * 0.8, 0.6, 0),
          scrollVertex(start, wallZ - 3, side * 0.8, 0.6, 0),
          scrollVertex(end, wallZ - 3, side * 0.8, 0.6, 0),
          scrollVertex(end, wallZ, side * 0.8, 0.6, 0),
        ];
        if (side > 0) {
          builder.addQuad(...front);
          builder.addQuad(back[1], back[0], back[3], back[2]);
          builder.addQuad(...edge);
        } else {
          builder.addQuad(front[1], front[0], front[3], front[2]);
          builder.addQuad(...back);
          builder.addQuad(edge[1], edge[0], edge[3], edge[2]);
        }
      }
    }
    addUrn(builder, side * 11.6, 21, 6.4, 2.2, white);
  }
};

/** западный фасад с главным входом */
export const addWestFront = (builder: MeshBuilder) => {
  addPilasters(builder);
  addWindowsAndMosaic(builder);
  addDoor(builder);
  addPorch(builder);
  addVolutes(builder);
};

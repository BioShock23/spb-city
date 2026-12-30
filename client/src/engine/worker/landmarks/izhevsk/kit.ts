import { addWindow } from '../facade-kit/kit.ts';
import type { Color, MeshBuilder } from '../../../shared/geometry/mesh-builder.ts';
import type { Site } from '../../../shared/city/izhevsk-square.ts';

/** Объём здания в осях фасада: x вправо, z к зрителю; считается от середины низа. */
export interface Block {
  x: number;
  z: number;
  width: number;
  depth: number;
  height: number;
}

/** Склон открывает низ дома, поэтому он уходит под землю. */
export const SUNK = 6;

export const front = 0;
export const right = 1;
export const back = 2;
export const left = 3;

export const standAt = (mesh: MeshBuilder, { x, y, turn }: Site) => mesh.at(x, y, turn);

/** Ставит построитель на стену: x вдоль неё от середины, z наружу. Возвращает длину стены. */
export const goToWall = (mesh: MeshBuilder, site: Site, { x, z, width, depth }: Block, side: number) => {
  standAt(mesh, site);
  const [alongX, alongZ] = [[0, depth / 2], [width / 2, 0], [0, -depth / 2], [-width / 2, 0]][side] as [number, number];
  const [px, pz] = mesh.w(x + alongX, z + alongZ) as [number, number];
  mesh.at(px, -pz, site.turn + side * 90);
  return side % 2 ? depth : width;
};

export const addBlock = (mesh: MeshBuilder, site: Site, { x, z, width, depth, height }: Block, color: Color, material = 15) => {
  standAt(mesh, site).box(x, -SUNK, z, width, height + SUNK, depth, material, color).solid(x, z, width, depth);
};

/** Ряд окон: низ, ширина, высота, высота арки. */
export type Row = [bottom: number, width: number, height: number, arch?: number];

export const addWindows = (mesh: MeshBuilder, from: number, to: number, count: number, rows: Row[], frameColor: Color, wall = 0) => {
  for (let i = 0; i < count; i++) {
    const x = from + ((to - from) * (i + 0.5)) / count;
    for (const [bottom, width, height, r = 0] of rows) addWindow(mesh, x, bottom, width, height, wall, { r, frameColor, depth: 0.12, frameWidth: 0.18, uv: [2, 3], sill: 1 });
  }
};

/** Четырёхскатная крыша. */
export const addHipRoof = (mesh: MeshBuilder, { x, z, width, depth, height }: Block, rise: number, color: Color) => {
  const [w, d] = [width / 2 + 0.7, depth / 2 + 0.7];
  const ridge = Math.max(0, w - d);
  const at = (dx: number, y: number, dz: number) => [x + dx, height + y, z + dz];
  const [sw, se, ne, nw] = [at(-w, 0, d), at(w, 0, d), at(w, 0, -d), at(-w, 0, -d)] as [number[], number[], number[], number[]];
  const [west, east] = [at(-ridge, rise, 0), at(ridge, rise, 0)] as [number[], number[]];
  mesh.face([sw, se, east, west], [0, 1, 1], 3, color).face([ne, nw, west, east], [0, 1, -1], 3, color);
  mesh.face([se, ne, east, east], [1, 1, 0], 3, color).face([nw, sw, west, west], [-1, 1, 0], 3, color);
};

export const addFlag = (mesh: MeshBuilder, x: number, y: number, z: number, stripes: Color[]) => {
  mesh.bar(x, y, z, x, y + 6, z, 0.07, 23, [200, 200, 200]);
  stripes.forEach((color, i) => mesh.box(x + 1.1, y + 5.4 - i * 0.45, z, 2.1, 0.45, 0.05, 15, color));
};

import { createMesh } from './mesh.ts';
import { unpack, unpackModules } from './unpack.ts';
import type { GunModel } from './unpack.ts';

const OLIVE = [0.1, 0.13, 0.045];
const LID = [0.13, 0.165, 0.06];
const YELLOW = [0.85, 0.52, 0.04];
const POLYMER = [0.035, 0.036, 0.04];
const ANODIZED = [0.8, 0.13, 0.02];
const BRASS = [0.72, 0.42, 0.1];
const LID_TOP = 0.36;
const LENGTH = 0.85;
const VERTEX = 9;

export const buildCrate = () => {
  const { bar, data } = createMesh();
  bar({ at: [0, 0.14, 0], size: [0.36, 0.28, 0.62], bevel: 0.06, color: OLIVE });
  bar({ at: [0, 0.3, 0], size: [0.4, 0.07, 0.66], bevel: 0.2, color: LID });
  for (const z of [-0.2, 0.2]) bar({ at: [0, 0.17, z], size: [0.41, 0.345, 0.035], bevel: 0.05, color: YELLOW });
  for (const z of [-0.33, 0.33]) bar({ at: [0, 0.2, z], size: [0.18, 0.03, 0.03], bevel: 0.3, color: POLYMER });
  for (let i = 0; i < 3; i++) for (const side of [-1, 1]) {
    bar({ at: [side * 0.184, 0.13, (i - 1) * 0.075], size: [0.006, 0.13, 0.035], color: BRASS });
    bar({ at: [side * 0.184, 0.21, (i - 1) * 0.075], size: [0.006, 0.035, 0.02], color: ANODIZED });
  }
  return data;
};

/** Кладёт оружие без рук боком на крышку, все виды примерно одной длины, чтобы их было видно издалека. fitted: модули, с которыми оно лежит. */
export const layOnCrate = (model: GunModel, fitted: string[] = []) => {
  const modules = unpackModules(model);
  const mesh = [...Object.values(unpack(model)), ...fitted.map((part) => modules[part] ?? [])].flat();
  const along = (axis: number) => mesh.filter((_, i) => i % VERTEX === axis);
  const [low, high] = [0, 1, 2].map(along).reduce(([lows, highs], values) => [
    [...lows, values.reduce((a, b) => Math.min(a, b), Infinity)],
    [...highs, values.reduce((a, b) => Math.max(a, b), -Infinity)],
  ], [[], []] as number[][]);
  const scale = Math.min(2, LENGTH / (high[2] - low[2]));
  const lay = (x: number, y: number, z: number) => [
    ((low[1] + high[1]) / 2 - y) * scale,
    LID_TOP + (x - low[0]) * scale,
    (z - (low[2] + high[2]) / 2) * scale,
  ];
  const laid: number[] = [];
  for (let i = 0; i < mesh.length; i += VERTEX) {
    const [x, y, z, nx, ny, nz, ...color] = mesh.slice(i, i + VERTEX);
    laid.push(...lay(x, y, z), -ny, nx, nz, ...color);
  }
  return laid;
};

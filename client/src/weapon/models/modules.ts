import { createMesh } from './mesh.ts';
import { unpackModules } from './unpack.ts';
import type { GunModel } from './unpack.ts';

const VERTEX = 9;
const GRAPHITE = [0.06, 0.063, 0.07];
const STEEL = [0.2, 0.21, 0.23];
const PORT = [0.008, 0.008, 0.009];
const BORE = [0, 0.0157];
/** Ниже этой высоты магазин одинаков по всей длине, здесь его можно растянуть или укоротить. */
const MAGAZINE_WAIST = -0.09;
const LONGER = [0, -0.055, -0.013];
const SHORTER = [0, 0.045, 0.011];

/** Дульный тормоз с прорезями по бокам, надет на штатный пламегаситель. */
const buildCompensator = () => {
  const { bar, data } = createMesh();
  const [x, y] = BORE;
  bar({ at: [x, y, -0.297], size: [0.027, 0.027, 0.016], bevel: 0.3, color: STEEL });
  bar({ at: [x, y, -0.335], size: [0.031, 0.031, 0.062], bevel: 0.24, color: GRAPHITE });
  for (const z of [-0.318, -0.334, -0.35]) {
    bar({ at: [x, y, z], size: [0.0318, 0.013, 0.008], bevel: 0.2, color: PORT });
    bar({ at: [x, y + 0.004, z], size: [0.011, 0.0244, 0.008], bevel: 0.2, color: PORT });
  }
  bar({ at: [x, y, -0.3662], size: [0.013, 0.013, 0.001], bevel: 0.3, color: PORT });
  return data;
};

/** Сдвигает низ магазина: стенки тянутся за ним. */
const stretch = (magazine: number[], by: number[]) => {
  const data = [...magazine];
  for (let i = 0; i < data.length; i += VERTEX) if (data[i + 1] < MAGAZINE_WAIST) by.forEach((value: number, axis: number) => (data[i + axis] += value));
  return data;
};

/** Сменные модули оружия отдельными деталями. */
export const buildModules = (model: GunModel, magazine: number[]) => ({
  ...unpackModules(model),
  compensator: buildCompensator(),
  longMagazine: stretch(magazine, LONGER),
  shortMagazine: stretch(magazine, SHORTER),
});

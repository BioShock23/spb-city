import { readFileSync } from 'node:fs';

type Move = (point: number[]) => number[];

/** цвет материала, null: такие места выбросить */
type Colors = Record<string, number[] | null>;

/** какая кость модели к какой части оружия относится, null: выбросить */
type Parts = Record<string, string | null>;

interface Piece {
  file: string;
  move: Move;
  colors: Colors;
  part?: string;
  /** только эти кости */
  only?: string[];
  /** лишние треугольники */
  without?: (points: number[][], part: string) => boolean;
}

interface GunSource {
  parts: Parts;
  pieces: Piece[];
  /** свои сменные детали: мушка и целик */
  modules?: Record<string, Piece>;
}

interface Triangle {
  part: string;
  corners: number[];
  color: number[];
  points: number[];
}

interface Gltf {
  accessors: { bufferView: number; componentType: number; count: number; type: string; byteOffset?: number }[];
  bufferViews: { byteOffset?: number }[];
  skins?: { joints: number[] }[];
  nodes: { name: string }[];
  materials: { name: string }[];
  meshes: { primitives: { attributes: Record<string, number>; indices: number; material: number }[] }[];
}

const SCALE = 20000;
const COMPONENTS: Record<string, number> = { SCALAR: 1, VEC3: 3, VEC4: 4 };
const ARRAYS: Record<number, typeof Uint8Array | typeof Uint16Array | typeof Uint32Array | typeof Float32Array> = { 5121: Uint8Array, 5123: Uint16Array, 5125: Uint32Array, 5126: Float32Array };

const BLACK = [0.03, 0.031, 0.036];
const GRAPHITE = [0.06, 0.063, 0.07];
const COYOTE = [0.5, 0.27, 0.095];
const COYOTE_DARK = [0.25, 0.135, 0.05];
const STEEL = [0.24, 0.25, 0.27];
const WHITE = [0.8, 0.8, 0.78];
const PALETTE: Colors = {
  M_PCL_Flat_Black: BLACK,
  M_PCL_Flat_Black_Lighter: GRAPHITE,
  M_PCL_Flat_Grey_Darker: COYOTE,
  M_PCL_Flat_Grey_Dark: STEEL,
  M_PCL_Flat_White: WHITE,
  'M_PCL_Flat_Brown.Chestnut': [0.55, 0.16, 0.06],
  'M_PCL_Flat_Yellow.Brass': [0.75, 0.45, 0.1],
  M_PCL_Flat_Grey_Lighter: [0.45, 0.45, 0.45],
  'M_PCL_Flat_Red.Brick': [0.65, 0.03, 0.02],
  M_PCL_Flat_Grey_Light: STEEL,
  'M_PCL_Flat_Brown.Bole': [0.2, 0.12, 0.06],
};

const keep: Move = (point) => point;

const HOLLOW = new Set(['M_PCL_Flat_Glass', 'M_PCL_Flat_Blue.Cerulean']);
const isRearSight = (points: number[][]) => points.every(([, y, z]) => y > 0.0445 && z > 0.06);
const isFrontSight = (points: number[][]) => points.every(([, y, z]) => y > 0.0513 && z < -0.243);
const isIronSight = (points: number[][]) => points.every(([, y, z]) => y > 0.067 && (z > 0.14 || z < -0.23));

/** Щиток за барабаном: без барабана он торчал бы. */
const isDrumPlate = (points: number[][], part: string) => part === 'frame' && points.every(([, y, z]) => y < -0.01 && z > 0.0588 && z < 0.0686);

const isPaintedDot = (points: number[][]) => points.every(([x, y]) => Math.abs(x) < 0.0055 && y > 0.017 && y < 0.037);

/** Мушка и целик в моделях East приварены к корпусу: их треугольники лежат в этих отрезках ствола выше планки. */
const irons = (floor: number, ...spans: number[][]) => (points: number[][]) =>
  spans.some(([from, to]) => points.every(([, y, z]) => y > floor && z > from && z < to));

const ORANGE = [0.62, 0.17, 0.035];
const OLIVE = [0.1, 0.13, 0.055];
const SAND = [0.44, 0.31, 0.16];
const NAVY = [0.075, 0.1, 0.135];
const SILVER = [0.3, 0.31, 0.33];
const GUNMETAL = [0.1, 0.105, 0.12];
const PLUM = [0.13, 0.04, 0.045];
const WOOD = [0.4, 0.135, 0.035];
const KHAKI = [0.27, 0.24, 0.13];
const SHELL = [0.65, 0.03, 0.02];

/** Два цвета, которые у каждого оружия свои: src/weapon/modules/mounts.ts. */
const ACCENT = [1, 0, 1];
const SHADE = [0, 1, 0];
const LENS = { M_PCL_Flat_Glass: [0.012, 0.03, 0.05] };
const RAISED = ['Rear Sights', 'Front Sights'];
const FOLDED = { 'Rear Sights': null, 'Front Sights': null };
const raised = (file: string): Record<string, Piece> => ({ irons: { file, move: keep, colors: {}, only: RAISED } });

/** Оружие из набора East: приварены мушка и целик, на бегу их не складывают. */
const eastern = (file: string, colors: Colors, isIron: (points: number[][]) => boolean): GunSource => ({
  parts: { Bolt: 'slide', Magazine: 'magazine' },
  pieces: [{ file, move: keep, colors, without: isIron }],
  modules: { irons: { file, move: keep, colors: {}, without: (points) => !isIron(points) } },
});

/** Модули, общие для всего оружия. Каждый стоит в нуле, на место его ставит src/weapon/models/modules.ts. */
const SHARED: Record<string, Piece> = {
  holographic: { file: 'Holographic_West', move: keep, colors: {} },
  collimator: { file: 'RedDot_West', move: keep, colors: { 'M_PCL_Flat_Blue.Cerulean': ACCENT }, without: isPaintedDot },
  reflex: { file: 'Reflex_West', move: keep, colors: {} },
  magnifier: { file: 'Magnified_West', move: keep, colors: { ...LENS, 'M_PCL_Flat_Blue.Cerulean': ACCENT } },
  scope: { file: 'Scope_West', move: keep, colors: { ...LENS, M_PCL_Flat_Grey_Darker: BLACK, 'M_PCL_Flat_Blue.Cerulean': ACCENT } },
  heavyScope: { file: 'Scope_East', move: keep, colors: { ...LENS, M_PCL_Flat_Grey_Darker: GRAPHITE, 'M_PCL_Flat_Red.Brick': ACCENT } },
  suppressor: { file: 'Suppressor_West', move: keep, colors: { M_PCL_Flat_Black_Lighter: SHADE } },
  vertical: { file: 'Foregrip_West', move: keep, colors: { M_PCL_Flat_Black: SHADE, M_PCL_Flat_Black_Lighter: SHADE } },
  angled: { file: 'Foregrip_East', move: keep, colors: { M_PCL_Flat_Black: SHADE, M_PCL_Flat_Black_Lighter: SHADE } },
  pointer: { file: 'Laser_East', move: keep, colors: { M_PCL_Flat_Grey_Darker: ACCENT, 'M_PCL_Flat_Red.Brick': [0.9, 0.05, 0.03] } },
};

/** Само оружие без модулей. */
const GUNS: Record<string, GunSource> = {
  pistol: {
    parts: { Slide: 'slide', Magazine: 'magazine' },
    pieces: [{ file: 'Pistol_Compact_West', move: keep, colors: { 'slide/M_PCL_Flat_Grey_Darker': [0.11, 0.115, 0.125] } }],
  },
  rifle: {
    parts: { Bolt: 'slide', Magazine: 'magazine', 'Dust Cover': null, 'Front Sights': null },
    pieces: [{ file: 'Rifle_Assault_West', move: keep, colors: {}, without: isRearSight }],
    modules: { irons: { file: 'Rifle_Assault_West', move: keep, colors: {}, without: (points) => !isRearSight(points) && !isFrontSight(points) } },
  },
  shotgun: {
    parts: { Pump: 'slide', Shell: 'magazine' },
    pieces: [{ file: 'Shotgun_Pump_West', move: keep, colors: { M_PCL_Flat_Grey_Dark: [0.13, 0.135, 0.15], 'M_PCL_Flat_Brown.Chestnut': ORANGE } }],
  },
  beretta: {
    parts: { Slide: 'slide', Magazine: 'magazine' },
    pieces: [{ file: 'Pistol_Full_West', move: keep, colors: { M_PCL_Flat_Grey_Darker: SILVER } }],
  },
  mp9: {
    parts: { Bolt: 'slide', Magazine: 'magazine' },
    pieces: [{ file: 'SMG_Compact_West', move: keep, colors: { M_PCL_Flat_Grey_Darker: GRAPHITE } }],
  },
  apc9: {
    parts: { Bolt: 'slide', Magazine: 'magazine', ...FOLDED },
    pieces: [{ file: 'SMG_Full_West', move: keep, colors: { M_PCL_Flat_Grey_Darker: NAVY } }],
    modules: raised('SMG_Full_West'),
  },
  scar: {
    parts: { Bolt: 'slide', Magazine: 'magazine', ...FOLDED },
    pieces: [{ file: 'Rifle_Battle_West', move: keep, colors: {} }],
    modules: raised('Rifle_Battle_West'),
  },
  aa12: {
    parts: { Bolt: 'slide', Magazine: 'magazine' },
    pieces: [{ file: 'Shotgun_Auto_West', move: keep, colors: { 'magazine/M_PCL_Flat_Black_Lighter': GRAPHITE, M_PCL_Flat_Black_Lighter: OLIVE }, without: (points, part) => isIronSight(points) || isDrumPlate(points, part) }],
    modules: { irons: { file: 'Shotgun_Auto_West', move: keep, colors: {}, without: (points) => !isIronSight(points) } },
  },
  mrad: {
    parts: { Bolt: 'slide', Magazine: 'magazine', ...FOLDED },
    pieces: [{ file: 'Sniper_Rifle_West', move: keep, colors: { M_PCL_Flat_Grey_Darker: OLIVE } }],
    modules: raised('Sniper_Rifle_West'),
  },
  barrett: {
    parts: { Bolt: 'slide', Magazine: 'magazine', ...FOLDED },
    pieces: [{ file: 'Sniper_Material_West', move: keep, colors: { M_PCL_Flat_Grey_Darker: SAND } }],
    modules: raised('Sniper_Material_West'),
  },
  ak12: eastern('Rifle_Assault_East', { M_PCL_Flat_Grey_Darker: GUNMETAL, 'magazine/M_PCL_Flat_Grey_Dark': PLUM, 'magazine/M_PCL_Flat_Grey_Darker': PLUM }, irons(0.049, [0.104, 0.134])),
  akm: eastern('Rifle_Battle_East', { M_PCL_Flat_Grey_Darker: GUNMETAL, 'frame/M_PCL_Flat_Black_Lighter': WOOD, 'magazine/M_PCL_Flat_Grey_Darker': GRAPHITE }, irons(0.048, [0.131, 0.162], [-0.2335, -0.2])),
  vityaz: eastern('SMG_Full_East', { M_PCL_Flat_Grey_Darker: [0.17, 0.175, 0.19] }, irons(0.049, [0.096, 0.121], [-0.186, -0.158])),
  pp2000: eastern('SMG_Compact_East', { M_PCL_Flat_Grey_Darker: [0.13, 0.15, 0.13] }, irons(0.0402, [0.116, 0.1412], [-0.1695, -0.15])),
  saiga: eastern('Shotgun_Auto_East', { M_PCL_Flat_Grey_Darker: GRAPHITE, M_PCL_Flat_Grey_Dark: [0.13, 0.135, 0.15], 'frame/M_PCL_Flat_Black_Lighter': ORANGE, 'M_PCL_Flat_Blue.Cerulean': SHELL }, irons(0.083, [0.11, 0.1402], [-0.2528, -0.2305])),
  svch: eastern('Sniper_Rifle_East', { M_PCL_Flat_Grey_Darker: KHAKI }, irons(0.0438, [0.182, 0.2092], [-0.3115, -0.2955])),
};

const readGlb = (url: URL) => {
  const file = readFileSync(url);
  const headerLength = file.readUInt32LE(12);
  const gltf: Gltf = JSON.parse(file.subarray(20, 20 + headerLength) as unknown as string);
  const binary = file.subarray(28 + headerLength);
  const read = (index: number): number[][] => {
    const { bufferView, componentType, count, type, byteOffset = 0 } = gltf.accessors[index];
    const start = (gltf.bufferViews[bufferView].byteOffset ?? 0) + byteOffset;
    const Type = ARRAYS[componentType];
    const size = COMPONENTS[type];
    const values = new Type(Uint8Array.from(binary.subarray(start, start + count * size * Type.BYTES_PER_ELEMENT)).buffer);
    return Array.from({ length: count }, (_, i) => values.subarray(i * size, (i + 1) * size) as unknown as number[]);
  };
  return { gltf, read };
};

const trianglesOf = ({ file, move, colors, part: whole, only, without = () => false }: Piece, parts: Parts, folder: URL): Triangle[] => {
  const { gltf, read } = readGlb(new URL(`${file}.glb`, folder));
  const joints = gltf.skins?.[0].joints.map((index: number) => gltf.nodes[index].name);
  return gltf.meshes.flatMap(({ primitives }) => primitives).flatMap(({ attributes, indices, material }) => {
    const { name } = gltf.materials[material];
    if (colors[name] === null || (HOLLOW.has(name) && !colors[name])) return [];
    if (!PALETTE[name] && !colors[name]) throw new Error(`Нет цвета для материала ${name}`);
    const points = read(attributes.POSITION).map((point) => move([...point]));
    const [owners, weights] = joints ? [read(attributes.JOINTS_0), read(attributes.WEIGHTS_0)] : [];
    const jointOf = (vertex: number) => joints![owners![vertex][weights![vertex].indexOf(Math.max(...weights![vertex]))]];
    const partOf = (vertex: number) => {
      if (only && !only.includes(jointOf(vertex))) return null;
      if (whole || !joints) return whole ?? 'frame';
      const joint = jointOf(vertex);
      return joint in parts ? parts[joint] : 'frame';
    };
    const order = read(indices).map(([index]) => index);
    return Array.from({ length: order.length / 3 }, (_, i) => {
      const corners = order.slice(i * 3, i * 3 + 3);
      const part = partOf(corners[0]);
      return { part, corners, color: colors[`${part}/${name}`] ?? colors[name] ?? PALETTE[name], points: corners.flatMap((index) => points[index]) };
    }).filter(({ part, corners }) => part && !without(corners.map((index) => points[index]), part)) as Triangle[];
  });
};

const allModules = (modules: Record<string, Piece>, joints: Parts, folder: URL) => Object.entries(modules).flatMap(([part, piece]) => trianglesOf({ ...piece, part }, joints, folder));

/** first: цвета, у которых номер в палитре постоянный. */
const pack = (triangles: Triangle[], names: string[], first: number[][] = []) => {
  const palette = [...new Set([...first, ...triangles.map(({ color }) => color)])];
  const packed = (part: string) => {
    const own = triangles.filter((triangle) => triangle.part === part);
    const values = Int16Array.from(own.flatMap(({ color, points }) => [palette.indexOf(color), ...points.map((value: number) => Math.round(value * SCALE))]));
    return [part, Buffer.from(values.buffer).toString('base64')];
  };
  return { scale: SCALE, palette, parts: Object.fromEntries(names.map(packed)) };
};

const packGun = ({ parts: joints, pieces, modules = {} }: GunSource, folder: URL) => {
  const triangles = [...pieces.flatMap((piece) => trianglesOf(piece, joints, folder)), ...allModules(modules, joints, folder)];
  const { parts, ...model } = pack(triangles, ['frame', 'slide', 'magazine', ...Object.keys(modules)]);
  const { frame, slide, magazine, ...own } = parts;
  return { ...model, parts: { frame, slide, magazine }, ...(Object.keys(own).length && { modules: own }) };
};

export const packGuns = (folder: URL) =>
  JSON.stringify({
    ...Object.fromEntries(Object.entries(GUNS).map(([name, gun]) => [name, packGun(gun, folder)])),
    modules: pack(allModules(SHARED, {}, folder), Object.keys(SHARED), [ACCENT, SHADE]),
  });

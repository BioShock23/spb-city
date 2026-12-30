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
  /** лишние треугольники */
  without?: (points: number[][]) => boolean;
}

interface GunSource {
  parts: Parts;
  pieces: Piece[];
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
};

const keep: Move = (point) => point;
const place = ([x, y, z]: number[]): Move => (point) => [point[0] + x, point[1] + y, point[2] + z];
const placeLeft = ([x, y, z]: number[]): Move => (point) => [point[1] + x, -point[0] + y, point[2] + z];

const placeBelow = ([x, y, z]: number[]): Move => (point) => [-point[0] + x, -point[1] + y, point[2] + z];

const HOLLOW = new Set(['M_PCL_Flat_Glass', 'M_PCL_Flat_Blue.Cerulean']);
const isRearSight = (points: number[][]) => points.every(([, y, z]) => y > 0.0445 && z > 0.06);
const isFrontSight = (points: number[][]) => points.every(([, y, z]) => y > 0.0513 && z < -0.243);
const isIronSight = (points: number[][]) => points.every(([, y, z]) => y > 0.067 && (z > 0.14 || z < -0.23));

const isPaintedDot = (points: number[][]) => points.every(([x, y]) => Math.abs(x) < 0.0055 && y > 0.05 && y < 0.07);

const isRaisedDot = (points: number[][]) => isPaintedDot(points.map(([x, y, z]) => [x, y - 0.008, z]));

const ORANGE = [0.62, 0.17, 0.035];
const OLIVE = [0.1, 0.13, 0.055];
const SAND = [0.44, 0.31, 0.16];
const NAVY = [0.075, 0.1, 0.135];
const SILVER = [0.3, 0.31, 0.33];

const LAMP = { M_PCL_Flat_Grey_Darker: GRAPHITE, M_PCL_Flat_White: [0.6, 0.85, 1] };
const LENS = { M_PCL_Flat_Glass: [0.012, 0.03, 0.05] };
const FOLDED = { 'Rear Sights': null, 'Front Sights': null };

const GUNS: Record<string, GunSource> = {
  pistol: {
    parts: { Slide: 'slide', Magazine: 'magazine' },
    pieces: [
      { file: 'Pistol_Compact_West', move: keep, colors: { 'slide/M_PCL_Flat_Grey_Darker': [0.11, 0.115, 0.125] } },
      { file: 'Reflex_West', move: place([0, 0.036, 0.026]), part: 'slide', colors: {} },
      { file: 'Flashlight_West', move: place([0, -0.001, -0.07]), colors: { M_PCL_Flat_Grey_Darker: GRAPHITE, M_PCL_Flat_White: [0.6, 0.85, 1] } },
    ],
  },
  rifle: {
    parts: { Bolt: 'slide', Magazine: 'magazine', 'Dust Cover': null, 'Front Sights': null },
    pieces: [
      { file: 'Rifle_Assault_West', move: keep, colors: {}, without: isRearSight },
    ],
    /** Сменные модули, каждый отдельной деталью: src/weapon/modules/catalog.ts. */
    modules: {
      irons: { file: 'Rifle_Assault_West', move: keep, colors: {}, without: (points) => !isRearSight(points) && !isFrontSight(points) },
      holographic: { file: 'Holographic_West', move: place([0, 0.041, 0.011]), colors: {} },
      collimator: { file: 'RedDot_West', move: place([0, 0.041, 0.011]), colors: { 'M_PCL_Flat_Blue.Cerulean': COYOTE }, without: isRaisedDot },
      magnifier: { file: 'Magnified_West', move: place([0, 0.041, 0.02]), colors: { ...LENS, 'M_PCL_Flat_Blue.Cerulean': COYOTE } },
      suppressor: { file: 'Suppressor_West', move: place([0, 0.0157, -0.3]), colors: { M_PCL_Flat_Black_Lighter: COYOTE_DARK } },
      vertical: { file: 'Foregrip_West', move: place([0, -0.004, -0.17]), colors: { M_PCL_Flat_Black: COYOTE_DARK, M_PCL_Flat_Black_Lighter: COYOTE_DARK } },
      angled: { file: 'Foregrip_East', move: place([0, -0.004, -0.17]), colors: { M_PCL_Flat_Black: COYOTE_DARK, M_PCL_Flat_Black_Lighter: COYOTE_DARK } },
      pointer: { file: 'Laser_East', move: placeBelow([0, -0.004, -0.225]), colors: { 'M_PCL_Flat_Red.Brick': [0.9, 0.05, 0.03] } },
    },
  },
  shotgun: {
    parts: { Pump: 'slide', Shell: 'magazine' },
    pieces: [
      { file: 'Shotgun_Pump_West', move: keep, colors: { M_PCL_Flat_Grey_Dark: [0.13, 0.135, 0.15], 'M_PCL_Flat_Brown.Chestnut': ORANGE } },
      { file: 'Reflex_West', move: place([0, 0.052, 0.08]), colors: {} },
    ],
  },
  beretta: {
    parts: { Slide: 'slide', Magazine: 'magazine' },
    pieces: [
      { file: 'Pistol_Full_West', move: keep, colors: { M_PCL_Flat_Grey_Darker: SILVER } },
      { file: 'Reflex_East', move: place([0, 0.037, 0.02]), part: 'slide', colors: { 'M_PCL_Flat_Red.Brick': null } },
    ],
  },
  mp9: {
    parts: { Bolt: 'slide', Magazine: 'magazine' },
    pieces: [
      { file: 'SMG_Compact_West', move: keep, colors: { M_PCL_Flat_Grey_Darker: GRAPHITE } },
      { file: 'RedDot_West', move: place([0, 0.033, -0.015]), colors: { 'M_PCL_Flat_Blue.Cerulean': COYOTE }, without: isPaintedDot },
      { file: 'Foregrip_West', move: place([0, -0.016, -0.12]), colors: {} },
      { file: 'Suppressor_West', move: place([0, 0.012, -0.15]), colors: { M_PCL_Flat_Black_Lighter: COYOTE_DARK } },
    ],
  },
  apc9: {
    parts: { Bolt: 'slide', Magazine: 'magazine', ...FOLDED },
    pieces: [
      { file: 'SMG_Full_West', move: keep, colors: { M_PCL_Flat_Grey_Darker: NAVY } },
      { file: 'Holographic_East', move: place([0, 0.038, 0.03]), colors: { 'M_PCL_Flat_Red.Brick': null } },
      { file: 'Foregrip_East', move: place([0, -0.001, -0.12]), colors: {} },
      { file: 'Laser_East', move: place([0, 0.038, -0.13]), colors: {} },
    ],
  },
  scar: {
    parts: { Bolt: 'slide', Magazine: 'magazine', ...FOLDED },
    pieces: [
      { file: 'Rifle_Battle_West', move: keep, colors: {} },
      { file: 'Magnified_West', move: place([0, 0.055, 0.03]), colors: { ...LENS, 'M_PCL_Flat_Blue.Cerulean': COYOTE } },
      { file: 'Foregrip_East', move: place([0, -0.015, -0.17]), colors: { M_PCL_Flat_Black: COYOTE_DARK, M_PCL_Flat_Black_Lighter: COYOTE_DARK } },
      { file: 'Laser_West', move: place([0, 0.055, -0.22]), colors: {} },
      { file: 'Flashlight_East', move: placeLeft([-0.026, 0.012, -0.2]), colors: LAMP },
    ],
  },
  aa12: {
    parts: { Bolt: 'slide', Magazine: 'magazine' },
    pieces: [
      { file: 'Shotgun_Auto_West', move: keep, colors: { 'magazine/M_PCL_Flat_Black_Lighter': GRAPHITE, M_PCL_Flat_Black_Lighter: OLIVE }, without: isIronSight },
      { file: 'RedDot_East', move: place([0, 0.076, 0.06]), colors: { 'M_PCL_Flat_Red.Brick': null } },
      { file: 'Foregrip_West', move: place([0, -0.024, -0.17]), colors: {} },
    ],
  },
  mrad: {
    parts: { Bolt: 'slide', Magazine: 'magazine', ...FOLDED },
    pieces: [
      { file: 'Sniper_Rifle_West', move: keep, colors: { M_PCL_Flat_Grey_Darker: OLIVE } },
      { file: 'Scope_West', move: place([0, 0.047, 0.05]), colors: { ...LENS, M_PCL_Flat_Grey_Darker: BLACK, 'M_PCL_Flat_Blue.Cerulean': OLIVE } },
    ],
  },
  barrett: {
    parts: { Bolt: 'slide', Magazine: 'magazine', ...FOLDED },
    pieces: [
      { file: 'Sniper_Material_West', move: keep, colors: { M_PCL_Flat_Grey_Darker: SAND } },
      { file: 'Scope_East', move: place([0, 0.053, 0.13]), colors: { ...LENS, M_PCL_Flat_Grey_Darker: GRAPHITE, 'M_PCL_Flat_Red.Brick': ORANGE } },
    ],
  },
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

const trianglesOf = ({ file, move, colors, part: whole, without = () => false }: Piece, parts: Parts, folder: URL): Triangle[] => {
  const { gltf, read } = readGlb(new URL(`${file}.glb`, folder));
  const joints = gltf.skins?.[0].joints.map((index: number) => gltf.nodes[index].name);
  return gltf.meshes.flatMap(({ primitives }) => primitives).flatMap(({ attributes, indices, material }) => {
    const { name } = gltf.materials[material];
    if (colors[name] === null || (HOLLOW.has(name) && !colors[name])) return [];
    if (!PALETTE[name] && !colors[name]) throw new Error(`Нет цвета для материала ${name}`);
    const points = read(attributes.POSITION).map((point) => move([...point]));
    const [owners, weights] = joints ? [read(attributes.JOINTS_0), read(attributes.WEIGHTS_0)] : [];
    const partOf = (vertex: number) => {
      if (whole || !joints) return whole ?? 'frame';
      const joint = joints[owners![vertex][weights![vertex].indexOf(Math.max(...weights![vertex]))]];
      return joint in parts ? parts[joint] : 'frame';
    };
    const order = read(indices).map(([index]) => index);
    return Array.from({ length: order.length / 3 }, (_, i) => {
      const corners = order.slice(i * 3, i * 3 + 3);
      const part = partOf(corners[0]);
      return { part, corners, color: colors[`${part}/${name}`] ?? colors[name] ?? PALETTE[name], points: corners.flatMap((index) => points[index]) };
    }).filter(({ part, corners }) => part && !without(corners.map((index) => points[index]))) as Triangle[];
  });
};

const pack = ({ parts: joints, pieces, modules = {} }: GunSource, folder: URL) => {
  const triangles = [
    ...pieces.flatMap((piece) => trianglesOf(piece, joints, folder)),
    ...Object.entries(modules).flatMap(([part, piece]) => trianglesOf({ ...piece, part }, joints, folder)),
  ];
  const palette = [...new Set(triangles.map(({ color }) => color))];
  const packed = (names: string[]) => Object.fromEntries(names.map((name) => {
    const own = triangles.filter(({ part }) => part === name);
    const values = Int16Array.from(own.flatMap(({ color, points }) => [palette.indexOf(color), ...points.map((value: number) => Math.round(value * SCALE))]));
    return [name, Buffer.from(values.buffer).toString('base64')];
  }));
  return { scale: SCALE, palette, parts: packed(['frame', 'slide', 'magazine']), ...(Object.keys(modules).length && { modules: packed(Object.keys(modules)) }) };
};

export const packGuns = (folder: URL) =>
  JSON.stringify(Object.fromEntries(Object.entries(GUNS).map(([name, gun]) => [name, pack(gun, folder)])));

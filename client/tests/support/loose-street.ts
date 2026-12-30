import { createHash } from 'node:crypto';

import type { BufferGeometry as Geometry, Matrix4 } from 'three';
import type { MockTracker } from 'node:test';
import type { PropShape } from '../../src/engine/shared/geometry/prop-shape.ts';
import { load } from './load.ts';
import { createRandom } from './world.ts';

await load('src/engine/page/props/loose-bodies.ts');
const { BufferAttribute, BufferGeometry } = await import('three');

const FRAME = 1 / 60;
const TILE_SIZE = 500;
const X0 = -250;
const Y0 = -250;
const WALLS = [
  [40, -20, 90, -20],
  [90, -20, 90, -62],
  [52, -30, 52, -36],
  [70, -50, 84, -50],
  [70, -61, 84, -61],
  [40, -75, 90, -75],
];
const ROADS = [{ roadClass: 1, w: 8, z: 0, br: 0, points: [30, -66, 100, -66] }];
const BUILDINGS = [
  [70, -50, 84, -50, 84, -47, 70, -47],
  [70, -61, 84, -61, 84, -64, 70, -64],
];

type DescribeShape = (builder: PropShape) => void;
type Log = (...event: unknown[]) => number;

/** сетка, которую предметы отдали на рисование */
interface DrawnMesh {
  geometry: Geometry;
  uniforms: { uBn: { value: { image: { data: Float32Array } } }; uW: { value: Matrix4 } };
  userData: { on?: unknown; lastShadowCascade?: unknown };
}

/** плитка со своими предметами и стоящими машинами; spotUnits дописывает расстановка */
interface StreetTile {
  tileIndex: number;
  originX: number;
  originY: number;
  loose: number[];
  park: number[];
  spotUnits?: ArrayLike<number> & Iterable<number>;
}

/** окружение предметов, тесты сами читают только часы и ветер */
interface StreetContext extends Record<string, unknown> {
  time: () => number;
  windSample: { x: number; y: number; gust: number; speed: number };
}

interface DrivenSpot {
  x: number;
  y: number;
  a: number;
  speed: number;
  g: number;
}

interface LooseStreet {
  mode: string;
  rich: number;
  waterLevel: number;
  driven: DrivenSpot | null;
  conditions: Record<'win' | 'wet' | 'night', number>;
  player: Record<'x' | 'y' | 'eyeHeight' | 'cameraHeight' | 'yaw' | 'pitch' | 'velocityX' | 'velocityY', number>;
  cars: object[];
  still: object[];
  walkers: object[];
  trams: object[];
  meshes: object[];
  /** ветер: на восток, на север и порывы */
  wind: number[];
  events: unknown[][];
  tile: StreetTile;
  context: StreetContext;
  at: (kind: number, x: number, y: number, angle?: number, seed?: number) => number[];
  frames: (count: number, step: () => void, before?: (index: number) => unknown) => void;
}

/** с чего улица начинается, остальное по умолчанию */
export interface StreetOptions {
  spots?: number[][];
  parked?: number[][];
  conditions?: Partial<LooseStreet['conditions']>;
  mode?: string;
  player?: Partial<LooseStreet['player']>;
  wind?: number[];
}

export const digest = (...arrays: ArrayBufferView[]) => {
  const hash = createHash('md5');
  for (const array of arrays) hash.update(new Uint8Array(array.buffer, array.byteOffset, array.byteLength));
  return hash.digest('hex').slice(0, 12);
};

const buildShape = (describe: DescribeShape) => {
  const [positions, normals, colors, indices]: number[][] = [[], [], [], []];
  const v = (position: number[], normal: number[], color: number[]) => {
    positions.push(...position);
    normals.push(...normal);
    colors.push(...color);
    return positions.length / 3 - 1;
  };
  const strip = (rings: number[][][], color: number[]) => {
    const rows = rings.map((ring) => ring.map((point) => v(point, [0, 1, 0], color)));
    for (let row = 1; row < rows.length; row++)
      for (let i = 1; i < rows[row].length; i++) indices.push(rows[row - 1][i - 1], rows[row - 1][i], rows[row][i]);
  };
  describe({
    addVertex: v,
    indices,
    box: (x: number, y: number, z: number, width: number, height: number, depth: number, color: number[]) =>
      strip(
        [y, y + height].map((level) => [
          [x - width / 2, level, z - depth / 2],
          [x + width / 2, level, z + depth / 2],
        ]),
        color,
      ),
    cylinder: (x: number, y: number, z: number, profile: number[][], color: number[]) =>
      strip(
        profile.map(([radius, height]) => [
          [x - radius, y + height, z],
          [x + radius, y + height, z],
        ]),
        color,
      ),
    loft: strip,
  });
  const geometry = new BufferGeometry();
  geometry.setAttribute('position', new BufferAttribute(new Float32Array(positions), 3));
  geometry.setAttribute('normal', new BufferAttribute(new Float32Array(normals), 3));
  geometry.setAttribute('color', new BufferAttribute(new Float32Array(colors), 4));
  geometry.setIndex(indices);
  return geometry;
};

const createFakeDocument = (log: Log) => ({
  body: { append: (element: { tag: string }) => log('append', element.tag) },
  createElement: (tag: string) => ({
    tag,
    style: {},
    animate: (frames: unknown[], options: { duration: number }) => log('animate', frames.length, options.duration),
    getContext: () =>
      new Proxy({} as Record<string | symbol, unknown>, { get: (target, name) => target[name] ?? (() => {}), set: (target, name, value) => ((target[name] = value), true) }),
  }),
});

const createCity = () => {
  const px = BUILDINGS.flatMap((ring) => ring.filter((_, index) => index % 2 === 0));
  const py = BUILDINGS.flatMap((ring) => ring.filter((_, index) => index % 2 === 1));
  const none = Array(200).fill(-1);
  const at = (tile: number) => none.map((value, index) => (index === tile ? 0 : value));
  return {
    buildings: {
      firstInTile: at(0),
      countInTile: none.map(() => BUILDINGS.length),
      baseHeightQuarters: [0, 0],
      ring: [0, 4, 8],
      firstRing: [0, 1],
      pointX: px,
      pointY: py,
      heightQuarters: [60, 60],
      fl: [0, 0],
    },
  };
};

/** Улица без браузера: стены, дорога, канал с парапетом, предметы на местах, ветер, машины и прохожие. */
export const createLooseStreet = (
  mock: MockTracker,
  { spots = [], parked = [], conditions = {}, mode = 'walk', player = {}, wind = [2, 1, 0.4] }: StreetOptions = {},
) => {
  let frame = 0;
  const events: unknown[][] = [];
  const log = (...event: unknown[]) => events.push([frame, ...event]);
  mock.method(Math, 'random', createRandom(7));
  mock.method(performance, 'now', () => frame * 16);
  globalThis.document = createFakeDocument(log) as unknown as Document;

  const street = {
    mode,
    rich: 1,
    waterLevel: -1.6,
    driven: null,
    conditions: { win: 0, wet: 0, night: 0, ...conditions },
    player: { x: 60, y: -44, eyeHeight: 1.87, cameraHeight: 1.87, yaw: 0, pitch: 0, velocityX: 0, velocityY: 0, ...player },
    cars: [],
    still: [],
    walkers: [],
    trams: [],
    meshes: [],
    wind,
    events,
  } as unknown as LooseStreet;
  const tileOf = (x: number, y: number) => Math.floor((x - X0) / TILE_SIZE) + Math.floor((y - Y0) / TILE_SIZE) * 10;
  const tile: StreetTile = { tileIndex: 0, originX: X0, originY: Y0, loose: spots.flat(), park: parked.flat() };
  const isWater = (x: number, y: number) => y > 10 && y < 60;
  street.tile = tile;
  street.context = {
    add(geometry: unknown, vertex: string, fragment: string, uniforms: unknown, defines: unknown, options: unknown) {
      const mesh = { geometry, uniforms, options, userData: { mainMaterial: { userData: { ok: { isReady: 1 } } } } };
      street.meshes.push(mesh);
      return mesh;
    },
    proto: buildShape,
    propGeometries: {
      boat: buildShape((shape: PropShape) => shape.box(0, 0, 0, 1, 1, 3, [1, 1, 1, 0])),
      kinds: [
        buildShape((shape: PropShape) => {
          for (const x of [-0.9, 0.9]) {
            const corners = [
              [x, 0.2, -2.1],
              [x, 0.2, 2.1],
              [x * 0.8, 1.4, 2.1],
              [x * 0.8, 1.4, -2.1],
            ].map((point) => shape.addVertex(point, [1, 0, 0], [1, 1, 1, 0]));
            shape.indices.push(corners[0], corners[1], corners[2], corners[0], corners[2], corners[3]);
          }
        }),
      ],
    },
    city: createCity(),
    player: street.player,
    detailTiles: new Map([[0, tile]]),
    tiles: new Map([[0, { parapets: [30, 9, 100, 9, 0.4, 0.9, 0, 0] }]]),
    segs: () => WALLS,
    segsUp: () => true,
    water: isWater,
    ground: (x: number, y: number) => (isWater(x, y) ? null : 0.15),
    deck: () => -99,
    roadsNear: () => ROADS,
    tileOf,
    tileSize: TILE_SIZE,
    cityMinX: X0,
    cityMinY: Y0,
    tileColumns: 10,
    cars: street.cars,
    still: street.still,
    people: street.walkers,
    trams: () => street.trams,
    citySound: { hit: (...sound: unknown[]) => log('sound', ...sound), ouch: (pitch: number) => log('ouch', pitch) },
    getConditions: () => street.conditions,
    waterLevel: () => street.waterLevel,
    qualityLevel: () => street.rich,
    mode: () => street.mode,
    isInsideBuilding: () => false,
    particles: { emit: (count: number, ...rest: unknown[]) => log('emit', count, ...rest.slice(0, 6)), splash: (...splash: unknown[]) => log('splash', ...splash) },
    toast: (text: string) => log('toast', text),
    pan: (x: number) => (x - street.player.x) / 50,
    carState: () => street.driven,
    wind(x: number, y: number) {
      const time = frame * FRAME;
      Object.assign(street.context.windSample, {
        x: street.wind[0] + Math.sin(time + x * 0.1),
        y: street.wind[1] + Math.cos(time * 0.7 + y * 0.1),
        gust: street.wind[2],
      });
      street.context.windSample.speed = Math.hypot(street.context.windSample.x, street.context.windSample.y);
    },
    windSample: { x: 0, y: 0, gust: 0, speed: 1 },
    time: () => frame * FRAME,
  };

  street.at = (kind, x, y, angle = 0, seed = 0.3) => [kind, x, y, angle, seed];
  street.frames = (count: number, step, before = () => {}) => {
    for (let index = 0; index < count; index++) {
      frame++;
      before(index);
      step();
    }
  };
  return street;
};

/** Рисуемое состояние сетки до последнего бита. */
export const drawn = ({ geometry, uniforms, userData }: DrawnMesh) => ({
  range: { ...geometry.drawRange },
  shown: userData.on,
  shadow: userData.lastShadowCascade,
  indices: digest((geometry.index!.array as Uint16Array).subarray(0, geometry.drawRange.count)),
  shape: digest(...['position', 'normal', 'color', 'aB', 'aT'].map((name) => geometry.attributes[name].array as Float32Array)),
  bones: digest(uniforms.uBn.value.image.data),
  origin: [...uniforms.uW.value.elements.slice(12, 15)],
});

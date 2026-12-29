import { createHash } from 'node:crypto';

import { load } from './load.js';
import { createRandom } from './world.js';

await load('src/engine/page/props/loose-bodies.js');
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
const ROADS = [{ c: 1, w: 8, z: 0, br: 0, p: [30, -66, 100, -66] }];
const BUILDINGS = [
  [70, -50, 84, -50, 84, -47, 70, -47],
  [70, -61, 84, -61, 84, -64, 70, -64],
];

export const digest = (...arrays) => {
  const hash = createHash('md5');
  for (const array of arrays) hash.update(new Uint8Array(array.buffer, array.byteOffset, array.byteLength));
  return hash.digest('hex').slice(0, 12);
};

const buildShape = (describe) => {
  const [positions, normals, colors, indices] = [[], [], [], []];
  const v = (position, normal, color) => {
    positions.push(...position);
    normals.push(...normal);
    colors.push(...color);
    return positions.length / 3 - 1;
  };
  const strip = (rings, color) => {
    const rows = rings.map((ring) => ring.map((point) => v(point, [0, 1, 0], color)));
    for (let row = 1; row < rows.length; row++)
      for (let i = 1; i < rows[row].length; i++) indices.push(rows[row - 1][i - 1], rows[row - 1][i], rows[row][i]);
  };
  describe({
    v,
    i: indices,
    box: (x, y, z, width, height, depth, color) =>
      strip(
        [y, y + height].map((level) => [
          [x - width / 2, level, z - depth / 2],
          [x + width / 2, level, z + depth / 2],
        ]),
        color,
      ),
    cyl: (x, y, z, profile, color) =>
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

const createFakeDocument = (log) => ({
  body: { append: (element) => log('append', element.tag) },
  createElement: (tag) => ({
    tag,
    style: {},
    animate: (frames, options) => log('animate', frames.length, options.duration),
    getContext: () =>
      new Proxy({}, { get: (target, name) => target[name] ?? (() => {}), set: (target, name, value) => ((target[name] = value), true) }),
  }),
});

const createCity = () => {
  const px = BUILDINGS.flatMap((ring) => ring.filter((_, index) => index % 2 === 0));
  const py = BUILDINGS.flatMap((ring) => ring.filter((_, index) => index % 2 === 1));
  const none = Array(200).fill(-1);
  const at = (tile) => none.map((value, index) => (index === tile ? 0 : value));
  return {
    B: { t0: at(0), tn: none.map(() => BUILDINGS.length), mh: [0, 0], ring: [0, 4, 8], r0: [0, 1], px, py, h: [60, 60], fl: [0, 0] },
  };
};

/** Улица без браузера: стены, дорога, канал с парапетом, предметы на местах, ветер, машины и прохожие. */
export const createLooseStreet = (
  mock,
  { spots = [], parked = [], conditions = {}, mode = 'walk', player = {}, wind = [2, 1, 0.4] } = {},
) => {
  let frame = 0;
  const events = [];
  const log = (...event) => events.push([frame, ...event]);
  mock.method(Math, 'random', createRandom(7));
  mock.method(performance, 'now', () => frame * 16);
  globalThis.document = createFakeDocument(log);

  const street = {
    mode,
    rich: 1,
    waterLevel: -1.6,
    driven: null,
    conditions: { win: 0, wet: 0, night: 0, ...conditions },
    player: { x: 60, y: -44, y3: 1.87, ry: 1.87, yaw: 0, pitch: 0, vx: 0, vy_: 0, ...player },
    cars: [],
    still: [],
    walkers: [],
    trams: [],
    meshes: [],
    wind,
    events,
  };
  const tileOf = (x, y) => Math.floor((x - X0) / TILE_SIZE) + Math.floor((y - Y0) / TILE_SIZE) * 10;
  const tile = { t: 0, ox: X0, oy: Y0, loose: spots.flat(), park: parked.flat() };
  const isWater = (x, y) => y > 10 && y < 60;
  street.tile = tile;
  street.context = {
    add(geometry, vertex, fragment, uniforms, defines, options) {
      const mesh = { geometry, uniforms, options, userData: { m: { userData: { ok: { v: 1 } } } } };
      street.meshes.push(mesh);
      return mesh;
    },
    proto: buildShape,
    P: {
      boat: buildShape((shape) => shape.box(0, 0, 0, 1, 1, 3, [1, 1, 1, 0])),
      kinds: [
        buildShape((shape) => {
          for (const x of [-0.9, 0.9]) {
            const corners = [
              [x, 0.2, -2.1],
              [x, 0.2, 2.1],
              [x * 0.8, 1.4, 2.1],
              [x * 0.8, 1.4, -2.1],
            ].map((point) => shape.v(point, [1, 0, 0], [1, 1, 1, 0]));
            shape.i.push(corners[0], corners[1], corners[2], corners[0], corners[2], corners[3]);
          }
        }),
      ],
    },
    C: createCity(),
    pl: street.player,
    det: new Map([[0, tile]]),
    tiles: new Map([[0, { par: [30, 9, 100, 9, 0.4, 0.9, 0, 0] }]]),
    segs: () => WALLS,
    segsUp: () => true,
    water: isWater,
    ground: (x, y) => (isWater(x, y) ? null : 0.15),
    deck: () => -99,
    roadsNear: () => ROADS,
    tileOf,
    TILE: TILE_SIZE,
    X0,
    Y0,
    GX: 10,
    cars: street.cars,
    still: street.still,
    men: street.walkers,
    TR: () => street.trams,
    SN: { hit: (...sound) => log('sound', ...sound), ouch: (pitch) => log('ouch', pitch) },
    cur: () => street.conditions,
    wl: () => street.waterLevel,
    lq: () => street.rich,
    mode: () => street.mode,
    inB: () => false,
    fx: { emit: (count, ...rest) => log('emit', count, ...rest.slice(0, 6)), splash: (...splash) => log('splash', ...splash) },
    toast: (text) => log('toast', text),
    pan: (x) => (x - street.player.x) / 50,
    drv: () => street.driven,
    wind(x, y) {
      const time = frame * FRAME;
      Object.assign(street.context.W, {
        x: street.wind[0] + Math.sin(time + x * 0.1),
        y: street.wind[1] + Math.cos(time * 0.7 + y * 0.1),
        k: street.wind[2],
      });
      street.context.W.sp = Math.hypot(street.context.W.x, street.context.W.y);
    },
    W: { x: 0, y: 0, k: 0, sp: 1 },
    time: () => frame * FRAME,
  };

  street.at = (kind, x, y, angle = 0, seed = 0.3) => [kind, x, y, angle, seed];
  street.frames = (count, step, before = () => {}) => {
    for (let index = 0; index < count; index++) {
      frame++;
      before(index);
      step();
    }
  };
  return street;
};

/** Рисуемое состояние сетки до последнего бита. */
export const drawn = ({ geometry, uniforms, userData }) => ({
  range: { ...geometry.drawRange },
  shown: userData.on,
  shadow: userData.sh,
  indices: digest(geometry.index.array.subarray(0, geometry.drawRange.count)),
  shape: digest(...['position', 'normal', 'color', 'aB', 'aT'].map((name) => geometry.attributes[name].array)),
  bones: digest(uniforms.uBn.value.image.data),
  origin: [...uniforms.uW.value.elements.slice(12, 15)],
});

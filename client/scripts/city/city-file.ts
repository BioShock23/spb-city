import ClipperLib from 'clipper-lib';

import { createPointWriter, createStream, packCity } from './pack.ts';
import type { Path } from 'clipper-lib';
import type { Vec2 } from '../../src/engine/shared/math/vec3.ts';
import type { Line, Map as CityMap, Shape, Tags } from './osm.ts';

/** сетка плиток города: левый нижний угол и размеры */
export interface Grid {
  minX: number;
  minY: number;
  size: number;
  columns: number;
  rows: number;
}

/** вид застройки, как его понимает движок */
const STYLE = { stalin: 1, soviet: 2, modern: 3, office: 4, factory: 5, special: 6, garage: 7, cottage: 9 };
const ROOF = { any: 0, flat: 1, gabled: 5, hipped: 6 };
const GREEN = { grass: 1, park: 2, wood: 3, paved: 4, pitch: 5, gravel: 6 };
const NODE = { tree: 0, signal: 1, stop: 2, crossing: 3 };
const PATH = { foot: 0, cycle: 1, track: 2, service: 3 };
const BANK = { cut: 0, grass: 1 };
const PRECISE = 100;

const { abs, hypot, max, min, round } = Math;

export const areaOf = (ring: readonly Vec2[]) => ring.reduce((sum, [x, y], i) => {
  const [px, py] = ring.at(i - 1)!;
  return sum + px * y - x * py;
}, 0) / 2;

const aroundOf = (ring: readonly Vec2[]) => ring.reduce((sum, [x, y], i) => sum + hypot(x - ring.at(i - 1)![0], y - ring.at(i - 1)![1]), 0);

const boxOf = (ring: readonly Vec2[]) => ring.reduce(([x0, y0, x1, y1], [x, y]) => [min(x0, x), min(y0, y), max(x1, x), max(y1, y)] as const, [Infinity, Infinity, -Infinity, -Infinity] as readonly [number, number, number, number]);

const isInBox = ([x, y]: Vec2, [x0, y0, x1, y1]: ReturnType<typeof boxOf>) => x >= x0 && x <= x1 && y >= y0 && y <= y1;

const turned = (ring: Vec2[], positive: boolean) => (areaOf(ring) > 0 === positive ? ring : [...ring].reverse());

/** Соседние точки ближе step сливаются: движок таких рёбер не ждёт. */
const thinned = (ring: Vec2[], step = 0.35) => {
  const kept = ring.filter(([x, y], i) => i === 0 || hypot(x - ring[i - 1]![0], y - ring[i - 1]![1]) >= step);
  while (kept.length > 3 && hypot(kept[0]![0] - kept.at(-1)![0], kept[0]![1] - kept.at(-1)![1]) < step) kept.pop();
  return kept;
};

const numberIn = (text: string | undefined) => {
  const value = parseFloat((text ?? '').replace(',', '.'));
  return Number.isFinite(value) ? value : undefined;
};

/** Одинаковое для одного дома число от 0 до 1. */
const chance = (id: number, salt: number) => {
  let hash = (Math.imul(id | 0, 374761393) + Math.imul(salt, 668265263)) | 0;
  hash = Math.imul(hash ^ (hash >>> 13), 1274126177);
  return ((hash ^ (hash >>> 16)) >>> 0) / 4294967296;
};

const HOMES = new Set(['apartments', 'residential', 'dormitory', 'hotel']);
const COTTAGES = new Set(['house', 'detached', 'semidetached_house', 'terrace', 'cabin', 'bungalow', 'farm', 'hut', 'static_caravan', 'allotment_house']);
const SHEDS = new Set(['garage', 'garages', 'shed', 'carport', 'roof', 'barn', 'greenhouse', 'farm_auxiliary', 'service', 'kiosk', 'toilets', 'stable', 'cowshed']);
const FACTORIES = new Set(['industrial', 'warehouse', 'manufacture', 'hangar', 'depot', 'transformer_tower', 'boiler_house', 'storage_tank']);
const OFFICES = new Set(['retail', 'commercial', 'office', 'supermarket', 'mall', 'kiosk', 'train_station', 'sports_centre', 'stadium', 'sports_hall', 'parking', 'cinema', 'transportation']);
const TEMPLES = new Set(['church', 'cathedral', 'chapel', 'temple', 'mosque', 'monastery', 'synagogue']);

/** Удобства, по которым дом ещё не становится магазином или кафе. */
const NOT_A_SHOP = new Set(['parking', 'place_of_worship', 'school', 'kindergarten', 'waste_disposal', 'toilets', 'shelter']);

/** Длина и ширина прямоугольника той же площади и того же обхвата. */
const sidesOf = (area: number, around: number) => {
  const half = around / 4;
  const spread = Math.sqrt(max(0, half * half - area));
  return [half + spread, half - spread] as const;
};

/** На карте Ижевска дом чаще всего просто «дом»: чем он был, выдают место и форма. */
const guessKind = (area: number, around: number, isFactoryLand: boolean) => {
  if (isFactoryLand) return area < 60 ? 'garage' : 'industrial';
  const [length, width] = sidesOf(area, around);
  if (width < 8 && length > 18) return 'garages';
  if (area < 28) return 'shed';
  if (width > 10 && width < 18 && length > 38) return 'apartments';
  return 'yes';
};

/** Каким дом построить: вид, этажи и крыша. Чего нет на карте, угадывается по назначению и размеру. */
export const describeBuilding = (tags: Tags, area: number, id: number, { around = 4 * Math.sqrt(area), isFactoryLand = false } = {}) => {
  const kind = tags.building === 'yes' ? guessKind(area, around, isFactoryLand) : tags.building!;
  const known = numberIn(tags['building:levels']);
  const year = numberIn(tags.start_date);
  const isPublic = Boolean(tags.shop || (tags.amenity && !NOT_A_SHOP.has(tags.amenity)));
  if (isPublic && kind === 'yes' && area < 700) return { style: STYLE.office, levels: known ?? 1, floor: 3.8, roof: ROOF.flat };
  const homely = kind === 'yes' && area < 190 && (known ?? 1) <= 2;
  if (SHEDS.has(kind)) return { style: STYLE.garage, levels: known ?? 1, floor: 2.7, roof: ROOF.any };
  if (COTTAGES.has(kind) || homely) return { style: STYLE.cottage, levels: known ?? (chance(id, 1) < 0.25 ? 2 : 1), floor: 2.9, roof: ROOF.any };
  if (FACTORIES.has(kind)) return { style: STYLE.factory, levels: known ?? (area > 900 ? 2 : 1), floor: 4.4, roof: ROOF.any };
  if (TEMPLES.has(kind)) return { style: STYLE.special, levels: known ?? 3, floor: 3.6, roof: ROOF.any };
  if (HOMES.has(kind)) {
    const levels = known ?? (area < 260 ? 2 : 5);
    if (levels <= 4 && !(year && year > 1958)) return { style: STYLE.stalin, levels, floor: 3.4, roof: ROOF.hipped };
    return { style: levels > 10 || (year && year > 1996) ? STYLE.modern : STYLE.soviet, levels, floor: 2.8, roof: ROOF.flat };
  }
  if (OFFICES.has(kind)) return { style: STYLE.office, levels: known ?? (area > 1500 ? 2 : 1), floor: 3.8, roof: ROOF.flat };
  const levels = known ?? (area > 700 ? 3 : area > 300 ? 2 : 1);
  return { style: levels > 10 ? STYLE.modern : STYLE.soviet, levels, floor: 3, roof: ROOF.flat };
};

const ROADS: Record<string, number> = {
  motorway: 0, trunk: 1, primary: 1, secondary: 2, tertiary: 3, unclassified: 3, residential: 3, living_street: 3, road: 3,
  motorway_link: 4, trunk_link: 4, primary_link: 4, secondary_link: 4, tertiary_link: 4,
};
const USUAL_LANES: Record<string, number> = { motorway: 4, trunk: 4, primary: 4, secondary: 2, tertiary: 2 };
const WIDTHS = [5.5, 5.5, 7.5, 11, 14.5, 18, 21];

/** Полотно дороги: класс, ширина и полосы. */
export const describeRoad = (tags: Tags) => {
  const kind = tags.highway!;
  const isOneWay = tags.oneway === 'yes' || tags.oneway === '1' || tags.junction === 'roundabout' || kind === 'motorway';
  const usual = USUAL_LANES[kind] ?? (kind.endsWith('_link') ? 1 : 2);
  const lanes = min(6, max(1, round(numberIn(tags.lanes) ?? (isOneWay ? max(1, usual / 2) : usual))));
  const isYard = kind === 'residential' || kind === 'living_street' || kind === 'unclassified';
  const width = isYard && !tags.lanes ? 6 : WIDTHS[lanes]!;
  return { roadClass: ROADS[kind]!, isOneWay, lanes: isYard && !tags.lanes ? 0 : lanes, width };
};

const greenOf = ({ landuse, leisure, natural, amenity }: Tags) => {
  if (natural === 'wood' || landuse === 'forest' || natural === 'scrub') return GREEN.wood;
  if (leisure === 'park' || leisure === 'garden' || landuse === 'cemetery' || amenity === 'grave_yard' || landuse === 'orchard') return GREEN.park;
  if (leisure === 'pitch' || leisure === 'track') return GREEN.pitch;
  if (natural === 'sand' || natural === 'beach') return GREEN.gravel;
  if (amenity === 'parking') return GREEN.gravel;
  if (['grass', 'meadow', 'village_green', 'recreation_ground', 'farmland', 'allotments', 'residential'].includes(landuse!) || natural === 'grassland' || natural === 'wetland') return GREEN.grass;
  return 0;
};
/** Потоки, которые ждёт decode.ts: игра читает и пустые. */
const STREAMS = 'b_xy0 b_n b_d b_h b_mh b_st b_bc b_rc b_rs b_rh b_fl b_street b_tile b_arch b_pas b_bname g_rd g_rp g_rz g_pt g_pp g_wt g_wp g_gt g_gp g_tr g_rl g_nd g_wl poi'.split(' ');
/** Что рисуется поверх чего. */
const LAYERS = [GREEN.grass, GREEN.wood, GREEN.park, GREEN.gravel, GREEN.pitch];

const isWater = ({ natural, waterway, landuse }: Tags) => natural === 'water' || waterway === 'riverbank' || landuse === 'reservoir' || landuse === 'basin';

const toPath = (ring: Vec2[]): Path => ring.map(([x, y]) => ({ X: round(x * PRECISE), Y: round(y * PRECISE) }));
const toRing = (path: Path): Vec2[] => path.map(({ X, Y }) => [X / PRECISE, Y / PRECISE]);

/** Режет площадь по плиткам; у каждого куска внешний контур и дыры. */
const cutByTiles = ({ minX, minY, size, columns, rows }: Grid, { outers, inners }: Shape, take: (tile: number, outer: Vec2[], holes: Vec2[][]) => void) => {
  const points = outers.flat();
  if (points.length < 3) return;
  const column = (x: number) => Math.floor((x - minX) / size);
  const row = (y: number) => Math.floor((y - minY) / size);
  const [xs, ys] = [points.map(([x]) => x), points.map(([, y]) => y)];
  const lowest = (list: number[]) => list.reduce((a, b) => min(a, b));
  const highest = (list: number[]) => list.reduce((a, b) => max(a, b));
  const subject = [...outers.map((ring) => toPath(turned(ring, true))), ...inners.map((ring) => toPath(turned(ring, false)))];
  for (let r = max(0, row(lowest(ys))); r <= min(rows - 1, row(highest(ys))); r++)
    for (let c = max(0, column(lowest(xs))); c <= min(columns - 1, column(highest(xs))); c++) {
      const [x, y] = [minX + c * size, minY + r * size];
      const clipper = new ClipperLib.Clipper();
      const tree = new ClipperLib.PolyTree();
      clipper.AddPaths(subject, 0, true);
      clipper.AddPaths([toPath([[x, y], [x + size, y], [x + size, y + size], [x, y + size]])], 1, true);
      clipper.Execute(0, tree, 1, 1);
      for (const { outer, holes } of ClipperLib.JS.PolyTreeToExPolygons(tree)) {
        const ring = thinned(toRing(outer));
        if (ring.length > 2 && abs(areaOf(ring)) > 6) take(r * columns + c, ring, holes.map((hole) => thinned(toRing(hole))).filter((hole) => hole.length > 2 && abs(areaOf(hole)) > 6));
      }
    }
};

const groupByTile = <Item>() => {
  const groups = new Map<number, Item[]>();
  return {
    add: (tile: number, item: Item) => groups.get(tile)?.push(item) ?? groups.set(tile, [item]),
    sorted: () => [...groups].sort(([a], [b]) => a - b),
  };
};

const ordinals = () => {
  const list: string[] = [];
  const known = new Map<string, number>();
  return {
    list,
    /** Номер строки плюс один, 0: строки нет. */
    of(text: string | undefined) {
      if (!text) return 0;
      if (!known.has(text)) known.set(text, list.push(text));
      return known.get(text)!;
    },
  };
};

const onEdge = ({ minX, minY, size }: Grid, [ax, ay]: Vec2, [bx, by]: Vec2) => {
  const isLine = (value: number, from: number) => abs(((value - from) / size) - round((value - from) / size)) * size < 0.02;
  return (abs(ax - bx) < 0.02 && isLine(ax, minX)) || (abs(ay - by) < 0.02 && isLine(ay, minY));
};

const hexColor = (text: string | undefined) => {
  const match = /^#([0-9a-f]{6})$/i.exec(text ?? '');
  return match && [0, 2, 4].map((from) => round(parseInt(match[1]!.slice(from, from + 2), 16) / 12) * 12);
};

const DECK = { height: 5.6, slope: 0.07, step: 12 };

/** Мост над дорогой или рельсами поднимается от концов к середине. */
const raiseDeck = (points: Vec2[]): [x: number, y: number, height: number][] => {
  const dense = points.flatMap((point, i) => {
    const next = points[i + 1];
    if (!next) return [point];
    const parts = Math.ceil(hypot(next[0] - point[0], next[1] - point[1]) / DECK.step);
    return Array.from({ length: parts }, (_, k): Vec2 => [point[0] + ((next[0] - point[0]) * k) / parts, point[1] + ((next[1] - point[1]) * k) / parts]);
  });
  let passed = 0;
  const along = dense.map(([x, y], i) => (i ? (passed += hypot(x - dense[i - 1]![0], y - dense[i - 1]![1])) : 0));
  return dense.map(([x, y], i) => [x, y, min(DECK.height, min(along[i]!, passed - along[i]!) * DECK.slope)]);
};

/** Переводит карту в файл города. Высоты у моста поднимаются от концов к середине. */
export const buildCityFile = ({ nodes, lines, shapes }: CityMap, grid: Grid) => {
  const tileOf = ([x, y]: Vec2) => {
    const [column, row] = [Math.floor((x - grid.minX) / grid.size), Math.floor((y - grid.minY) / grid.size)];
    return column < 0 || row < 0 || column >= grid.columns || row >= grid.rows ? -1 : row * grid.columns + column;
  };
  const isInside = (points: readonly Vec2[]) => points.length > 1 && points.every((point) => tileOf(point) >= 0);
  const names = ordinals();
  const colors = ordinals();
  const streams = new Map(STREAMS.map((key) => [key, createStream()]));
  const stream = (key: string) => streams.get(key)!;

  const roads = lines.filter(({ tags, points }) => tags.highway! in ROADS && tags.area !== 'yes' && isInside(points));
  for (const { tags } of roads) names.of(tags.name);

  const addresses = nodes.filter(({ tags }) => tags['addr:housenumber'] && tags['addr:street']);
  const cells = new Map<string, typeof addresses>();
  const cellOf = ([x, y]: Vec2) => `${Math.floor(x / 60)},${Math.floor(y / 60)}`;
  for (const address of addresses) cells.set(cellOf(address.at), [...(cells.get(cellOf(address.at)) ?? []), address]);

  const isIn = ([x, y]: Vec2, ring: Vec2[]) => ring.reduce((inside, [ax, ay], i) => {
    const [bx, by] = ring.at(i - 1)!;
    return ay > y !== by > y && x < ((bx - ax) * (y - ay)) / (by - ay) + ax ? !inside : inside;
  }, false);

  const houses = groupByTile<{ shape: Shape; outer: Vec2[]; holes: Vec2[][] }>();
  for (const shape of shapes) {
    if (!shape.tags.building || shape.tags.building === 'no' || shape.tags.building === 'roof') continue;
    for (const ring of shape.outers) {
      const outer = thinned(turned(ring, true));
      if (outer.length < 3 || areaOf(outer) < 6 || !isInside(outer)) continue;
      const holes = shape.inners.map((inner) => thinned(turned(inner, false))).filter((inner) => inner.length > 2 && areaOf(inner) < -4 && isIn(inner[0]!, outer));
      houses.add(tileOf(outer[0]!), { shape, outer, holes });
    }
  }

  const factories = shapes.filter(({ tags }) => tags.landuse === 'industrial' || tags.landuse === 'railway').flatMap(({ outers }) => outers.map((ring) => ({ ring, box: boxOf(ring) })));
  const numbers: string[] = [];
  let count = 0;
  let [lastTile, lastStreet, lastX, lastY] = [0, 0, 0, 0];
  const five = (value: number) => round(value * 5);
  for (const [tile, group] of houses.sorted()) {
    stream('b_tile').unsigned(tile - lastTile);
    stream('b_tile').unsigned(group.length);
    lastTile = tile;
    for (const { shape: { id, tags }, outer, holes } of group) {
      count++;
      const { style, levels, floor, roof } = describeBuilding(tags, areaOf(outer), id, { around: aroundOf(outer), isFactoryLand: factories.some(({ box, ring }) => isInBox(outer[0]!, box) && isIn(outer[0]!, ring)) });
      const height = numberIn(tags.height) ?? levels * floor + (style === STYLE.garage || style === STYLE.cottage ? 0.4 : 1);
      stream('b_h').unsigned(round(min(300, max(2.4, height)) * 4));
      stream('b_mh').unsigned(round((numberIn(tags.min_height) ?? 0) * 4));
      stream('b_st').unsigned(style);
      stream('b_bc').unsigned(colors.of(hexColor(tags['building:colour'])?.join()));
      stream('b_rc').unsigned(colors.of(hexColor(tags['roof:colour'])?.join()));
      stream('b_rs').unsigned(roof);
      stream('b_rh').unsigned(0);
      stream('b_fl').unsigned(0);

      const [[x, y]] = [outer[0]!];
      stream('b_xy0').signed(five(x) - lastX);
      stream('b_xy0').signed(five(y) - lastY);
      [lastX, lastY] = [five(x), five(y)];
      stream('b_n').unsigned(holes.length);
      for (const [index, ring] of [outer, ...holes].entries()) {
        stream('b_n').unsigned(ring.length);
        let [px, py] = [lastX, lastY];
        for (const [qx, qy] of index ? ring : ring.slice(1)) {
          stream('b_d').signed(five(qx) - px);
          stream('b_d').signed(five(qy) - py);
          [px, py] = [five(qx), five(qy)];
        }
      }

      const entrance = tags['addr:housenumber'] ? undefined : cells.get(cellOf(outer[0]!))?.find(({ at }) => isIn(at, outer));
      const { 'addr:street': street, 'addr:housenumber': number } = entrance?.tags ?? tags;
      const streetId = number ? names.of(street) : 0;
      stream('b_street').signed(streetId - lastStreet);
      lastStreet = streetId;
      if (streetId) numbers.push(number!.replace(/\s+/g, ' '));
    }
  }

  const water = groupByTile<{ ring: Vec2[]; hole: number }>();
  for (const shape of shapes) if (isWater(shape.tags)) cutByTiles(grid, shape, (tile, outer, holes) => [outer, ...holes].forEach((ring, i) => water.add(tile, { ring: turned(ring, !i), hole: Number(i > 0) })));
  const ponds = new Map(water.sorted().map(([tile, rings]) => [tile, rings.map(({ ring }) => ring)]));
  const isWet = (point: Vec2) => (ponds.get(tileOf(point)) ?? []).filter((ring) => isIn(point, ring)).length % 2 === 1;
  const roadPoint = createPointWriter(stream('g_rp'), 4);
  for (const { tags, points } of roads) {
    const { roadClass, isOneWay, lanes, width } = describeRoad(tags);
    const isBridge = Boolean(tags.bridge && tags.bridge !== 'no');
    const isBackward = tags.oneway === '-1';
    const way = isBackward ? [...points].reverse() : points;
    const overWater = isBridge && alongLine(way, 4).some(isWet);
    const deck = isBridge && !overWater ? raiseDeck(way) : null;
    stream('g_rd').unsigned(roadClass | (isBridge ? 8 : 0) | (isOneWay || isBackward ? 16 : 0) | (overWater ? 32 : 0));
    stream('g_rd').unsigned(round(width * 2));
    stream('g_rd').unsigned(lanes);
    stream('g_rd').unsigned(names.of(tags.name));
    stream('g_rd').unsigned(deck ? deck.length : way.length);
    stream('g_rd').unsigned(deck ? 1 : 0);
    for (const [x, y] of deck ?? way) roadPoint(x, y);
    for (const [, , height] of deck ?? []) stream('g_rz').unsigned(round(height * 5));
  }

  const paths = lines.filter(({ tags, points }) => ['footway', 'path', 'pedestrian', 'steps', 'cycleway', 'service', 'track'].includes(tags.highway!) && tags.area !== 'yes' && isInside(points));
  const pathPoint = createPointWriter(stream('g_pp'), 2);
  for (const { tags, points } of paths) {
    const kind = tags.highway === 'service' ? PATH.service : tags.highway === 'track' ? PATH.track : tags.highway === 'cycleway' ? PATH.cycle : PATH.foot;
    stream('g_pt').unsigned(points.length * 4 + kind);
    for (const [x, y] of points) pathPoint(x, y);
  }

  const greens = groupByTile<{ ring: Vec2[]; hole: number; kind: number }>();
  for (const layer of LAYERS)
    for (const shape of shapes) if (!isWater(shape.tags) && greenOf(shape.tags) === layer) cutByTiles(grid, shape, (tile, outer, holes) => [outer, ...holes].forEach((ring, i) => greens.add(tile, { ring: turned(ring, Boolean(i)), hole: Number(i > 0), kind: layer })));

  const waterPoint = createPointWriter(stream('g_wp'), 4);
  let previous = 0;
  const waterTiles = water.sorted();
  for (const [tile, rings] of waterTiles) {
    stream('g_wt').unsigned(tile - previous);
    stream('g_wt').unsigned(rings.length);
    previous = tile;
    for (const { ring, hole } of rings) {
      stream('g_wt').unsigned(ring.length * 2 + hole);
      ring.forEach((point, i) => {
        waterPoint(...point);
        stream('g_wt').unsigned(onEdge(grid, point, ring[(i + 1) % ring.length]!) ? BANK.cut : BANK.grass);
      });
    }
  }

  const greenPoint = createPointWriter(stream('g_gp'), 2);
  previous = 0;
  const greenTiles = greens.sorted();
  for (const [tile, rings] of greenTiles) {
    stream('g_gt').unsigned(tile - previous);
    stream('g_gt').unsigned(rings.length);
    previous = tile;
    for (const { ring, hole, kind } of rings) {
      stream('g_gt').unsigned(ring.length * 16 + hole * 8 + kind);
      for (const point of ring) greenPoint(...point);
    }
  }

  const writeTracks = (key: string, tracks: Line[]) => {
    const point = createPointWriter(stream(key), 4);
    for (const { points } of tracks) {
      stream(key).unsigned(points.length);
      for (const [x, y] of points) point(x, y);
    }
    return tracks.length;
  };
  const tracksOf = (kind: string) => lines.filter(({ tags, points }) => tags.railway === kind && isInside(points));
  const [tram, rail] = [writeTracks('g_tr', tracksOf('tram')), writeTracks('g_rl', tracksOf('rail'))];

  const spots = nodes.flatMap(({ tags, at }) => {
    if (tileOf(at) < 0) return [];
    if (tags.natural === 'tree') return [[NODE.tree, at] as const];
    if (tags.highway === 'traffic_signals') return [[NODE.signal, at] as const];
    if (tags.highway === 'bus_stop' || tags.railway === 'tram_stop') return [[NODE.stop, at] as const];
    return tags.highway === 'crossing' ? [[NODE.crossing, at] as const] : [];
  });
  const rows = lines.filter(({ tags, points }) => tags.natural === 'tree_row' && isInside(points)).flatMap(({ points }) => alongLine(points, 7).map((at) => [NODE.tree, at] as const));
  const spotStream = stream('g_nd');
  let [sx, sy] = [0, 0];
  for (const [kind, [x, y]] of [...spots, ...rows]) {
    spotStream.unsigned(kind);
    spotStream.signed(round(x * 2) - sx);
    spotStream.signed(round(y * 2) - sy);
    [sx, sy] = [round(x * 2), round(y * 2)];
  }

  const shops = nodes.filter(({ tags, at }) => tags.name && (tags.shop || tags.amenity || tags.tourism) && tileOf(at) >= 0);
  const shopNames = ordinals();
  let [ox, oy] = [0, 0];
  for (const { tags, at: [x, y] } of shops) {
    stream('poi').unsigned(shopNames.of(tags.name!.replace(/\s+/g, ' ')) - 1);
    stream('poi').signed(round(x) - ox);
    stream('poi').signed(round(y) - oy);
    [ox, oy] = [round(x), round(y)];
  }

  const rivers = lines.filter(({ tags, points }) => (tags.waterway === 'river' || tags.waterway === 'canal') && tags.name && isInside(points));
  const riverPoint = createPointWriter(stream('g_wl'), 0.25);
  for (const { tags, points } of rivers) {
    stream('g_wl').unsigned(names.of(tags.name));
    stream('g_wl').unsigned(points.length);
    for (const [x, y] of points) riverPoint(x, y);
  }

  const header = {
    pal: colors.list.map((color) => color.split(',').map(Number)),
    nb: count, npas: 0, narch: 0, nbn: 0, npoi: shops.length, wl: rivers.length, roads: roads.length, paths: paths.length,
    tram, rail, nd: spots.length + rows.length, wt: waterTiles.length, gt: greenTiles.length,
  };
  return { header, file: packCity(header, Object.fromEntries(streams), { pnames: shopNames.list, names: names.list, nums: numbers }) };
};

/** Точки вдоль линии через каждые step метров. */
const alongLine = (points: Vec2[], step: number) => {
  const found: Vec2[] = [];
  let rest = 0;
  for (let i = 1; i < points.length; i++) {
    const [[ax, ay], [bx, by]] = [points[i - 1]!, points[i]!];
    const length = hypot(bx - ax, by - ay);
    let at = rest;
    for (; at < length; at += step) found.push([ax + ((bx - ax) * at) / length, ay + ((by - ay) * at) / length]);
    rest = at - length;
  }
  return found;
};

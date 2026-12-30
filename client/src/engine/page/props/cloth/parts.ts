import type { DetailTile } from '../../tiles/tile-assembly/kit.ts';

/** Часть общей сетки: свои вершины и индексы. */
export interface ClothPart {
  firstVertex: number;
  firstIndex: number;
  endIndex: number;
  /** за последней вершиной, считается при первом показе */
  endVertex?: number;
  on: boolean;
  /** 1: есть и на слабых устройствах */
  lite: number;
}

/** Полотно из точек, связанных нитями; pin: 1 закреплена, 2 подтянута. */
export interface ClothSheet extends ClothPart {
  kind: number;
  columns: number;
  rows: number;
  pointCount: number;
  positions: Float32Array;
  previousPositions: Float32Array;
  pin: Uint8Array;
  restPositions: Float32Array;
  columnSpacing: number;
  rowSpacing: number;
  sleep: number;
}

/** Верёвка или шест. */
export interface ClothRod extends ClothPart {
  pointCount: number;
  isHorizontal?: boolean;
}

/** Бельевая верёвка (вид 11) или растяжка (вид 12) со своими полотнами и верёвками. */
export interface ClothInstallation {
  kind: number;
  lite: number;
  sheets: ClothSheet[];
  r: ClothRod[];
  tile: DetailTile | null;
  /** у верёвки x, y и поворот, у растяжки два конца и высота */
  mount?: number[];
  spotOffset?: number;
  x?: number;
  y?: number;
  bannerArt?: string;
  /** какой стороной растяжка к игроку, 2: ещё не решено */
  facingSide?: number;
  skipsFrame?: boolean;
  wasSimulated?: number;
}

/** Купол зонта: openness 1 раскрыт, -1 вывернут. */
export interface Umbrella extends ClothPart {
  colorIndex: number;
  openness: number;
  opennessSpeed: number;
  flipCooldown: number;
  sway: number;
  tiltSpeedX: number;
  tiltX: number;
  tiltZ: number;
  /** 1: в этом кадре уже у кого-то в руке */
  busy?: number;
}

export type ClothParts = ReturnType<typeof createClothParts>;

/** полотна, верёвки с шестами и зонты: общий список вершин, у каждой части в нём своё место */
export function createClothParts() {
  const sheets: ClothSheet[] = [];
  const colors: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];
  let vertexCount = 0;
  const addVertex = (rgba: number[], u = -1, v = -1) => {
    colors.push(...rgba);
    uvs.push(u, v);
    return vertexCount++;
  };
  const createSheet = (columns: number, rows: number, isLite: number, kind: number) => {
    const sheet = {
      kind,
      columns,
      rows,
      pointCount: columns * rows,
      firstVertex: vertexCount,
      on: false,
      lite: isLite,
      positions: new Float32Array(columns * rows * 3),
      previousPositions: new Float32Array(columns * rows * 3),
      pin: new Uint8Array(columns * rows),
      restPositions: new Float32Array(columns * rows * 3),
      columnSpacing: 0,
      rowSpacing: 0,
      firstIndex: indices.length,
      sleep: 0,
    } as ClothSheet;
    for (let j = 0; j < rows; j++) {
      for (let i = 0; i < columns; i++) {
        addVertex([1, 1, 1, 0], 0, 0);
      }
    }
    for (let j = 0; j < rows - 1; j++) {
      for (let i = 0; i < columns - 1; i++) {
        const corner = sheet.firstVertex + j * columns + i;
        indices.push(corner, corner + columns, corner + 1, corner + 1, corner + columns, corner + columns + 1);
      }
    }
    sheet.endIndex = indices.length;
    sheets.push(sheet);
    return sheet;
  };
  const rods: ClothRod[] = [];
  const createRod = (pointCount: number, color: number[], isLite: number) => {
    const rod = {
      firstVertex: vertexCount,
      pointCount,
      firstIndex: indices.length,
      on: false,
      lite: isLite,
    } as ClothRod;
    for (let i = 0; i < pointCount; i++) {
      for (let k = 0; k < 4; k++) {
        addVertex(color);
      }
    }
    for (let i = 0; i < pointCount - 1; i++) {
      for (let k = 0; k < 4; k++) {
        const a = rod.firstVertex + i * 4 + k;
        const b = rod.firstVertex + i * 4 + ((k + 1) % 4);
        indices.push(a, b, a + 4, b, b + 4, a + 4);
      }
    }
    rod.endIndex = indices.length;
    rods.push(rod);
    return rod;
  };
  const installations: ClothInstallation[] = [];
  const ropeColor = [0.35, 0.22, 0.1, 0.06];
  const poleColor = [0.5, 0.47, 0.4, 0];
  const createSlots = (isLite: number) => {
    for (let i = 0; i < 1; i++) {
      installations.push({
        kind: 11,
        lite: isLite,
        sheets: [
          createSheet(6, 6, isLite, 11),
          createSheet(5, 5, isLite, 11),
          createSheet(4, 6, isLite, 11),
          createSheet(4, 5, isLite, 11),
          createSheet(4, 4, isLite, 11),
        ],
        r: [createRod(2, ropeColor, isLite), createRod(2, ropeColor, isLite), createRod(9, poleColor, isLite)],
        tile: null,
      });
    }
    for (let i = 0; i < (isLite ? 1 : 2); i++) {
      installations.push({
        kind: 12,
        lite: isLite,
        sheets: [createSheet(15, 4, isLite, 12)],
        r: [
          createRod(3, poleColor, isLite),
          createRod(3, poleColor, isLite),
          createRod(2, poleColor, isLite),
          createRod(2, poleColor, isLite),
        ],
        tile: null,
      });
    }
  };
  const umbrellas: Umbrella[] = [];
  const umbrellaColors = [
    [0.62, 0.05, 0.05],
    [0.05, 0.2, 0.32],
    [0.66, 0.4, 0.04],
    [0.06, 0.25, 0.1],
  ];
  const createUmbrella = (isLite: number, colorIndex: number) => {
    const umbrella = {
      firstVertex: vertexCount,
      firstIndex: indices.length,
      on: false,
      lite: isLite,
      colorIndex,
      openness: 1,
      opennessSpeed: 0,
      flipCooldown: 0,
      sway: 0,
      tiltSpeedX: 0,
      tiltX: 0,
      tiltZ: 0,
    } as Umbrella;
    for (let sector = 0; sector < 8; sector++) {
      const color = sector & 1 ? [0.78, 0.76, 0.7, 0] : [...umbrellaColors[colorIndex % 4], 0];
      const apex = addVertex(color);
      let previousRing: number[] | null = null;
      for (let ring = 1; ring < 4; ring++) {
        const ringVertices = [addVertex(color), addVertex(color), addVertex(color)];
        for (let i = 0; i < 2; i++) {
          if (previousRing) {
            indices.push(previousRing[i], ringVertices[i], previousRing[i + 1], previousRing[i + 1], ringVertices[i], ringVertices[i + 1]);
          } else {
            indices.push(apex, ringVertices[i], ringVertices[i + 1]);
          }
        }
        previousRing = ringVertices;
      }
    }
    umbrella.endIndex = indices.length;
    umbrellas.push(umbrella);
  };
  createSlots(1);
  for (let i = 0; i < 4; i++) {
    createUmbrella(1, i);
  }
  createSlots(0);
  for (let i = 4; i < 10; i++) {
    createUmbrella(0, i);
  }
  return { sheets, rods, umbrellas, installations, colors, uvs, indices, vertexCount };
}

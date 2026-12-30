import type { WorkerCity } from '../../shared/city/decode.ts';
import type { Passage } from '../../shared/city/decode/buildings.ts';
import type { PointOfInterest } from '../../shared/city/decode/map-layers.ts';
import type { Road, StreetNode } from '../../shared/city/decode/roads-and-water.ts';
import type { JunctionTest } from '../../shared/driving/road-lines.ts';
import type { SignalPost } from '../../shared/traffic/signals.ts';
import type { Flag } from '../../shared/math/scalar.ts';
import type { createGridIndex } from './grid-index.ts';

type GridIndex<Item> = ReturnType<typeof createGridIndex<Item>>;

/** участок земли */
export interface GroundArea {
  outline: number[];
  layer: number;
  isHole: number;
  /** свой цвет в маске земли */
  maskColor?: string;
}

/** площадка: двор, стоянка, детская; прямоугольник с поворотом */
export interface Lot {
  kind: number;
  x: number;
  y: number;
  a: number;
  lotLength: number;
  w: number;
  outline: number[];
  isExtra?: number;
}

/** дорожка: вид и ломаная */
export interface PathStrip {
  kind: number;
  path: ArrayLike<number>;
  isExtra?: number;
}

/** провод: начало, конец, провис */
export type PowerWire = number[];


/** город, разложенный по плиткам; заполняется, когда приходят данные города */
export interface WorkerCityState {
  lampsByTile: Map<number, PointOfInterest[]>;
  areasByTile: Map<number, Lot[]>;
  linesByTile: Map<number, PowerWire[]>;
  workerCity: WorkerCity;
  roadsByTileWorkerCity: Map<number, Road[]>;
  pathsByTile: GridIndex<PathStrip>;
  tramTracksByTile: Map<number, ArrayLike<number>[]>;
  railwaysByTile: Map<number, ArrayLike<number>[]>;
  pointsByTile: GridIndex<StreetNode>;
  passagesByTileWorkerCity: Map<number, Passage[]>;
  isInTunnel: JunctionTest;
  stairsByTile: Map<number, SignalPost[]>;
  extraClearSpots: number[][];
  viewCorridors: number[][];
  zayachyFlag: Flag | undefined;
  squaresByTile: Map<number, GroundArea[]>;
  /** трамвайные линии с запасом под разметку, есть только в сборке с городом */
  paintTracks?: Map<number, ArrayLike<number>[]>;
}

export const workerCityState = {
  lampsByTile: undefined,
  areasByTile: undefined,
  linesByTile: undefined,
  workerCity: undefined,
  roadsByTileWorkerCity: undefined,
  pathsByTile: undefined,
  tramTracksByTile: undefined,
  railwaysByTile: undefined,
  pointsByTile: undefined,
  passagesByTileWorkerCity: undefined,
  isInTunnel: undefined,
  stairsByTile: undefined,
  extraClearSpots: [],
  viewCorridors: [],
  zayachyFlag: 0,
  squaresByTile: undefined,
} as Partial<WorkerCityState> as WorkerCityState;

workerCityState.areasByTile = new Map();

workerCityState.linesByTile = new Map();

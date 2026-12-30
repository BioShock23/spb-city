import type { PackedGeometry } from '../geometry/mesh-builder.ts';
import type { PackedTops } from './tops.ts';

/** сетка клетки одним буфером: число вершин, потом число индексов на каждую детальность */
export interface PackedCellMesh {
  meshCounts: number[];
  b: ArrayBuffer;
}

/** клетка с памятниками, подробные виды приходят потом */
export interface LandmarkCellReply {
  y: number;
  indexCount: number;
  src: number;
  x: number;
  z: number;
  /** от и до по x, по высоте, по z */
  b: number[];
  rangeClass: number;
  packedMesh: PackedCellMesh | null;
}

/** грубый вид клетки, пока строится остальное */
export interface LandmarkPreviewPart {
  x: number;
  z: number;
  b: number[];
  counts: number[];
  buffer: ArrayBuffer;
}

/** памятник с подписью: воркер дописывает высшую точку */
export interface LandmarkTag {
  x: number;
  y: number;
  r: number;
  topHeight: number;
  topX?: number;
  topZ?: number;
}

/** отдельная сетка и отрезки её стен */
export interface LandmarkShapeReply {
  g: PackedGeometry;
  solids: number[][];
}

/** разводной мост: берега, петли створок и ось поворота */
export interface DrawnPalaceBridgeReply {
  startHinge: number[];
  endHinge: number[];
  axis: number[];
  startBank: number[];
  endBank: number[];
  bridgeLength: number;
  leafStart: number;
  leafEnd: number;
  /** начало моста и его поворот */
  at: number[];
}

/** главные памятники, разводной мост и корабль */
export interface CoreLandmarksReply {
  solids: number[][][];
  tops: PackedTops;
  palaceBridge: DrawnPalaceBridgeReply;
  fixedSpan: LandmarkShapeReply;
  startLeaf: LandmarkShapeReply;
  endLeaf: LandmarkShapeReply;
  ship: LandmarkShapeReply;
  tags: LandmarkTag[];
  cells: LandmarkCellReply[];
}

/** далёкий район */
export interface FarLandmarksReply {
  cells: LandmarkCellReply[];
  landmarkSegments: number[][];
  tops: PackedTops;
}

/** детальность клетки: z сжата, b готова к показу */
export type LandmarkLevelReply = { cellId: number; level: number; counts: number[] } & ({ z: ArrayBuffer } | { b: ArrayBuffer });

/** части ответа на просьбу построить памятники, последняя end */
export type LandmarkReply =
  | CoreLandmarksReply
  | FarLandmarksReply
  | LandmarkLevelReply
  | { preview: LandmarkPreviewPart[] }
  /** прямоугольники, вблизи которых нужен каждый далёкий район */
  | { sbox: [source: number, boxes: number[][]][] }
  /** все ближние клетки отданы */
  | { near: 1 }
  | { end: 1 };

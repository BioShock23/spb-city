import type * as THREE from 'three';
import { MERGED_MESH_PARAMS } from '../../../shared/geometry/mesh-unpack.ts';
import { vectorLength } from '../../../shared/math/vector-length.ts';
import { createLevelGeometries } from './create-landmark-streamer/level-geometries.ts';
import { createLevelLoader } from './create-landmark-streamer/level-loader.ts';
import { createNearness, distanceToRect, groundDistanceToBox } from './create-landmark-streamer/nearness.ts';
import { createLandmarkRequests } from './create-landmark-streamer/requests.ts';
import type { BufferGeometry, Sphere } from 'three';
import type { EngineMesh } from '../draw-batching.ts';
import type { LandmarkMerger, PackItem } from './create-landmark-merger.ts';
import type { PlaceMesh } from '../landmark-streaming.ts';
import type { Player } from '../../player/placement.ts';
import type { RequestLandmarks } from './create-landmark-streamer/requests.ts';

/** подгружает и выгружает уровни детализации памятников */
export type LodDistances = () => number[];

interface LandmarkStreamerParts {
  three: typeof THREE;
  /** большое ли устройство: памяти хватает на все памятники */
  big: boolean;
  /** прервать построение; false: прерывать нечего */
  stop?: () => boolean;
  put: PlaceMesh;
  load: (geometry: BufferGeometry) => void;
  requestLandmarks: RequestLandmarks;
  landmarkEntries: LandmarkEntry[];
  farLodDistances: number[];
  player: Player;
  lod: LodDistances;
  moved: () => void;
  far?: LandmarkMerger;
}

/** Сетка, сжатая в один буфер: число вершин, число индексов каждой детальности и сами байты. */
export interface PackedMesh {
  meshCounts: number[];
  b: ArrayBuffer;
}

/** Клетка с памятниками, как её присылает поток построения. */
export interface LandmarkCell {
  /** от и до по x, по высоте, по z */
  b: number[];
  x: number;
  y: number;
  z: number;
  indexCount: number;
  src: number;
  rangeClass?: number;
  packedMesh?: PackedMesh;
}

/** Памятник на карте: его сетка и геометрии от подробной g[0] до дальней g[3]. */
export interface LandmarkEntry {
  boundingSphere: Sphere;
  index: number;
  y: number;
  vertexCount: number;
  src: number;
  /** 1: подробный вид уже запрошен */
  asked: number;
  reloadMask: number;
  maxDistances?: number[];
  b: number[];
  level: number;
  /** null: такой детальности нет, undefined: ещё не приехала */
  g: (BufferGeometry | null | undefined)[];
  /** сжатые подробные сетки, которые ещё не распакованы */
  z: ([counts: number[], bytes: ArrayBuffer] | null)[];
  none: number[];
  mesh: EngineMesh;
  on?: boolean;
  w?: number;
  isMerged?: number;
}

/** Далёкий остров или район: номер и прямоугольники, вблизи которых он нужен. */
export type FarArea = [farLevel: number, boxes: number[][]];

/** Ответ потока на запрос памятников. */
export interface LandmarkMessage {
  sbox?: FarArea[];
  cellId: number;
  level: number;
  counts: number[];
  z?: Uint8Array<ArrayBuffer>;
  b: ArrayBuffer;
}

/** Подгрузка памятников: дальние виды сразу, подробные по мере приближения. */
export interface LandmarkStreamer {
  isUrgent: boolean;
  cells(cellList: LandmarkCell[]): void;
  on(message: LandmarkMessage): void;
  far: FarArea[] | null;
  /** район, который едет сейчас */
  fly: FarArea | null;
  run: LandmarkEntry[] | null;
  fails: number;
  last: number[] | null;
  lastF: FarArea | null;
  fail(): void;
  more(): void;
  end(): void;
  step(): void;
  readonly busy: number;
  aim(x: number, y: number, radii: number[]): boolean;
  rough(x: number, y: number, radius: number): boolean;
  drop(): void;
  entries: LandmarkEntry[];
}

export function createLandmarkStreamer({
  three,
  big: isBigDevice,
  stop: mayInterrupt = () => false,
  put: addMesh,
  load: uploadGeometry,
  requestLandmarks: requestData,
  landmarkEntries: meshRegistry,
  farLodDistances,
  player,
  lod: lodDistances,
  moved: onChanged,
  far: merger,
}: LandmarkStreamerParts) {
  const entries: LandmarkEntry[] = [];
  const levels = createLevelGeometries({ three, uploadGeometry });
  const { emptyGeometry, makeGeometries, installLevel } = levels;
  const nearness = createNearness({ player });
  const { aim } = nearness;
  let mayAbortRun = 0;
  const makeEntry = (cell: LandmarkCell) => {
    const sphere = new three.Sphere(
      new three.Vector3((cell.b[0] + cell.b[1]) / 2, (cell.b[2] + cell.b[3]) / 2, (cell.b[4] + cell.b[5]) / 2),
      vectorLength(cell.b[1] - cell.b[0], cell.b[3] - cell.b[2], cell.b[5] - cell.b[4]) / 2,
    );
    return {
      boundingSphere: sphere,
      index: entries.length,
      y: cell.y,
      vertexCount: cell.indexCount,
      src: cell.src,
      asked: 0,
      reloadMask: 0,
      maxDistances:
        cell.rangeClass! > 2 ? [900, 1600, 2600] : cell.rangeClass! > 1 ? [260, 450, 750] : cell.rangeClass ? farLodDistances : undefined,
      b: cell.b,
      level: 3,
      g: [undefined, undefined, undefined, null],
      z: [],
      none: [0, 0],
    } as Omit<LandmarkEntry, 'mesh'> as LandmarkEntry;
  };
  const isFarListFree = (x: number, y: number, radius: number) =>
    !(streamer.far || [])
      .concat(streamer.fly ? [streamer.fly] : [])
      .some(([, boxes]) => boxes.some((box: number[]) => distanceToRect(box, x, y) < radius));
  const mergeFarLevels = (toMerge: PackItem[]) => {
    merger!.pack(toMerge, (rejected) => {
      const packedMesh = toMerge.find((item) => item.entry === rejected)!.packedMesh;
      rejected.g[3] = makeGeometries(rejected, packedMesh.meshCounts, packedMesh.b)[0];
      if (rejected.mesh.geometry === merger!.placeholderGeometry) {
        rejected.mesh.geometry = rejected.g[3] || emptyGeometry;
      }
      onChanged();
    });
  };
  const streamer: LandmarkStreamer = {
    isUrgent: false,
    cells(cellList: LandmarkCell[]) {
      if (entries.length) {
        streamer.fly = null;
      }
      const toMerge: PackItem[] = [];
      for (const cell of cellList) {
        const entry = makeEntry(cell);
        if (cell.packedMesh) {
          if (merger) {
            toMerge.push({
              entry,
              packedMesh: cell.packedMesh,
              x: cell.x,
              z: cell.z,
            });
            entry.g[3] = merger.placeholderGeometry;
          } else {
            entry.g[3] = makeGeometries(entry, cell.packedMesh.meshCounts, cell.packedMesh.b)[0];
          }
        }
        entry.mesh = addMesh(entry.g[3] || emptyGeometry, new three.Vector3(cell.x, MERGED_MESH_PARAMS.originY, cell.z));
        entry.on = entry.mesh.userData.on = !!entry.g[3];
        entry.mesh.userData.bounds = cell.b;
        if (merger) {
          entry.mesh.userData.cut = () => entry.mesh.geometry !== merger.placeholderGeometry;
        }
        entries.push(entry);
        meshRegistry.push(entry);
      }
      if (toMerge.length) {
        mergeFarLevels(toMerge);
      }
      onChanged();
    },
    on(message: LandmarkMessage) {
      if (message.sbox) {
        streamer.far = message.sbox;
        return;
      }
      const entry = entries[message.cellId];
      if (message.z) {
        entry.z[message.level] = [message.counts, message.z as unknown as ArrayBuffer];
        if (entry.g[message.level ? 2 : 0] !== undefined) {
          entry.reloadMask |= 1 << message.level;
        }
      } else {
        installLevel(entry, message.level, message.counts, message.b);
      }
      onChanged();
    },
    far: null,
    fly: null,
    run: null,
    fails: 0,
    last: null,
    lastF: null,
    fail() {
      requests.fail();
    },
    more() {
      requests.more();
    },
    end() {
      streamer.run = null;
      streamer.isUrgent = false;
    },
    step() {
      requests.expireRequest();
      streamer.more();
      loader.step();
    },
    get busy() {
      return loader.busy;
    },
    aim(x: number, y: number, radii: number[]) {
      if (!aim.point) {
        mayAbortRun = 1;
      }
      aim.point = [x, y, radii[0]];
      if (
        mayAbortRun &&
        streamer.run &&
        entries.some((entry) => !entry.asked && groundDistanceToBox(entry.b, x, y) < radii[0]) &&
        mayInterrupt()
      ) {
        mayAbortRun = 0;
        requests.cancelRun();
      }
      streamer.step();
      let isReady = isFarListFree(x, y, radii[0]);
      for (const entry of entries) {
        const distance = groundDistanceToBox(entry.b, x, y);
        if ((distance < radii[0] && entry.g[0] === undefined) || (distance < radii[1] && entry.g[2] === undefined)) {
          isReady = false;
        }
      }
      return isReady || streamer.fails > 2;
    },
    rough(x: number, y: number, radius: number) {
      return (
        !!streamer.far &&
        entries.length > 0 &&
        isFarListFree(x, y, radius) &&
        entries.every(
          (entry) =>
            groundDistanceToBox(entry.b, x, y) > radius ||
            entry.isMerged ||
            (entry.g[3] !== undefined && (!merger || entry.g[3] !== merger.placeholderGeometry)),
        )
      );
    },
    drop() {
      aim.point = null;
    },
    entries,
  };
  const requests = createLandmarkRequests({
    streamer,
    entries,
    nearness,
    requestData,
    mayInterrupt,
    farLodDistances,
    lodDistances,
    isBigDevice,
  });
  const loader = createLevelLoader({ entries, nearness, levels, lodDistances, isBigDevice, onChanged });
  return streamer;
}

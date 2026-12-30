import type { EngineMesh } from '../../render/draw-batching.ts';

/** Растения одного вида и подробности вокруг игрока, по четыре числа в каждом из двух списков. */
export interface PlantBucket {
  kind: number;
  lodLevel: number;
  plantCount: number;
  cap: number;
  mainMesh: EngineMesh | null;
  placements: Float32Array | null;
  parameters: Float32Array | null;
  /** сетки кадра и двух каскадов тени */
  passMeshes: (EngineMesh | undefined)[];
}

const createBucket = (kind: number, lodLevel: number): PlantBucket => ({
  kind,
  lodLevel,
  plantCount: 0,
  cap: 0,
  mainMesh: null,
  placements: null,
  parameters: null,
  passMeshes: [],
});

/** корзины по виду и подробности: деревья 0..5 по две, кусты и цветы 6..8, живая изгородь издали, вазы */
export function createPlantBuckets() {
  const buckets: PlantBucket[] = [];
  for (let bucketKind = 0; bucketKind < 9; bucketKind++) {
    for (let level = 0; level < (bucketKind < 6 ? 2 : 1); level++) {
      buckets.push(createBucket(bucketKind, level));
    }
  }
  const farHedgeBucket = createBucket(6, 1);
  const vaseBucket = createBucket(9, 0);
  buckets.push(farHedgeBucket, vaseBucket);
  return { buckets, farHedgeBucket, vaseBucket };
}

/** расширяет корзину, сохраняя записанные растения */
export const ensureCapacity = (bucket: PlantBucket, needed: number) => {
  if (needed <= bucket.cap) {
    return;
  }
  const capacity = Math.max(64, 1 << Math.ceil(Math.log2(needed + 8)));
  const nextA = new Float32Array(capacity * 4);
  const nextB = new Float32Array(capacity * 4);
  if (bucket.placements) {
    nextA.set(bucket.placements);
    nextB.set(bucket.parameters!);
  }
  bucket.placements = nextA;
  bucket.parameters = nextB;
  bucket.cap = capacity;
};

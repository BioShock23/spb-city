// @ts-nocheck
const createBucket = (kind: number, lodLevel: number) => ({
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
  const buckets = [];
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
export const ensureCapacity = (bucket, needed: number) => {
  if (needed <= bucket.cap) {
    return;
  }
  const capacity = Math.max(64, 1 << Math.ceil(Math.log2(needed + 8)));
  const nextA = new Float32Array(capacity * 4);
  const nextB = new Float32Array(capacity * 4);
  if (bucket.placements) {
    nextA.set(bucket.placements);
    nextB.set(bucket.parameters);
  }
  bucket.placements = nextA;
  bucket.parameters = nextB;
  bucket.cap = capacity;
};

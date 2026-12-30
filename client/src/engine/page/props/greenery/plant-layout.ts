import { vectorLength } from '../../../shared/math/vector-length.ts';
import { forEachTrellisSection } from '../../places/summer-garden.ts';
import { scatterPlants } from '../plants.ts';
import { ensureCapacity } from './plant-buckets.ts';
import type { Vec3 } from '../../../shared/math/vec3.ts';
import type { Player } from '../../player/placement.ts';
import type { Uniform } from '../../render/shared-uniforms.ts';
import type { GreeneryParts, TreeUniforms } from '../greenery.ts';
import type { ImpostorAtlas } from './impostor-atlas.ts';
import type { createPassCulling } from './pass-culling.ts';
import type { createPlantBuckets } from './plant-buckets.ts';
import type { Vector3 } from 'three';

const lodDistances = [
  [20, 52, 1400],
  [40, 105, 4000],
  [60, 160, 7500],
];

interface LayoutParts {
  player: Player;
  tiles: GreeneryParts['tiles'];
  detailTiles: GreeneryParts['detailTiles'];
  getCity: GreeneryParts['city'];
  tileSize: number;
  isLawn: GreeneryParts['lawn'];
  treeUniforms: TreeUniforms;
  originUniform: Uniform<Vector3>;
  atlas: ImpostorAtlas;
  plantBuckets: ReturnType<typeof createPlantBuckets>;
  culling: ReturnType<typeof createPassCulling>;
}

/** раскладывает деревья, кусты и изгороди вокруг игрока по корзинам */
export function createPlantLayout({
  player,
  tiles,
  detailTiles,
  getCity,
  tileSize,
  isLawn,
  treeUniforms,
  originUniform,
  atlas,
  plantBuckets,
  culling,
}: LayoutParts) {
  const { buckets, farHedgeBucket, vaseBucket } = plantBuckets;
  const hedges: number[] = [];
  forEachTrellisSection((hedgeX: number, hedgeY: number, hedgeYaw: number, hedgeScale: number) => hedges.push(hedgeX, hedgeY, hedgeYaw, hedgeScale));
  const layout = {
    centerX: 1000000000,
    centerY: 0,
    centerAltitude: 0,
    transitionStart: 0,
    transitionShift: 0,
    lastStamp: -1,
    lastQuality: -1,
    update,
  };
  const view = {
    lod: null! as number[],
    altitude: 0,
    plantRange: 0,
    hedgeRange: 0,
    snappedX: 0,
    snappedY: 0,
  };
  /** сажает кусты и цветы на одной ближней плитке за вызов */
  function plantNextTile() {
    for (const plantTile of tiles.values()) {
      if (
        plantTile.treePlacements &&
        !plantTile.plants &&
        Math.abs(plantTile.originX + 250 - player.x) < 250 + view.hedgeRange &&
        Math.abs(plantTile.originY + 250 - player.y) < 250 + view.hedgeRange &&
        detailTiles.get(plantTile.tileIndex)?.grassMask
      ) {
        plantTile.plants = scatterPlants({
          city: getCity(),
          tileIndex: plantTile.tileIndex,
          originX: plantTile.originX,
          originY: plantTile.originY,
          tileSize,
          lawn: isLawn,
          trees: plantTile.treePlacements,
          vases: detailTiles.get(plantTile.tileIndex)!.vases,
        });
        layout.lastStamp = -1;
        break;
      }
    }
  }
  /** сдвигает центр подробных деревьев, false: раскладка ещё годится */
  function moveCenter(quality: number, tilesStamp: number) {
    const nextCenterUniform = treeUniforms.uAn.value;
    const previousCenterUniform = treeUniforms.uAp.value;
    const now = performance.now();
    nextCenterUniform.w = Math.min(1, (now - layout.transitionStart) / 350);
    const movedDistance = vectorLength(player.x - layout.centerX, player.y - layout.centerY, view.altitude - layout.centerAltitude);
    const shouldStartTransition = movedDistance > 2.5 && nextCenterUniform.w >= 1;
    if (!shouldStartTransition && movedDistance < 40 && layout.lastStamp == tilesStamp && layout.lastQuality == quality) {
      return false;
    }
    if (shouldStartTransition || movedDistance >= 40) {
      if (movedDistance < 40 && layout.lastQuality == quality) {
        previousCenterUniform.set(layout.centerX, layout.centerAltitude, -layout.centerY);
        layout.transitionStart = now;
        nextCenterUniform.w = 0;
        layout.transitionShift = movedDistance;
      } else {
        previousCenterUniform.set(player.x, view.altitude, -player.y);
        nextCenterUniform.w = 1;
        layout.transitionStart = 0;
        layout.transitionShift = 0;
      }
      layout.centerX = player.x;
      layout.centerY = player.y;
      layout.centerAltitude = view.altitude;
      nextCenterUniform.set(layout.centerX, view.altitude, -layout.centerY, nextCenterUniform.w);
    }
    return true;
  }
  function layOutTrees() {
    for (const treeTile of tiles.values()) {
      if (!treeTile.impostorMesh) {
        continue;
      }
      const tileDx = Math.max(0, Math.abs(treeTile.originX + 250 - player.x) - 250);
      const tileDy = Math.max(0, Math.abs(treeTile.originY + 250 - player.y) - 250);
      const tileDistance = vectorLength(tileDx, tileDy, view.altitude);
      treeTile.impostorMesh.userData.on = !!atlas.textureUniform.value && tileDistance < view.lod[2];
      if (tileDistance > view.lod[1] + 44 || !treeTile.isReady) {
        continue;
      }
      const tileA = treeTile.treePlacements!;
      const tileB = treeTile.treeParameters!;
      const maxDistanceSq = (view.lod[1] + layout.transitionShift + 0.5) ** 2;
      const nearDistanceSq = (view.lod[0] + 2.5) ** 2;
      const localX = layout.centerX - treeTile.originX;
      const localZ = treeTile.originY - layout.centerY;
      for (let treeOffset = 0; treeOffset < tileA.length; treeOffset += 4) {
        const dx = tileA[treeOffset] - localX;
        const dz = tileA[treeOffset + 2] - localZ;
        const distanceSq = dx * dx + dz * dz + layout.centerAltitude * layout.centerAltitude;
        if (distanceSq > maxDistanceSq) {
          continue;
        }
        const lodBucket = buckets[tileB[treeOffset + 2] * 2 + (distanceSq < nearDistanceSq ? 0 : 1)];
        ensureCapacity(lodBucket, lodBucket.plantCount + 1);
        const slotOffset = lodBucket.plantCount++ * 4;
        lodBucket.placements![slotOffset] = tileA[treeOffset] + treeTile.originX - view.snappedX;
        lodBucket.placements![slotOffset + 1] = tileA[treeOffset + 1];
        lodBucket.placements![slotOffset + 2] = tileA[treeOffset + 2] - treeTile.originY + view.snappedY;
        lodBucket.placements![slotOffset + 3] = tileA[treeOffset + 3];
        for (let component = 0; component < 4; component++) {
          lodBucket.parameters![slotOffset + component] = tileB[treeOffset + component];
        }
      }
    }
  }
  function layOutPlants() {
    for (const plantsTile of tiles.values()) {
      const tilePlants = plantsTile.plants;
      if (
        !tilePlants ||
        !tilePlants.length ||
        Math.abs(plantsTile.originX + 250 - player.x) > 250 + view.hedgeRange ||
        Math.abs(plantsTile.originY + 250 - player.y) > 250 + view.hedgeRange
      ) {
        continue;
      }
      const localX = layout.centerX - plantsTile.originX;
      const localZ = plantsTile.originY - layout.centerY;
      for (let plantOffset = 0; plantOffset < tilePlants.length; plantOffset += 6) {
        const dx = tilePlants[plantOffset + 1] - localX;
        const dz = tilePlants[plantOffset + 2] - localZ;
        if (dx * dx + dz * dz > (tilePlants[plantOffset] == 6 ? view.hedgeRange : view.plantRange) ** 2) {
          continue;
        }
        const isVase = tilePlants[plantOffset] == 9;
        const destinationBucket = isVase ? vaseBucket : buckets[12 + tilePlants[plantOffset] - 6];
        ensureCapacity(destinationBucket, destinationBucket.plantCount + 1);
        const plantSlot = destinationBucket.plantCount++ * 4;
        destinationBucket.placements![plantSlot] = tilePlants[plantOffset + 1] + plantsTile.originX - view.snappedX;
        destinationBucket.placements![plantSlot + 1] = isVase ? tilePlants[plantOffset + 4] : tilePlants[plantOffset] == 8 ? 0.12 : 0.03;
        destinationBucket.placements![plantSlot + 2] = tilePlants[plantOffset + 2] - plantsTile.originY + view.snappedY;
        destinationBucket.placements![plantSlot + 3] = tilePlants[plantOffset + 3];
        destinationBucket.parameters![plantSlot] = 10;
        destinationBucket.parameters![plantSlot + 1] = tilePlants[plantOffset + 4];
        destinationBucket.parameters![plantSlot + 2] = isVase ? 8 : tilePlants[plantOffset];
        destinationBucket.parameters![plantSlot + 3] = tilePlants[plantOffset + 5];
      }
    }
  }
  function layOutFarHedges() {
    for (let hedgeIndex = 0; hedgeIndex < hedges.length; hedgeIndex += 4) {
      const hx = hedges[hedgeIndex] - layout.centerX;
      const hy = hedges[hedgeIndex + 1] - layout.centerY;
      const hedgeDistanceSq = hx * hx + hy * hy + layout.centerAltitude * layout.centerAltitude;
      if (hedgeDistanceSq > 490000 || hedgeDistanceSq < (view.lod[1] - 7 - layout.transitionShift) ** 2) {
        continue;
      }
      ensureCapacity(farHedgeBucket, farHedgeBucket.plantCount + 1);
      const hedgeSlot = farHedgeBucket.plantCount++ * 4;
      farHedgeBucket.placements![hedgeSlot] = hedges[hedgeIndex] - view.snappedX;
      farHedgeBucket.placements![hedgeSlot + 1] = 0.03;
      farHedgeBucket.placements![hedgeSlot + 2] = view.snappedY - hedges[hedgeIndex + 1];
      farHedgeBucket.placements![hedgeSlot + 3] = hedges[hedgeIndex + 2];
      farHedgeBucket.parameters![hedgeSlot] = 10;
      farHedgeBucket.parameters![hedgeSlot + 1] = hedges[hedgeIndex + 3];
      farHedgeBucket.parameters![hedgeSlot + 2] = 6;
      farHedgeBucket.parameters![hedgeSlot + 3] = -0.01 - (hedgeIndex % 97) / 99;
    }
  }
  function fitPassMeshes() {
    for (const bucket of buckets) {
      for (let passNumber = 0; passNumber < 3; passNumber++) {
        if (passNumber == 2 && bucket.kind < 6 && !bucket.lodLevel) {
          continue;
        }
        const requiredCount =
          passNumber == 2 && bucket.kind < 6 ? bucket.plantCount + buckets[bucket.kind * 2].plantCount : bucket.plantCount;
        let passMesh = bucket.passMeshes[passNumber];
        if (!passMesh || passMesh.userData.cap < requiredCount) {
          if (!requiredCount) {
            continue;
          }
          passMesh = culling.createBucketMesh(bucket, passNumber, requiredCount);
        }
        passMesh.userData.on = requiredCount > 0;
        const boundingSphere = passMesh.geometry.boundingSphere!;
        boundingSphere.center.set(player.x, 6, -player.y);
        boundingSphere.radius = view.lod[1] + 24;
      }
    }
  }
  function update(quality: number, tilesStamp: number) {
    view.lod = lodDistances[quality];
    view.altitude = Math.max(0, player.eyeHeight || 0);
    view.plantRange = view.lod[1] * 0.6 + 4;
    view.hedgeRange = view.lod[1] + 4;
    if (view.altitude < view.plantRange) {
      plantNextTile();
    }
    treeUniforms.uLr.value.set(...(view.lod as Vec3));
    if (!moveCenter(quality, tilesStamp)) {
      return;
    }
    layout.lastStamp = tilesStamp;
    layout.lastQuality = quality;
    for (const bucket of buckets) {
      bucket.plantCount = 0;
    }
    view.snappedX = Math.round(player.x / 200) * 200;
    view.snappedY = Math.round(player.y / 200) * 200;
    originUniform.value.set(view.snappedX, 0, -view.snappedY);
    layOutTrees();
    if (view.altitude < view.plantRange) {
      layOutPlants();
    }
    if (view.altitude < 500) {
      layOutFarHedges();
    }
    culling.layoutVersion++;
    fitPassMeshes();
  }
  return layout;
}

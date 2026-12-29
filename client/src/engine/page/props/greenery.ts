// @ts-nocheck
import { Vector2, Vector3, Vector4 } from 'three';
import { createFallingLeaves } from './greenery/falling-leaves.ts';
import { createImpostorAtlas } from './greenery/impostor-atlas.ts';
import { createPassCulling } from './greenery/pass-culling.ts';
import { createPlantBuckets } from './greenery/plant-buckets.ts';
import { createPlantLayout } from './greenery/plant-layout.ts';
import { createTileImpostors } from './greenery/tile-impostors.ts';
import { buildPlantGeometry } from './plants.ts';
import { buildTreeGeometry, makePixelTexture } from './trees.ts';

/** деревья и кусты: запекает атлас, отсекает, рисует уровни, листопад */
export function createGreenery({
  add: addToScene,
  createMaterial: makeMaterial,
  sphere: setBoundingSphere,
  inst: makeInstanced,
  renderer,
  sharedUniforms: globalUniforms,
  player,
  tiles,
  small: isSmallScreen,
  isMultisampled,
  detailTiles,
  city: getCity,
  tileSize,
  lawn: isLawn,
}) {
  const uniform = (initial) => ({
    value: initial,
  });
  const treeUniforms = {
    uShm: uniform(1),
    uAn: uniform(new Vector4(0, 0, 0, 1)),
    uAp: uniform(new Vector3()),
    uTa: uniform(null),
    uLr: uniform(new Vector3(30, 70, 1500)),
    uMs: uniform(0),
  };
  const species = [];
  const speciesSpheres = uniform([]);
  const originUniform = uniform(new Vector3());
  for (let treeKind = 0; treeKind < 6; treeKind++) {
    const treeModel = buildTreeGeometry(treeKind);
    species.push(treeModel);
    speciesSpheres.value.push(new Vector2(...treeModel.boundingSphere));
  }
  for (let plantKind = 6; plantKind < 10; plantKind++) {
    const plantGeometry = buildPlantGeometry(plantKind);
    species.push({
      g: [plantGeometry, plantGeometry],
    });
  }
  const atlas = createImpostorAtlas({ makeMaterial, makeInstanced, renderer, globalUniforms, treeUniforms, species, isSmallScreen });
  const addTileTrees = createTileImpostors({
    addToScene,
    setBoundingSphere,
    makeInstanced,
    treeUniforms,
    speciesSpheres,
    atlasUniform: atlas.textureUniform,
  });
  const plantBuckets = createPlantBuckets();
  const { buckets } = plantBuckets;
  const culling = createPassCulling({
    addToScene,
    setBoundingSphere,
    makeInstanced,
    player,
    treeUniforms,
    originUniform,
    species,
    buckets,
  });
  const layout = createPlantLayout({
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
  });
  const bakeImpostors = () => {
    if (atlas.bake()) {
      layout.lastStamp = -1;
    }
  };
  let leavesMesh = null;
  function updateGreenery(quality: number, tilesStamp: number, isNearGround) {
    if (!leavesMesh && globalUniforms.uAut.value > 0.02) {
      leavesMesh = createFallingLeaves({ addToScene, setBoundingSphere, makeInstanced });
    }
    if (leavesMesh) {
      leavesMesh.userData.on = isNearGround && globalUniforms.uAut.value > 0.35;
    }
    treeUniforms.uMs.value = isMultisampled() ? 1 : 0;
    treeUniforms.uShm.value = Math.min(1, globalUniforms.uShm.value);
    if ((globalUniforms.uWinter.value > 0.5 ? 1 : 0) != atlas.bakedWinter) {
      bakeImpostors();
    }
    layout.update(quality, tilesStamp);
  }
  return {
    tile: addTileTrees,
    update: updateGreenery,
    species,
    buckets,
    treeUniforms,
    warm() {
      if (atlas.bakedWinter < 0) {
        bakeImpostors();
      }
    },
    setTreeTexture: (atlasPixels) => {
      treeUniforms.uTa.value?.dispose?.();
      treeUniforms.uTa.value = makePixelTexture(atlasPixels);
    },
    get impostorAtlas() {
      return atlas.target;
    },
  };
}

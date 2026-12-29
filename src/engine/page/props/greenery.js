import {
  BufferAttribute,
  BufferGeometry,
  Camera,
  Color,
  DoubleSide,
  DynamicDrawUsage,
  LinearFilter,
  LinearMipmapLinearFilter,
  LinearSRGBColorSpace,
  Matrix4,
  Mesh,
  Scene,
  Vector2,
  Vector3,
  Vector4,
  WebGLRenderTarget,
} from 'three';
import { vectorLength } from '../../shared/math/vector-length.js';
import { forEachTrellisSection } from '../places/summer-garden.js';
import { buildPlantGeometry, scatterPlants } from './plants.js';
import {
  buildTreeGeometry,
  fallingLeafFragment,
  fallingLeafVertex,
  makePixelTexture,
  pickTreeSpecies,
  treeFragment,
  treeImpostorFragment,
  treeImpostorVertex,
  treeVertex,
} from './trees.js';

/** деревья и кусты: запекает атлас, отсекает, рисует уровни, листопад */
export function createGreenery({
  add: addToScene,
  sh: makeMaterial,
  sphere: setBoundingSphere,
  inst: makeInstanced,
  renderer,
  G: globalUniforms,
  pl: player,
  tiles,
  small: isSmallScreen,
  rt: isMultisampled,
  det: detailTiles,
  city: getCity,
  TILE: tileSize,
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
  const unused = [];
  const speciesSpheres = uniform([]);
  const atlasUniform = uniform(null);
  const originUniform = uniform(new Vector3());
  let bakedWinter = -1;
  let transitionStart = 0;
  let transitionShift = 0;
  let centerX = 1000000000;
  let centerY = 0;
  let centerAltitude = 0;
  let lastStamp = -1;
  let lastQuality = -1;
  const lodDistances = [
    [20, 52, 1400],
    [40, 105, 4000],
    [60, 160, 7500],
  ];
  for (let treeKind = 0; treeKind < 6; treeKind++) {
    const treeModel = buildTreeGeometry(treeKind);
    species.push(treeModel);
    speciesSpheres.value.push(new Vector2(...treeModel.s));
  }
  for (let plantKind = 6; plantKind < 10; plantKind++) {
    const plantGeometry = buildPlantGeometry(plantKind);
    species.push({
      g: [plantGeometry, plantGeometry],
    });
  }
  const bakeMatrix = uniform(new Matrix4());
  const bakeMaterial = makeMaterial(
    treeVertex,
    treeFragment,
    {
      ...treeUniforms,
      uBk: bakeMatrix,
    },
    {
      def: `#define BAKE
`,
    },
  );
  const bakeScene = new Scene();
  const bakeCamera = new Camera();
  bakeScene.matrixWorldAutoUpdate = false;
  let atlasTarget = null;
  const addBakeMesh = (geometry, speciesIndex) => {
    const bakeMesh = new Mesh(makeInstanced(geometry, new Float32Array(4), new Float32Array([10, 0, speciesIndex, 0.31]), 1), bakeMaterial);
    bakeMesh.frustumCulled = false;
    bakeScene.add(bakeMesh);
    return bakeMesh;
  };
  const bakeMeshes = species.slice(0, 6).map((model, index) => addBakeMesh(model.g[0], index));
  function bakeImpostors() {
    if (!bakeMaterial.userData.ok.v || !treeUniforms.uTa.value) {
      return;
    }
    const frameSize = isSmallScreen ? 128 : 256;
    if (atlasTarget) {
      atlasTarget.dispose();
    }
    atlasTarget = new WebGLRenderTarget(frameSize * 8, frameSize * 4, {
      samples: 4,
      generateMipmaps: true,
      minFilter: LinearMipmapLinearFilter,
      magFilter: LinearFilter,
      anisotropy: 2,
    });
    atlasUniform.value = atlasTarget.texture;
    const previousTarget = renderer.getRenderTarget();
    const clearColor = new Color();
    renderer.getClearColor(clearColor);
    const clearAlpha = renderer.getClearAlpha();
    renderer.setRenderTarget(atlasTarget);
    renderer.setClearColor(new Color().setRGB(0, 0, 0, LinearSRGBColorSpace), 0);
    atlasTarget.viewport.set(0, 0, frameSize * 8, frameSize * 4);
    renderer.setRenderTarget(atlasTarget);
    renderer.clear();
    const previousLodRange = treeUniforms.uLr.value.x;
    treeUniforms.uLr.value.x = 1000000;
    for (let kind = 0; kind < 6; kind++) {
      const [sphereCenter, sphereRadius] = species[kind].s;
      for (let viewIndex = 0; viewIndex < 5; viewIndex++) {
        const frame = kind * 5 + viewIndex;
        const elevation = ([8, 8, 40, 40, 80][viewIndex] * Math.PI) / 180;
        const azimuth = viewIndex % 2 && viewIndex < 4 ? 1.7 : 0;
        const viewDirection = new Vector3(
          Math.sin(azimuth) * Math.cos(elevation),
          Math.sin(elevation),
          Math.cos(azimuth) * Math.cos(elevation),
        );
        const rightAxis = new Vector3(0, 1, 0).cross(viewDirection).normalize();
        const upAxis = viewDirection.clone().cross(rightAxis);
        const frameScale = 0.98 / sphereRadius;
        bakeMatrix.value.set(
          rightAxis.x * frameScale,
          rightAxis.y * frameScale,
          rightAxis.z * frameScale,
          -rightAxis.y * frameScale * sphereCenter,
          upAxis.x * frameScale,
          upAxis.y * frameScale,
          upAxis.z * frameScale,
          -upAxis.y * frameScale * sphereCenter,
          -viewDirection.x * frameScale * 0.5,
          -viewDirection.y * frameScale * 0.5,
          -viewDirection.z * frameScale * 0.5,
          viewDirection.y * frameScale * 0.5 * sphereCenter,
          0,
          0,
          0,
          1,
        );
        bakeMeshes.forEach((mesh, meshIndex) => (mesh.visible = meshIndex == kind));
        atlasTarget.viewport.set((frame % 8) * frameSize, (frame >> 3) * frameSize, frameSize, frameSize);
        renderer.setRenderTarget(atlasTarget);
        renderer.render(bakeScene, bakeCamera);
      }
    }
    treeUniforms.uLr.value.x = previousLodRange;
    renderer.setRenderTarget(previousTarget);
    renderer.setClearColor(clearColor, clearAlpha);
    {
      const targetProperties = renderer.properties.get(atlasTarget);
      const gl = renderer.getContext();
      if (targetProperties.__webglMultisampledFramebuffer) {
        gl.deleteFramebuffer(targetProperties.__webglMultisampledFramebuffer);
      }
      for (const renderbuffer of [
        targetProperties.__webglColorRenderbuffer,
        targetProperties.__webglDepthRenderbuffer,
        targetProperties.__webglDepthbuffer,
      ].flat()) {
        if (renderbuffer) {
          gl.deleteRenderbuffer(renderbuffer);
        }
      }
    }
    bakedWinter = globalUniforms.uWinter.value > 0.5 ? 1 : 0;
    lastStamp = -1;
  }
  const impostorQuad = new BufferGeometry();
  impostorQuad.setAttribute('position', new BufferAttribute(new Float32Array([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0]), 3));
  impostorQuad.setIndex([0, 1, 2, 0, 2, 3]);
  function addTileTrees(tile, tileData) {
    const treeCount = tileData.trees.length / 4;
    if (!treeCount) {
      return;
    }
    const treeA = (tile.tA = new Float32Array(treeCount * 4));
    const treeB = (tile.tB = new Float32Array(treeCount * 4));
    for (let i = 0; i < treeCount; i++) {
      const offset = i * 4;
      const x = tileData.trees[offset];
      const z = tileData.trees[offset + 1];
      const greenType = tileData.trees[offset + 2];
      const seed = tileData.trees[offset + 3];
      treeA[offset] = x;
      treeA[offset + 1] = 0.02;
      treeA[offset + 2] = z;
      treeA[offset + 3] = ((seed * 61.7) % 1) * 6.283;
      treeB[offset] = greenType;
      treeB[offset + 2] = pickTreeSpecies(greenType, seed, tile.ox + x, tile.oy - z);
      treeB[offset + 3] = seed;
    }
    const impostorMesh = addToScene(
      setBoundingSphere(makeInstanced(impostorQuad, treeA.slice(), treeB.slice(), treeCount, 1), tile.ox + 250, 8, -tile.oy - 250, 380),
      treeImpostorVertex,
      treeImpostorFragment,
      {
        uO: uniform(new Vector3(tile.ox, 0, -tile.oy)),
        uTi: atlasUniform,
        uLr: treeUniforms.uLr,
        uShm: treeUniforms.uShm,
        uAn: treeUniforms.uAn,
        uAp: treeUniforms.uAp,
        uSp: speciesSpheres,
        uMs: treeUniforms.uMs,
      },
      '',
      {
        alphaToCoverage: true,
      },
    );
    impostorMesh.userData.sh = 2;
    impostorMesh.userData.lod = 1;
    impostorMesh.userData.on = false;
    impostorMesh.userData.cut = (passName) => passName != 'r' || impostorMesh.userData.z < 1800;
    tile.m.push(impostorMesh);
    tile.tm = impostorMesh;
  }
  const buckets = [];
  for (let bucketKind = 0; bucketKind < 9; bucketKind++) {
    for (let level = 0; level < (bucketKind < 6 ? 2 : 1); level++) {
      buckets.push({
        k: bucketKind,
        f: level,
        n: 0,
        cap: 0,
        m: null,
        A: null,
        B: null,
        v: [],
      });
    }
  }
  const farHedgeBucket = {
    k: 6,
    f: 1,
    n: 0,
    cap: 0,
    m: null,
    A: null,
    B: null,
    v: [],
  };
  const hedges = [];
  const vaseBucket = {
    k: 9,
    f: 0,
    n: 0,
    cap: 0,
    m: null,
    A: null,
    B: null,
    v: [],
  };
  buckets.push(farHedgeBucket, vaseBucket);
  forEachTrellisSection((hedgeX, hedgeY, hedgeYaw, hedgeScale) => hedges.push(hedgeX, hedgeY, hedgeYaw, hedgeScale));
  const ensureCapacity = (bucket, needed) => {
    if (needed <= bucket.cap) {
      return;
    }
    const capacity = Math.max(64, 1 << Math.ceil(Math.log2(needed + 8)));
    const nextA = new Float32Array(capacity * 4);
    const nextB = new Float32Array(capacity * 4);
    if (bucket.A) {
      nextA.set(bucket.A);
      nextB.set(bucket.B);
    }
    bucket.A = nextA;
    bucket.B = nextB;
    bucket.cap = capacity;
  };
  const cullPasses = [0, 1, 2].map((passIndex) => ({
    i: passIndex,
    Q: new Float64Array(16),
    ver: -1,
    L: [],
  }));
  let layoutVersion = 0;
  function createBucketMesh(bucket2, pass, count) {
    const capacity2 = Math.max(64, 1 << Math.ceil(Math.log2(count + 8)));
    const instancedGeometry = makeInstanced(
      species[bucket2.k].g[bucket2.f],
      new Float32Array(capacity2 * 4),
      new Float32Array(capacity2 * 4),
      0,
    );
    instancedGeometry.attributes.iA.setUsage(DynamicDrawUsage);
    instancedGeometry.attributes.iB.setUsage(DynamicDrawUsage);
    setBoundingSphere(instancedGeometry, 0, 0, 0, 1000000);
    if ((pass || bucket2.f) && bucket2.k == 6) {
      instancedGeometry.setDrawRange(0, 30);
    }
    let bucketMesh = bucket2.v[pass];
    if (bucketMesh) {
      const oldGeometry = bucketMesh.geometry;
      bucketMesh.geometry = instancedGeometry;
      for (const attributeName in oldGeometry.attributes) {
        if (attributeName != 'iA' && attributeName != 'iB') {
          oldGeometry.deleteAttribute(attributeName);
        }
      }
      oldGeometry.index = null;
      oldGeometry.dispose();
      bucketMesh.userData.cap = capacity2;
      return bucketMesh;
    }
    const cullPass = cullPasses[pass];
    bucketMesh = bucket2.v[pass] = addToScene(
      instancedGeometry,
      treeVertex,
      treeFragment,
      {
        uO: originUniform,
        ...treeUniforms,
      },
      '',
      {
        refl: false,
        alphaToCoverage: true,
      },
    );
    if (!pass) {
      bucket2.m = bucketMesh;
    }
    Object.assign(bucketMesh.userData, {
      sh: 1,
      cap: capacity2,
      n: 0,
      cut: (renderKind, cascade, frustum) =>
        (pass ? renderKind == 'd' && cascade == pass - 1 : renderKind == 'm') &&
        (cullForPass(cullPass, frustum), bucketMesh.userData.n > 0),
    });
    return bucketMesh;
  }
  function cullForPass(pass2, planes) {
    const savedPlanes = pass2.Q;
    let isChanged = pass2.ver != layoutVersion;
    const eyeX = player.x;
    const eyeY = player.ry || 0;
    const eyeZ = -player.y;
    for (let planeOffset = 0; planeOffset < 16 && !isChanged; planeOffset += 4) {
      const deltaX = planes[planeOffset] - savedPlanes[planeOffset];
      const deltaY = planes[planeOffset + 1] - savedPlanes[planeOffset + 1];
      const deltaZ = planes[planeOffset + 2] - savedPlanes[planeOffset + 2];
      isChanged =
        Math.abs(deltaX) + Math.abs(deltaY) + Math.abs(deltaZ) > 0.03 ||
        Math.abs(deltaX * eyeX + deltaY * eyeY + deltaZ * eyeZ + planes[planeOffset + 3] - savedPlanes[planeOffset + 3]) > 1.5;
    }
    if (!isChanged) {
      return;
    }
    pass2.ver = layoutVersion;
    for (let i2 = 0; i2 < 16; i2++) {
      savedPlanes[i2] = planes[i2];
    }
    for (const bucket3 of buckets) {
      if (bucket3.v[pass2.i]) {
        bucket3.v[pass2.i].userData.n = 0;
      }
    }
    const originX = originUniform.value.x;
    const originZ = originUniform.value.z;
    for (const sourceBucket of buckets) {
      if (!sourceBucket.n) {
        continue;
      }
      const targetBucket = pass2.i == 2 && sourceBucket.k < 6 ? buckets[sourceBucket.k * 2 + 1] : sourceBucket;
      const sourceA = sourceBucket.A;
      const sourceB = sourceBucket.B;
      const plantType = sourceBucket.k;
      const targetMesh = targetBucket.v[pass2.i];
      if (!targetMesh) {
        continue;
      }
      const targetGeometry = targetMesh.geometry;
      const dataA = targetGeometry.attributes.iA.array;
      const dataB = targetGeometry.attributes.iB.array;
      let written = targetMesh.userData.n;
      for (let sourceOffset = 0; sourceOffset < sourceBucket.n * 4; sourceOffset += 4) {
        const treeScale = sourceB[sourceOffset];
        const radius = 6.5 + (plantType < 6 ? treeScale * 0.8 : plantType == 6 ? 2 : plantType == 7 ? 6 : 3);
        const worldX = sourceA[sourceOffset] + originX;
        const worldY = sourceA[sourceOffset + 1] + (plantType < 6 ? treeScale * 0.5 : plantType == 7 ? 4 : 1);
        const worldZ = sourceA[sourceOffset + 2] + originZ;
        let isVisible = true;
        for (let plane = 0; plane < 16; plane += 4) {
          if (planes[plane] * worldX + planes[plane + 1] * worldY + planes[plane + 2] * worldZ + planes[plane + 3] < -radius) {
            isVisible = false;
            break;
          }
        }
        if (!isVisible) {
          continue;
        }
        const writeOffset = written++ * 4;
        for (let component = 0; component < 4; component++) {
          dataA[writeOffset + component] = sourceA[sourceOffset + component];
          dataB[writeOffset + component] = sourceB[sourceOffset + component];
        }
      }
      targetMesh.userData.n = written;
    }
    for (const bucket4 of buckets) {
      const mesh2 = bucket4.v[pass2.i];
      if (!mesh2) {
        continue;
      }
      const visibleCount = mesh2.userData.n;
      const geometry2 = mesh2.geometry;
      geometry2.instanceCount = visibleCount;
      if (visibleCount) {
        for (const attributeKey of ['iA', 'iB']) {
          const attribute = geometry2.attributes[attributeKey];
          attribute.clearUpdateRanges();
          attribute.addUpdateRange(0, visibleCount * 4);
          attribute.needsUpdate = true;
        }
      }
    }
  }
  let leavesMesh = null;
  const createFallingLeaves = () => {
    const leafSeeds = new Float32Array(440);
    let randomState = 77;
    for (let leafIndex = 0; leafIndex < 440; leafIndex++) {
      leafSeeds[leafIndex] = (randomState = (randomState * 16807) % 2147483647) / 2147483647;
    }
    const leafGeometry = new BufferGeometry();
    leafGeometry.setAttribute('position', new BufferAttribute(new Float32Array([-1, 0, -1, 1, 0, -1, 1, 0, 1, -1, 0, 1]), 3));
    leafGeometry.setIndex([0, 2, 1, 0, 3, 2]);
    const leafMesh = addToScene(
      setBoundingSphere(makeInstanced(leafGeometry, leafSeeds, new Float32Array(440), 110), 0, 0, 0, 1000000),
      fallingLeafVertex,
      fallingLeafFragment,
      {},
      '',
      {
        side: DoubleSide,
        noShadow: true,
        refl: false,
      },
    );
    leafMesh.userData.on = false;
    return leafMesh;
  };
  function updateGreenery(quality, tilesStamp, isNearGround) {
    if (!leavesMesh && globalUniforms.uAut.value > 0.02) {
      leavesMesh = createFallingLeaves();
    }
    if (leavesMesh) {
      leavesMesh.userData.on = isNearGround && globalUniforms.uAut.value > 0.35;
    }
    treeUniforms.uMs.value = isMultisampled() ? 1 : 0;
    treeUniforms.uShm.value = Math.min(1, globalUniforms.uShm.value);
    if ((globalUniforms.uWinter.value > 0.5 ? 1 : 0) != bakedWinter) {
      bakeImpostors();
    }
    const lod = lodDistances[quality];
    const altitude = Math.max(0, player.y3 || 0);
    const plantRange = lod[1] * 0.6 + 4;
    const hedgeRange = lod[1] + 4;
    if (altitude < plantRange) {
      for (const plantTile of tiles.values()) {
        if (
          plantTile.tA &&
          !plantTile.pl &&
          Math.abs(plantTile.ox + 250 - player.x) < 250 + hedgeRange &&
          Math.abs(plantTile.oy + 250 - player.y) < 250 + hedgeRange &&
          detailTiles.get(plantTile.t)?.gr
        ) {
          plantTile.pl = scatterPlants({
            C: getCity(),
            t: plantTile.t,
            ox: plantTile.ox,
            oy: plantTile.oy,
            TILE: tileSize,
            lawn: isLawn,
            trees: plantTile.tA,
            vases: detailTiles.get(plantTile.t).vas,
          });
          lastStamp = -1;
          break;
        }
      }
    }
    treeUniforms.uLr.value.set(...lod);
    const nextCenterUniform = treeUniforms.uAn.value;
    const previousCenterUniform = treeUniforms.uAp.value;
    const now = performance.now();
    nextCenterUniform.w = Math.min(1, (now - transitionStart) / 350);
    const movedDistance = vectorLength(player.x - centerX, player.y - centerY, altitude - centerAltitude);
    const shouldStartTransition = movedDistance > 2.5 && nextCenterUniform.w >= 1;
    if (!shouldStartTransition && movedDistance < 40 && lastStamp == tilesStamp && lastQuality == quality) {
      return;
    }
    if (shouldStartTransition || movedDistance >= 40) {
      if (movedDistance < 40 && lastQuality == quality) {
        previousCenterUniform.set(centerX, centerAltitude, -centerY);
        transitionStart = now;
        nextCenterUniform.w = 0;
        transitionShift = movedDistance;
      } else {
        previousCenterUniform.set(player.x, altitude, -player.y);
        nextCenterUniform.w = 1;
        transitionStart = 0;
        transitionShift = 0;
      }
      centerX = player.x;
      centerY = player.y;
      centerAltitude = altitude;
      nextCenterUniform.set(centerX, altitude, -centerY, nextCenterUniform.w);
    }
    lastStamp = tilesStamp;
    lastQuality = quality;
    for (const bucket5 of buckets) {
      bucket5.n = 0;
    }
    const snappedX = Math.round(player.x / 200) * 200;
    const snappedY = Math.round(player.y / 200) * 200;
    originUniform.value.set(snappedX, 0, -snappedY);
    for (const treeTile of tiles.values()) {
      if (!treeTile.tm) {
        continue;
      }
      const tileDx = Math.max(0, Math.abs(treeTile.ox + 250 - player.x) - 250);
      const tileDy = Math.max(0, Math.abs(treeTile.oy + 250 - player.y) - 250);
      const tileDistance = vectorLength(tileDx, tileDy, altitude);
      treeTile.tm.userData.on = !!atlasUniform.value && tileDistance < lod[2];
      if (tileDistance > lod[1] + 44 || !treeTile.rdy) {
        continue;
      }
      const tileA = treeTile.tA;
      const tileB = treeTile.tB;
      const maxDistanceSq = (lod[1] + transitionShift + 0.5) ** 2;
      const nearDistanceSq = (lod[0] + 2.5) ** 2;
      const localX = centerX - treeTile.ox;
      const localZ = treeTile.oy - centerY;
      for (let treeOffset = 0; treeOffset < tileA.length; treeOffset += 4) {
        const dx = tileA[treeOffset] - localX;
        const dz = tileA[treeOffset + 2] - localZ;
        const distanceSq = dx * dx + dz * dz + centerAltitude * centerAltitude;
        if (distanceSq > maxDistanceSq) {
          continue;
        }
        const lodBucket = buckets[tileB[treeOffset + 2] * 2 + (distanceSq < nearDistanceSq ? 0 : 1)];
        ensureCapacity(lodBucket, lodBucket.n + 1);
        const slotOffset = lodBucket.n++ * 4;
        lodBucket.A[slotOffset] = tileA[treeOffset] + treeTile.ox - snappedX;
        lodBucket.A[slotOffset + 1] = tileA[treeOffset + 1];
        lodBucket.A[slotOffset + 2] = tileA[treeOffset + 2] - treeTile.oy + snappedY;
        lodBucket.A[slotOffset + 3] = tileA[treeOffset + 3];
        for (let component2 = 0; component2 < 4; component2++) {
          lodBucket.B[slotOffset + component2] = tileB[treeOffset + component2];
        }
      }
    }
    if (altitude < plantRange) {
      for (const plantsTile of tiles.values()) {
        const tilePlants = plantsTile.pl;
        if (
          !tilePlants ||
          !tilePlants.length ||
          Math.abs(plantsTile.ox + 250 - player.x) > 250 + hedgeRange ||
          Math.abs(plantsTile.oy + 250 - player.y) > 250 + hedgeRange
        ) {
          continue;
        }
        const localX2 = centerX - plantsTile.ox;
        const localZ2 = plantsTile.oy - centerY;
        for (let plantOffset = 0; plantOffset < tilePlants.length; plantOffset += 6) {
          const dx2 = tilePlants[plantOffset + 1] - localX2;
          const dz2 = tilePlants[plantOffset + 2] - localZ2;
          if (dx2 * dx2 + dz2 * dz2 > (tilePlants[plantOffset] == 6 ? hedgeRange : plantRange) ** 2) {
            continue;
          }
          const isVase = tilePlants[plantOffset] == 9;
          const destinationBucket = isVase ? vaseBucket : buckets[12 + tilePlants[plantOffset] - 6];
          ensureCapacity(destinationBucket, destinationBucket.n + 1);
          const plantSlot = destinationBucket.n++ * 4;
          destinationBucket.A[plantSlot] = tilePlants[plantOffset + 1] + plantsTile.ox - snappedX;
          destinationBucket.A[plantSlot + 1] = isVase ? tilePlants[plantOffset + 4] : tilePlants[plantOffset] == 8 ? 0.12 : 0.03;
          destinationBucket.A[plantSlot + 2] = tilePlants[plantOffset + 2] - plantsTile.oy + snappedY;
          destinationBucket.A[plantSlot + 3] = tilePlants[plantOffset + 3];
          destinationBucket.B[plantSlot] = 10;
          destinationBucket.B[plantSlot + 1] = tilePlants[plantOffset + 4];
          destinationBucket.B[plantSlot + 2] = isVase ? 8 : tilePlants[plantOffset];
          destinationBucket.B[plantSlot + 3] = tilePlants[plantOffset + 5];
        }
      }
    }
    if (altitude < 500) {
      for (let hedgeIndex = 0; hedgeIndex < hedges.length; hedgeIndex += 4) {
        const hx = hedges[hedgeIndex] - centerX;
        const hy = hedges[hedgeIndex + 1] - centerY;
        const hedgeDistanceSq = hx * hx + hy * hy + centerAltitude * centerAltitude;
        if (hedgeDistanceSq > 490000 || hedgeDistanceSq < (lod[1] - 7 - transitionShift) ** 2) {
          continue;
        }
        ensureCapacity(farHedgeBucket, farHedgeBucket.n + 1);
        const hedgeSlot = farHedgeBucket.n++ * 4;
        farHedgeBucket.A[hedgeSlot] = hedges[hedgeIndex] - snappedX;
        farHedgeBucket.A[hedgeSlot + 1] = 0.03;
        farHedgeBucket.A[hedgeSlot + 2] = snappedY - hedges[hedgeIndex + 1];
        farHedgeBucket.A[hedgeSlot + 3] = hedges[hedgeIndex + 2];
        farHedgeBucket.B[hedgeSlot] = 10;
        farHedgeBucket.B[hedgeSlot + 1] = hedges[hedgeIndex + 3];
        farHedgeBucket.B[hedgeSlot + 2] = 6;
        farHedgeBucket.B[hedgeSlot + 3] = -0.01 - (hedgeIndex % 97) / 99;
      }
    }
    layoutVersion++;
    for (const bucket6 of buckets) {
      for (let passNumber = 0; passNumber < 3; passNumber++) {
        if (passNumber == 2 && bucket6.k < 6 && !bucket6.f) {
          continue;
        }
        const requiredCount = passNumber == 2 && bucket6.k < 6 ? bucket6.n + buckets[bucket6.k * 2].n : bucket6.n;
        let passMesh = bucket6.v[passNumber];
        if (!passMesh || passMesh.userData.cap < requiredCount) {
          if (!requiredCount) {
            continue;
          }
          passMesh = createBucketMesh(bucket6, passNumber, requiredCount);
        }
        passMesh.userData.on = requiredCount > 0;
        const boundingSphere = passMesh.geometry.boundingSphere;
        boundingSphere.center.set(player.x, 6, -player.y);
        boundingSphere.radius = lod[1] + 24;
      }
    }
  }
  return {
    tile: addTileTrees,
    update: updateGreenery,
    SPS: species,
    NM: buckets,
    U: treeUniforms,
    warm() {
      if (bakedWinter < 0) {
        bakeImpostors();
      }
    },
    tex: (atlasPixels) => {
      treeUniforms.uTa.value?.dispose?.();
      treeUniforms.uTa.value = makePixelTexture(atlasPixels);
    },
    get ri() {
      return atlasTarget;
    },
  };
}

import { gl, inlineGrade, isMobile } from '../../render/webgl-renderer.js';
import { BufferAttribute, InstancedBufferAttribute, InstancedBufferGeometry, Vector3 } from 'three';
import { segmentBuilders, wallSegmentsByTile, yardSegmentsByTile } from '../../player/collision.js';
import { addMesh, meshes, withBoundingSphere } from '../../render/mesh-registry.js';
import { makeUniform } from '../../render/shared-uniforms.js';
import { corniceIndex, isWallShaderFull, tileMatrixUniform, tileScaleUniform, wallDefines } from '../tile-assembly.js';
import { unpackTrees } from '../../city/spatial-queries.js';
import { finishTile, releaseAfterUpload, tileGeometry, tileTexture } from './kit.js';
import { wallFragment, wallVertex } from '../../shaders/wall.js';
import { WET_GROUND_DEFINE, acquireMaterial } from '../../render/materials.js';
import { isIntegratedGpu } from '../../boot/quality-level.js';
import { farDetailFragment, farDetailVertex, farFacadeFragment, farFacadeVertex } from '../../shaders/far-lite.js';
import { createNearCornices } from '../../render/near-cornices.js';
import { genericFragment, genericVertex, instancedFragment, instancedVertex } from '../../shaders/main.js';
import { tileStreamingState, tiles } from '../tile-streaming.js';
import { hash01 } from '../../../shared/city/grid.js';
import { addLodInstances, instancedGeometry, visibilityStateVisibility } from '../visibility.js';
import { propGeometries } from '../../props/prop-geometries.js';
import { placeParapetPosts } from '../../props/parapet-posts.js';
import { releaseBuffer } from '../../../shared/geometry/mesh-unpack.js';
import { streetLightsState } from '../../render/street-lights.js';

const rememberGlBuffer = (attribute, registry, key, bindingParameter) => {
  const previousCallback = attribute.onUploadCallback;
  attribute.onUploadCallback = function () {
    registry[key] = [gl.getParameter(bindingParameter), this.array.constructor, this.array.length];
    previousCallback.call(this);
  };
  return attribute;
};

const quadIndex = new BufferAttribute(new Uint16Array([0, 1, 2, 0, 2, 3]), 1);

/** собирает дальнюю плитку: фасады, крыши, земля, фонари, трубы */
export function addTile(payload) {
  if (payload.fen.length && !yardSegmentsByTile.has(payload.t)) {
    yardSegmentsByTile.set(payload.t, payload.fen);
    wallSegmentsByTile.delete(payload.t);
    segmentBuilders.delete(payload.t);
  }
  const firstMeshIndex = meshes.length;
  const { ox: originX, oy: originY, t: tileIndex } = payload;
  const tileUniforms = {
    uO: makeUniform(new Vector3(originX, 0, -originY)),
    uMat: tileMatrixUniform,
    uS: tileScaleUniform,
  };
  const tile = {
    t: tileIndex,
    ox: originX,
    oy: originY,
    m: [],
    top: payload.top,
    ...unpackTrees(payload.trees),
    lampN: payload.lamps.length / 5,
    lamps: payload.lamps,
    par: payload.par,
    sta: payload.sta,
    pl: undefined,
    hd: false,
  };
  if (payload.nW) {
    const wallGeometry = (index, instanceArrays) => {
      const geometry = new InstancedBufferGeometry();
      ['aE', 'aY', 'aC', 'aF'].forEach((attributeName, i) =>
        geometry.setAttribute(attributeName, releaseAfterUpload(new InstancedBufferAttribute(instanceArrays[i], 4))),
      );
      geometry.setIndex(index);
      geometry.instanceCount = instanceArrays[0].length / 4;
      return withBoundingSphere(geometry, originX + 250, payload.top / 2, -originY - 250, 430 + payload.top / 2);
    };
    tile.m.push(
      (tile.w = addMesh(
        wallGeometry(quadIndex, payload.walls),
        wallVertex,
        wallFragment,
        {
          uO: tileUniforms.uO,
        },
        isWallShaderFull
          ? wallDefines
          : `#define LITE
`,
      )),
    );
    if (isWallShaderFull) {
      tile.w.userData.m2 = acquireMaterial(
        wallVertex,
        wallFragment,
        {},
        {
          def: `#define LITE
`,
        },
      );
    }
    if (inlineGrade || isIntegratedGpu) {
      tile.w.userData.fr = acquireMaterial(
        farFacadeVertex,
        farFacadeFragment,
        {},
        {
          def: '',
        },
      );
    }
    if (payload.corn[0].length) {
      tile.corn = addMesh(
        wallGeometry(corniceIndex, payload.corn),
        wallVertex,
        wallFragment,
        {
          uO: tileUniforms.uO,
        },
        `#define CORN
`,
        {},
      );
      tile.corn.userData.sh = 1;
      tile.m.push(tile.corn);
      if (isMobile || isIntegratedGpu) {
        tile.cr = createNearCornices(tile.corn, payload.corn);
        tile.corn.userData.sh = 0;
      }
    }
  }
  tile.solid = [];
  if (payload.roof) {
    tile.m.push(
      (tile.roof = addMesh(tileGeometry(payload.roof, originX, originY, payload.top), genericVertex, genericFragment, tileUniforms)),
    );
    if (payload.nr) {
      const roofGeometry = tile.roof.geometry;
      const readback = (tile.rb = {
        nr: payload.nr,
        n0: payload.n0,
      });
      rememberGlBuffer(roofGeometry.attributes.aP, readback, 'p', 34964);
      rememberGlBuffer(roofGeometry.attributes.aN, readback, 'n', 34964);
      rememberGlBuffer(roofGeometry.index, readback, 'i', 34965);
    }
    tile.roof.userData.nl = payload.nl;
    tile.roof.userData.ns = payload.ns;
    tile.roof.userData.nt = payload.nt;
    tile.roof.userData.nw = payload.nw;
    tile.roof.userData.cp = payload.cp && [payload.ne, ...payload.cp];
  }
  tile.tex = tileTexture(payload.img, 256);
  if (payload.land) {
    const texturedUniforms = {
      ...tileUniforms,
      uRas: makeUniform(tile.tex),
    };
    tile.m.push(
      (tile.land = addMesh(
        tileGeometry(payload.land, originX, originY, 1),
        genericVertex,
        genericFragment,
        texturedUniforms,
        WET_GROUND_DEFINE,
        {
          noShadow: true,
          refl: false,
        },
      )),
    );
    if (tile.roof && (Math.abs(originX + 250) > 430 || Math.abs(originY + 250) > 430)) {
      tile.roof.userData.m2 = acquireMaterial(genericVertex, genericFragment, texturedUniforms, {
        def: '',
      });
      if (inlineGrade || isIntegratedGpu) {
        tile.roof.userData.fr = acquireMaterial(farDetailVertex, farDetailFragment, texturedUniforms, {
          def: '',
        });
      }
    }
    if (inlineGrade || isIntegratedGpu) {
      tile.land.userData.gr = 1;
      tile.land.userData.fr = acquireMaterial(farDetailVertex, farDetailFragment, texturedUniforms, {
        def: '',
      });
    }
  }
  if ((inlineGrade || isIntegratedGpu) && tile.roof && !tile.roof.userData.fr) {
    tile.roof.userData.fr = acquireMaterial(
      farDetailVertex,
      farDetailFragment,
      {
        ...tileUniforms,
        uRas: makeUniform(tile.tex),
      },
      {
        def: '',
      },
    );
  }
  tileStreamingState.treeField.tile(tile, payload);
  for (const mesh of [tile.roof, tile.ch]) {
    if (mesh) {
      mesh.userData.cut = (passKind) => passKind != 'r' || mesh.userData.z < 900;
    }
  }
  if (tile.lampN) {
    const lampCount = tile.lampN;
    const lampPlacements = new Float32Array(lampCount * 4);
    const lampParameters = new Float32Array(lampCount * 4);
    const countsByKind = [0, 0, 0, 0];
    for (let i = 0; i < lampCount; i++) {
      countsByKind[payload.lamps[i * 5 + 4]]++;
    }
    const oldLampCount = countsByKind[0];
    const nextIndexByKind = [0, oldLampCount, oldLampCount + countsByKind[1], lampCount - countsByKind[3]];
    for (let i = 0; i < lampCount; i++) {
      const lamps = payload.lamps;
      const sourceOffset = i * 5;
      const targetOffset = nextIndexByKind[lamps[sourceOffset + 4]]++ * 4;
      lampPlacements[targetOffset] = lamps[sourceOffset];
      lampPlacements[targetOffset + 1] = lamps[sourceOffset + 1];
      lampPlacements[targetOffset + 2] = lamps[sourceOffset + 2];
      lampPlacements[targetOffset + 3] = lamps[sourceOffset + 3];
      lampParameters[targetOffset] = lampParameters[targetOffset + 1] = lampParameters[targetOffset + 2] = 1;
      lampParameters[targetOffset + 3] = hash01(i, tileIndex);
    }
    const addLampKind = (geometry, first, count, farGeometry) => {
      if (!count) {
        return;
      }
      if (farGeometry) {
        addLodInstances(
          tile,
          [
            [geometry, [40, 110, 300], 0],
            [farGeometry, [farGeometry === geometry ? 340 : 520, 900, 901], 0],
          ],
          lampPlacements.slice(first * 4, (first + count) * 4),
          lampParameters.slice(first * 4, (first + count) * 4),
          tileUniforms.uO,
          '',
          {
            refl: false,
          },
        );
        tile.li[tile.li.length - 1].lp = 1;
        return;
      }
      const mesh = addMesh(
        withBoundingSphere(
          instancedGeometry(
            geometry,
            lampPlacements.slice(first * 4, (first + count) * 4),
            lampParameters.slice(first * 4, (first + count) * 4),
            count,
            1,
          ),
          originX + 250,
          5,
          -originY - 250,
          370,
        ),
        instancedVertex,
        instancedFragment,
        {
          uO: tileUniforms.uO,
        },
        '',
        {
          refl: false,
        },
      );
      mesh.userData.sh = 0;
      tile.m.push(mesh);
      (tile.lm || (tile.lm = [])).push(mesh);
    };
    addLampKind(propGeometries.lampOld, 0, oldLampCount, propGeometries.lampLo);
    addLampKind(propGeometries.lampNew, oldLampCount, countsByKind[1], isMobile && propGeometries.lampNew);
    addLampKind(propGeometries.lampNev, oldLampCount + countsByKind[1], countsByKind[2], propGeometries.lampNvL);
  }
  {
    const [postPlacements, postParameters] = placeParapetPosts(tile, payload.par);
    if (postPlacements.length) {
      addLodInstances(
        tile,
        [
          [propGeometries.post, [0, 45, 80], 0],
          [propGeometries.postLo, [180, 260, 420], 0],
        ],
        postPlacements,
        postParameters,
        tileUniforms.uO,
        '',
        {
          refl: false,
        },
      );
    }
  }
  {
    const placementsByKind = [[], []];
    const parametersByKind = [[], []];
    for (let i = 0; i < payload.top_.length; i += 5) {
      const [x, y, z, angle, kind] = payload.top_.subarray(i, i + 5);
      placementsByKind[kind].push(x, y, z, angle);
      parametersByKind[kind].push(1, 1, 1, hash01(x * 7, z * 7));
      tile.solid.push(
        kind ? [x, z, angle, 0.12, 0.12, y + 3.4] : [x - Math.sin(angle) * 0.75, z - Math.cos(angle) * 0.75, angle, 0.8, 0.9, y + 1.2],
      );
    }
    [propGeometries.dorm, propGeometries.ant].forEach((geometry, kind) => {
      const count = placementsByKind[kind].length / 4;
      if (!count) {
        return;
      }
      if (isMobile) {
        return addLodInstances(
          tile,
          [[geometry, [kind ? 170 : 260, 900, 900], -1]],
          new Float32Array(placementsByKind[kind]),
          new Float32Array(parametersByKind[kind]),
          tileUniforms.uO,
          '',
          {
            refl: false,
          },
        );
      }
      const mesh = addMesh(
        withBoundingSphere(
          instancedGeometry(geometry, new Float32Array(placementsByKind[kind]), new Float32Array(parametersByKind[kind]), count, 1),
          originX + 250,
          15,
          -originY - 250,
          400,
        ),
        instancedVertex,
        instancedFragment,
        {
          uO: tileUniforms.uO,
        },
        '',
        {
          refl: false,
        },
      );
      mesh.userData.sh = 1;
      tile.m.push(mesh);
      (tile.lm || (tile.lm = [])).push(mesh);
    });
  }
  const chimneyCount = payload.ch.length / 4;
  if (chimneyCount) {
    const placements = new Float32Array(chimneyCount * 4);
    const sizes = new Float32Array(chimneyCount * 4);
    for (let i = 0; i < chimneyCount; i++) {
      const offset = i * 4;
      const x = payload.ch[offset];
      const y = payload.ch[offset + 1];
      const z = payload.ch[offset + 2];
      const packedKind = payload.ch[offset + 3];
      const kind = Math.round(packedKind);
      const angle = (packedKind - kind) * 20;
      const jitter = hash01(x * 9, z * 9);
      const isShaft = kind == 4 || kind == 5;
      const isVent = kind > 5;
      const width = isShaft ? 4 + jitter * 3 : isVent ? 1.7 : kind == 1 ? 1.9 : 0.9;
      const height = isShaft ? 2.4 + jitter : isVent ? 1.3 + jitter * 0.5 : 1.5 + jitter * 1.2;
      const depth = isShaft ? 3.2 + jitter * 2 : isVent ? 0.8 : 0.7;
      placements[offset] = x;
      placements[offset + 1] = y;
      placements[offset + 2] = z;
      placements[offset + 3] = angle;
      tile.solid.push([x, z, angle, width / 2 + 0.28, depth / 2 + 0.28, y + height * 1.08]);
      sizes[offset] = width;
      sizes[offset + 1] = height;
      sizes[offset + 2] = depth;
      sizes[offset + 3] = isShaft ? (kind == 5 ? 0.97 : 0.9) : kind == 6 ? 0.97 : jitter * 0.8;
    }
    if (isMobile) {
      addLodInstances(tile, [[propGeometries.chim, [420, 1600, 2500], -1]], placements, sizes, tileUniforms.uO, '', {
        refl: false,
      });
    } else {
      tile.m.push(
        (tile.ch = addMesh(
          withBoundingSphere(
            instancedGeometry(propGeometries.chim, placements, sizes, chimneyCount, 1),
            originX + 250,
            15,
            -originY - 250,
            400,
          ),
          instancedVertex,
          instancedFragment,
          {
            uO: tileUniforms.uO,
          },
        )),
      );
      tile.ch.userData.sh = 1;
      tile.ch.userData.rl = 800;
    }
  }
  for (const usedArray of [payload.trees, payload.ch, payload.top_]) {
    releaseBuffer(usedArray.buffer);
  }
  for (let meshIndex = firstMeshIndex; meshIndex < meshes.length; meshIndex++) {
    meshes[meshIndex].userData.rl ||= 5000;
  }
  finishTile(tile, firstMeshIndex);
  tiles.set(tileIndex, tile);
  visibilityStateVisibility.sceneVersion++;
  streetLightsState.isLampMapDirty = true;
}

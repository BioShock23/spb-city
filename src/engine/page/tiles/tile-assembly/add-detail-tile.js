import { allPlaces } from '../../places/registry.js';
import { TILE_SIZE } from '../../../shared/city/grid.js';
import { addMesh, meshes, withBoundingSphere } from '../../render/mesh-registry.js';
import { makeUniform } from '../../render/shared-uniforms.js';
import { tileMatrixUniform, tileScaleUniform } from '../tile-assembly.js';
import { streetLightsState } from '../../render/street-lights.js';
import { finishTile, tileGeometry, tileTexture } from './kit.js';
import { genericFragment, genericVertex, instancedFragment, instancedVertex } from '../../shaders/main.js';
import { WET_GROUND_DEFINE } from '../../render/materials.js';
import { DataTexture, LinearFilter, LinearMipmapLinearFilter, RGBAFormat, UnsignedShort4444Type, Vector2, Vector3 } from 'three';
import { releaseBuffer } from '../../../shared/geometry/mesh-unpack.js';
import { addLodInstances, instancedGeometry, visibilityStateVisibility } from '../visibility.js';
import { propGeometries, propGeometry } from '../../props/prop-geometries.js';
import { facadeTrimLodDistances } from '../../geometry/facade-trim.js';
import { isMobile, renderer } from '../../render/webgl-renderer.js';
import { detailTiles } from '../tile-streaming.js';

/** собирает ближнюю плитку: дворы, вывески, мелочь, инстансы */
export function addDetailTile(payload) {
  if (payload.gr) {
    for (const place of allPlaces) {
      if (place.pad) {
        const [padWidth, padDepth, padOffsetX, padOffsetY, isRound] = place.pad;
        const padRadius = (padWidth + padDepth) / 2 + 3;
        const yaw = ((place.yaw || 0) * Math.PI) / 180;
        const cosYaw = Math.cos(yaw);
        const sinYaw = Math.sin(yaw);
        const pixelsPerMeter = 1024 / TILE_SIZE;
        const centerColumn = (place.x - payload.ox) * pixelsPerMeter;
        const centerRow = (TILE_SIZE - (place.y - payload.oy)) * pixelsPerMeter;
        const radiusPixels = Math.ceil(padRadius * pixelsPerMeter);
        if (
          centerColumn < -radiusPixels ||
          centerRow < -radiusPixels ||
          centerColumn > 1023 + radiusPixels ||
          centerRow > 1023 + radiusPixels
        ) {
          continue;
        }
        for (let row = Math.max(0, (centerRow - radiusPixels) | 0); row <= Math.min(1023, centerRow + radiusPixels); row++) {
          for (
            let column = Math.max(0, (centerColumn - radiusPixels) | 0);
            column <= Math.min(1023, centerColumn + radiusPixels);
            column++
          ) {
            const dx = (column + 0.5) / pixelsPerMeter + payload.ox - place.x;
            const dy = TILE_SIZE - (row + 0.5) / pixelsPerMeter + payload.oy - place.y;
            const acrossFraction = (-dx * cosYaw + dy * sinYaw - padOffsetX) / (padWidth / 2 + 0.2);
            const alongFraction = (dx * sinYaw + dy * cosYaw - padOffsetY) / (padDepth / 2 + 0.2);
            if (
              isRound
                ? acrossFraction * acrossFraction + alongFraction * alongFraction < 1
                : Math.abs(acrossFraction) < 1 && Math.abs(alongFraction) < 1
            ) {
              const bitIndex = row * 1024 + column;
              payload.gr[bitIndex >> 3] &= ~(1 << (bitIndex & 7));
            }
          }
        }
      }
    }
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
    sol: payload.sol,
    vas: payload.vas,
    gr: payload.gr,
    loose: payload.loose,
    m: [],
    lt: payload.lt,
    mnt: undefined,
    sit_: undefined,
  };
  if (payload.lt && payload.lt.length) {
    streetLightsState.isLampMapDirty = true;
  }
  tile.tex = tileTexture(payload.img, 1024);
  if (payload.ground) {
    const groundMesh = addMesh(
      tileGeometry(payload.ground, originX, originY, 6),
      genericVertex,
      genericFragment,
      {
        ...tileUniforms,
        uRas: makeUniform(tile.tex),
      },
      WET_GROUND_DEFINE,
      {
        refl: false,
      },
    );
    groundMesh.userData.sh = 1;
    tile.m.push(groundMesh);
  }
  for (const [meshData, visibleLimit, isSnow] of [
    [payload.prop, 240, 0],
    [payload.snow, 240, 1],
  ]) {
    if (meshData) {
      const mesh = addMesh(
        tileGeometry(meshData, originX, originY, 6),
        genericVertex,
        genericFragment,
        isSnow
          ? tileUniforms
          : {
              ...tileUniforms,
              uO: makeUniform(new Vector3(originX + 250, 0, -originY - 250)),
              uS: makeUniform(0.01),
            },
        '',
        {
          refl: false,
          noShadow: !!isSnow,
        },
      );
      Object.assign(mesh.userData, {
        lim: visibleLimit,
        c: [originX + 250, originY + 250],
        sh: 0,
        snow: isSnow,
        pr: !isSnow,
        nb: isSnow ? 0 : meshData.b,
        na: meshData.i.length,
      });
      if (meshData.bl) {
        Object.assign(mesh.userData, {
          bl: meshData.bl,
          top: meshData.top,
          av: new Uint8Array(16),
          gp: Array.from(
            {
              length: 32,
            },
            () => ({
              start: 0,
              count: 0,
              materialIndex: 0,
            }),
          ),
        });
      }
      tile.m.push(mesh);
    }
  }
  if (payload.dec) {
    tile.m.push(
      addMesh(
        tileGeometry(payload.dec, originX, originY, 6),
        genericVertex,
        genericFragment,
        tileUniforms,
        `#define DECAL
`,
        {
          noShadow: true,
          refl: false,
          transparent: true,
          depthWrite: false,
          ro: 2,
        },
      ),
    );
  }
  if (payload.sign) {
    const signTexture = new DataTexture(payload.simg, 2048, payload.sh, RGBAFormat, UnsignedShort4444Type);
    signTexture.magFilter = LinearFilter;
    signTexture.minFilter = LinearMipmapLinearFilter;
    signTexture.generateMipmaps = true;
    signTexture.anisotropy = 8;
    signTexture.needsUpdate = true;
    signTexture.onUpdate = () => {
      releaseBuffer(signTexture.image.data?.buffer);
      signTexture.image.data = null;
    };
    tile.tex2 = signTexture;
    tile.m.push(
      addMesh(
        tileGeometry(payload.sign, originX, originY, 8),
        genericVertex,
        genericFragment,
        {
          ...tileUniforms,
          uRas: makeUniform(signTexture),
          uRasS: makeUniform(new Vector2(2048, payload.sh)),
        },
        '',
        {
          noShadow: true,
          refl: false,
        },
      ),
    );
  }
  if (payload.park.length / 4) {
    tile.pk = payload.park.slice();
  }
  for (const kind in payload.inst || {}) {
    const instances = payload.inst[kind];
    const count = instances.length / 8;
    const placements = new Float32Array(count * 4);
    const parameters = new Float32Array(count * 4);
    for (let i = 0; i < count; i++) {
      placements.set(instances.subarray(i * 8, i * 8 + 4), i * 4);
      parameters.set(instances.subarray(i * 8 + 4, i * 8 + 8), i * 4);
    }
    if (kind == 'bal') {
      addLodInstances(
        tile,
        [
          [propGeometries.bal, [28, 90, 330], 1],
          [propGeometries.balLo, [165, 330, 331], 1],
        ],
        placements,
        parameters,
        tileUniforms.uO,
        '',
        {
          refl: false,
        },
      );
      continue;
    }
    if (payload.pr && payload.pr[kind]) {
      const closeGeometry = propGeometries[kind + '2'] || (propGeometries[kind + '2'] = propGeometry(payload.pr[kind]));
      addLodInstances(
        tile,
        [
          [closeGeometry, [40, 110, 240], 1],
          [propGeometries[kind], [500, 900, 1300], 0],
        ],
        placements,
        parameters,
        tileUniforms.uO,
        '',
        {
          refl: false,
        },
      );
      continue;
    }
    if (kind == 'kb' || kind == 'kg') {
      addLodInstances(
        tile,
        [
          [propGeometries[kind], [30, 110, 330], 1],
          [propGeometries[kind + 'Lo'], [165, 330, 331], 1],
        ],
        placements,
        parameters,
        tileUniforms.uO,
        `#define HOME
`,
        {
          refl: false,
        },
      );
      continue;
    }
    if (facadeTrimLodDistances[kind]) {
      addLodInstances(tile, [[propGeometries[kind], facadeTrimLodDistances[kind], 0]], placements, parameters, tileUniforms.uO, '', {
        refl: false,
      });
      continue;
    }
    if (isMobile) {
      const limit =
        {
          bench: 130,
          xsg: 130,
        }[kind] || 150;
      addLodInstances(tile, [[propGeometries[kind], [limit, limit * 2, limit * 3], 0]], placements, parameters, tileUniforms.uO, '', {
        refl: false,
      });
      continue;
    }
    const mesh = addMesh(
      withBoundingSphere(instancedGeometry(propGeometries[kind], placements, parameters, count, 1), originX + 250, 8, -originY - 250, 365),
      instancedVertex,
      instancedFragment,
      {
        uO: tileUniforms.uO,
      },
      kind == 'kb' || kind == 'kg'
        ? `#define HOME
`
        : '',
      {
        refl: false,
      },
    );
    mesh.userData.lim =
      {
        bal: 330,
        kb: 330,
        kg: 330,
        bench: 260,
        xsg: 260,
        play: 300,
        swing: 300,
      }[kind] || 0;
    mesh.userData.c = [originX + 250, originY + 250];
    mesh.userData.sh = 1;
    tile.m.push(mesh);
    if (kind == 'bal' || kind == 'kb' || kind == 'kg') {
      (tile.lim || (tile.lim = [])).push(mesh);
    }
  }
  tile.park = payload.park;
  tile.yd = [];
  for (let offset = 0, yardRoads = payload.yd || []; offset < yardRoads.length;) {
    const coordinateCount = yardRoads[offset];
    const roadWidth = yardRoads[offset + 1];
    tile.yd.push({
      c: 4,
      w: roadWidth,
      L: 0,
      nm: 0,
      z: null,
      p: yardRoads.subarray(offset + 2, offset + 2 + coordinateCount),
    });
    offset += 2 + coordinateCount;
  }
  tile.inst = payload.inst;
  tile.seat = payload.seat;
  tile.o = [originX, originY];
  finishTile(tile, firstMeshIndex);
  detailTiles.set(tileIndex, tile);
  visibilityStateVisibility.sceneVersion++;
  for (const texture of [tile.tex, tile.tex2]) {
    if (texture) {
      renderer.initTexture(texture);
    }
  }
}

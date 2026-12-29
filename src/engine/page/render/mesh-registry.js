import { Mesh, Scene, Sphere, Vector3 } from 'three';
import { basicDecalFragment, liteGenericFragment, liteVehicleFragment } from '../shaders/lite.js';
import { wallVertex } from '../shaders/wall.js';
import { genericFragment, genericVertex, instancedFragment, instancedSimpleFragment, instancedVertex } from '../shaders/main.js';
import { releaseBuffer } from '../../shared/geometry/mesh-unpack.js';
import { toFixedPointGeometry } from './d3d-attributes.js';
import { carFragment, carVertex } from '../traffic/car-rendering.js';
import { BatchState } from './draw-batching.js';
import { mustCompileInSequence } from './webgl-renderer.js';
import {
  acquireMaterial,
  activeMaterialOf,
  keepLiteDefine,
  liteFragmentFor,
  needsFullShader,
  releaseMaterial,
  shaderIdOf,
} from './materials.js';
import { compileScheduler } from './shader-queue.js';
import { isVeilUp } from '../boot/enter-city.js';
import { visibilityStateVisibility } from '../tiles/visibility.js';
import { placementState } from '../player/placement.js';

export const scene = new Scene();

export function startScene() {
  scene.matrixWorldAutoUpdate = false;
}

export const meshes = [];

const materialSortRank = (vertex, defines) =>
  vertex === wallVertex
    ? defines.includes('CORN')
      ? 1
      : 0
    : vertex === genericVertex
      ? defines.includes('WETR')
        ? 20
        : defines.includes('LM')
          ? 2
          : 3
      : vertex === instancedVertex || vertex === carVertex
        ? 4 + (shaderIdOf('i' + defines) % 12)
        : 18;

/** добавляет меш с основным, теневым и лёгким материалом */
export const addMesh = (geometry, vertex, fragment, uniforms, defines = '', options = {}) => {
  uniforms = toFixedPointGeometry(geometry, uniforms, defines);
  const isSequentialLandmark =
    mustCompileInSequence &&
    fragment === genericFragment &&
    defines ==
      `#define LM
`;
  const needsFull = isSequentialLandmark && needsFullShader(geometry);
  const material = acquireMaterial(vertex, fragment, uniforms, {
    def:
      isSequentialLandmark && !needsFull
        ? defines +
          `#define LMF
`
        : defines,
    ...options,
  });
  const mesh = new Mesh(geometry, material);
  mesh.frustumCulled = false;
  mesh.matrixAutoUpdate = false;
  mesh.userData = new BatchState({
    m: material,
    rr: needsFull,
    ia: !!geometry.attributes.iA,
    ig: !!geometry.isInstancedBufferGeometry,
    d: options.noShadow
      ? null
      : acquireMaterial(vertex, fragment, uniforms, {
          def:
            defines +
            `#define DEPTH
`,
          colorWrite: false,
        }),
    uO: uniforms.uO && uniforms.uO.value,
    rk: (options.ro || 0) * 100000000 + materialSortRank(vertex, defines) * 1000000,
    s:
      liteFragmentFor(fragment, defines) && (mustCompileInSequence || fragment !== instancedFragment || vertex === instancedVertex)
        ? acquireMaterial(vertex, liteFragmentFor(fragment, defines), uniforms, {
            ...options,
            def: keepLiteDefine(defines),
          })
        : mustCompileInSequence
          ? null
          : fragment === instancedFragment && vertex !== instancedVertex && !defines
            ? acquireMaterial(vertex, instancedSimpleFragment, uniforms, {
                def: defines,
                ...options,
              })
            : null,
    wk:
      compileScheduler &&
      (fragment === carFragment ||
        defines ==
          `#define DECAL
`)
        ? () =>
            acquireMaterial(vertex, fragment === carFragment ? liteVehicleFragment : basicDecalFragment, uniforms, {
              ...options,
              def: fragment === carFragment ? '' : defines,
            })
        : undefined,
    lr:
      compileScheduler &&
      defines ==
        `#define LM
`
        ? () =>
            acquireMaterial(vertex, liteGenericFragment, uniforms, {
              ...options,
              def: defines,
            })
        : undefined,
    refl: options.refl !== false,
    near: 0,
    on: true,
  });
  mesh.renderOrder = options.ro || 0;
  meshes.push(mesh);
  if (!geometry.attributes.iA) {
    mesh.userData.up = 0;
    uploadQueue.push(mesh);
  }
  return mesh;
};

export const uploadQueue = [];

const UPLOAD_BYTES_PER_FRAME = 1200000;

export const tilesAwaitingUpload = [];

let uploadBudget = 0;

export const uploadBatch = [];

const geometryByteSize = (geometry) => {
  let byteSize = geometry.index ? geometry.index.array.byteLength : 0;
  for (const attributeName in geometry.attributes) {
    byteSize += geometry.attributes[attributeName].array.byteLength;
  }
  return byteSize;
};

/** порциями разрешает загрузку мешей и отмечает готовые плитки */
export const scheduleUploads = () => {
  uploadBudget = placementState.pendingJump || isVeilUp ? 1000000000 : UPLOAD_BYTES_PER_FRAME;
  uploadBatch.length = 0;
  for (let i = uploadQueue.length; i-- && uploadBudget > 0;) {
    const mesh = uploadQueue.shift();
    const drawState = mesh.userData;
    if (!drawState.dead) {
      {
        const ticket = activeMaterialOf(drawState).userData.ok;
        if (
          !ticket.r &&
          (drawState.on &&
            !(drawState.rr && !(drawState.z < 90)) &&
            ((drawState.z || 0) < 500 ? ticket.see(drawState.s ? 3 : 2) : ticket.want(drawState.s ? 3 : 1)),
          !drawState.s || !drawState.s.userData.ok.r)
        ) {
          if (drawState.s && drawState.on) {
            if ((drawState.z || 0) < 500) {
              drawState.s.userData.ok.see(4);
            } else {
              drawState.s.userData.ok.want(4);
            }
          }
          uploadQueue.push(mesh);
          continue;
        }
      }
      drawState.up = 1;
      uploadBudget -= geometryByteSize(mesh.geometry);
      if (uploadBudget < 100000000 && (drawState.z || 0) < 400) {
        uploadBatch.push(mesh);
      }
    }
  }
  for (let tileIndex = tilesAwaitingUpload.length; tileIndex--;) {
    const tile = tilesAwaitingUpload[tileIndex];
    const tileMeshes = tile.m;
    if (tileMeshes.length && tileMeshes[0].userData.dead) {
      tilesAwaitingUpload.splice(tileIndex, 1);
    } else if (tileMeshes.every((mesh) => mesh.userData.up !== 0 || !mesh.userData.m.userData.ok.r)) {
      tile.rdy = 1;
      visibilityStateVisibility.sceneVersion++;
      tilesAwaitingUpload.splice(tileIndex, 1);
    }
  }
};

const freeAttribute = (attribute) => {
  if (attribute && attribute.own && attribute.array.length) {
    releaseBuffer(attribute.array.buffer);
    attribute.array = new attribute.array.constructor(0);
  }
};

export const freeTexture = (texture) => {
  if (texture) {
    if (texture.image.data) {
      releaseBuffer(texture.image.data.buffer);
      texture.image.data = null;
    }
    texture.dispose();
  }
};

/** убирает меш и освобождает сетку и материалы */
export const dropMesh = (mesh) => {
  if (!mesh) {
    return;
  }
  mesh.userData.dead = 1;
  const meshIndex = meshes.indexOf(mesh);
  if (meshIndex >= 0) {
    meshes.splice(meshIndex, 1);
  }
  const geometry = mesh.geometry;
  const attributes = geometry.attributes;
  for (const attributeName in attributes) {
    freeAttribute(attributes[attributeName]);
  }
  freeAttribute(geometry.index);
  if (attributes.iA) {
    for (const attributeName in attributes) {
      if (attributeName != 'iA' && attributeName != 'iB') {
        geometry.deleteAttribute(attributeName);
      }
    }
    geometry.index = null;
  } else if (attributes.aE) {
    geometry.index = null;
  }
  geometry.dispose();
  releaseMaterial(mesh.userData.m);
  releaseMaterial(mesh.userData.m2);
  releaseMaterial(mesh.userData.fr);
  releaseMaterial(mesh.userData.d);
};

export const withBoundingSphere = (geometry, x, y, z, radius) => {
  geometry.boundingSphere = new Sphere(new Vector3(x, y, z), radius);
  return geometry;
};

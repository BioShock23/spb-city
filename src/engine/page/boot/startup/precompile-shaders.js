import { BufferGeometry, Mesh, PerspectiveCamera, Scene } from 'three';
import { treeFragment, treeImpostorFragment, treeImpostorVertex, treeVertex } from '../../props/trees.js';
import { LITE_DEFINE, WET_GROUND_DEFINE, createMaterial } from '../../render/materials.js';
import { shaderWarmupShaderQueue } from '../../render/shader-queue.js';
import { isMobile, mustCompileInSequence, renderer } from '../../render/webgl-renderer.js';
import { farCityVertex, farGroundFragment } from '../../shaders/far.js';
import { fireworkFragment, fireworkVertex } from '../../shaders/fireworks.js';
import { genericFragment, genericVertex, instancedFragment, instancedVertex } from '../../shaders/main.js';
import { skyFragmentExport, skyVertex } from '../../shaders/screen-quad.js';
import { wallFragment, wallVertex } from '../../shaders/wall.js';
import { carFragment, carVertex } from '../../traffic/car-rendering.js';
import { waterFragment, waterVertex } from '../../water/shaders.js';
import { gpuString } from '../quality-level.js';
import { BAKE_DEFINE, CORNICE_DEFINE, DEPTH_DEFINE, LANDMARK_DEFINE, requestSequentialShaders } from './shader-requests.js';

function addPrecompileMeshes(precompileScene, geometry, [vertexShader, fragmentShader, defineVariants, withDepth]) {
  for (const defines of defineVariants) {
    for (const passDefine of withDepth ? ['', DEPTH_DEFINE] : ['']) {
      precompileScene.add(new Mesh(geometry, createMaterial(vertexShader, fragmentShader, {}, { defines: defines + passDefine })));
    }
  }
}

/** шейдеры, без которых нет первого кадра */
const firstShaders = () => [
  [genericVertex, genericFragment, [LANDMARK_DEFINE, WET_GROUND_DEFINE]],
  [wallVertex, wallFragment, [LITE_DEFINE]],
  [skyVertex, skyFragmentExport, ['']],
];

/** Direct3D собирает шейдеры долго, поэтому там заранее идёт почти весь набор */
const direct3DShaders = () => [
  [genericVertex, genericFragment, ['', WET_GROUND_DEFINE, LANDMARK_DEFINE], 1],
  [wallVertex, wallFragment, [LITE_DEFINE], 1],
  [skyVertex, skyFragmentExport, ['']],
  [waterVertex, waterFragment, ['']],
  [farCityVertex, farGroundFragment, ['']],
  [wallVertex, wallFragment, [CORNICE_DEFINE], 1],
  [treeVertex, treeFragment, [''], 1],
  [treeVertex, treeFragment, [BAKE_DEFINE]],
  [treeImpostorVertex, treeImpostorFragment, [''], 1],
  [instancedVertex, instancedFragment, [''], 1],
  [carVertex, carFragment, [LITE_DEFINE], 1],
  [fireworkVertex, fireworkFragment, ['']],
];

/** первые шейдеры уходят на сборку до распаковки города */
export function precompileShaders() {
  if (mustCompileInSequence) {
    requestSequentialShaders();
  }
  const precompileScene = new Scene();
  const emptyGeometry = new BufferGeometry();
  const isDirect3D = /Direct3D/.test(gpuString);
  if (!mustCompileInSequence) {
    for (const shaderSpec of isMobile || !isDirect3D ? firstShaders() : direct3DShaders()) {
      addPrecompileMeshes(precompileScene, emptyGeometry, shaderSpec);
    }
  }
  const precompilePromise = mustCompileInSequence ? null : renderer.compileAsync(precompileScene, new PerspectiveCamera());
  if (shaderWarmupShaderQueue) {
    for (const mesh of precompileScene.children) {
      shaderWarmupShaderQueue.own(mesh.material);
    }
  }
  return { precompilePromise, isDirect3D };
}

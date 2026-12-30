import { BufferGeometry, Mesh, PerspectiveCamera, Scene } from 'three';
import { treeFragment, treeImpostorFragment, treeImpostorVertex, treeVertex } from '../../props/trees.ts';
import { LITE_DEFINE, WET_GROUND_DEFINE, createMaterial } from '../../render/materials.ts';
import { shaderWarmupShaderQueue } from '../../render/shader-queue.ts';
import { isMobile, mustCompileInSequence, renderer } from '../../render/webgl-renderer.ts';
import { farCityVertex, farGroundFragment } from '../../shaders/far.ts';
import { fireworkFragment, fireworkVertex } from '../../shaders/fireworks.ts';
import { genericFragment, genericVertex, instancedFragment, instancedVertex } from '../../shaders/main.ts';
import { skyFragmentExport, skyVertex } from '../../shaders/screen-quad.ts';
import { wallFragment, wallVertex } from '../../shaders/wall.ts';
import { carFragment, carVertex } from '../../traffic/car-rendering.ts';
import { waterFragment, waterVertex } from '../../water/shaders.ts';
import { gpuString } from '../quality-level.ts';
import { BAKE_DEFINE, CORNICE_DEFINE, DEPTH_DEFINE, LANDMARK_DEFINE, requestSequentialShaders } from './shader-requests.ts';
import type { EngineMaterial } from '../../render/materials.ts';

type PrecompileSpec = [vertexShader: string, fragmentShader: string, defineVariants: string[], withDepth?: number];

function addPrecompileMeshes(
  precompileScene: Scene,
  geometry: BufferGeometry,
  [vertexShader, fragmentShader, defineVariants, withDepth]: PrecompileSpec,
) {
  for (const defines of defineVariants) {
    for (const passDefine of withDepth ? ['', DEPTH_DEFINE] : ['']) {
      precompileScene.add(new Mesh(geometry, createMaterial(vertexShader, fragmentShader, {}, { defines: defines + passDefine })));
    }
  }
}

/** шейдеры, без которых нет первого кадра */
const firstShaders = (): PrecompileSpec[] => [
  [genericVertex, genericFragment, [LANDMARK_DEFINE, WET_GROUND_DEFINE]],
  [wallVertex, wallFragment, [LITE_DEFINE]],
  [skyVertex, skyFragmentExport, ['']],
];

/** Direct3D собирает шейдеры долго, поэтому там заранее идёт почти весь набор */
const direct3DShaders = (): PrecompileSpec[] => [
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
      shaderWarmupShaderQueue.own((mesh as Mesh).material as EngineMaterial);
    }
  }
  return { precompilePromise, isDirect3D };
}

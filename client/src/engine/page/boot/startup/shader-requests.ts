import { crowdFragment, crowdVertex } from '../../people/crowd/create-crowd.ts';
import { treeFragment, treeImpostorFragment, treeImpostorVertex, treeVertex } from '../../props/trees.ts';
import { LITE_DEFINE, WET_GROUND_DEFINE, liteDecalShader, liteFragments } from '../../render/materials.ts';
import { pumpSequentialQueue, requestShader, shaderQueueState, shaderRevealQueue } from '../../render/shader-queue.ts';
import { farCityVertex, farGroundFragment } from '../../shaders/far.ts';
import { fireworkFragment, fireworkVertex } from '../../shaders/fireworks.ts';
import {
  basicDecalFragment,
  liteCorniceFragment,
  liteGenericFragment,
  liteInstancedFragment,
  litePeopleFragment,
  liteVehicleFragment,
  liteWaterFragment,
} from '../../shaders/lite.ts';
import { genericFragment, genericVertex, instancedFragment, instancedVertex } from '../../shaders/main.ts';
import { skyFragmentExport, skyVertex } from '../../shaders/screen-quad.ts';
import { wallFragment, wallVertex } from '../../shaders/wall.ts';
import { carFragment, carVertex } from '../../traffic/car-rendering.ts';
import { waterFragment, waterVertex } from '../../water/shaders.ts';
import type { ShaderGroup } from '../../render/shader-queue.ts';

export const DEPTH_DEFINE = '#define DEPTH\n';
export const LANDMARK_DEFINE = '#define LM\n';
export const CORNICE_DEFINE = '#define CORN\n';
export const BAKE_DEFINE = '#define BAKE\n';
const DECAL_DEFINE = '#define DECAL\n';

/** вся очередь шейдеров по важности для драйверов, где они собираются строго по одному */
export function requestSequentialShaders() {
  for (const [vertexShader, fragmentShader, defines, priority] of [
    [wallVertex, wallFragment, LITE_DEFINE, 9],
    [genericVertex, genericFragment, WET_GROUND_DEFINE, 8.9],
    [skyVertex, skyFragmentExport, '', 8.8],
    [farCityVertex, farGroundFragment, '', 8.7],
    [genericVertex, liteGenericFragment, LANDMARK_DEFINE, 8.6],
    [genericVertex, liteGenericFragment, '', 8.6],
    [instancedVertex, liteInstancedFragment, '', 8.5],
    [treeVertex, (liteFragments as Map<string, string>).get(treeFragment)!, '', 8.4],
    [crowdVertex, litePeopleFragment, '', 8.3],
    [carVertex, liteVehicleFragment, '', 8.2],
    [genericVertex, liteDecalShader, DECAL_DEFINE, 3.96],
    [wallVertex, liteCorniceFragment, CORNICE_DEFINE, 3.95],
    [waterVertex, liteWaterFragment, '', 3.97],
    [genericVertex, genericFragment, '', 3.7],
    [genericVertex, genericFragment, LANDMARK_DEFINE + '#define LMF\n', 3.6],
    [waterVertex, waterFragment, '', 3.5],
    [genericVertex, genericFragment, DEPTH_DEFINE, 3.4],
    [genericVertex, genericFragment, LANDMARK_DEFINE + DEPTH_DEFINE, 3.4],
    [wallVertex, wallFragment, LITE_DEFINE + DEPTH_DEFINE, 3.4],
    [treeVertex, treeFragment, BAKE_DEFINE, 3.35],
    [treeImpostorVertex, treeImpostorFragment, '', 3.35],
    [instancedVertex, instancedFragment, '', 3.3],
    [crowdVertex, crowdFragment, '', 3.55],
    [treeVertex, treeFragment, '', 3.1],
    [treeVertex, treeFragment, DEPTH_DEFINE, 3.1],
    [instancedVertex, instancedFragment, DEPTH_DEFINE, 3.1],
    [crowdVertex, crowdFragment, DEPTH_DEFINE, 3.1],
    [carVertex, carFragment, LITE_DEFINE, 3],
    [carVertex, carFragment, LITE_DEFINE + DEPTH_DEFINE, 2.9],
  ] as ShaderSpec[]) {
    requestShader(vertexShader, fragmentShader, defines).want(priority);
  }
  pumpSequentialQueue();
}

/** заявка на набор шейдеров; группа показывается на экране только целиком */
type ShaderSpec = [vertexShader: string, fragmentShader: string, defines: string, priority: number, withDepth?: number];

function requestShaderBatch(shaderSpecs: ShaderSpec[], isGroup?: number) {
  const shaderGroup: ShaderGroup | 0 | undefined = isGroup && {
    pendingCount: 0,
    revealStartedAt: 0,
    tickets: [],
  };
  for (const [vertexShader, fragmentShader, defines, priority] of shaderSpecs) {
    const ticket = requestShader(vertexShader, fragmentShader, defines);
    ticket.want(priority);
    if (shaderGroup && !ticket.r && !ticket.g) {
      ticket.g = shaderGroup;
      shaderGroup.pendingCount++;
      shaderGroup.tickets.push(ticket);
    }
  }
  if (shaderGroup && shaderGroup.pendingCount) {
    shaderRevealQueue.push(shaderGroup);
    shaderQueueState.requestedShaderCount += shaderGroup.pendingCount;
  }
}

/** полные шейдеры на компьютере после первых, собранных заранее */
export function requestDesktopShaders() {
  shaderQueueState.shaderRequestStart = performance.now();
  requestShaderBatch([
    [genericVertex, genericFragment, '', 3.6],
    [farCityVertex, farGroundFragment, '', 3.5],
  ]);
  requestShaderBatch(
    [
      [treeVertex, treeFragment, '', 3.4],
      [treeVertex, treeFragment, BAKE_DEFINE, 3.35],
      [treeImpostorVertex, treeImpostorFragment, '', 3.3],
    ],
    1,
  );
  requestShaderBatch(
    [
      [genericVertex, genericFragment, LANDMARK_DEFINE + DEPTH_DEFINE, 3.2],
      [wallVertex, wallFragment, LITE_DEFINE + DEPTH_DEFINE, 3.2],
      [genericVertex, genericFragment, DEPTH_DEFINE, 3.2],
      [genericVertex, genericFragment, WET_GROUND_DEFINE + DEPTH_DEFINE, 3.2],
      [wallVertex, wallFragment, CORNICE_DEFINE + DEPTH_DEFINE, 3.15],
      [treeVertex, treeFragment, DEPTH_DEFINE, 3.15],
      [treeImpostorVertex, treeImpostorFragment, DEPTH_DEFINE, 3.15],
      [instancedVertex, instancedFragment, DEPTH_DEFINE, 3.15],
    ],
    1,
  );
  requestShaderBatch([
    [crowdVertex, crowdFragment, '', 3],
    [crowdVertex, crowdFragment, DEPTH_DEFINE, 3],
    [instancedVertex, instancedFragment, '', 2.99],
    [waterVertex, waterFragment, '', 2.98],
    [wallVertex, wallFragment, CORNICE_DEFINE, 2.9],
    [carVertex, carFragment, LITE_DEFINE, 2.8],
    [carVertex, carFragment, LITE_DEFINE + DEPTH_DEFINE, 2.7],
    [fireworkVertex, fireworkFragment, '', 0.7],
  ]);
}

/** упрощённые шейдеры: с ними город виден, пока собираются полные */
export function requestLiteShaders() {
  for (const [vertexShader, fragmentShader, defines] of [
    [genericVertex, liteGenericFragment, ''],
    [genericVertex, basicDecalFragment, DECAL_DEFINE],
    [carVertex, liteVehicleFragment, ''],
    [crowdVertex, litePeopleFragment, ''],
    [treeVertex, (liteFragments as Map<string, string>).get(treeFragment)!, ''],
    [waterVertex, liteWaterFragment, ''],
    [instancedVertex, liteInstancedFragment, ''],
  ] as [string, string, string][]) {
    requestShader(vertexShader, fragmentShader, defines).want(4);
  }
  requestShader(farCityVertex, farGroundFragment, '').want(3.5);
}

/** полные шейдеры на телефоне, когда город уже готов */
export function requestFullShaders() {
  requestLiteShaders();
  for (const [vertexShader, fragmentShader, defines, priority] of [
    [genericVertex, genericFragment, '', 3.6],
    [farCityVertex, farGroundFragment, '', 3.5],
    [treeVertex, treeFragment, '', 3.4],
    [treeVertex, treeFragment, BAKE_DEFINE, 3.3],
    [treeImpostorVertex, treeImpostorFragment, '', 3.2],
    [crowdVertex, crowdFragment, '', 3.1],
    [waterVertex, waterFragment, '', 2.98],
    [genericVertex, genericFragment, LANDMARK_DEFINE + DEPTH_DEFINE, 2.96],
    [wallVertex, wallFragment, LITE_DEFINE + DEPTH_DEFINE, 2.95],
    [genericVertex, genericFragment, DEPTH_DEFINE, 2.94],
    [genericVertex, genericFragment, WET_GROUND_DEFINE + DEPTH_DEFINE, 2.93],
  ] as ShaderSpec[]) {
    requestShader(vertexShader, fragmentShader, defines).want(priority);
  }
  for (const [vertexShader, fragmentShader, defines, priority, withDepth] of [
    [treeVertex, treeFragment, '', 2.9, 1],
    [instancedVertex, instancedFragment, '', 2.8, 1],
    [wallVertex, wallFragment, CORNICE_DEFINE, 2.7, 1],
    [carVertex, carFragment, LITE_DEFINE, 2.6, 1],
    [treeVertex, treeFragment, BAKE_DEFINE, 2.6],
    [treeImpostorVertex, treeImpostorFragment, '', 2.5, 1],
  ] as ShaderSpec[]) {
    requestShader(vertexShader, fragmentShader, defines).want(priority);
    if (withDepth) {
      requestShader(vertexShader, fragmentShader, defines + DEPTH_DEFINE).want(priority);
    }
  }
}

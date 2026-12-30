import { vectorLength } from '../../shared/math/vector-length.ts';
import { createDecorMesh } from './new-year-lights/decor-mesh.ts';
import { addFirTrees } from './new-year-lights/fir-trees.ts';
import { createGarlandBuilder } from './new-year-lights/garland-builder.ts';
import { createDecorPoints, createTreePoints } from './new-year-lights/light-points.ts';
import { addNevskyGarlands } from './new-year-lights/nevsky-garlands.ts';
import { addLightTunnel, addPalaceSquareTent } from './new-year-lights/palace-square.ts';
import { addSculptures } from './new-year-lights/sculptures.ts';
import { addSideStreetGarlands } from './new-year-lights/side-street-garlands.ts';
import { placeTreeGarlands } from './new-year-lights/tree-garlands.ts';
import { createWallProbe } from './new-year-lights/wall-distance.ts';
import type { City } from '../../shared/city/decode.ts';
import type { CreateMaterial } from './materials.ts';
import type { DecorationSpots } from './new-year-lights/fir-trees.ts';
import type { PointTest } from './new-year-lights/wall-distance.ts';
import type { Scene } from 'three';
import type { SharedUniforms, makeUniform } from './shared-uniforms.ts';
import type { StreetGarlands } from './new-year-lights/nevsky-garlands.ts';
import type { Tile } from '../tiles/tile-assembly/kit.ts';
import type { TreeField } from '../tiles/tile-streaming.ts';
import type { TreePoints } from './new-year-lights/light-points.ts';
import type { addMesh } from './mesh-registry.ts';
import type { findClearSpot } from '../player/placement.ts';
import type { shaderSources } from '../shaders/index.ts';
import type { BranchedTree } from './new-year-lights/tree-bulbs.ts';

/** столько миллисекунд за кадр можно тратить на постройку украшений */
const BUILD_BUDGET = 4;

/** строит все украшения; каждый yield даёт кадру закончиться */
function* addAllDecorations({ city, garland, distanceToWall, findFreeSpot }: StreetGarlands & DecorationSpots) {
  yield* addNevskyGarlands({ city, garland, distanceToWall });
  yield* addSideStreetGarlands({ city, garland, distanceToWall });
  addPalaceSquareTent(garland);
  yield;
  addLightTunnel(garland);
  yield;
  yield* addFirTrees({ garland, findFreeSpot });
  yield* addSculptures({ garland, findFreeSpot });
  yield;
}

/** новогоднее убранство: перетяжки на Невском, ёлки, шатры, гирлянды деревьев */
interface NewYearLightsParts {
  city: City;
  createMaterial: CreateMaterial;
  scene: Scene;
  add: typeof addMesh;
  sharedUniforms: SharedUniforms;
  isInsideBuilding: PointTest;
  inSol: PointTest;
  free: typeof findClearSpot;
  shaderSources: typeof shaderSources;
  makeUniform: typeof makeUniform;
  getTreeField: () => TreeField;
}

export type NewYearLights = ReturnType<typeof createNewYearLights>;

export function createNewYearLights({
  city,
  createMaterial: createShader,
  scene,
  add: addStaticMesh,
  sharedUniforms,
  isInsideBuilding: isInBuilding,
  inSol: isInSolid,
  free: findFreeSpot,
  shaderSources,
  makeUniform: uniformOf,
  getTreeField: getTreeModels,
}: NewYearLightsParts) {
  const brightness = uniformOf(0);
  const distanceToWall = createWallProbe({ isInBuilding, isInSolid });
  let buildJob: Generator | null = null;
  let isReady = false;
  let decorPoints: ReturnType<typeof createDecorPoints> = null!;
  const treePoints: TreePoints[] = [];
  let decorMesh: ReturnType<typeof createDecorMesh> = null!;
  let lastCenter = [1000000000, 0, -1];
  const lightStats: { bulbCount: number; treePoints: TreePoints[]; solids?: number[][]; lit?: number[][] | null } = {
    bulbCount: 0,
    treePoints,
  };
  function* buildDecorations() {
    const garland = createGarlandBuilder();
    yield* addAllDecorations({ city, garland, distanceToWall, findFreeSpot });
    lightStats.bulbCount = garland.positions.length / 3;
    decorPoints = createDecorPoints(garland, { createShader, brightness });
    for (let species = 0; species < 5; species++) {
      treePoints.push(createTreePoints(species, getTreeModels().species[species] as unknown as BranchedTree, { createShader, brightness }));
    }
    for (const points of [decorPoints, ...treePoints]) {
      points.frustumCulled = false;
      points.matrixAutoUpdate = false;
      points.renderOrder = 3;
      scene.add(points);
    }
    lightStats.solids = garland.builder.solids;
    decorMesh = createDecorMesh(garland.builder, { addStaticMesh, shaderSources, uniformOf });
    isReady = true;
  }
  return {
    lightStats,
    get ready() {
      return isReady;
    },
    step(x: number, y: number, unusedHeight: number, night: number, glow: number, tiles: Map<number, Tile>, tilesVersion: number) {
      const isOn = night > 0.4;
      if (!isReady) {
        if (!isOn) {
          return;
        }
        buildJob ||= buildDecorations();
        const startTime = performance.now();
        for (; !isReady && performance.now() - startTime < BUILD_BUDGET && !buildJob.next().done;) {}
        return;
      }
      decorPoints.visible = decorMesh.userData.on = isOn;
      for (const points of treePoints) {
        points.visible = isOn && points.geometry.instanceCount > 0;
      }
      if (!isOn) {
        lightStats.lit = null;
        return;
      }
      brightness.value = 0.35 + 0.65 * glow;
      if (vectorLength(x - lastCenter[0], y - lastCenter[1]) > 50 || lastCenter[2] != tilesVersion) {
        lastCenter = [x, y, tilesVersion];
        lightStats.lit = placeTreeGarlands(treePoints, tiles, x, y);
      }
    },
  };
}

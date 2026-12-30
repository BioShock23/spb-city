import { DEG_TO_RAD } from '../../../shared/people/pose.ts';
import { createMeshBuffers } from './mesh-buffers.ts';
import { finishStage } from './stage-mesh.ts';
import { createStage } from './stage.ts';
import { createTextureAtlas, makeBlankTexture } from './texture-atlas.ts';
import type { DataTexture } from 'three';
import type { Scene, SceneTools } from '../scene-engine.ts';

/** начинает сборку сценки, возвращает шаг: его зовут по разу за кадр, пока не вернёт готовую площадку */
export function createSceneBuilder(def: Scene, tools: SceneTools) {
  const { isLite, addMesh, player, groundAt, motionSlot } = tools;
  const yawRad = (def.yaw || 0) * DEG_TO_RAD;
  const cosYaw = Math.cos(Math.PI - yawRad);
  const sinYaw = Math.sin(Math.PI - yawRad);
  const baseZ = def.z ?? Math.max(0, groundAt(def.x, def.y, def.level ?? 0) ?? 0);
  const buildSteps: (() => void)[] = [];
  const buffers = createMeshBuffers();
  const atlas = createTextureAtlas(def.id, buildSteps);
  const stage = createStage({ ...tools, def, baseZ, cosYaw, sinYaw, buffers, atlas, buildSteps });
  const bones = stage.mats;
  stage.act = def.build(stage) || {};
  stage.mats = bones;
  let texture: DataTexture | null = null;
  return () => {
    if (stage.hold && !stage.hold()) {
      return;
    }
    if (buildSteps.length) {
      for (
        const startTime = performance.now(), budgetMs = isLite() ? 1 : 3;
        buildSteps.length && performance.now() - startTime < budgetMs;
      ) {
        buildSteps.shift()!();
      }
      return;
    }
    const atlasHeight = atlas.height();
    if (!texture) {
      if (!atlas.isEmpty()) {
        texture = atlas.makeTexture(atlasHeight);
        return;
      }
      texture = makeBlankTexture();
    }
    atlas.release();
    return finishStage({ stage, def, baseZ, yawRad, bones, buffers, texture, atlasHeight, addMesh, player, motionSlot });
  };
}

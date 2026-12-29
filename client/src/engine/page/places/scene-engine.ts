// @ts-nocheck
import { vectorLength } from '../../shared/math/vector-length.ts';
import { createFoundScenes } from './scene-engine/found-scenes.ts';
import { createSceneFocus } from './scene-engine/scene-focus.ts';
import { createSceneLoader } from './scene-engine/scene-loader.ts';
import { createSceneObstacles } from './scene-engine/scene-obstacles.ts';
import { playScene, rewindScene } from './scene-engine/scene-playback.ts';
import { makeSightlineBlocker } from './sightlines.ts';

/** движок сценок: ленивая сборка, анимация, реплики, находки, коллизии */
export function createSceneManager({
  lite: isLite = () => false,
  job: claimJob = () => true,
  list: sceneDefs,
  add: addMesh,
  proto: prepareProto,
  propGeometries: protos,
  player,
  ground: groundAt,
  unusedSee,
  fov: getFov = () => 60,
  weak: isWeak = () => false,
  store: storageKey = 'spbm',
  sfx,
  time: getSeason,
  getWeather = () => 'clear',
  push: unusedPush,
  go: motionSlot,
}) {
  const found = createFoundScenes(storageKey);
  const entries = sceneDefs.map((def) => ({
    description: def,
    on: false,
    stage: null,
    elapsed: -1,
    away: 0,
    seen: 0,
  }));
  const isNearApproach = makeSightlineBlocker(sceneDefs);
  const focus = createSceneFocus({ entries, player, found, getSceneCount: () => scenes.sceneCount });
  const loader = createSceneLoader({
    entries,
    focus,
    tools: { isLite, addMesh, prepareProto, protos, player, groundAt, getFov, sfx, getSeason, getWeather, motionSlot },
    player,
    getSeason,
    isWeak,
    isLite,
    isLean: () => scenes.lean,
  });
  const obstacles = createSceneObstacles({ entries, focus, sceneDefs, player, isNearApproach, isInSeason: (def) => scenes.on(def) });
  /** как игрок видит сценку, над которой идёт работа; один объект на все кадры */
  const view = {
    distance: 0,
    flatDistance: 0,
    nearRadius: 0,
    isFacing: false,
    isShaderReady: true,
  };
  const lookAt = (def, scene, dx: number, dy: number, distance: number, isHighUp: boolean) => {
    view.distance = distance;
    view.nearRadius = def.near || (isHighUp ? 90 : 45);
    view.flatDistance = vectorLength(dx, dy) || 1;
    view.isFacing = view.flatDistance < 6 || (dx * Math.sin(player.yaw) + dy * Math.cos(player.yaw)) / view.flatDistance > 0.45;
    view.isShaderReady = distance >= view.nearRadius || (scene.sceneMesh.material.userData.ok?.isReady ?? 1);
  };
  const showMeshes = (scene, isOn: boolean) => {
    scene.sceneMesh.userData.on = isOn;
    if (scene.airMesh) {
      scene.airMesh.userData.on = isOn;
    }
  };
  const scenes = {
    entries,
    warm: loader.warm,
    on: loader.isInSeason,
    get found() {
      return found.ids;
    },
    get current() {
      return focus.current;
    },
    sceneCount: sceneDefs.filter((def) => !def.hidden).length,
    /** живые игроки и полиция двигаются каждый кадр, даже когда остальные сцены его пропускают */
    showMoving() {
      for (const { description, stage } of entries) {
        if (description.moving && stage && !stage.hasFailed) {
          stage.flush();
        }
      }
    },
    step(dt, removeMesh) {
      const isHighUp = player.eyeHeight > 14;
      const seasonNow = loader.seasonIndex();
      let hasBuiltThisFrame = 0;
      for (const entry of entries) {
        const def = entry.description;
        if (scenes.mute) {
          if (entry.stage && !entry.stage.hasFailed) {
            showMeshes(entry.stage, false);
          }
          continue;
        }
        if (!loader.fitSeason(entry, seasonNow, removeMesh)) {
          continue;
        }
        const dx = def.x - player.x;
        const dy = def.y - player.y;
        const heightAbove = player.eyeHeight - (def.z || 0) - 1.7;
        const distance = vectorLength(dx, dy, heightAbove > 2 ? heightAbove : 0);
        const loadRadius = loader.loadRadiusOf(def);
        if (!entry.stage) {
          if (entry.buildNext && distance > loadRadius * 1.4) {
            entry.buildNext = null;
          }
          if ((entry.buildNext || distance < loadRadius) && !hasBuiltThisFrame) {
            hasBuiltThisFrame = 1;
            if (claimJob('scenes')) {
              loader.advanceBuild(entry);
            }
          }
          continue;
        }
        if (entry.stage.hasFailed) {
          continue;
        }
        if (distance > loadRadius * 1.4) {
          loader.unload(entry, removeMesh);
          continue;
        }
        showMeshes(entry.stage, distance < loadRadius * 1.15);
        lookAt(def, entry.stage, dx, dy, distance, isHighUp);
        playScene(entry, dt, getSeason(), view);
        focus.follow(entry, view);
      }
      focus.keepPinned();
    },
    pin: focus.pin,
    get pinned() {
      return focus.pinned && focus.current == focus.pinned;
    },
    again(sceneId) {
      const entry = entries.find((entry) => entry.description.id == sceneId);
      if (!(!entry || entry.elapsed < 0)) {
        rewindScene(entry);
      }
    },
    note: focus.note,
    push: obstacles.push,
    sols: obstacles.sols,
    into: obstacles.into,
    busy: obstacles.busy,
  };
  return scenes;
}

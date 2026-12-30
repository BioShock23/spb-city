import { vectorLength } from '../../shared/math/vector-length.ts';
import { createFoundScenes } from './scene-engine/found-scenes.ts';
import { createSceneFocus } from './scene-engine/scene-focus.ts';
import { createSceneLoader } from './scene-engine/scene-loader.ts';
import { createSceneObstacles } from './scene-engine/scene-obstacles.ts';
import { playScene, rewindScene } from './scene-engine/scene-playback.ts';
import { makeSightlineBlocker } from './sightlines.ts';
import type { BufferGeometry } from 'three';
import type { DrawProp } from '../../shared/geometry/prop-shape.ts';
import type { Flag } from '../../shared/math/scalar.ts';
import type { Player } from '../player/placement.ts';
import type { PropGeometries } from '../props/prop-geometries.ts';
import type { EngineMesh } from '../render/draw-batching.ts';
import type { addMesh } from '../render/mesh-registry.ts';
import type { TimeOfDay } from '../render/time-of-day.ts';
import type { SceneNote } from './scene-engine/scene-focus.ts';
import type { VisitSolid } from './scene-engine/scene-obstacles.ts';
import type { SceneAct, Stage } from './scene-engine/stage.ts';
import type { EngineMaterial } from '../render/materials.ts';

/** сценка в городе: где стоит, как её показать и что в ней происходит */
export interface Scene {
  id: string;
  title?: string;
  /** слова для поиска, строкой или списком */
  words?: string | string[];
  /** место в городе */
  x: number;
  y: number;
  /** высота площадки, без неё земля */
  z?: number;
  /** куда сценка повёрнута лицом, в градусах от севера */
  yaw?: number;
  /** этаж, с которого искать землю */
  level?: number;
  /** камера и точка взгляда на площадке: x, z, x, z, высота */
  cameraView?: number[];
  /** откуда смотреть: x, y города, курс и наклон в градусах */
  from?: number[];
  /** если from нет: с какого расстояния и с каким наклоном смотреть */
  dist?: number;
  pitch?: number;
  /** поправка взгляда вбок на узком экране, в метрах */
  aimOffset?: number;
  /** сколько места занимает на улице, прохожие туда не заходят */
  clear?: number;
  /** с какого расстояния оживает */
  near?: number;
  /** с какого расстояния показывать подпись */
  r?: number;
  /** с какого расстояния видна; seeg: если игрок на земле */
  see?: number;
  seeg?: number;
  /** радиус для отсечения */
  size?: number;
  /** сколько секунд идёт, прежде чем её можно забыть */
  len?: number;
  loop?: Flag;
  note?: string;
  /** нет на карте и в счёте находок */
  hidden?: Flag;
  /** 0 только летом, 1 только зимой, 2 всегда, но пересобирается со сменой сезона */
  win?: number;
  /** в какое время суток идёт */
  when?(timeOfDay: TimeOfDay): boolean;
  /** какое время включить, если сейчас не то */
  timeOfDay?: TimeOfDay;
  lastShadowCascade?: number;
  refl?: Flag;
  /** множитель света фонаря над сценкой */
  lit?: number;
  /** стоит на крыше */
  roof?: Flag;
  /** заасфальтировать под ней: ширина, глубина, сдвиг x и z, вид покрытия */
  pad?: number[];
  /** едет по городу, место на улице не занимает */
  moving?: Flag;
  /** люди в ней неуязвимы */
  untouchable?: Flag;
  build(stage: Stage): SceneAct | void;
}

/** состояние одной сценки: построена ли и сколько идёт */
export interface SceneEntry {
  description: Scene;
  on: boolean;
  stage: Stage | null;
  /** секунд от начала показа, -1 не идёт */
  elapsed: number;
  /** секунд, как игрок отошёл */
  away: number;
  seen: number;
  /** сборка по шагам, отдаёт площадку на последнем */
  buildNext?: (() => Stage | undefined) | null;
  playerDistance?: number;
  unpinDistance?: number;
  foundAt?: number;
  /** сезон, в котором построена */
  w?: number;
  pendingTime?: number;
  frameCount?: number;
}

export type RemoveMesh = (mesh: EngineMesh | null) => void;

/** что сценкам нужно от города */
export interface SceneTools {
  isLite: () => boolean;
  addMesh: typeof addMesh;
  prepareProto: (draw: DrawProp) => BufferGeometry;
  protos: PropGeometries;
  player: Player;
  groundAt: (x: number, y: number, level?: number) => number | null | undefined;
  getFov: () => number;
  sfx: unknown;
  getSeason: () => TimeOfDay;
  getWeather: () => string;
  motionSlot: (target: { motionTrack?: number[] }, x: number, y: number, z: number) => number;
}

/** как игрок видит сценку */
export interface SceneView {
  distance: number;
  flatDistance: number;
  nearRadius: number;
  isFacing: boolean;
  isShaderReady: Flag;
}

interface SceneManagerOptions {
  lite?: () => boolean;
  job?: (name: string) => boolean;
  list: Scene[];
  add: SceneTools['addMesh'];
  proto: SceneTools['prepareProto'];
  propGeometries: PropGeometries;
  player: Player;
  ground: SceneTools['groundAt'];
  unusedSee?: unknown;
  fov?: () => number;
  weak?: () => boolean;
  store?: string;
  sfx?: unknown;
  time: () => TimeOfDay;
  getWeather?: () => string;
  push?: unknown;
  go: SceneTools['motionSlot'];
}

export interface SceneManager {
  entries: SceneEntry[];
  /** строит заранее одну сценку, true: рядом всё построено */
  warm(): boolean | undefined;
  /** идёт ли в этот сезон */
  on(scene: Scene): boolean;
  readonly found: Record<string, number>;
  readonly current: SceneEntry | null;
  sceneCount: number;
  showMoving(): void;
  step(dt: number, removeMesh: RemoveMesh): void;
  pin(scene: Scene): void;
  readonly pinned: boolean | null;
  again(sceneId: string): void;
  note(): SceneNote | null;
  push(x: number, y: number): number[];
  sols(x: number, y: number, reach: number, visit: VisitSolid): void;
  into(x: number, y: number, dx: number, dy: number): Scene | null;
  busy(x: number, y: number, margin?: number): boolean;
  /** прячет все сценки */
  mute?: Flag;
  /** строить только самые близкие */
  lean?: Flag;
}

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
}: SceneManagerOptions): SceneManager {
  const found = createFoundScenes(storageKey);
  const entries: SceneEntry[] = sceneDefs.map((def) => ({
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
  const view: SceneView = {
    distance: 0,
    flatDistance: 0,
    nearRadius: 0,
    isFacing: false,
    isShaderReady: true,
  };
  const lookAt = (def: Scene, scene: Stage, dx: number, dy: number, distance: number, isHighUp: boolean) => {
    view.distance = distance;
    view.nearRadius = def.near || (isHighUp ? 90 : 45);
    view.flatDistance = vectorLength(dx, dy) || 1;
    view.isFacing = view.flatDistance < 6 || (dx * Math.sin(player.yaw) + dy * Math.cos(player.yaw)) / view.flatDistance > 0.45;
    view.isShaderReady = distance >= view.nearRadius || ((scene.sceneMesh.material as EngineMaterial).userData.ok?.isReady ?? 1);
  };
  const showMeshes = (scene: Stage, isOn: boolean) => {
    scene.sceneMesh.userData.on = isOn;
    if (scene.airMesh) {
      scene.airMesh.userData.on = isOn;
    }
  };
  const scenes: SceneManager = {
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

import { createBoatHull } from './on-foot/boat-hull.ts';
import { createCameraBob } from './on-foot/camera-bob.ts';
import { createClimbing } from './on-foot/climb.ts';
import { createIceCover, playerIceAt } from './on-foot/ice-cover.ts';
import { createSwimming } from './on-foot/swim.ts';
import { createWalk } from './on-foot/walk.ts';
import type { City } from '../../shared/city/decode.ts';
import type { CitySound } from '../audio/city-sound.ts';
import type { groundHeightAt, isWaterAt, roadDeckHeightAt, roadsNear } from '../city/ground-height.ts';
import type { WalkerList } from '../people/walkers/kit.ts';
import type { SceneManager } from '../places/scene-engine.ts';
import type { LooseProps } from '../props/loose-bodies/create-loose-props.ts';
import type { PropGeometries, buildPropGeometry } from '../props/prop-geometries.ts';
import type { CreateMaterial } from '../render/materials.ts';
import type { addMesh } from '../render/mesh-registry.ts';
import type { Particles } from '../render/particles.ts';
import type { DetailTile, Tile } from '../tiles/tile-assembly/kit.ts';
import type { StandingCar, StreetCar } from '../traffic/cars/car-record.ts';
import type { StreetTrams } from '../traffic/trams.ts';
import type { showToast } from '../ui/hud.ts';
import type { Sky } from '../render/time-of-day.ts';
import type { windSample } from '../weather/wind.ts';
import type { boatObstacles } from './boat-mode.ts';
import type { CarState } from './car-drive/state.ts';
import type { WallSegment, collideWithParkedCars, collideWithTrams, isInsideBuilding, prepareWallSegments, pushOutOfWalls } from './collision.ts';
import type { Player, PlayerMode } from './placement.ts';
import type { Scene } from 'three';

/** Что ходьбе, свободным предметам, птицам и ткани нужно от остальной игры. */
export interface WorldContext {
  /** разрешает тяжёлую работу в этом кадре */
  job?: (name: string) => unknown;
  add: typeof addMesh;
  scene: Scene;
  createMaterial: CreateMaterial;
  proto: typeof buildPropGeometry;
  propGeometries: PropGeometries;
  city: City;
  player: Player;
  detailTiles: Map<number, DetailTile>;
  tiles: Map<number, Tile>;
  /** стены плитки; segsUp готовит их понемногу и отвечает, готовы ли */
  segs: (tileIndex: number) => WallSegment[];
  segsUp: typeof prepareWallSegments;
  water: typeof isWaterAt;
  ground: typeof groundHeightAt;
  deck: typeof roadDeckHeightAt;
  roadsNear: typeof roadsNear;
  tileOf: (x: number, y: number) => number;
  tileSize: number;
  cityMinX: number;
  cityMinY: number;
  tileColumns: number;
  cars: StreetCar[];
  /** стоящие машины */
  still: StandingCar[];
  people: WalkerList;
  trams: () => StreetTrams;
  citySound: CitySound;
  getConditions: () => Sky;
  waterLevel: () => number;
  /** настройка физики: 0 проще, 1 полностью */
  qualityLevel: () => number;
  mode: () => PlayerMode;
  isInsideBuilding: typeof isInsideBuilding;
  particles: Particles;
  toast: typeof showToast;
  /** слева или справа звучит точка, от -1 до 1 */
  pan: (x: number, y: number) => number;
  carState: () => CarState | null;
  /** ветер в точке; ответ остаётся и в windSample */
  wind: (x: number, y: number, time?: number) => typeof windSample;
  windSample: typeof windSample;
  time: () => number;
  push: typeof pushOutOfWalls;
  collideWithParkedCars: typeof collideWithParkedCars;
  pushFromTrams: typeof collideWithTrams;
  getScenes: () => SceneManager;
  /** внутри ли точка опоры моста */
  wet: (x: number, y: number) => boolean;
  things: () => LooseProps;
  hulls: typeof boatObstacles;
  /** первые места птиц и катера в общей сетке, пишет loose-bodies */
  birdAt?: number;
  birdAt2?: number;
  boatAt?: number;
}

/** плавный подъём из воды: откуда и куда */
export interface ClimbTween {
  progress: number;
  duration: number;
  startX: number;
  startY: number;
  startZ: number;
  x: number;
  y: number;
  z: number;
}

export type BodyState = ReturnType<typeof createBodyState>;

/** движение тела между кадрами: общее у ходьбы, плавания, подъёма и качания камеры */
const createBodyState = () => ({
  velocityX: 0,
  velocityY: 0,
  bounceOffset: 0,
  bounceVelocity: 0,
  // где закончился прошлый кадр: большой скачок значит перенос игрока
  lastX: 1000000000,
  lastY: 0,
  cameraRoll: 0,
  bobAmount: 0,
  climbTween: null as ClimbTween | null,
  jumpBuffer: 0,
  hasShownClimbHint: 0,
  dripTimer: 0,
  bumpTimer: 0,
});

/** ходьба, прыжки, лестницы, плавание и физика катера игрока */
export function createPlayerMovement(context: WorldContext) {
  const body = createBodyState();
  const ice = createIceCover(context);
  const climbing = createClimbing({ context, body });
  const cameraBob = createCameraBob({ context, body, isFrozen: ice.isFrozen });
  const swimming = createSwimming({ context, body, ice, climbing });
  const walk = createWalk({ context, body, ice, climbing, cameraBob, swimming });
  const { sail, boatState, boatMatrix, waveSurfaceAt } = createBoatHull({ context, body, cameraBob });
  return {
    walk,
    boat: sail,
    boatState,
    boatMatrix,
    ice: playerIceAt,
    wetH: waveSurfaceAt,
    get climbTween() {
      return body.climbTween;
    },
    stairs: climbing.findStairs,
  };
}

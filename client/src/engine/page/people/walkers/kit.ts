import { player } from '../../player/placement.ts';
import type { Road } from '../../../shared/city/decode/roads-and-water.ts';
import type { Flag } from '../../../shared/math/scalar.ts';
import type { Crowd } from '../crowd/create-crowd.ts';
import type { Appearance } from '../crowd/create-crowd/appearance.ts';

/** чем человек занят, пока не пойдёт дальше */
export interface PersonAct {
  /** имя клипа из crowdClips */
  clip: string;
  endsAt: number;
  yaw?: number;
}

/** всё, что нужно толпе, чтобы нарисовать человека: место, походка, внешность, взгляд */
export interface CrowdPerson {
  /** след прошлого положения, пишет render/post-pipeline/motion.ts */
  motionTrack?: number[];
  x: number;
  y: number;
  z?: number;
  /** null, пока человек не сделал первый шаг */
  yaw: number;
  /** от 0 до 1, от него зависят внешность и сдвиг анимаций */
  seed: number;
  speed: number;
  /** рост относительно 1,84 м */
  heightScale: number;
  walkSpeed?: number;
  act?: PersonAct | null;
  isHidden?: Flag;
  sit?: Flag;
  /** сидит вдвоём */
  two?: Flag;
  /** рыбак на льду */
  ice?: Flag;
  /** бегающий ребёнок, только днём */
  day?: Flag;
  kid?: Flag;
  isFemale?: Flag;
  isWithChild?: Flag;
  isStationary?: Flag;
  leader?: Walker | 0;
  mate?: Walker;
  /** рука, за которую держатся: 1 левая, -1 правая */
  hand?: number;
  isOnRoad?: Flag;
  isRoadAhead?: Flag;
  waitTime?: number;
  /** где человек стоит для машин: x, y, скорость по осям, высота */
  walkerRecord?: number[];
  bystanderRecord?: number[];
  /** при каком x проверен переход рядом */
  crosswalkCheckX?: number;
  isNearCrosswalk?: Flag;
  typeIndex?: number;
  appearance?: Appearance;
  walkClip?: string;
  standClip?: string;
  previousClip?: string;
  blendStart?: number;
  walkAmount?: number;
  previousX?: number;
  previousY?: number;
  gaitPhase?: number;
  gaitTime?: number;
  gaitSpeed?: number;
  isSpeedScaled?: Flag;
  headYaw?: number;
  headPitch?: number;
  glanceTimer?: number;
  glanceYaw?: number;
  looksAtPlayer?: Flag;
  lookAtPlayerUntil?: number;
  nextScareAt?: number;
  /** через сколько секунд выбрать новое занятие */
  at?: number;
  shoveX?: number;
  shoveY?: number;
  shoveStepX?: number;
  shoveStepY?: number;
  /** подскок и падение от удара, их пишут части вокруг движка */
  hopHeight?: number;
  fall?: number;
}

/** прохожий: идёт по тротуару вдоль дороги или за тем, с кем гуляет */
export interface Walker extends CrowdPerson {
  /** дорога; у гуляющих по площади 0 */
  r: Road;
  segmentIndex: number;
  segmentDistance: number;
  dir: number;
  side: number;
  lateralOffset: number;
  walkSpeed: number;
  pendingTime?: number;
  obstacleTimer?: number;
  /** столы и лавки рядом: x, y, радиус */
  obstacles?: number[] | null;
  shiftX?: number;
  shiftY?: number;
  detourSide?: number;
  carDetourSide?: number;
  detourCar?: unknown;
  slideCar?: unknown;
  slideDirection?: number;
  isSidePush?: boolean;
  sightTimer?: number;
  isInSight?: Flag;
  isRemoved?: Flag;
  wallInset?: number;
  wallCheckTimer?: number;
  wallTurnSide?: number;
  blockedTime?: number;
  playerPassSide?: number;
  checkTimer?: number;
  yaw0?: Flag;
  flippedRoad?: Road;
  onRoadChecks?: number;
  roadCheckTimer?: number;
  carDodgeOffset?: number;
  handCompanion?: Walker;
  pal2?: Flag;
  /** место спутника относительно ведущего: вбок и назад */
  off?: number;
  backOffset?: number;
  tight?: Flag;
  handSide?: number;
  /** куда идёт гуляющий по площади и сколько секунд не может пройти */
  targetX?: number;
  targetY?: number;
  no?: number;
}

/** все прохожие и память о том, как их расставляли */
export interface WalkerList extends Array<Walker> {
  lastPlayerX?: number;
  lastPlayerY?: number;
  /** 1: улицы заполнены, новые появляются не на глазах */
  warm?: Flag;
  cool?: number;
  want?: number;
}

/** можно ли встать в эту точку */
export type IsWalkable = (x: number, y: number) => boolean;

export const walkersState = {
  crowd: undefined as unknown as Crowd,
};

export const walkers: WalkerList = [];

export const isOutOfView = (x: number, y: number, distance: number) =>
  (x - player.x) * Math.sin(player.yaw) + (y - player.y) * Math.cos(player.yaw) < distance * 0.4;

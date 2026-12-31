import { race, gridJump, type GridSlot } from '../race/mode.ts';
import { hooks } from '../../../game.ts';
import { createBodyFit } from './car-drive/body-fit.ts';
import { createCarPlacement } from './car-drive/car-placement.ts';
import { createCarSound } from './car-drive/car-sound.ts';
import { createCockpit } from './car-drive/cockpit-build.ts';
import { createCockpitDrawing } from './car-drive/cockpit-draw.ts';
import { createContacts, pushCircleOut } from './car-drive/contacts.ts';
import { createDriverView } from './car-drive/driver-view.ts';
import { createCollisionGatherer } from './car-drive/gather-collision.ts';
import { createCarReport } from './car-drive/report.ts';
import { createSpawnSpotFinder } from './car-drive/spawn-spot.ts';
import { CAR_TOP_SPEED, createCarState, createDrivingState } from './car-drive/state.ts';
import { createCarStep } from './car-drive/step-car.ts';
import { createWallsOffRoads } from './car-drive/wall-gaps.ts';
import type { Camera, Matrix4, Scene, Texture } from 'three';
import type { Flag } from '../../shared/math/scalar.ts';
import type { Road } from '../../shared/city/decode/roads-and-water.ts';
import type { Walker } from '../people/walkers/kit.ts';
import type { PropGeometries } from '../props/prop-geometries.ts';
import type { EngineMesh } from '../render/draw-batching.ts';
import type { CreateMaterial } from '../render/materials.ts';
import type { addMesh } from '../render/mesh-registry.ts';
import type { SharedUniforms } from '../render/shared-uniforms.ts';
import type { DetailTile, Tile } from '../tiles/tile-assembly/kit.ts';
import type { StandingCar, StreetCar } from '../traffic/cars/car-record.ts';
import type { StreetTrams } from '../traffic/trams.ts';
import type { showToast } from '../ui/hud.ts';
import type { ThreeLibrary } from './car-cockpit/cockpit-mesh.ts';
import type { CameraPlace } from './car-drive/driver-view.ts';
import type { CarState } from './car-drive/state.ts';
import type { CarKeys } from './car-drive/step-car.ts';
import type { WallSegment } from './collision.ts';
import type { Player } from './placement.ts';

/** что машине нужно от остальной игры */
export interface CarGame {
  THREE: ThreeLibrary;
  sharedUniforms: SharedUniforms;
  player: Player;
  /** отправляет картинку в видеокарту */
  up: (texture: Texture) => void;
  createMaterial: CreateMaterial;
  add: typeof addMesh;
  readonly scene: Scene;
  roadsNear: (x: number, y: number, tileRadius: number) => Iterable<Road>;
  ground: (x: number, y: number, maxHeight: number) => number | null;
  isInsideBuilding: (x: number, y: number) => unknown;
  tileOf: (x: number, y: number) => number;
  /** стены плитки */
  segs: (tileIndex: number) => WallSegment[];
  detailTiles: Map<number, DetailTile>;
  tiles: Map<number, Tile>;
  readonly cars: StreetCar[];
  readonly still: StandingCar[];
  readonly people: Walker[];
  trams: () => StreetTrams;
  /** построен ли город вокруг точки */
  near: (x: number, y: number, farRadius: number, nearRadius: number) => boolean;
  roadDirectionAt: (x: number, y: number) => unknown;
  isOnTramRails: (x: number, y: number) => unknown;
  /** сообщает сглаживанию кадра своё движение */
  own: (boxX: number, boxY: number, boxZ: number, boxRadius: number, matrix: Matrix4, extraMatrix?: Matrix4) => void;
  propGeometries: PropGeometries;
  gatherSceneryPosts: (x: number, y: number, radius: number, addPost: (x: number, y: number, radius: number) => void) => void;
  isMobile: unknown;
  toast: typeof showToast;
  updateHud: () => void;
  /** удар и гудок чужой машины */
  bump: (strength: number) => void;
  honk: (pan: number) => void;
  getAudioContext: () => AudioContext | null | undefined;
  out: () => AudioNode | null | undefined;
  isSoundOn: () => unknown;
}

/** машина игрока глазами остальной игры */
export interface PlayerCar {
  grid?: (key: symbol, slot: GridSlot) => boolean;
  recover?: (key: symbol, pose: GridSlot) => void;
  takeWheel?: (pose: GridSlot) => void;
  carState: CarState;
  /** игрок за рулём */
  on: boolean;
  isReady: boolean;
  turnSignal: number;
  stuck: boolean;
  cap: number;
  mesh: EngineMesh | null;
  dist: number;
  hits: number;
  parkedCar: StandingCar | null;
  colorSeed: number;
  phase: number;
  park: (x: number, y: number, heading: number, ground: number) => boolean;
  board: () => void;
  changeVehicle: () => void;
  back: () => boolean;
  leave: () => void;
  /** место рядом с машиной, куда выходит водитель */
  stand: (anchor?:Pick<CarState,'x'|'y'|'g'|'a'>) => number[];
  drop: () => void;
  /** 0 свободно, 1 стена или обрыв, 2 машина */
  hit: (x: number, y: number, heading: number, ground?: number) => number;
  step: (dt: number, gasInput: number, steerInput: number, keys: CarKeys) => void;
  aimCamera: (cameraOut: CameraPlace) => number[];
  own: () => void;
  look: () => void;
  /** готовит салон по частям, true: готов */
  prep: (budgetMs?: number) => boolean;
  build: () => number;
  hide: () => void;
  draw: (dt: number, camera: Camera) => void;
  updateViewProjection: () => void;
  horn: (isLongPress: Flag) => void;
  stepSound: (dt: number) => void;
  sigSet: (signalMode: number) => void;
  explainStuck: () => string;
  stats: ReturnType<typeof createCarReport>['collectStats'];
}

/** машина игрока: появление, столкновения, езда, камера, салон, звук */
export function createPlayerCar(game: CarGame): PlayerCar {
  const carState = createCarState();
  const car = {
    carState,
    on: false,
    // салон готов
    isReady: false,
    // поворотник: 0 выключен, 4 левый, 2 правый
    turnSignal: 0,
    stuck: false,
    // текущий предел скорости
    cap: CAR_TOP_SPEED,
    mesh: null,
    dist: 0,
    hits: 0,
    // наша машина, оставленная на стоянке
    parkedCar: null,
    colorSeed: 0.65,
    phase: 0,
  } as unknown as PlayerCar;
  const driving = createDrivingState();
  const contacts = createContacts();
  const getWallsOffRoads = createWallsOffRoads(game);
  const gatherCollision = createCollisionGatherer({ game, car, contacts, getWallsOffRoads });
  const fit = createBodyFit({ game, contacts, gatherCollision });
  hooks.crash.connect({
    gather: gatherCollision,
    press: (x: number, y: number, radius: number) => {
      const hit = pushCircleOut(contacts, x, y, radius);
      return [hit, contacts.pushX, contacts.pushY, contacts.hitOwner];
    },
    game,
    parked: () => car.parkedCar,
  });
  const view = createDriverView({ game, carState });
  const sound = createCarSound({ game, car });
  const cockpit = createCockpit({ game, car, getWallsOffRoads });
  const drawing = createCockpitDrawing({ game, car, view, cockpit, sound });
  const findSpawnSpot = createSpawnSpotFinder({ game, canPlaceCar: fit.canPlaceCar });
  const placement = createCarPlacement({ game, car, driving, contacts, gatherCollision, findSpawnSpot, view, cockpit, sound });
  const report = createCarReport({ car, driving, contacts, gatherCollision, isWheelOverEdge: fit.isWheelOverEdge, cockpit });

  if (race.enabled) {
    car.grid = (key, slot) => key === gridJump && placement.grid(slot, fit.canPlaceCar);
    car.recover = (key, pose) => {
      if (key === gridJump && car.on) placement.resetCarAt([pose.x,pose.y,pose.yaw,pose.height]);
    };
  }
  if (!race.enabled) car.takeWheel = ({x,y,yaw,height}) => {
    // The cabin server already owns this spot. Do not search for a spawn
    // point or clear traffic when transferring the very same vehicle.
    placement.removeParkedCar();
    placement.resetCarAt([x,y,yaw,height]);
    car.on = true;
    car.cap = CAR_TOP_SPEED;
    car.phase = 0;
    driving.lastBumpCell = 0;
  };
  car.park = race.enabled ? () => false : placement.parkNear;
  car.board = race.enabled ? () => {} : placement.board;
  car.changeVehicle = () => {
    placement.resetCarAt([carState.x, carState.y, carState.a, carState.g]);
    hooks.car.changeVehicle();
    game.updateHud();
  };
  car.back = placement.returnToRoad;
  car.leave = placement.leave;
  car.stand = placement.findExitSpot;
  car.drop = placement.drop;
  car.hit = (x: number, y: number, heading: number, ground = carState.g) => fit.hitAt(x, y, heading, ground);
  car.step = createCarStep({ game, car, driving, contacts, gatherCollision, bodyFit: fit, view, sound });

  car.aimCamera = view.aimCamera;
  car.own = view.reportOwnMotion;
  car.look = () => {
    driving.sinceLookTime = 0;
  };

  car.prep = cockpit.prepare;
  car.build = cockpit.buildTime;
  car.hide = () => cockpit.setVisible(false);
  car.draw = drawing.draw;
  car.updateViewProjection = drawing.updateViewProjection;

  car.horn = sound.honk;
  car.stepSound = sound.step;
  car.sigSet = (signalMode: number) => {
    car.turnSignal = car.turnSignal == signalMode ? 0 : signalMode;
    driving.hasSteeredIntoTurn = 0;
  };

  car.explainStuck = report.explainStuck;
  car.stats = report.collectStats;
  return car;
}

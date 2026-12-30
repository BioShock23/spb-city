import { wrapAngle } from '../../shared/math/scalar.ts';
import { createBoatDrawing } from './vehicle-render/boats.ts';
import { createBusDrawing } from './vehicle-render/buses.ts';
import { createCarDrawing, lightFlags } from './vehicle-render/cars.ts';
import { createLamps } from './vehicle-render/lamps.ts';
import { createParkedCarDrawing } from './vehicle-render/parked-cars.ts';
import { updateSuspension } from './vehicle-render/suspension.ts';
import { createTramDrawing } from './vehicle-render/trams.ts';
import { createVehiclePools } from './vehicle-render/vehicle-pools.ts';
import { viewDistances } from './vehicle-render/view-distances.ts';
import type { BufferGeometry } from 'three';
import type { LightsMesh } from './vehicle-render/lamps.ts';
import type { Player } from '../player/placement.ts';
import type { PropGeometries } from '../props/prop-geometries.ts';
import type { EngineMesh } from '../render/draw-batching.ts';
import type { EngineMaterial } from '../render/materials.ts';
import type { Ships } from './ships.ts';
import type { StreetTram } from './trams.ts';
import type { DrawnCar } from './vehicle-render/cars.ts';

const { abs, hypot } = Math;

/** откуда рисуют: модели, игрок и чем заводить сетки */
export interface VehicleContext {
  propGeometries: PropGeometries;
  /** рисовать дальние машины коробками */
  far: boolean;
  weak: () => boolean;
  /** строк на экране; 0 на телефоне */
  rows: 0 | (() => number);
  addInstances: (geometry: BufferGeometry, capacity: number) => EngineMesh;
  lightsMesh: LightsMesh;
  player: Player;
  isOnTramTrack: (x: number, y: number) => boolean;
  /** номер модели по случайной доле */
  kind: (seed: number) => number;
  /** цвет и поворот колёс в одном числе */
  roll: (car: DrawnCar) => number;
  winter: () => number;
}

/** общее для всех, кто рисует машины в этом кадре */
export interface VehicleFrame {
  dt: number;
  originX: number;
  originY: number;
  viewKey: number;
  isWeak: boolean;
  isWinter: boolean;
  nearDistanceSq: number;
  heroDistanceSq: number;
  boxDistanceSq: number;
  altitudePenaltySq: number;
}

/** стоящие машины плитки: начало плитки x, y и по четыре числа на машину */
export type ParkedTile = [originX: number, originY: number, parked: ArrayLike<number>];

/** инстансы машин, автобусов, трамваев и лодок с огнями */
export function createVehicleRenderer(context: VehicleContext) {
  const { player, lightsMesh } = context;
  const frame: VehicleFrame = {
    dt: 0,
    originX: 0,
    originY: 0,
    viewKey: -1,
    isWeak: false,
    isWinter: false,
    nearDistanceSq: 900,
    heroDistanceSq: 0,
    boxDistanceSq: 14400,
    altitudePenaltySq: 0,
  };
  /** откуда смотрел игрок, когда раскладывали стоящие машины */
  const parkedView = {
    yaw: 0,
    altitude: 0,
    version: -1,
  };
  const pools = createVehiclePools({ context, frame });
  const { meshes, pushVehicle } = pools;
  const lamps = createLamps({ mesh: lightsMesh, frame });
  const pushParkedCars = createParkedCarDrawing({ context, frame, pushVehicle, lamps });
  const pushTrams = createTramDrawing({ player, frame, pushVehicle, lamps });
  const pushBoats = createBoatDrawing({ player, frame, pushVehicle });
  const pushBus = createBusDrawing({ context, frame, pushVehicle, lamps });
  const pushCar = createCarDrawing({ context, frame, pushVehicle, lamps, pushBus });
  const swayCar = (car: DrawnCar, dt: number) => updateSuspension(car, dt, context.isOnTramTrack);

  const measureView = (dt: number, quality: number) => {
    frame.dt = dt;
    frame.isWeak = !!context.weak && context.weak();
    const distances = viewDistances({ quality, isWeak: frame.isWeak, screenRows: context.rows ? context.rows() : undefined });
    frame.nearDistanceSq = distances.near;
    frame.heroDistanceSq = distances.hero;
    frame.boxDistanceSq = distances.box;
    frame.altitudePenaltySq = Math.max(0, player.eyeHeight - 6) ** 2;
    frame.isWinter = context.winter() > 0.5;
  };

  const isParkedViewStale = (parkedVersion: number, viewKey: number) => {
    const altitude = player.eyeHeight;
    return (
      hypot(player.x - frame.originX, player.y - frame.originY) > (altitude > 60 ? 14 : 3.5) ||
      abs(wrapAngle(player.yaw - parkedView.yaw)) > 0.16 ||
      abs(altitude - parkedView.altitude) > (altitude > 60 ? 15 : 3) ||
      parkedView.version !== parkedVersion ||
      frame.viewKey !== viewKey
    );
  };

  /** стоящие машины раскладываются заново, только когда игрок заметно сдвинулся или повернулся */
  const placeParkedCars = (listParkedTiles: () => Iterable<ParkedTile>, parkedVersion: number, quality: number) => {
    const viewKey = quality * 2 + (frame.isWinter as unknown as number);
    if (!isParkedViewStale(parkedVersion, viewKey)) {
      pools.restoreParked();
      lamps.restoreParked();
      return;
    }
    frame.originX = player.x;
    frame.originY = player.y;
    frame.viewKey = viewKey;
    parkedView.yaw = player.yaw;
    parkedView.altitude = player.eyeHeight;
    parkedView.version = parkedVersion;
    pools.clear();
    lamps.clear();
    pushParkedCars(listParkedTiles(), quality);
    pools.keepParked();
    lamps.keepParked();
  };

  function drawVehicles(dt: number, drivingCars: DrawnCar[], otherCars: DrawnCar[], listParkedTiles: () => Iterable<ParkedTile>, quality: number, parkedVersion: number, tramList: Iterable<StreetTram>, playerTram: StreetTram | null, boatList: Ships, seaLevel: number) {
    measureView(dt, quality);
    if (pools.loadWantedHero()) {
      parkedView.version = -1;
    }
    placeParkedCars(listParkedTiles, parkedVersion, quality);
    if (tramList) {
      pushTrams(tramList, playerTram);
    }
    if (boatList) {
      pushBoats(boatList, seaLevel);
      pushBoats(boatList.moor, seaLevel, 1);
    }
    for (const drivingCar of drivingCars) {
      swayCar(drivingCar, dt);
      pushCar(drivingCar, 1);
    }
    for (const otherCar of otherCars) {
      if (otherCar.on !== 0) {
        pushCar(otherCar, 0);
      }
    }
    pools.upload();
    lamps.upload();
  }
  return {
    draw: drawVehicles,
    meshes,
    setLightsStrength(strength: number) {
      (lightsMesh.material as EngineMaterial).uniforms.uFx.value = strength;
    },
    fxOff() {
      lightsMesh.visible = false;
    },
    off() {
      for (const hiddenMesh of meshes) {
        hiddenMesh.userData.on = false;
      }
      lightsMesh.visible = false;
    },
    sway: swayCar,
    flags: lightFlags,
  };
}

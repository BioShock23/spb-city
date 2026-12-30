import { vectorLength } from '../../shared/math/vector-length.ts';
import { createJamClearing, isBehindPlayer, keepSpacing } from './motorcade/convoy-driving.ts';
import { createGivingWay, stopGivingWay } from './motorcade/giving-way.ts';
import { createLaunch } from './motorcade/launch.ts';
import { isInMotorcade } from './motorcade/lineup.ts';
import { createRoadChoice } from './motorcade/road-choice.ts';
import { createRoutePlanner } from './motorcade/route-plan.ts';
import type { Player } from '../player/placement.ts';
import type { CarTraffic } from './cars.ts';
import type { City } from '../../shared/city/decode.ts';
import type { TrafficCar } from './cars/car-record.ts';
import type { Road } from '../../shared/city/decode/roads-and-water.ts';
import type { Flag } from '../../shared/math/scalar.ts';
import type { Vector4 } from 'three';

const { random } = Math;

const motorcadeIntervalRange = [200, 420];

const MOTORCADE_FIRST_DELAY = 75;

const MOTORCADE_LEAD_DISTANCE = 300;

const SILENT_DISTANCE = 1000000000;

/** откуда игрок смотрит на кортеж */
export type MotorcadePlayer = Pick<Player, 'x' | 'y' | 'yaw'>;

interface MotorcadeEnv {
  traffic: CarTraffic;
  city: City;
  cars: TrafficCar[];
  player: MotorcadePlayer;
  isOnTramTrack: (x: number, y: number) => boolean;
  shut: (road: Road) => boolean;
  roads: () => Road[];
  /** можно ли сейчас вызвать кортеж */
  ok: () => boolean;
  say: (message: string) => void;
  siren: (car: TrafficCar | null, distance: number) => void;
}

interface Motorcade {
  convoy: TrafficCar[];
  elapsed: number;
  /** сколько секунд стоит первая машина */
  stuck: number;
}

/** кортеж: выбор маршрута, появление, уступание дороги */
export function createMotorcade(env: MotorcadeEnv) {
  const { traffic, city, cars, player, isOnTramTrack } = env;
  const roadChoice = createRoadChoice({ traffic, city, isRoadShut: env.shut, isOnTramTrack });
  const planRoute = createRoutePlanner({ traffic, player, nearbyRoads: env.roads, roadChoice });
  const launchConvoy = createLaunch({ traffic, cars, player, isOnTramTrack, arcHeadings: roadChoice.arcHeadings });
  const giveWayToConvoy = createGivingWay({ traffic, cars, player });
  const clearJams = createJamClearing({ traffic, cars, player });
  let countdown = MOTORCADE_FIRST_DELAY;
  let motorcade: Motorcade | null = null;
  let isAnnounced = 0;

  const removeConvoyCars = () => {
    for (let i = cars.length - 1; i >= 0; i--) {
      if (isInMotorcade(cars[i])) {
        traffic.kill(i);
      }
    }
  };

  const dismissMotorcade = () => {
    for (const car of cars) {
      if (car.sirenYield) {
        stopGivingWay(car);
      }
    }
    motorcade = null;
    env.siren(null, SILENT_DISTANCE);
    countdown = motorcadeIntervalRange[0] + random() * (motorcadeIntervalRange[1] - motorcadeIntervalRange[0]);
  };

  function startMotorcade(isFacingPlayer?: Flag, searchRadius = 170, leadDistance = MOTORCADE_LEAD_DISTANCE) {
    if (motorcade) {
      removeConvoyCars();
      dismissMotorcade();
    }
    const plan = planRoute(isFacingPlayer, searchRadius, leadDistance);
    if (!plan) {
      return false;
    }
    motorcade = {
      convoy: launchConvoy(plan, leadDistance),
      elapsed: 0,
      stuck: 0,
    };
    isAnnounced = 0;
    return true;
  }

  const waitForNext = (dt: number) => {
    if (!env.ok()) {
      return;
    }
    if ((countdown -= dt) < 0) {
      countdown = 30;
      if (vectorLength(player.x - 900, player.y + 500) < 4600 && traffic.warm) {
        startMotorcade();
      }
    }
  };

  /** сирена слышна от ближайшей машины; возвращает расстояние до неё */
  const soundSiren = (convoy: TrafficCar[]) => {
    let nearestDistance = SILENT_DISTANCE;
    let nearestCar = null;
    for (const car of convoy) {
      const distance = vectorLength(car.x - player.x, car.y - player.y);
      if (distance < nearestDistance) {
        nearestDistance = distance;
        nearestCar = car;
      }
    }
    env.siren(nearestCar, motorcade!.stuck > 8 ? SILENT_DISTANCE : nearestDistance);
    return nearestDistance;
  };

  const isOver = (convoy: TrafficCar[], leader: TrafficCar, nearestDistance: number) =>
    motorcade!.elapsed > 12 &&
    (nearestDistance > 470 ||
      (motorcade!.elapsed > 240 && nearestDistance > 200) ||
      (motorcade!.stuck > 40 && nearestDistance > 60 && convoy.every((car: TrafficCar) => isBehindPlayer(car, player))) ||
      ((leader.gone || (leader.end && leader.speed < 0.5)) && nearestDistance > 150));

  function stepMotorcade(dt: number) {
    if (!motorcade) {
      waitForNext(dt);
      return;
    }
    const convoy = (motorcade.convoy = motorcade.convoy.filter((car: TrafficCar) => cars.includes(car)));
    motorcade.elapsed += dt;
    if (!convoy.length) {
      dismissMotorcade();
      return;
    }
    const leader = convoy[0];
    giveWayToConvoy(convoy, motorcade.stuck, dt);
    motorcade.stuck = leader.speed < 0.8 ? motorcade.stuck + dt : 0;
    clearJams(convoy, dt);
    keepSpacing(convoy);
    const nearestDistance = soundSiren(convoy);
    if (nearestDistance < 75 && !isAnnounced) {
      isAnnounced = 1;
      env.say('Кортеж. Весь город подождёт');
    }
    if (isOver(convoy, leader, nearestDistance)) {
      removeConvoyCars();
      dismissMotorcade();
    }
  }

  return {
    start: startMotorcade,
    step: stepMotorcade,
    get on() {
      return motorcade && motorcade.convoy;
    },
    get wait() {
      return countdown;
    },
    set wait(seconds) {
      countdown = seconds;
    },
    lights: (uniform: Vector4) => {
      if (!motorcade || !motorcade.convoy.length) {
        uniform.set(0, 1000000, 0, 1000000);
        return;
      }
      const leader = motorcade.convoy[0];
      const tail = motorcade.convoy[motorcade.convoy.length - 1];
      uniform.set(leader.x, -leader.y, tail.x, -tail.y);
    },
  };
}

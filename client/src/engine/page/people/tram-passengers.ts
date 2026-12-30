import { vectorLength } from '../../shared/math/vector-length.ts';
import type { DrawProp } from '../../shared/geometry/prop-shape.ts';
import type { Flag } from '../../shared/math/scalar.ts';
import type { CrowdPerson } from './walkers/kit.ts';

export const TRAM_DOOR_Z = [-3.3, 1.9];

export const TRAM_DOOR_WIDTH = 1.2;

export function makeTramDoorLeaf<Model>(makeMesh: (draw: DrawProp) => Model) {
  const red = [0.25, 0.018, 0.016, 0.451];
  const cream = [0.58, 0.52, 0.39, 0.451];
  const dark = [0.05, 0.05, 0.055, 0.5];
  return makeMesh((mesh) => {
    const leafWidth = TRAM_DOOR_WIDTH / 2 - 0.01;
    mesh.box(0, 0.36, 0, 0.05, 0.92, leafWidth, red);
    mesh.box(0, 2.3, 0, 0.05, 0.2, leafWidth, cream);
    for (const side of [-1, 1]) {
      mesh.box(0, 1.28, side * (leafWidth / 2 - 0.045), 0.05, 1.02, 0.09, cream);
    }
    mesh.box(0, 1.28, 0, 0.06, 0.04, leafWidth, dark);
    mesh.box(-0.04, 1.05, 0.2, 0.03, 0.5, 0.03, dark);
  });
}

/** трамвай, каким его видят пассажиры */
export interface PassengerTram {
  x: number;
  y: number;
  z: number;
  speed: number;
  /** сколько ещё стоять на остановке, с */
  wait: number;
  /** до игрока, м */
  distance: number;
  /** середины вагонов: x, y, курс; нет, пока трамвай далеко */
  sections?: number[][] | null;
  pathDistance: number;
  stopDistance: number;
  stopSideDistance?: number;
  /** 1: на этой остановке не сажает */
  no?: Flag;
  colorSeed: number;
  isChizhik?: Flag;
  doorOpenness?: number;
  holdTime?: number;
  /** остановки, где люди уже расставлены ждать и выходить */
  boardingStop?: number;
  alightingStop?: number;
}

type PassengerState = 'wait' | 'go' | 'ride' | 'in' | 'off' | 'walk';

export interface TramPassenger extends CrowdPerson {
  z: number;
  tram: PassengerTram;
  tripState: PassengerState;
  /** сколько секунд в этом состоянии */
  elapsed: number;
  carIndex: number;
  doorZ: number;
  checkTimer: number;
  exitOffset?: number;
  exitPoint?: number[];
  doorYaw?: number;
  seatIndex?: number;
  /** пауза перед посадкой, с */
  w?: number;
  /** 1: дошёл до двери */
  g?: number;
  walkTime?: number;
  dir?: number;
  groundZ?: number;
  turnCount?: number;
}

interface TramEnvironment {
  trams: PassengerTram[] & { at: (tram: PassengerTram, distance: number) => number[] };
  /** трамвай, в котором едет игрок */
  ride: () => PassengerTram | null | undefined;
  isInsideBuilding: (x: number, y: number) => boolean;
  ground: (x: number, y: number, z: number) => number | null;
  player: { x: number; y: number; yaw: number };
  putDoor: (leaves: number[][]) => void;
}

export type TramPassengers = ReturnType<typeof createTramPassengers>;

/** пассажиры: ждут, садятся, едут, выходят; двери */
export function createTramPassengers(env: TramEnvironment) {
  const people: TramPassenger[] = [];
  const seats = [
    [0.34, -4.7],
    [-0.32, -2.2],
    [0.32, -1.1],
    [-0.32, 0.5],
    [0.34, 3.1],
    [-0.3, -5.3],
  ];
  const random = Math.random;
  const isNear = (tram: PassengerTram) => tram.distance < 150 && tram.sections;
  const carPoint = (tram: PassengerTram, carIndex: number, along: number, side: number) => {
    const [x, y, yaw] = tram.sections![carIndex];
    const sin = Math.sin(yaw);
    const cos = Math.cos(yaw);
    return [x + sin * along + cos * side, y + cos * along - sin * side, yaw];
  };
  const addPerson = (tram: PassengerTram, state: PassengerState, x: number, y: number, extra: Partial<TramPassenger>) => {
    const person: TramPassenger = {
      tram,
      tripState: state,
      x,
      y,
      z: 0,
      yaw: 0,
      speed: 0,
      heightScale: 0.92 + random() * 0.14,
      seed: random(),
      elapsed: 0,
      carIndex: (random() * 2) | 0,
      doorZ: TRAM_DOOR_Z[(random() * 2) | 0],
      checkTimer: 0,
      ...extra,
    };
    people.push(person);
    return person;
  };
  function stepPassengers(dt: number, shouldReset?: Flag) {
    if (shouldReset) {
      people.length = 0;
      return;
    }
    const riddenTram = env.ride();
    for (const tram of env.trams) {
      if (!tram.sections) {
        continue;
      }
      const isStopped = tram.wait > 1.5 && tram.speed < 0.06;
      tram.doorOpenness = Math.max(0, Math.min(1, (tram.doorOpenness || 0) + (isStopped ? dt / 0.9 : -dt / 0.9)));
      if (!(!isNear(tram) || people.length > 34)) {
        if (
          !tram.no &&
          tram.stopDistance - tram.pathDistance < 95 &&
          tram.stopDistance - tram.pathDistance > 8 &&
          tram.boardingStop !== tram.stopDistance
        ) {
          tram.boardingStop = tram.stopDistance;
          const waitingCount = (2 + random() * 4) | 0;
          for (let i = 0; i < waitingCount; i++) {
            const s = tram.stopDistance - 6.5 + (random() - 0.6) * 9;
            const point = env.trams.at(tram, s);
            const ahead = env.trams.at(tram, s + 1);
            const span = vectorLength(ahead[0] - point[0], ahead[1] - point[1]) || 1;
            const nx = (ahead[1] - point[1]) / span;
            const ny = -(ahead[0] - point[0]) / span;
            let offset = Math.max(3.2, Math.min(6.5, tram.stopSideDistance || 4)) + random() * 1.1;
            let px!: number;
            let py!: number;
            for (
              ;
              offset > 2.6 &&
              ((px = point[0] + nx * offset),
              (py = point[1] + ny * offset),
              !(!env.isInsideBuilding(px, py) && env.ground(px, py, tram.z + 2) !== null));
              offset -= 0.8
            ) {}
            if (!(offset <= 2.6)) {
              addPerson(tram, 'wait', px, py, {
                yaw: Math.atan2(-nx, -ny) + (random() - 0.5) * 1.4,
                exitOffset: offset,
              });
            }
          }
        }
        if (isStopped && tram.alightingStop !== tram.stopDistance) {
          tram.alightingStop = tram.stopDistance;
          tram.holdTime = 0;
          const alightCount = tram === riddenTram ? 0 : (1 + random() * 4) | 0;
          for (let i = 0; i < alightCount; i++) {
            addPerson(tram, 'in', 0, 0, {
              elapsed: -i * 0.8,
              exitOffset: Math.max(3.4, Math.min(7, tram.stopSideDistance || 4.5)) + random() * 1.5,
            });
          }
          if (tram === riddenTram) {
            for (const rider of people) {
              if (rider.tripState == 'ride' && random() < 0.5) {
                rider.tripState = 'in';
                rider.elapsed = -random() * 1.5;
                rider.exitOffset = 4 + random() * 2;
              }
            }
          }
        }
        if (
          tram.wait > 0 &&
          tram.wait < 1.7 &&
          (tram.holdTime || 0) < 9 &&
          people.some(
            (person) =>
              person.tram === tram &&
              ((person.tripState == 'go' && vectorLength(person.x - tram.x, person.y - tram.y) < 16) ||
                (person.tripState == 'in' && person.elapsed >= 0)),
          )
        ) {
          tram.wait = 1.7;
          tram.holdTime = (tram.holdTime || 0) + dt;
        }
      }
    }
    for (let i = people.length - 1; i >= 0; i--) {
      const person = people[i];
      const tram = person.tram;
      const isTramAlive = env.trams.includes(tram) && tram.sections;
      person.elapsed += dt;
      let target: number[] | undefined | null = null;
      if (person.tripState == 'wait') {
        person.speed = 0;
        if (isTramAlive) {
          if (tram.doorOpenness! > 0.9 && tram.boardingStop !== undefined && tram.wait > 0) {
            if (person.w === undefined) {
              person.w = 0.9 + random() * 1.6;
            }
            if ((person.w -= dt) < 0) {
              person.tripState = 'go';
              person.carIndex = tram === env.ride() ? 0 : person.carIndex;
            }
          } else if (person.elapsed > 60) {
            person.tripState = 'walk';
          }
        } else {
          person.tripState = 'walk';
        }
      } else if (person.tripState == 'go') {
        if (!isTramAlive || (tram.doorOpenness! < 0.3 && tram.wait <= 0)) {
          person.tripState = 'walk';
          continue;
        }
        const doorOutside = carPoint(tram, person.carIndex, person.doorZ, 1.9);
        const doorStep = carPoint(tram, person.carIndex, person.doorZ, 0.7);
        const doorInside = carPoint(tram, person.carIndex, person.doorZ, 0);
        const cos = Math.cos(doorInside[2]);
        const sin = Math.sin(doorInside[2]);
        const dx = person.x - doorInside[0];
        const dy = person.y - doorInside[1];
        const alongOffset = dx * sin + dy * cos;
        target =
          Math.abs(alongOffset) > 0.3 && person.g !== 1 ? [doorOutside[0], doorOutside[1]] : ((person.g = 1), [doorStep[0], doorStep[1]]);
        if (person.g && dx * cos - dy * sin < 0.95) {
          const seat =
            tram === env.ride() &&
            seats.findIndex((spot, seatIndex) => !people.some((other) => other.tripState == 'ride' && other.seatIndex == seatIndex));
          if (seat !== false && seat >= 0) {
            person.tripState = 'ride';
            person.seatIndex = seat;
          } else {
            people.splice(i, 1);
          }
          continue;
        }
      } else if (person.tripState == 'ride') {
        if (tram !== env.ride() || !isTramAlive) {
          people.splice(i, 1);
          continue;
        }
        const [seatSide, seatAlong] = seats[person.seatIndex!];
        const point = carPoint(tram, 0, seatAlong, seatSide);
        person.x = point[0];
        person.y = point[1];
        person.yaw = point[2] + (person.seed - 0.5) * 2.4;
        person.z = tram.z + 0.31;
        person.speed = 0;
        person.isHidden = vectorLength(person.x - env.player.x, person.y - env.player.y) < 0.5;
        continue;
      } else if (person.tripState == 'in') {
        if (!isTramAlive) {
          people.splice(i, 1);
          continue;
        }
        const doorway = carPoint(tram, (person.carIndex = tram === env.ride() ? 0 : person.carIndex), person.doorZ, 0.7);
        if (person.elapsed < 0 || tram.doorOpenness! < 0.8) {
          person.isHidden = person.seatIndex === undefined;
          if (!tram.wait || tram.wait <= 0) {
            people.splice(i, 1);
          } else if (!person.isHidden) {
            const [seatSide, seatAlong] = seats[person.seatIndex!];
            const point = carPoint(tram, 0, seatAlong, seatSide);
            person.x = point[0];
            person.y = point[1];
          }
          continue;
        }
        person.isHidden = 0;
        person.x = doorway[0];
        person.y = doorway[1];
        person.yaw = doorway[2] + Math.PI / 2;
        person.tripState = 'off';
        person.z = tram.z + 0.31;
        person.seatIndex = undefined;
        person.exitPoint = carPoint(tram, person.carIndex, person.doorZ, person.exitOffset!);
        person.doorYaw = doorway[2];
        continue;
      } else if (person.tripState == 'off') {
        target = person.exitPoint;
        if (vectorLength(target![0] - person.x, target![1] - person.y) < 0.4) {
          person.tripState = 'walk';
        }
      } else {
        if (person.walkTime === undefined) {
          person.walkTime = 0;
          person.dir = (person.doorYaw ?? person.yaw + Math.PI / 2) + (random() < 0.5 ? Math.PI : 0);
        }
        person.walkTime += dt;
        target = [person.x + Math.sin(person.dir!) * 3, person.y + Math.cos(person.dir!) * 3];
        const distance = vectorLength(person.x - env.player.x, person.y - env.player.y);
        const isInFront = (person.x - env.player.x) * Math.sin(env.player.yaw) + (person.y - env.player.y) * Math.cos(env.player.yaw) > 0;
        if (distance > 90 || (person.walkTime > 12 && !isInFront) || person.walkTime > 70) {
          people.splice(i, 1);
          continue;
        }
      }
      if (target) {
        const dx = target[0] - person.x;
        const dy = target[1] - person.y;
        const distance = vectorLength(dx, dy) || 1;
        person.speed += (1.15 + person.seed * 0.35 - person.speed) * Math.min(1, dt * 5);
        const step = Math.min(distance, person.speed * dt);
        const heading = Math.atan2(dx, dy);
        person.x += (dx / distance) * step;
        person.y += (dy / distance) * step;
        person.yaw += Math.atan2(Math.sin(heading - person.yaw), Math.cos(heading - person.yaw)) * Math.min(1, dt * 7);
      }
      if ((person.checkTimer -= dt) < 0) {
        person.checkTimer = 0.25;
        const ground = env.ground(person.x, person.y, (person.z || 0) + 1.6);
        person.groundZ = (ground ?? 0.15) - 0.17;
        if (
          person.tripState == 'walk' &&
          (ground === null || env.isInsideBuilding(person.x + Math.sin(person.dir || 0) * 1.2, person.y + Math.cos(person.dir || 0) * 1.2))
        ) {
          if ((person.turnCount = (person.turnCount || 0) + 1) > 3) {
            people.splice(i, 1);
            continue;
          }
          person.dir! += Math.PI * (person.turnCount & 1 ? 1 : 0.5);
        }
      }
      let groundZ = person.groundZ || 0;
      if (isTramAlive && (person.tripState == 'go' || person.tripState == 'off')) {
        const doorBase = carPoint(tram, person.carIndex, person.doorZ, 0);
        const sideways = (person.x - doorBase[0]) * Math.cos(doorBase[2]) - (person.y - doorBase[1]) * Math.sin(doorBase[2]);
        groundZ += (tram.z + 0.31 - groundZ) * Math.max(0, Math.min(1, (1.75 - sideways) / 0.6));
      }
      person.z += (groundZ - person.z) * Math.min(1, dt * 10);
    }
    const doorLeaves: number[][] = [];
    for (const tram of env.trams) {
      if (!tram.sections || tram.distance > 260 || (tram.isChizhik && !tram.doorOpenness)) {
        continue;
      }
      const openness = tram.doorOpenness || 0;
      const slide = openness * openness * (3 - 2 * openness) * (TRAM_DOOR_WIDTH / 2 - 0.04);
      for (let carIndex = 0; carIndex < 2; carIndex++) {
        for (const doorZ of TRAM_DOOR_Z) {
          for (const leafSide of [-1, 1]) {
            const point = carPoint(tram, carIndex, doorZ + leafSide * (TRAM_DOOR_WIDTH / 4 + slide), 1.295 + (slide > 0.01 ? 0.02 : 0));
            doorLeaves.push([point[0], point[1], tram.z + 0.06, (leafSide > 0 as unknown as undefined, point[2]), tram.colorSeed]);
          }
        }
      }
    }
    env.putDoor(doorLeaves);
  }
  return {
    people,
    step: stepPassengers,
  };
}

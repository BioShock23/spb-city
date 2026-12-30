import { gullCounts, pigeonCounts } from './bird-protos.ts';

/** карниз или парапет: начало x и y, направление, длина, высота, наружу x и y */
export type Ledge = number[];

export interface Bird {
  /** первая из трёх костей */
  firstBone: number;
  /** есть и в простом наборе */
  lite: boolean;
  /** чайка, а не голубь; такая же метка у стаи */
  g: boolean;
  isFlying: number;
  x: number;
  y: number;
  /** север города, не ось three */
  z: number;
  vx: number;
  vy: number;
  vz: number;
  /** курс в радианах */
  a: number;
  flightTime: number;
  takeoffDelay: number;
  flapPhase: number;
  wingOpen: number;
  roll: number;
  pitch: number;
  targetX: number;
  targetY: number;
  targetZ: number;
  targetHeading: number;
  seed: number;
  on: boolean;
  /** летит к месту посадки */
  go: number;
  /** куда удирать */
  awayX: number;
  awayZ: number;
  carCheckTimer: number;
  wallCheckTimer: number;
  flapStrength?: number;
}

export interface Flock {
  /** чайки */
  g: boolean;
  x: number;
  y: number;
  on: boolean;
  spawnTimer: number;
  ledge: Ledge | null;
  /** сидит на карнизе */
  perch: number;
  ledgeOffset: number;
  nextSoundAt: number;
  /** сколько ещё кружить */
  fly: number;
  orbitX: number;
  orbitY: number;
  /** в какую сторону кружит */
  dir: number;
  hasDestination: number;
  /** сколько ещё сидеть */
  rest: number;
}

/** все птицы: каждой достаются три подряд идущие кости, тушка и два крыла */
export const createBirds = (firstSlots: (number | undefined)[]): Bird[] => {
  const birds: Bird[] = [];
  for (const setIndex of [0, 1]) {
    for (let i = 0; i < pigeonCounts[setIndex] + gullCounts[setIndex]; i++) {
      birds.push({
        firstBone: firstSlots[setIndex]! + i * 3,
        lite: !setIndex,
        g: i >= pigeonCounts[setIndex],
        isFlying: 0,
        x: -0,
        y: -0,
        z: -0,
        vx: -0,
        vy: -0,
        vz: -0,
        a: -0,
        flightTime: -0,
        takeoffDelay: -0,
        flapPhase: Math.random() * 6,
        wingOpen: -0,
        roll: -0,
        pitch: -0,
        targetX: -0,
        targetY: -0,
        targetZ: -0,
        targetHeading: -0,
        seed: Math.random(),
        on: false,
        go: 0,
        awayX: -0,
        awayZ: -0,
        carCheckTimer: -0,
        wallCheckTimer: -0,
        flapStrength: undefined,
      });
    }
  }
  return birds;
};

/** две стаи: голуби и чайки */
export const createFlocks = (): Flock[] =>
  [false, true].map((isGull) => ({
    g: isGull,
    x: -0,
    y: -0,
    on: false,
    spawnTimer: -0,
    ledge: null,
    perch: 0,
    ledgeOffset: -0,
    nextSoundAt: -0,
    fly: -0,
    orbitX: -0,
    orbitY: -0,
    dir: 1,
    hasDestination: 0,
    rest: -0,
  }));

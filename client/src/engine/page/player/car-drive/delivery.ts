import type { PlayerMode } from '../placement.ts';

const NEAR = 60;
const LEAP = 25;
const RETRY_PAUSE = 0.4;
const MAX_ATTEMPTS = 6;

const { abs, cos, hypot, sin } = Math;

const HALF_LENGTH = 2.2;
const HALF_WIDTH = 0.95;
const REACH = 1.2;
const MAX_STEP = 1.5;

/** где игрок и чем занят */
export interface PlayerPlace {
  mode: PlayerMode;
  x: number;
  y: number;
}

/** стоит ли игрок у кузова так близко, что может сесть */
export function isBesideCar(car: { x: number; y: number; z: number; yaw: number }, { x, y, g }: { x: number; y: number; g: number }) {
  const [dx, dy, s, c] = [x - car.x, y - car.y, sin(car.yaw), cos(car.yaw)];
  const isOnSameLevel = abs(car.z + 0.15 - g) < MAX_STEP;
  return isOnSameLevel && abs(dx * s + dy * c) < HALF_LENGTH + REACH && abs(dx * c - dy * s) < HALF_WIDTH + REACH;
}

/**
 * Машина игрока всегда стоит где-то в городе. Ушёл пешком: она ждёт на месте.
 * Перенёсся по карте, вышел из метро, приземлился: она оказывается рядом.
 */
export function createCarDelivery({ getParkedCar, isReady, parkNear, onDelivered }: {
  getParkedCar: () => { x: number; y: number } | null;
  isReady: (place: PlayerPlace) => boolean;
  parkNear: (place: PlayerPlace) => boolean;
  onDelivered: () => void;
}) {
  let last: PlayerPlace | null = null;
  let attemptsLeft = 0;
  let pause = 0;

  const hasArrived = ({ mode, x, y }: PlayerPlace) => !last || last.mode !== mode || hypot(x - last.x, y - last.y) > LEAP;
  const isCarFar = ({ x, y }: PlayerPlace) => {
    const car = getParkedCar();
    return !car || hypot(car.x - x, car.y - y) > NEAR;
  };

  return (dt: number, place: PlayerPlace) => {
    if (place.mode === 'walk' && hasArrived(place)) {
      attemptsLeft = isCarFar(place) ? MAX_ATTEMPTS : 0;
      pause = 0;
    }
    last = place;
    pause -= dt;
    if (place.mode !== 'walk' || !attemptsLeft || pause > 0 || !isReady(place)) {
      return;
    }
    pause = RETRY_PAUSE;
    attemptsLeft--;
    if (parkNear(place)) {
      attemptsLeft = 0;
      onDelivered();
    }
  };
}

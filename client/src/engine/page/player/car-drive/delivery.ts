// @ts-nocheck
const NEAR = 60;
const LEAP = 25;
const RETRY_PAUSE = 0.4;
const MAX_ATTEMPTS = 6;

const { abs, cos, hypot, sin } = Math;

const HALF_LENGTH = 2.2;
const HALF_WIDTH = 0.95;
const REACH = 1.2;
const MAX_STEP = 1.5;

/** стоит ли игрок у кузова так близко, что может сесть */
export function isBesideCar(car, { x, y, g }) {
  const [dx, dy, s, c] = [x - car.x, y - car.y, sin(car.yaw), cos(car.yaw)];
  const isOnSameLevel = abs(car.z + 0.15 - g) < MAX_STEP;
  return isOnSameLevel && abs(dx * s + dy * c) < HALF_LENGTH + REACH && abs(dx * c - dy * s) < HALF_WIDTH + REACH;
}

/**
 * Машина игрока всегда стоит где-то в городе. Ушёл пешком: она ждёт на месте.
 * Перенёсся по карте, вышел из метро, приземлился: она оказывается рядом.
 */
export function createCarDelivery({ getParkedCar, isReady, parkNear, onDelivered }) {
  let last = null;
  let attemptsLeft = 0;
  let pause = 0;

  const hasArrived = ({ mode, x, y }) => !last || last.mode !== mode || hypot(x - last.x, y - last.y) > LEAP;
  const isCarFar = ({ x, y }) => {
    const car = getParkedCar();
    return !car || hypot(car.x - x, car.y - y) > NEAR;
  };

  return (dt: number, place) => {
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

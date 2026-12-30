import { isBesideCar } from './delivery.ts';
import type { StandingCar } from '../../traffic/cars/car-record.ts';
import type { PlayerCar } from '../car-drive.ts';

const CLEAR_PAUSE = 0.25;

export type GiftCar = ReturnType<typeof createGiftCar>;

/** Комендантский проспект, 23 к1: машина в подарок стоит перед фасадом. */
export const GIFT_PLACE = { x: -3494, y: 8365.5, z: 0, yaw: 2.6, colorSeed: 0.08 };

/**
 * Ещё одна машина в городе: стоит на своём месте, пока игрок в неё не сядет, дальше это его машина.
 * Если её сбили и бросили далеко, она снова оказывается на месте.
 */
export function createGiftCar({ car, still, player, clearParked, place = GIFT_PLACE }: {
  car: Pick<PlayerCar, 'parkedCar' | 'colorSeed'>;
  still: StandingCar[];
  player: { x: number; y: number; g: number };
  clearParked: (bodies: StandingCar[]) => void;
  place?: typeof GIFT_PLACE;
}) {
  let gift: StandingCar | null = null;
  let isTaken = false;
  let pause = 0;

  const isBeside = () => !isTaken && !!gift && still.includes(gift) && isBesideCar(gift, player);

  return {
    isBeside,
    /** делает её машиной игрока, прежняя пропадает */
    take() {
      if (!isBeside()) {
        return;
      }
      const previous = still.indexOf(car.parkedCar!);
      if (previous >= 0) {
        still.splice(previous, 1);
      }
      car.parkedCar = gift;
      car.colorSeed = gift!.colorSeed;
      isTaken = true;
    },
    step(dt: number) {
      if (isTaken) {
        return;
      }
      if (!gift || !still.includes(gift)) {
        gift = { ...place, kind: 9, lit: 0, on: 1 };
        still.push(gift);
      }
      pause -= dt;
      if (pause <= 0) {
        pause = CLEAR_PAUSE;
        clearParked([gift]);
      }
    },
  };
}

import { vectorLength } from '../../../shared/math/vector-length.js';
import { movingCars, streetTrafficState } from '../../traffic/street-traffic.js';
import { showToast } from '../../ui/hud.js';
import { currentSky, weather } from '../../weather/day-state.js';
import { boatModeState } from '../boat-mode.js';
import { flyVelocity, placementState, player } from '../placement.js';
import { soundPan } from './sound-pan.js';

/** четыре ближайшие машины ближе 70 метров */
const findNearCars = () => {
  const nearCars = movingCars
    .filter((car) => Math.abs(car.x - player.x) < 70 && Math.abs(car.y - player.y) < 70)
    .map((car) => ({
      distance: vectorLength(car.x - player.x, car.y - player.y),
      speed: car.speed,
      x: car.x,
      y: car.y,
    }))
    .filter((nearCar) => nearCar.distance < 70)
    .sort((carA, carB) => carA.distance - carB.distance)
    .slice(0, 4);
  for (const nearCar of nearCars) {
    nearCar.pan = soundPan(nearCar.x, nearCar.y);
  }
  return nearCars;
};

/** передаёт звуку города всё, что слышно игроку на улице */
export function updateStreetSound(citySound, soundLevels, dt) {
  const nearCars = findNearCars();
  const nearestTram = streetTrafficState.trams.filter((tram) => tram.sections).sort((tramA, tramB) => tramA.distance - tramB.distance)[0];
  citySound.update(
    {
      listenerHeight: player.eyeHeight,
      ...soundLevels,
      boat: placementState.playerMode == 'boat',
      speed:
        placementState.playerMode == 'boat'
          ? Math.abs(boatModeState.boatSpeed)
          : placementState.playerMode == 'fly'
            ? flyVelocity.length()
            : 0,
      cars: nearCars,
      tram:
        nearestTram && nearestTram.distance < 130
          ? {
              distance: nearestTram.in ? 7 : nearestTram.distance,
              speed: nearestTram.speed,
              pan: soundPan(nearestTram.x, nearestTram.y),
            }
          : null,
      winter: currentSky.win > 0.5,
      rain: player.eyeHeight < 400 ? weather.pour : 0,
      night: currentSky.night > 0.5,
      noon: () => {
        citySound.cannon(vectorLength(player.x + 60, player.y - 1080));
        showToast('Полуденный выстрел с Нарышкина бастиона');
      },
    },
    dt,
  );
}

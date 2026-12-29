import { vectorLength } from '../../../shared/math/vector-length.js';
import { movingCars, streetTrafficState } from '../../traffic/street-traffic.js';
import { showToast } from '../../ui/hud.js';
import { currentSky, weather } from '../../weather/day-state.js';
import { boatModeState } from '../boat-mode.js';
import { flyVelocity, placementState, player } from '../placement.js';
import { vehicleModesState } from '../vehicle-modes.js';
import { soundPan } from './sound-pan.js';

/** четыре ближайшие машины ближе 70 метров: d расстояние, v скорость, p сторона */
const findNearCars = () => {
  const nearCars = movingCars
    .filter((car) => Math.abs(car.x - player.x) < 70 && Math.abs(car.y - player.y) < 70)
    .map((car) => ({
      d: vectorLength(car.x - player.x, car.y - player.y),
      v: car.v,
      x: car.x,
      y: car.y,
    }))
    .filter((nearCar) => nearCar.d < 70)
    .sort((carA, carB) => carA.d - carB.d)
    .slice(0, 4);
  for (const nearCar of nearCars) {
    nearCar.p = soundPan(nearCar.x, nearCar.y);
  }
  return nearCars;
};

/** передаёт звуку города всё, что слышно игроку на улице */
export function updateStreetSound(citySound, soundLevels, dt) {
  const nearCars = findNearCars();
  const nearestTram = streetTrafficState.trams.filter((tram) => tram.sec).sort((tramA, tramB) => tramA.d - tramB.d)[0];
  citySound.update(
    {
      h: player.y3,
      ...soundLevels,
      boat: placementState.playerMode == 'boat',
      speed:
        placementState.playerMode == 'boat'
          ? Math.abs(boatModeState.boatSpeed)
          : placementState.playerMode == 'wing'
            ? vehicleModesState.paraglider.v * 1.5
            : placementState.playerMode == 'fly'
              ? flyVelocity.length()
              : 0,
      cars: nearCars,
      tram:
        nearestTram && nearestTram.d < 130
          ? {
              d: nearestTram.in ? 7 : nearestTram.d,
              v: nearestTram.v,
              p: soundPan(nearestTram.x, nearestTram.y),
            }
          : null,
      winter: currentSky.win > 0.5,
      rain: player.y3 < 400 ? weather.pour : 0,
      night: currentSky.night > 0.5,
      noon: () => {
        citySound.cannon(vectorLength(player.x + 60, player.y - 1080));
        showToast('Полуденный выстрел с Нарышкина бастиона');
      },
    },
    dt,
  );
}

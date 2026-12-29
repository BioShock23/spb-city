import { vectorLength } from '../../../shared/math/vector-length.js';
import { CITY_MIN_X, CITY_MIN_Y, TILE_COLUMNS, TILE_ROWS, TILE_SIZE } from '../../../shared/city/grid.js';
import { timeOfDayPresets } from '../../render/time-of-day.js';
import { VIEWPOINTS } from '../../tour/viewpoints.js';
import { queryElement } from '../../boot/page-context.js';
import { dayStateState, setTimeOfDay, snapSky } from '../../weather/day-state.js';
import { enterCity, enterCityState, isContextLost, saveResumeState } from '../../boot/enter-city.js';
import { jumpWhenReady, placePlayer, placementState, player, setPlayerMode } from '../../player/placement.js';
import { streetNameAt } from '../../city/ground-height.js';
import { isMapOpen } from '../city-map.js';
import { trailerSessionState } from '../../cinema/trailer-session.js';
import { photoSessionState } from '../../photo/photo-session.js';
import { cityTour } from '../../tour/city-tour.js';

const isFiniteNumber = (candidate) => typeof candidate == 'number' && isFinite(candidate);

/** можно ли вернуть игрока на место: оно внутри города и не у точки начала */
export const canReturnTo = (lastWalk) =>
  lastWalk &&
  isFiniteNumber(lastWalk.x) &&
  isFiniteNumber(lastWalk.y) &&
  lastWalk.x > CITY_MIN_X &&
  lastWalk.y > CITY_MIN_Y &&
  lastWalk.x < CITY_MIN_X + TILE_COLUMNS * TILE_SIZE &&
  lastWalk.y < CITY_MIN_Y + TILE_ROWS * TILE_SIZE &&
  vectorLength(lastWalk.x - VIEWPOINTS[0][1], lastWalk.y - VIEWPOINTS[0][2]) > 150;

/** кнопка возврата на прошлое место и запись места раз в четыре секунды */
export function setupSavedWalk() {
  let lastWalk = null;
  try {
    lastWalk = JSON.parse(localStorage.getItem('spbp'));
  } catch {}
  if (canReturnTo(lastWalk)) {
    if (!isFiniteNumber(lastWalk.a)) {
      lastWalk.a = 0;
    }
    if (typeof lastWalk.n != 'string') {
      lastWalk.n = '';
    }
    if (!Object.hasOwn(timeOfDayPresets, lastWalk.t)) {
      lastWalk.t = 'day';
    }
    const returnButton = queryElement('#gr');
    returnButton.hidden = false;
    returnButton.textContent = lastWalk.n ? 'Вернуться: ' + lastWalk.n : 'Вернуться на место';
    enterCityState.savedPlace = lastWalk;
    returnButton.onclick = () => {
      enterCity();
      jumpWhenReady(lastWalk.x, lastWalk.y, () => {
        if (timeOfDayPresets[lastWalk.t]) {
          setTimeOfDay(lastWalk.t);
          snapSky();
        }
        placePlayer(lastWalk.x, lastWalk.y, lastWalk.a);
        setPlayerMode('walk');
      });
    };
  }
  setInterval(() => {
    if (!isContextLost) {
      saveResumeState();
    }
    if (!(
      !placementState.hasEntered ||
      cityTour ||
      (trailerSessionState.trailer && trailerSessionState.trailer.on) ||
      (photoSessionState.photoMode && photoSessionState.photoMode.on) ||
      placementState.playerMode == 'intro' ||
      isMapOpen
    )) {
      try {
        localStorage.setItem(
          'spbp',
          JSON.stringify({
            x: Math.round(player.x),
            y: Math.round(player.y),
            a: Math.round(player.yaw * 57.2958),
            t: dayStateState.timeOfDayKey,
            n: streetNameAt(player.x, player.y, 90) || '',
          }),
        );
      } catch {}
    }
  }, 4000);
}

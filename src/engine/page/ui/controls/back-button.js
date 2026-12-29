import { queryElement } from '../../boot/page-context.js';
import { enterCityState } from '../../boot/enter-city.js';
import { qualityLevelState } from '../../boot/quality-level.js';
import { placementState } from '../../player/placement.js';
import { showToast } from '../hud.js';
import { isMapOpen, toggleCityMap } from '../city-map.js';
import { stopTrailer, trailerSessionState } from '../../cinema/trailer-session.js';
import { photoSessionState } from '../../photo/photo-session.js';
import { cityTour, stopTour } from '../../tour/city-tour.js';

/** кнопка назад на телефоне закрывает открытое, а выходит только со второго раза */
export function setupBackButton() {
  let exitTimer = 0;
  const trapBackButton = () => {
    exitTimer = 0;
    try {
      history.pushState(
        {
          spb: 1,
        },
        '',
      );
    } catch {}
  };
  enterCityState.armBackButton = () => {
    enterCityState.armBackButton = null;
    trapBackButton();
  };
  addEventListener('popstate', () => {
    if (!placementState.hasEntered) {
      return;
    }
    const topPanel = queryElement('#top');
    if (trailerSessionState.trailer && trailerSessionState.trailer.on) {
      stopTrailer();
    } else if (photoSessionState.photoMode && photoSessionState.photoMode.on) {
      photoSessionState.photoMode.close();
    } else if (cityTour) {
      stopTour(1);
    } else if (isMapOpen) {
      toggleCityMap(false);
    } else if (!qualityLevelState.graphicsPanel.esc()) {
      if (topPanel.classList.contains('m')) {
        topPanel.classList.remove('m');
      } else if (queryElement('#res').classList.contains('on')) {
        queryElement('#res').classList.remove('on');
        queryElement('#q').blur();
      } else {
        showToast('Ещё раз «назад» — выйти из города', 3000);
        clearTimeout(exitTimer);
        exitTimer = setTimeout(trapBackButton, 3000);
        return;
      }
    }
    trapBackButton();
  });
}

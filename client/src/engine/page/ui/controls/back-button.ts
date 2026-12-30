import { queryElement } from '../../boot/page-context.ts';
import { enterCityState } from '../../boot/enter-city.ts';
import { qualityLevelState } from '../../boot/quality-level.ts';
import { placementState } from '../../player/placement.ts';
import { showToast } from '../hud.ts';
import { isMapOpen, toggleCityMap } from '../city-map.ts';

/** кнопка назад на телефоне закрывает открытое, а выходит только со второго раза */
export function setupBackButton() {
  let exitTimer: number | ReturnType<typeof setTimeout> = 0;
  const trapBackButton = () => {
    exitTimer = 0;
    try {
      history.pushState(
        {
          isBackTrap: 1,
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
    if (isMapOpen) {
      toggleCityMap(false);
    } else if (!qualityLevelState.graphicsPanel!.handleEscape()) {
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

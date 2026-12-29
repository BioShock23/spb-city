// @ts-nocheck
import { hooks } from '../../../../game.ts';
import { initHideButtonsToggle } from '../hide-buttons.ts';
import { VIEWPOINTS } from '../../city/viewpoints.ts';
import { queryElement } from '../../boot/page-context.ts';
import { setRain, setTimeOfDay, setWeather } from '../../weather/day-state.ts';
import { isMobile } from '../../render/webgl-renderer.ts';
import { enterCity, enterCityState } from '../../boot/enter-city.ts';
import { qualityLevelState } from '../../boot/quality-level.ts';
import { startMotorcade } from '../../traffic/street-traffic.ts';
import { goToNearestFind, placementState, requestMode } from '../../player/placement.ts';
import { togglePalaceBridge } from '../../city/ground-height.ts';
import { floodState, toggleFlood } from '../../water/flood.ts';
import { returnCarToRoad } from '../../player/vehicle-modes.ts';
import { citySound } from '../../player/surroundings.ts';
import { doNearbyAction } from '../../player/tram-mode.ts';
import { enterMetro, metroModeState } from '../../player/metro-mode.ts';
import { toggleCityMap } from '../city-map.ts';
import { startScarletSails, toggleFireworks } from '../../places/river-festival.ts';

/** кнопки действий рядом с игроком, настроек, погоды и звука */
export function setupActionButtons(openResult) {
  queryElement('#metro').onclick = () => metroModeState.metroNearby && enterMetro(metroModeState.metroNearby);
  queryElement('#edge').onclick = (clickEvent) => {
    clickEvent.currentTarget.blur();
    openResult({
      title: VIEWPOINTS[0][0],
      viewpoint: VIEWPOINTS[0],
    });
  };
  queryElement('#road').onclick = (clickEvent) => {
    clickEvent.currentTarget.blur();
    returnCarToRoad();
  };
  queryElement('#tram').onclick = (clickEvent) => {
    clickEvent.currentTarget.blur();
    doNearbyAction();
  };
  if (matchMedia('(pointer:coarse) and (max-width:380px)').matches) {
    queryElement('#q').placeholder = 'Адрес';
  }
  enterCityState.startHideButtons = isMobile && initHideButtonsToggle();
  queryElement('#bq').onclick = queryElement('#bset').onclick = (clickEvent) => {
    clickEvent.currentTarget.blur();
    qualityLevelState.graphicsPanel.open();
  };
  document.querySelectorAll('[data-w]').forEach(
    (weatherButton) =>
      (weatherButton.onclick = () => {
        if (floodState.isFlooding) {
          toggleFlood(false);
        }
        setWeather(weatherButton.dataset.w);
      }),
  );
  queryElement('#bsail').onclick = startScarletSails;
  queryElement('#bconv').onclick = startMotorcade;
  queryElement('#bfind').onclick = goToNearestFind;
  queryElement('#bsnd').onclick = (clickEvent) => {
    enterCity();
    clickEvent.currentTarget.classList.toggle('on', citySound.toggle());
    clickEvent.currentTarget.blur();
  };
}

/** кнопки меню: режимы, время суток, погода, карта */
export function setupMenuButtons() {
  document.querySelectorAll('[data-m]').forEach(
    (modeButton) =>
      (modeButton.onclick = () => {
        enterCity();

        requestMode(modeButton.dataset.m);
        modeButton.blur();
      }),
  );
  document.querySelectorAll('[data-t]').forEach(
    (timeButton) =>
      (timeButton.onclick = () => {
        setTimeOfDay(timeButton.dataset.t);
        timeButton.blur();
      }),
  );
  queryElement('#bfl').onclick = (clickEvent) => {
    clickEvent.currentTarget.blur();
    enterCity();

    toggleFlood();
  };
  document.querySelectorAll('[data-w]').forEach(
    (weatherButton) =>
      (weatherButton.onclick = () => {
        setWeather(weatherButton.dataset.w);
        weatherButton.blur();
      }),
  );
  queryElement('#brain').onclick = (clickEvent) => {
    setRain();
    clickEvent.currentTarget.blur();
  };
  queryElement('#bmap').onclick = (clickEvent) => {
    toggleCityMap();
    clickEvent.currentTarget.blur();
  };
  queryElement('#bbr').onclick = (clickEvent) => {
    togglePalaceBridge();
    clickEvent.currentTarget.blur();
  };
  queryElement('#bfw').onclick = (clickEvent) => {
    toggleFireworks();
    clickEvent.currentTarget.blur();
  };
  queryElement('#mclose').onclick = () => toggleCityMap(false);
}

/** открытие карты по миникарте, раскрытие и закрытие меню */
export function setupPanelButtons(gameCanvas) {
  if (matchMedia('(pointer:coarse)').matches) {
    queryElement('#mhint').textContent = 'Нажми, чтобы перенестись. Двумя пальцами приближай';
  }
  if (!hooks.allows('jump')) {
    queryElement('#mhint').textContent = matchMedia('(pointer:coarse)').matches ? 'Двумя пальцами приближай' : 'Колесо приближает';
  }
  queryElement('#mini').onclick = () => {
    if (placementState.hasEntered) {
      toggleCityMap(true);
    }
  };
  {
    let pointerLockCount = 0;
    document.addEventListener('pointerlockchange', () => {
      if (document.pointerLockElement && !pointerLockCount++) {
        0;
      }
    });
  }
  for (const panelSelector of ['#mm', '#ma']) {
    queryElement(panelSelector).addEventListener('click', (clickEvent) => {
      if (clickEvent.target.closest('button')) {
        queryElement('#top').classList.remove('m');
      }
    });
  }
  queryElement('#bmenu').onclick = () => {
    if (queryElement('#top').classList.toggle('m')) {
      for (const activeButton of document.querySelectorAll('#mt .mp .on,#mw .mp .on,#mm .on')) {
        const buttonRow = activeButton.parentNode;
        buttonRow.scrollLeft = activeButton.offsetLeft - (buttonRow.clientWidth - activeButton.offsetWidth) / 2;
      }
    }
  };
  gameCanvas.addEventListener('pointerdown', () => queryElement('#top').classList.remove('m'));
}

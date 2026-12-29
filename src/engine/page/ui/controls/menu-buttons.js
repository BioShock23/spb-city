import { initHideButtonsToggle } from '../hide-buttons.js';
import { VIEWPOINTS } from '../../tour/viewpoints.js';
import { queryElement } from '../../boot/page-context.js';
import { setRain, setTimeOfDay, setWeather } from '../../weather/day-state.js';
import { isMobile } from '../../render/webgl-renderer.js';
import { enterCity, enterCityState } from '../../boot/enter-city.js';
import { qualityLevelState } from '../../boot/quality-level.js';
import { startMotorcade } from '../../traffic/street-traffic.js';
import { goToNearestFind, placementState, requestMode } from '../../player/placement.js';
import { togglePalaceBridge } from '../../city/ground-height.js';
import { floodState, toggleFlood } from '../../water/flood.js';
import { returnCarToRoad } from '../../player/vehicle-modes.js';
import { citySound } from '../../player/surroundings.js';
import { doNearbyAction } from '../../player/tram-mode.js';
import { enterMetro, metroModeState } from '../../player/metro-mode.js';
import { toggleCityMap } from '../city-map.js';
import { startTrailer, stopTrailer, trailerSessionState, videoRecorder } from '../../cinema/trailer-session.js';
import { openPhotoMode } from '../../photo/photo-session.js';
import { cityTour, stopTour, toggleTour } from '../../tour/city-tour.js';
import { startScarletSails, toggleFireworks } from '../../places/river-festival.js';

/** кнопки действий рядом с игроком, настроек, погоды и звука */
export function setupActionButtons(openResult) {
  queryElement('#metro').onclick = () => metroModeState.metroNearby && enterMetro(metroModeState.metroNearby);
  queryElement('#edge').onclick = (clickEvent) => {
    clickEvent.currentTarget.blur();
    openResult({
      t: VIEWPOINTS[0][0],
      p: VIEWPOINTS[0],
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

/** кнопки меню: режимы, время суток, съёмка, экскурсия, погода, карта */
export function setupMenuButtons() {
  document.querySelectorAll('[data-m]').forEach(
    (modeButton) =>
      (modeButton.onclick = () => {
        enterCity();
        if (cityTour) {
          stopTour(1);
        }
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
  queryElement('#bph').onclick = (clickEvent) => {
    clickEvent.currentTarget.blur();
    enterCity();
    openPhotoMode();
  };
  queryElement('#btour').onclick = (clickEvent) => {
    clickEvent.currentTarget.blur();
    toggleTour();
  };
  queryElement('#gt').onclick = () => toggleTour();
  queryElement('#gk').onclick = startTrailer;
  queryElement('#bkino').onclick = (clickEvent) => {
    clickEvent.currentTarget.blur();
    startTrailer();
  };
  queryElement('#cv1').onclick = (clickEvent) => {
    clickEvent.stopPropagation();
    trailerSessionState.trailer.film(false);
  };
  queryElement('#cv2').onclick = (clickEvent) => {
    clickEvent.stopPropagation();
    trailerSessionState.trailer.film(true);
  };
  if (!videoRecorder.can()) {
    queryElement('#cvv').style.display = 'none';
  }
  queryElement('#cag').onclick = (clickEvent) => {
    clickEvent.stopPropagation();
    trailerSessionState.trailer.again();
  };
  queryElement('#cst').onclick = (clickEvent) => {
    clickEvent.stopPropagation();
    stopTrailer();
  };
  queryElement('#bfl').onclick = (clickEvent) => {
    clickEvent.currentTarget.blur();
    enterCity();
    if (cityTour) {
      stopTour(1);
    }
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
    if (cityTour) {
      stopTour(1);
    }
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
  queryElement('#mini').onclick = () => {
    if (placementState.hasEntered && !cityTour) {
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

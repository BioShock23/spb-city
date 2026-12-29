import { hooks } from '../../../game.js';
import { vectorLength } from '../../shared/math/vector-length.js';
import { initHideButtonsToggle } from './hide-buttons.js';
import { CITY_MIN_X, CITY_MIN_Y, TILE_COLUMNS, TILE_ROWS, TILE_SIZE } from '../../shared/city/grid.js';
import { timeOfDayPresets } from '../render/time-of-day.js';
import { gs, renderPixelRatio, setSetting } from './graphics-settings.js';
import { createLookStick } from './look-stick.js';
import { createGraphicsPanel } from './graphics-panel.js';
import { VIEWPOINTS } from '../tour/viewpoints.js';
import { queryElement } from '../boot/page-context.js';
import { dayStateState, setRain, setTimeOfDay, setWeather, snapSky } from '../weather/day-state.js';
import { isMobile, renderer, resizeRender } from '../render/webgl-renderer.js';
import { enterCity, enterCityState, isContextLost, saveResumeState } from '../boot/enter-city.js';
import { applySettingChange, chooseQuality, frameCounters, qualityLevelState, requestedQuality } from '../boot/quality-level.js';
import { startMotorcade } from '../traffic/street-traffic.js';
import {
  cancelJump,
  goToBuilding,
  goToNearestFind,
  goToPlace,
  jumpWhenReady,
  placePlayer,
  placementState,
  player,
  requestMode,
  setPlayerMode,
} from '../player/placement.js';
import { streetNameAt, togglePalaceBridge } from '../city/ground-height.js';
import { floodState, toggleFlood } from '../water/flood.js';
import { roofModeState } from '../player/roof-mode.js';
import { carState, enterCar, isCarEnabled, playerCar, returnCarToRoad } from '../player/vehicle-modes.js';
import { movementState } from '../player/movement.js';
import { showToast, toggleHud, updateHud } from './hud.js';
import { citySound } from '../player/surroundings.js';
import { landmarkLabelsState } from './landmark-labels.js';
import { doNearbyAction, riddenTram, tramModeState } from '../player/tram-mode.js';
import { enterMetro, metroModeState, rideToStation } from '../player/metro-mode.js';
import { cityMapState, drawCityMap, isMapOpen, mapPins, mapPixelsPerMeter, toggleCityMap } from './city-map.js';
import { searchPlaces } from './place-search.js';
import { startTrailer, stopTrailer, trailerSessionState, videoRecorder } from '../cinema/trailer-session.js';
import { openPhotoMode, photoSessionState, stepSnapshotShot } from '../photo/photo-session.js';
import { cityTour, goToTourStop, stopTour, toggleTour } from '../tour/city-tour.js';
import { startScarletSails, toggleFireworks } from '../places/river-festival.js';
import { clamp } from '../../shared/math/scalar.js';

export const joystick = {
  x: 0,
  y: 0,
  ok: {},
};

const heldPointers = {
  n: new Map(),
};

export let lookStick = null;

/** подписки кнопок, поиска, джойстика, мыши, клавиш, карты и кнопки назад */
export function setupControls() {
  qualityLevelState.graphicsPanel = createGraphicsPanel({
    touch: isMobile,
    lq: () => requestedQuality,
    auto: () => qualityLevelState.frameGovernor.on,
    level: (level) => {
      chooseQuality(level);
      updateHud();
    },
    set: (settingKey, settingValue) => {
      setSetting(settingKey, settingValue, requestedQuality);
      if (settingKey == 'res') {
        qualityLevelState.resolutionScale = 1;
        qualityLevelState.economyLevel = 0;
        qualityLevelState.frameGovernor.reset();
      }
      applySettingChange(settingKey);
    },
    apply: applySettingChange,
    dpr: () => devicePixelRatio || 1,
    val: (settingKey) => (settingKey == 'res' ? renderPixelRatio() : gs[settingKey]),
    hide: () => {
      toggleHud(false);
      showToast.t2 = 1;
    },
    watch: (isWatching) => {
      qualityLevelState.isWatchingStats = isWatching;
      renderer.info.autoReset = !isWatching;
    },
    stat: () => frameCounters,
  });
  const resultList = queryElement('#res');
  const searchInput = queryElement('#q');
  let searchResults = [];
  const closeSearch = () => {
    resultList.classList.remove('on');
    searchInput.blur();
  };
  const openResult = (option) => {
    if (option) {
      closeSearch();
      if (cityTour) {
        stopTour(1);
      }
      searchInput.value = '';
      if (option.f) {
        option.f();
        return;
      }
      if (option.m) {
        enterCity();
        return rideToStation(option.m);
      }
      if (option.p) {
        cancelJump();
        placementState.playerMode = 'walk';
        placePlayer(option.p[1], option.p[2], option.p[3]);
      } else {
        goToBuilding(option.b);
      }
      showToast(option.t);
      enterCity();
    }
  };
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
  const refreshResults = () => {
    searchResults = searchPlaces(searchInput.value);
    resultList.innerHTML = '';
    if (!searchResults.length) {
      resultList.innerHTML = '<i>Такого адреса на карте нет</i>';
    }
    searchResults.forEach((option, unusedIndex) => {
      const resultButton = document.createElement('button');
      resultButton.textContent = option.t;
      resultButton.onmousedown = (pressEvent) => {
        pressEvent.preventDefault();
        openResult(option);
      };
      resultList.append(resultButton);
    });
    resultList.classList.add('on');
  };
  searchInput.oninput = refreshResults;
  searchInput.onfocus = () => {
    placementState.pressedKeys = {};
    refreshResults();
  };
  searchInput.onblur = () => setTimeout(() => resultList.classList.remove('on'), 150);
  searchInput.onkeydown = (keyEvent) => {
    keyEvent.stopPropagation();
    if (keyEvent.key == 'Enter') {
      openResult(searchResults[0]);
    }
    if (keyEvent.key == 'Escape') {
      closeSearch();
    }
  };
  for (const [buttonSelector, keyCode] of [
    ['#jump', 'Space'],
    ['#down', 'Down'],
    ['#gas', 'Gas'],
    ['#brk', 'Brk'],
    ['#hrn', 'Horn'],
    ['#hbr', 'Space'],
  ]) {
    const holdButton = queryElement(buttonSelector);
    const releaseButton = () => {
      setTimeout(
        () => {
          if (!isPressed) {
            delete placementState.pressedKeys[keyCode];
          }
        },
        Math.max(0, pressedAt + 160 - performance.now()),
      );
      isPressed = 0;
    };
    let isPressed = 0;
    let pressedAt = 0;
    holdButton.addEventListener('pointerdown', (pointerEvent) => {
      pointerEvent.preventDefault();
      enterCity();
      placementState.pressedKeys[keyCode] = 1;
      heldPointers[keyCode] = pointerEvent.pointerId;
      isPressed = 1;
      pressedAt = performance.now();
      try {
        holdButton.setPointerCapture(pointerEvent.pointerId);
      } catch {}
    });
    holdButton.addEventListener('pointerup', releaseButton);
    holdButton.addEventListener('pointercancel', releaseButton);
    holdButton.oncontextmenu = (menuEvent) => menuEvent.preventDefault();
  }
  {
    const throwButton = queryElement('#thr');
    throwButton.addEventListener('pointerdown', (pointerEvent) => {
      pointerEvent.preventDefault();
      enterCity();
      if (movementState.throwing) {
        movementState.throwing.toss();
      }
    });
    throwButton.oncontextmenu = (menuEvent) => menuEvent.preventDefault();
  }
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
  const joystickElement = queryElement('#joy');
  const knobElement = joystickElement.firstElementChild;
  const getJoystickCenter = () => {
    const bounds = joystickElement.getBoundingClientRect();
    return [bounds.left + bounds.width / 2, bounds.top + bounds.height / 2];
  };
  const grabJoystick = (pointerEvent) => {
    if (!joystickElement.classList.contains('on')) {
      return false;
    }
    const center = getJoystickCenter();
    if (vectorLength(pointerEvent.clientX - center[0], pointerEvent.clientY - center[1]) < 76) {
      joystick.ox = center[0];
      joystick.oy = center[1];
      return true;
    }
    if (pointerEvent.clientX > innerWidth * 0.45 || pointerEvent.clientY < innerHeight * 0.5) {
      return false;
    }
    joystick.ox = pointerEvent.clientX;
    joystick.oy = pointerEvent.clientY;
    joystickElement.style.transform = `translate(${pointerEvent.clientX - center[0]}px,${pointerEvent.clientY - center[1]}px)`;
    return true;
  };
  const moveJoystick = (pointerEvent) => {
    const dx = pointerEvent.clientX - joystick.ox;
    const dy = pointerEvent.clientY - joystick.oy;
    const pullLength = vectorLength(dx, dy);
    const knobRadius = 46;
    const pullScale = pullLength < 7 ? 0 : Math.min(1, pullLength / knobRadius) / pullLength;
    joystick.x = dx * pullScale;
    joystick.y = -dy * pullScale;
    joystick.run = pullLength > knobRadius * 1.45;
    const knobScale = Math.min(1, knobRadius / (pullLength || 1));
    knobElement.style.transform = `translate(${dx * knobScale}px,${dy * knobScale}px)`;
    joystickElement.classList.toggle('run', joystick.run);
    if (pullScale) {
      joystick.t = joystick.t || performance.now();
    }
  };
  const releaseJoystick = () => {
    joystick.id = null;
    joystick.x = joystick.y = 0;
    joystick.run = false;
    joystick.t = 0;
    joystickElement.style.transform = knobElement.style.transform = '';
    joystickElement.classList.remove('run');
  };
  const gameCanvas = queryElement('#c');
  let lookDrag = null;
  const turnView = (dx, dy, sensitivity = 0.0021) => {
    sensitivity *= gs.sens * hooks.player.lookSpeed();
    carState.look = 0;
    player.yaw += dx * sensitivity;
    player.pitch = clamp(player.pitch - dy * sensitivity, -1.5, 1.5);
  };
  lookStick = createLookStick(queryElement('#eye'), turnView);
  hooks.offerLook(lookStick.drag);
  gameCanvas.addEventListener('pointerdown', (pointerEvent) => {
    if (trailerSessionState.trailer && trailerSessionState.trailer.on) {
      return stopTrailer();
    }
    if (photoSessionState.photoMode && photoSessionState.photoMode.on) {
      return photoSessionState.photoMode.down(pointerEvent);
    }
    if (placementState.playerMode != 'intro') {
      if (!placementState.isHudVisible && pointerEvent.pointerType != 'mouse') {
        toggleHud(true);
      }
      if (cityTour) {
        if (cityTour.go == null) {
          stopTour(1);
        }
        return;
      }
      if (pointerEvent.pointerType == 'mouse') {
        if (document.pointerLockElement && pointerEvent.button == 0 && movementState.throwing) {
          movementState.throwing.toss();
        }
        if (!document.pointerLockElement && gameCanvas.requestPointerLock) {
          const lockRequest = gameCanvas.requestPointerLock();
          if (lockRequest && lockRequest.catch) {
            lockRequest.catch(() => {});
          }
        }
        lookDrag = [pointerEvent.clientX, pointerEvent.clientY];
      } else if (grabJoystick(pointerEvent)) {
        if (joystick.id != null) {
          const previousCenter = [joystick.ox, joystick.oy];
          releaseJoystick();
          if (!grabJoystick(pointerEvent)) {
            [joystick.ox, joystick.oy] = previousCenter;
          }
        }
        joystick.id = pointerEvent.pointerId;
        moveJoystick(pointerEvent);
      } else if (!lookStick.at(pointerEvent)) {
        lookDrag = [pointerEvent.clientX, pointerEvent.clientY, pointerEvent.pointerId];
      }
    }
  });
  addEventListener('pointermove', (pointerEvent) => {
    if (photoSessionState.photoMode && photoSessionState.photoMode.on) {
      return photoSessionState.photoMode.move(pointerEvent);
    }
    if (document.pointerLockElement) {
      return turnView(pointerEvent.movementX, pointerEvent.movementY);
    }
    if (joystick.id === pointerEvent.pointerId) {
      moveJoystick(pointerEvent);
    } else if (lookStick.id === pointerEvent.pointerId) {
      lookStick.set(pointerEvent);
    } else if (lookDrag && (lookDrag[2] === undefined || lookDrag[2] == pointerEvent.pointerId)) {
      if (lookDrag[2] !== undefined) {
        lookStick.drag(pointerEvent.clientX - lookDrag[0], pointerEvent.clientY - lookDrag[1]);
      } else {
        turnView(lookDrag[0] - pointerEvent.clientX, lookDrag[1] - pointerEvent.clientY, 0.004);
      }
      lookDrag[0] = pointerEvent.clientX;
      lookDrag[1] = pointerEvent.clientY;
    }
  });
  gameCanvas.addEventListener(
    'wheel',
    (wheelEvent) => {
      if (photoSessionState.photoMode && photoSessionState.photoMode.on) {
        wheelEvent.preventDefault();
        photoSessionState.photoMode.wheel(wheelEvent);
      }
    },
    {
      passive: false,
    },
  );
  for (const eventName of ['pointerup', 'pointercancel']) {
    addEventListener(eventName, (pointerEvent) => {
      if (photoSessionState.photoMode && photoSessionState.photoMode.on) {
        photoSessionState.photoMode.up(pointerEvent);
      }
      if (joystick.id === pointerEvent.pointerId) {
        releaseJoystick();
      } else if (lookStick.id === pointerEvent.pointerId) {
        lookStick.off();
      } else if (!lookDrag || lookDrag[2] === undefined || lookDrag[2] == pointerEvent.pointerId) {
        lookDrag = null;
      }
    });
  }
  const releaseAllPointers = () => {
    releaseJoystick();
    lookStick.off();
    lookDrag = null;
    for (const keyCode of ['Space', 'Down', 'Gas', 'Brk', 'Horn']) {
      if (heldPointers[keyCode]) {
        delete placementState.pressedKeys[keyCode];
      }
    }
    heldPointers.n.clear();
  };
  addEventListener('blur', releaseAllPointers);
  document.addEventListener('visibilitychange', () => document.hidden && releaseAllPointers());
  addEventListener(
    'pointerdown',
    (pointerEvent) => {
      if (pointerEvent.pointerType != 'mouse') {
        heldPointers.n.set(pointerEvent.pointerId, [pointerEvent.clientX, pointerEvent.clientY]);
      }
    },
    true,
  );
  addEventListener(
    'pointermove',
    (pointerEvent) => {
      const pointerPosition = heldPointers.n.get(pointerEvent.pointerId);
      if (pointerPosition) {
        pointerPosition[0] = pointerEvent.clientX;
        pointerPosition[1] = pointerEvent.clientY;
      }
    },
    {
      capture: true,
      passive: true,
    },
  );
  for (const eventName of ['pointerup', 'pointercancel']) {
    addEventListener(eventName, (pointerEvent) => heldPointers.n.delete(pointerEvent.pointerId), true);
  }
  let activeTouches = null;
  let cleanupTimer = 0;
  const dropLostPointers = () => {
    const touchCount = activeTouches.length;
    if (heldPointers.n.size <= touchCount) {
      return;
    }
    const distanceToTouches = ([, pointerPosition]) =>
      Math.min(
        1000000000,
        ...Array.from(activeTouches, (touch) => vectorLength(touch.clientX - pointerPosition[0], touch.clientY - pointerPosition[1])),
      );
    const lostPointers = [...heldPointers.n]
      .map((pointerEntry) => [pointerEntry[0], distanceToTouches(pointerEntry)])
      .sort((entryA, entryB) => entryB[1] - entryA[1])
      .slice(0, heldPointers.n.size - touchCount);
    for (const [pointerId] of lostPointers) {
      heldPointers.n.delete(pointerId);
      if (joystick.id === pointerId) {
        releaseJoystick();
      }
      if (lookStick.id === pointerId) {
        lookStick.off();
      }
      if (lookDrag && lookDrag[2] === pointerId) {
        lookDrag = null;
      }
      for (const keyCode of ['Space', 'Down', 'Gas', 'Brk', 'Horn']) {
        if (heldPointers[keyCode] === pointerId) {
          delete heldPointers[keyCode];
          delete placementState.pressedKeys[keyCode];
        }
      }
    }
  };
  for (const eventName of ['touchstart', 'touchend', 'touchcancel']) {
    addEventListener(
      eventName,
      (touchEvent) => {
        activeTouches = touchEvent.touches;
        clearTimeout(cleanupTimer);
        cleanupTimer = setTimeout(dropLostPointers, 80);
      },
      {
        capture: true,
        passive: true,
      },
    );
  }
  addEventListener('keydown', (keyEvent) => {
    if (stepSnapshotShot) {
      keyEvent.preventDefault();
      if (keyEvent.code == 'Escape') {
        stepSnapshotShot(1);
      }
      return;
    }
    if (keyEvent.target == searchInput || qualityLevelState.graphicsPanel.own(keyEvent)) {
      return;
    }
    const keyCode = keyEvent.code;
    if (trailerSessionState.trailer && trailerSessionState.trailer.on) {
      if (keyEvent.ctrlKey || keyEvent.metaKey || keyEvent.altKey || /^F\d|Shift/.test(keyCode)) {
        return;
      }
      keyEvent.preventDefault();
      if (!keyEvent.repeat) {
        stopTrailer();
      }
      return;
    }
    if (photoSessionState.photoMode && photoSessionState.photoMode.on) {
      if (
        keyEvent.ctrlKey ||
        keyEvent.metaKey ||
        keyEvent.altKey ||
        /^F\d/.test(keyCode) ||
        (keyEvent.target.type == 'range' && /^Arrow/.test(keyCode))
      ) {
        return;
      }
      keyEvent.preventDefault();
      if (!keyEvent.repeat) {
        photoSessionState.photoMode.key(keyCode);
      }
      placementState.pressedKeys[keyCode] = true;
      return;
    }
    if (!(keyCode == 'Escape' && (placementState.isHudVisible ? qualityLevelState.graphicsPanel.esc() : (toggleHud(true), 1)))) {
      if (keyCode == 'KeyJ' && !keyEvent.ctrlKey && !keyEvent.metaKey && !keyEvent.altKey && !keyEvent.repeat) {
        return startTrailer();
      }
      if (cityTour) {
        keyEvent.preventDefault();
        if (keyEvent.repeat) {
          return;
        }
        if (cityTour.go != null) {
          if (keyCode == 'Escape') {
            stopTour(1);
          }
          return;
        }
        return keyCode == 'Space' ? goToTourStop(cityTour.i + 1) : stopTour(1);
      }
      if (keyCode == 'Escape' && isMapOpen) {
        return toggleCityMap(false);
      }
      if (!(keyEvent.ctrlKey || keyEvent.metaKey || keyEvent.altKey)) {
        if (['Space', 'ArrowUp', 'ArrowDown'].includes(keyCode)) {
          keyEvent.preventDefault();
        }
        if (!keyEvent.repeat) {
          if (keyCode == 'KeyZ' && isCarEnabled) {
            enterCity();
            requestMode(placementState.playerMode == 'car' ? 'walk' : 'car');
          }
          if (placementState.playerMode == 'car') {
            if (keyCode == 'KeyQ' || keyCode == 'KeyE') {
              return playerCar.sigSet(keyCode == 'KeyQ' ? 4 : 2);
            }
            if (keyCode == 'Backspace') {
              keyEvent.preventDefault();
              return returnCarToRoad();
            }
          }
          if (keyCode == 'KeyM') {
            toggleCityMap();
          }
          if (keyCode == 'KeyF') {
            enterCity();
            requestMode(placementState.playerMode == 'fly' || placementState.playerMode == 'wing' ? 'walk' : 'fly');
          }
          if (keyCode == 'KeyG') {
            enterCity();
            requestMode('walk');
          }
          if (keyCode == 'KeyB') {
            enterCity();
            requestMode(placementState.playerMode == 'boat' ? 'walk' : 'boat');
          }
          if (keyCode == 'KeyT') {
            const timeKeys = Object.keys(timeOfDayPresets);
            setTimeOfDay(timeKeys[(timeKeys.indexOf(dayStateState.timeOfDayKey) + 1) % timeKeys.length]);
            showToast(dayStateState.targetSky.n);
          }
          if (keyCode == 'KeyN') {
            togglePalaceBridge();
          }
          if (keyCode == 'KeyY') {
            toggleFireworks();
          }
          if (keyCode == 'KeyP' && placementState.hasEntered) {
            openPhotoMode();
          }
          if (keyCode == 'KeyR') {
            setRain();
          }
          if (keyCode == 'KeyU') {
            enterCity();
            toggleFlood();
          }
          if (
            keyCode == 'KeyE' &&
            (riddenTram ||
              tramModeState.tramNearby ||
              roofModeState.isNearColonnade ||
              placementState.playerMode == 'top' ||
              placementState.playerMode == 'sub' ||
              placementState.playerMode == 'roof')
          ) {
            keyEvent.preventDefault();
            return doNearbyAction();
          }
          if (keyCode == 'KeyK') {
            enterCity();
            requestMode(placementState.playerMode == 'roof' ? 'walk' : 'roof');
          }
          if (
            keyCode == 'KeyL' &&
            (placementState.playerMode == 'fly' ||
              placementState.playerMode == 'top' ||
              placementState.playerMode == 'roof' ||
              placementState.playerMode == 'wing')
          ) {
            landmarkLabelsState.areLabelsOn = !landmarkLabelsState.areLabelsOn;
          }
          if (keyCode == 'KeyX') {
            enterCity();
            requestMode('wing');
          }
          if (keyCode == 'KeyI') {
            enterCity();
            requestMode('skate');
          }
          if (keyCode == 'KeyE' && metroModeState.metroNearby) {
            keyEvent.preventDefault();
            return enterMetro(metroModeState.metroNearby);
          }
          if (keyCode == 'KeyV') {
            citySound.start();
            queryElement('#bsnd').classList.toggle('on', citySound.toggle());
          }
          if (keyCode == 'KeyH') {
            toggleHud();
          }
          if (keyCode == 'KeyO') {
            qualityLevelState.graphicsPanel.open();
          }
          if (keyCode == 'Slash' || (keyCode == 'Enter' && placementState.hasEntered)) {
            keyEvent.preventDefault();
            document.exitPointerLock();
            searchInput.focus();
          }
          if (keyCode == 'Space' && placementState.playerMode == 'walk') {
            player.jq = 1;
          }
          if (keyCode == 'KeyQ' && placementState.hasEntered) {
            enterCity();
            if (movementState.throwing) {
              movementState.throwing.toss();
            }
          }
        }
        placementState.pressedKeys[keyCode] = true;
      }
    }
  });
  addEventListener('keyup', (keyEvent) => {
    placementState.pressedKeys[keyEvent.code] = false;
  });
  addEventListener('blur', () => (placementState.pressedKeys = {}));
  addEventListener('resize', () => {
    if (photoSessionState.photoMode) {
      photoSessionState.photoMode.resize();
    }
    resizeRender();
    if (isMapOpen) {
      drawCityMap();
    }
  });
  const mapCanvas = queryElement('#mapc');
  let mapDrag = null;
  const mapPointers = new Map();
  const measurePinch = () => {
    const [firstPointer, secondPointer] = [...mapPointers.values()];
    return [
      vectorLength(firstPointer[0] - secondPointer[0], firstPointer[1] - secondPointer[1]),
      (firstPointer[0] + secondPointer[0]) / 2,
      (firstPointer[1] + secondPointer[1]) / 2,
    ];
  };
  const zoomMapAt = (screenX, screenY, zoomFactor) => {
    const pixelScale = (cityMapState.mapZoom * innerWidth) / 1400;
    const mapX = (screenX - innerWidth / 2) / pixelScale + cityMapState.mapCenterX;
    const mapY = (screenY - innerHeight / 2) / pixelScale + cityMapState.mapCenterY;
    cityMapState.mapZoom = clamp(cityMapState.mapZoom * zoomFactor, 0.32, 14);
    const newPixelScale = (cityMapState.mapZoom * innerWidth) / 1400;
    cityMapState.mapCenterX = mapX - (screenX - innerWidth / 2) / newPixelScale;
    cityMapState.mapCenterY = mapY - (screenY - innerHeight / 2) / newPixelScale;
    drawCityMap();
  };
  let lastPinch;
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
  mapCanvas.onpointercancel = (pointerEvent) => {
    mapPointers.delete(pointerEvent.pointerId);
    mapDrag = null;
  };
  mapCanvas.onpointerdown = (pointerEvent) => {
    mapPointers.set(pointerEvent.pointerId, [pointerEvent.clientX, pointerEvent.clientY]);
    mapDrag = [pointerEvent.clientX, pointerEvent.clientY, mapPointers.size > 1 ? 99 : 0, pointerEvent.clientX, pointerEvent.clientY];
    if (mapPointers.size == 2) {
      lastPinch = measurePinch();
    }
    mapCanvas.setPointerCapture(pointerEvent.pointerId);
  };
  mapCanvas.onpointermove = (pointerEvent) => {
    if (mapPointers.has(pointerEvent.pointerId)) {
      mapPointers.set(pointerEvent.pointerId, [pointerEvent.clientX, pointerEvent.clientY]);
    }
    if (mapPointers.size == 2) {
      const pinch = measurePinch();
      zoomMapAt(pinch[1], pinch[2], pinch[0] / (lastPinch[0] || 1));
      const pixelScale = (cityMapState.mapZoom * innerWidth) / 1400;
      cityMapState.mapCenterX -= (pinch[1] - lastPinch[1]) / pixelScale;
      cityMapState.mapCenterY -= (pinch[2] - lastPinch[2]) / pixelScale;
      lastPinch = pinch;
      mapDrag = null;
      return;
    }
    if (!mapDrag) {
      return;
    }
    const pixelScale = (cityMapState.mapZoom * innerWidth) / 1400;
    const dx = pointerEvent.clientX - mapDrag[0];
    const dy = pointerEvent.clientY - mapDrag[1];
    mapDrag[2] = Math.max(
      mapDrag[2],
      vectorLength(pointerEvent.clientX - mapDrag[3], pointerEvent.clientY - mapDrag[4]) * (pointerEvent.pointerType == 'mouse' ? 1 : 0.5),
    );
    cityMapState.mapCenterX -= dx / pixelScale;
    cityMapState.mapCenterY -= dy / pixelScale;
    mapDrag[0] = pointerEvent.clientX;
    mapDrag[1] = pointerEvent.clientY;
    drawCityMap();
  };
  mapCanvas.onpointerup = (pointerEvent) => {
    mapPointers.delete(pointerEvent.pointerId);
    if (mapDrag && mapDrag[2] < 6) {
      const pixelRatio = devicePixelRatio;
      const pressedPin = mapPins.find(
        (pin) => vectorLength(pin.X / pixelRatio - pointerEvent.clientX, pin.Y / pixelRatio - pointerEvent.clientY) < 15,
      );
      if (pressedPin && ((pressedPin.L.length > 1 && cityMapState.mapZoom < 13.9) || pressedPin.L.length == 1)) {
        mapDrag = null;
        return pressedPin.L.length > 1 ? zoomMapAt(pointerEvent.clientX, pointerEvent.clientY, 3) : goToPlace(pressedPin.L[0]);
      }
      const pixelScale = (cityMapState.mapZoom * innerWidth) / 1400;
      const mapX = (pointerEvent.clientX - innerWidth / 2) / pixelScale + cityMapState.mapCenterX;
      const mapY = (pointerEvent.clientY - innerHeight / 2) / pixelScale + cityMapState.mapCenterY;
      const wasFlying = placementState.playerMode == 'fly';
      const wasDriving = placementState.playerMode == 'car';
      const targetX = mapX / mapPixelsPerMeter + CITY_MIN_X;
      const targetY = CITY_MIN_Y + TILE_ROWS * TILE_SIZE - mapY / mapPixelsPerMeter;
      toggleCityMap(false);
      enterCity();
      jumpWhenReady(targetX, targetY, () => {
        if (!wasFlying) {
          placementState.playerMode = 'walk';
        }
        placePlayer(targetX, targetY, (player.yaw * 180) / Math.PI);
        if (wasDriving) {
          enterCar();
        }
        updateHud();
      });
    }
    mapDrag = null;
  };
  mapCanvas.onwheel = (wheelEvent) => {
    wheelEvent.preventDefault();
    zoomMapAt(wheelEvent.clientX, wheelEvent.clientY, Math.exp(-wheelEvent.deltaY * 0.0015));
  };
  if (isMobile) {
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
  queryElement('#go').onclick = () => {
    enterCity(true);
  };
  {
    let lastWalk = null;
    try {
      lastWalk = JSON.parse(localStorage.getItem('spbp'));
    } catch {}
    const isFiniteNumber = (candidate) => typeof candidate == 'number' && isFinite(candidate);
    if (
      lastWalk &&
      isFiniteNumber(lastWalk.x) &&
      isFiniteNumber(lastWalk.y) &&
      lastWalk.x > CITY_MIN_X &&
      lastWalk.y > CITY_MIN_Y &&
      lastWalk.x < CITY_MIN_X + TILE_COLUMNS * TILE_SIZE &&
      lastWalk.y < CITY_MIN_Y + TILE_ROWS * TILE_SIZE &&
      vectorLength(lastWalk.x - VIEWPOINTS[0][1], lastWalk.y - VIEWPOINTS[0][2]) > 150
    ) {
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
}

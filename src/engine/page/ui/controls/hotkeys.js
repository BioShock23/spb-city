import { qualityLevelState } from '../../boot/quality-level.js';
import { placementState } from '../../player/placement.js';
import { toggleHud } from '../hud.js';
import { isMapOpen, toggleCityMap } from '../city-map.js';
import { startTrailer, stopTrailer, trailerSessionState } from '../../cinema/trailer-session.js';
import { photoSessionState, stepSnapshotShot } from '../../photo/photo-session.js';
import { cityTour, goToTourStop, stopTour } from '../../tour/city-tour.js';
import { pressHotkey } from './hotkey-actions.js';

/** клавиша во время ролика: любая останавливает его */
const pressTrailerKey = (keyEvent) => {
  const keyCode = keyEvent.code;
  if (keyEvent.ctrlKey || keyEvent.metaKey || keyEvent.altKey || /^F\d|Shift/.test(keyCode)) {
    return;
  }
  keyEvent.preventDefault();
  if (!keyEvent.repeat) {
    stopTrailer();
  }
};

/** клавиша в фоторежиме */
const pressPhotoKey = (keyEvent) => {
  const keyCode = keyEvent.code;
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
};

/** клавиша на экскурсии: пробел ведёт дальше, остальные завершают */
const pressTourKey = (keyEvent) => {
  const keyCode = keyEvent.code;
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
};

/** клавиатура: кому достаётся нажатие и какие клавиши зажаты */
export function setupHotkeys(searchInput) {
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
      return pressTrailerKey(keyEvent);
    }
    if (photoSessionState.photoMode && photoSessionState.photoMode.on) {
      return pressPhotoKey(keyEvent);
    }
    if (!(keyCode == 'Escape' && (placementState.isHudVisible ? qualityLevelState.graphicsPanel.esc() : (toggleHud(true), 1)))) {
      if (keyCode == 'KeyJ' && !keyEvent.ctrlKey && !keyEvent.metaKey && !keyEvent.altKey && !keyEvent.repeat) {
        return startTrailer();
      }
      if (cityTour) {
        return pressTourKey(keyEvent);
      }
      if (keyCode == 'Escape' && isMapOpen) {
        return toggleCityMap(false);
      }
      if (!(keyEvent.ctrlKey || keyEvent.metaKey || keyEvent.altKey)) {
        if (['Space', 'ArrowUp', 'ArrowDown'].includes(keyCode)) {
          keyEvent.preventDefault();
        }
        if (!keyEvent.repeat && pressHotkey(keyEvent, searchInput)) {
          return;
        }
        placementState.pressedKeys[keyCode] = true;
      }
    }
  });
  addEventListener('keyup', (keyEvent) => {
    placementState.pressedKeys[keyEvent.code] = false;
  });
  addEventListener('blur', () => (placementState.pressedKeys = {}));
}
